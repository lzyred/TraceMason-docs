# ADR-006：多客户端同步空间隔离、全链路 ACL 与防探针 CAS 架构

- **状态**：已采纳（Accepted · 自 `v0.0.7` 起永久生效）
- **目标版本**：`v0.0.7`
- **关联产品设计**：[v0.0.7-sync-visibility-design.md](v0.0.7-sync-visibility-design.md)
- **关联验收标准**：[v0.0.7-acceptance-criteria.md](../acceptance/v0.0.7-acceptance-criteria.md)
- **关联宪章与前置 ADR**：[soul-and-craft-charter.md](soul-and-craft-charter.md) · [ADR-005](adr-005-direct-gateway-codex-migration-skills.md)
- **自动化门禁**：`audit_cross_stack_and_hygiene.py`（`V007-SYNC-ACL-01`）、`run_runtime_audit.sh`（`SYNC-ACL-01` / `SYNC-ACL-02`）、`TraceMason-Service/tests/test_sync_acl.py`、`TraceMason-App/tests/R3SyncACLTests.swift`

---

## 一、现状缺陷与代码实证

对 `v0.0.6-fix-1` 冻结基线（`TraceMason-Service@54bb21f`、`TraceMason-App@2b9d007`）逐行核查确认以下 5 处架构级隔离缺口：

1. **目录查询未注入调用方隔离边界**（`TraceMason-Service/backup/routes.py:303-340`）：`resolve_sync_device(request)` 返回 `(device_name, sync_client_id)` 后，`GET /sync/catalog` 调用 `svc.query_catalog(...)` 时完全未传入 `sync_client_id` 或空间条件，导致全量资产元信息对任意有效 `tmsync_` 令牌裸露。
2. **清单 / 历史 / 墓碑 / 删除接口零归属鉴权**（`TraceMason-Service/backup/routes.py:344-403`、`TraceMason-Service/backup/asset_service.py:273-291`）：任何已配对设备均可通过 `GET/DELETE /sync/versions/{id}`、`GET /sync/history/{id}`、`GET/DELETE /sync/tombstones[/{id}]` 读取、删毁或墓碑锁死其他设备的资产。
3. **全局主键导致跨空间同名资产 ID 碰撞**（`TraceMason-Service/backup/store.py:270-271`、`TraceMason-Service/backup/routes.py:427-429`、`TraceMason-App/Sources/Backup/DeviceSync.swift:29`）：资产逻辑 ID 为 `SHA-256(tool/kind/[project/]name)`，`versions` 主键为全局 `PRIMARY KEY(id, revision)`。若空间 A 与空间 B 均上传 `shared/Skill/review-checklist`，两者逻辑 ID 完全相同，直接发生跨空间主键碰撞与版本串写。
4. **内容寻址块接口存在跨空间读取与去重侧信道**（`TraceMason-Service/backup/routes.py:365-380`、`TraceMason-Service/backup/asset_service.py:300-316`）：`HEAD /sync/chunks/{hash}` 与 `GET /sync/chunks/{hash}` 直接面向全局 CAS 目录响应，未校验该块是否被调用方有权访问的资产引用，存在跨空间密文探测与存在性预言机（Existence Oracle）风险。
5. **`scope=machine` 缺少服务端强制写保护**（`TraceMason-App/Sources/Backup/MultiAssetCenterCard.swift:497`）：目前仅客户端 UI 提示异机只读，服务端未拒绝同空间异机对 `scope=machine` 资产执行 `PUT` 或 `DELETE`。

---

## 二、数据模型与幂等迁移

所有表结构升级均在服务端启动时经 `store_lock` 与事务幂等执行，**严禁破坏既有数据**。

### 2.1 `accounts.sqlite3`（控制面 · `TraceMason-Service/accounts/clients.py`）

1. **`clients` 表幂等扩展 3 列**：
   ```sql
   ALTER TABLE clients ADD COLUMN sync_visibility TEXT NOT NULL DEFAULT 'space';
   ALTER TABLE clients ADD COLUMN sync_space TEXT NOT NULL DEFAULT 'default';
   ALTER TABLE clients ADD COLUMN allow_shared_skills INTEGER NOT NULL DEFAULT 1;
   ```
   - **存量迁移语义**：既有表行通过 `DEFAULT 'space'` + `DEFAULT 'default'` 无缝保留既有单人多机互通行为。
   - **新建安全默认**：`Clients.manage('create', ...)` 若未显式传 `sync_visibility`，默认写入 `'private'`（最小权限安全默认）。
   - **字段合法性校验**：
     - `sync_visibility in ('private', 'space')`；
     - `sync_space` 必须匹配 `^[a-z0-9][a-z0-9_-]{0,31}$`，且**禁止以 `private:` 开头**（保留给系统私有分区）；
     - `allow_shared_skills` 为布尔 `0/1`。
2. **新增 `sync_spaces` 目录表**（幂等创建并预置 `default`）：
   ```sql
   CREATE TABLE IF NOT EXISTS sync_spaces (
     id TEXT PRIMARY KEY,
     label TEXT NOT NULL,
     created_at INTEGER NOT NULL
   );
   INSERT OR IGNORE INTO sync_spaces(id, label, created_at) VALUES ('default', 'Default Space', strftime('%s','now'));
   ```
3. **统一有效分区函数（`effective_space`）**：
   - 若 `sync_visibility == 'private'` → `space_id = f'private:{client_id}'`；
   - 若 `sync_visibility == 'space'` → `space_id = sync_space`（默认 `'default'`）；
   - 若为遗留 `/api/backup/pair` 令牌（`client_id is None`）→ `space_id = 'default'`，`owner_client_id = legacy_device_id`（`legacy:<name>`），`allow_shared_skills = 1`。

### 2.2 `device-sync.sqlite3`（数据面 · `TraceMason-Service/backup/store.py`）

1. **`versions` 表幂等重建为空间复合主键**：
   - 检测 `PRAGMA table_info(versions)`，若缺失 `space_id` 或 `shared_readonly` 列，则在单事务内原子重建：
   ```sql
   CREATE TABLE versions_v2 (
     space_id TEXT NOT NULL DEFAULT 'default',
     id TEXT NOT NULL,
     revision INTEGER NOT NULL,
     name TEXT,
     kind TEXT,
     tool TEXT,
     device TEXT,
     updated INTEGER,
     manifest TEXT,
     client_id TEXT,
     shared_readonly INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY(space_id, id, revision)
   );
   CREATE INDEX idx_versions_space_updated ON versions_v2(space_id, updated DESC, id);
   CREATE INDEX idx_versions_shared_skill ON versions_v2(shared_readonly, kind) WHERE shared_readonly = 1;
   ```
   - 迁移所有既有行写入 `space_id = 'default'`、`shared_readonly = 0`，校验行数 100% 一致后 `DROP TABLE versions; ALTER TABLE versions_v2 RENAME TO versions;`。
2. **`tombstones` 表幂等重建为空间复合主键**：
   ```sql
   CREATE TABLE tombstones_v2 (
     space_id TEXT NOT NULL DEFAULT 'default',
     id TEXT NOT NULL,
     kind TEXT NOT NULL,
     tool TEXT NOT NULL,
     deleted_by TEXT NOT NULL,
     deleted_at INTEGER NOT NULL,
     PRIMARY KEY(space_id, id)
   );
   ```
3. **新增 CAS 权限引用表 `chunk_refs` 与暂存表 `staged_chunks`**：
   ```sql
   CREATE TABLE IF NOT EXISTS chunk_refs (
     chunk_hash TEXT NOT NULL,
     space_id TEXT NOT NULL,
     item_id TEXT NOT NULL,
     PRIMARY KEY(chunk_hash, space_id, item_id)
   );
   CREATE INDEX IF NOT EXISTS idx_chunk_refs_space ON chunk_refs(space_id, chunk_hash);

   CREATE TABLE IF NOT EXISTS staged_chunks (
     chunk_hash TEXT NOT NULL,
     space_id TEXT NOT NULL,
     client_id TEXT,
     created_at INTEGER NOT NULL,
     PRIMARY KEY(chunk_hash, space_id)
   );
   ```
   - 启动迁移时若 `chunk_refs` 为空而 `versions` 非空，自动全量扫描 `versions.manifest` 回填 `(chunk_hash, space_id, id)`。
   - 每次 `PUT /sync/chunks/{h}` 落盘加密块后，同时写入 `staged_chunks(h, caller_space, caller_client_id, now)`。
   - 每次 `commit_version` 成功提交后，在同事务将 manifest 中引用的所有块写入 `chunk_refs(h, caller_space, id)` 并清理对应 `staged_chunks`；若 `PUT /sync/versions` 引用的块在 `caller_space` 既不在 `chunk_refs` 也不在 `staged_chunks`（即使磁盘 CAS 里已有另一空间上传的同哈希文件），必须返回 `missing_chunk`，强制本空间显式上传证明拥有权！
   - `gc_orphan_chunks` 同时清理超龄（默认 > 24h）未提交的 `staged_chunks` 及对应无引用 CAS 文件。

---

## 三、接口契约与跨端协议

### 3.1 `authorize_sync` 鉴权上下文升级（`accounts/clients.py`）
`authorize_sync(token)` 返回标准 `SyncPrincipal` 字典：
```json
{
  "client_id": "eee8f7f2...",
  "name": "jq's MacBook Pro",
  "generation": 3,
  "expires_at": 1798540251,
  "sync_visibility": "space",
  "sync_space": "default",
  "effective_space": "default",
  "allow_shared_skills": true,
  "is_legacy": false
}
```

### 3.2 `/sync/*` 全接口 ACL 契约（`backup/routes.py` + `backup/acl.py`）

| 端点与方法 | 鉴权与空间过滤规则 | 越权/隔离响应 |
| :--- | :--- | :--- |
| `GET /sync/catalog` | 1. 仅返回 `space_id = principal.effective_space` 的最新版本。<br>2. 若 `principal.allow_shared_skills` 为真且请求包含 `Skill` 类别，附加其他空间 `kind='Skill' AND shared_readonly=1` 的条目（附带 `read_only: true`, `shared_readonly: true`, `space_id`, 并**剥离 `device`、`client_id` 与本地工作区绝对路径**）。<br>3. 对同空间内 `scope='machine'` 且 `owner_client_id != principal.client_id` 的条目附加 `read_only: true`（保留同空间换机恢复能力）。 | 跨空间非共享条目完全不可见 |
| `GET /sync/versions/{id}[/{rev}]` | 优先查 `space_id = principal.effective_space`；若命中且为同空间异机 `scope=machine` 正常返回只读清单；若未命中且 `allow_shared_skills=1`，仅允许查 `kind='Skill' AND shared_readonly=1`（返回脱敏清单 + 响应头 `X-TraceMason-ReadOnly: 1`）。支持 `?source=shared` 显式读取共享原件。 | 其余一律 `404 Not Found`（零存在性泄露） |
| `PUT /sync/versions/{id}` | 严格写入 `space_id = principal.effective_space`。<br>• 若同空间已存在同 `id` 且最新修订 `scope='machine'` 且 `client_id != principal.client_id`，直接拒绝 `403 machine_owner_required`。<br>• 校验全部 chunk 均已在 `caller_space` 的 `chunk_refs` 或 `staged_chunks` 注册。 | `403`（异机 `machine` 域保护）或 `400 missing_chunk` |
| `DELETE /sync/versions/{id}` | 仅允许删除 `space_id = principal.effective_space` 下条目。<br>• 若目标为同空间异机 `scope=machine` 条目 → `403 machine_owner_required`。<br>• 若本空间无此条目，但存在跨空间 `shared_readonly=1` Skill → `403 read_only_shared_asset`。<br>• 若仅存在于其他空间非共享条目 → `404 Not Found`（绝不写跨空间墓碑）。 | `403` / `404` |
| `GET /sync/history/{id}` | 遵循与 `GET /sync/versions/{id}` 完全一致的归属与共享可见性校验；跨空间共享副本剥离 `device` 字段。 | `404 Not Found` |
| `GET /sync/tombstones` & `DELETE /sync/tombstones/{id}` | 严格限定 `WHERE space_id = principal.effective_space`。 | 跨空间墓碑不可见、不可清除（`404`） |
| `PUT /sync/chunks/{hash}` | 校验长度与 SHA-256，加密落盘 CAS，并登记 `staged_chunks(hash, principal.effective_space, principal.client_id, now)`。 | `204 No Content` |
| `HEAD /sync/chunks/{hash}` & `GET /sync/chunks/{hash}` | 仅当 `hash` 存在于 `caller_space` 的 `chunk_refs` / `staged_chunks`，或被任意激活的 `shared_readonly=1` `Skill` 引用（且 `allow_shared_skills=1`）时允许返回；否则一律 `404 Not Found`。 | `404 Not Found`（彻底消除跨空间 CAS 探针与去重侧信道） |

### 3.3 管理员 API 与设备自描述扩展
- `GET /api/sync-spaces` / `POST /api/sync-spaces` / `DELETE /api/sync-spaces/{id}`（保护 `default` 不可删；空间内仍有绑定客户端或资产时拒绝删除并返回 `409 space_in_use`）。
- `POST /api/clients` & `PUT /api/clients/{id}`：接受可选 `sync_visibility`、`sync_space`、`allow_shared_skills`；`POST /api/clients` 未传 `sync_visibility` 时默认 `'private'`。
- `GET /api/backup/{sessions,skills,assets,overview,tombstones}`：支持可选 `?space_id=` 与 `?shared_only=1` 筛选，facets 新增 `spaces` 列表；单项返回附带 `space_id`、`shared_readonly`。
- `PUT /api/backup/skills/{id}/sharing`（需显式携带 `space_id` 与 `shared_readonly: bool`）：**硬校验 `kind == 'Skill'`，严禁对任何非 Skill 资产开启跨空间共享（返回 `400 sharing_skills_only`）**。
- `DELETE /api/backup/{sessions,skills,assets}/{id}`：支持 `?space_id=` 参数精准定位同逻辑 ID 在不同空间中的记录（兼容老调用省略 `space_id` 时若仅命中 1 条则直接操作，命中多空间则返回 `409 ambiguous_space_id` 避免误删）。
- `GET /device/me`、`GET /device/state`、`POST /device/activate`：在 `client` 对象中新增可选只读字段 `sync_visibility`、`sync_space`、`allow_shared_skills`（客户端 `DeviceState` / `RemoteVersion` 全部声明为可选字段，100% 兼容老端）。

---

## 四、安全边界与威胁模型

| 编号 | 攻击向量 / 边界风险 | 架构级硬缓解措施 | 预期拦截表现 |
| :--- | :--- | :--- | :--- |
| **T1** | 水平越权目录窥探（客户端 B 拉取客户端 A 的会话/项目/工作区名） | `GET /sync/catalog` 在 SQL `WHERE space_id = ?` 强制过滤，调用方无法通过任何 query 参数绕过 | 跨空间条目 0 条返回 |
| **T2** | 已知资产 ID 直接拉清单/历史（IDOR） | `GET /sync/versions/{id}` 与 `GET /sync/history/{id}` 绑定 `space_id` 主键查询 | `404 Not Found`（不泄露是否存在） |
| **T3** | 跨空间 CAS 哈希探测 / 去重侧信道（攻击者用 `HEAD /sync/chunks/<sha256>` 猜测他人是否上传过某文件） | 引入 `chunk_refs` + `staged_chunks` 空间归属表，`HEAD/GET` 与 `commit_version` 均校验本空间已登记拥有权 | `HEAD`/`GET` 返回 `404`；`commit_version` 返回 `400 missing_chunk` |
| **T4** | 跨空间恶意删除或写防回传墓碑 DoS | `DELETE /sync/versions/{id}` 与 `tombstones` 严格限定在 `principal.effective_space` 复合主键下 | 跨空间私有项返回 `404`；跨空间共享技能返回 `403`；原空间 0 改动 |
| **T5** | 不同空间上传同名技能/项目造成主键碰撞或覆盖 | `versions` 与 `tombstones` 均升级为 `(space_id, id[, revision])` 复合主键 | 两个空间各自独立演进版本，互不干扰 |
| **T6** | 同空间内设备 B 篡改或删除设备 A 的 `scope=machine` 配置 | `PUT` / `DELETE` 检测同空间最新修订若 `scope == 'machine'` 且 `client_id != caller.client_id`，服务端直接拒绝 | `403 machine_owner_required` |
| **T7** | 跨空间共享 Skill 泄露来源设备名、用户名路径或非 Skill 敏感数据 | 1. 仅允许 `kind == 'Skill'` 开启 `shared_readonly`；<br>2. 跨空间返回时由 `acl.scrub_shared_skill_view()` 剥离 `device`、`client_id` 与本地工作区绝对路径 | 非 Skill 返回 `400`；共享 Skill 响应零来源设备信息 |
| **T8** | 被撤销或关闭同步的旧令牌绕过隔离 | `authorize_sync` 持续校验 `s.revoked=0 AND s.expires>now AND c.revoked=0 AND c.sync_enabled=1` | `401 Unauthorized` |

---

## 五、模块拆分与代码卫生预算（`ARCH-HYGIENE-01`）

严格遵循单文件目标 `≤ 600` 行、硬上限 `≤ 800` 行与控制面/数据面分离原则：

| 仓库与模块 | 职责边界 | 目标 / 实际行数 |
| :--- | :--- | :---: |
| **`TraceMason-Service/backup/acl.py`（新增）** | 封装 `SyncPrincipal`、`resolve_effective_space`、可见性判定、跨空间共享 Skill 脱敏视图（含 `private:` 剥离与项目分类脱敏）、`scope=machine` 写保护 | `≤ 260` 行（实际 ~155 行） |
| **`TraceMason-Service/backup/migrations.py`（新增）** | 单事务原子迁移 `versions`/`tombstones` 复合主键、一次性 `0600` 热备份 `device-sync.sqlite3.pre-v007.bak`、`chunk_refs`/`staged_chunks` 回填与严格 64-hex 校验 | `≤ 240` 行（实际 ~185 行） |
| **`TraceMason-Service/backup/admin_routes.py`（新增）** | 控制面 `/api/backup/*` 管理路由（空间筛选、共享开关、墓碑清理与统一 `request_id` 错误信封） | `≤ 360` 行（实际 ~315 行） |
| **`TraceMason-Service/accounts/spaces.py`（新增）** | `sync_spaces` 空间注册表 CRUD、名称校验与设备/资产/墓碑删除防呆 | `≤ 160` 行（实际 ~115 行） |
| `TraceMason-Service/backup/routes.py` | 纯数据面 `/sync/*` 薄 HTTP 路由层（严格 JSON 常量校验与 `SyncPrincipal` 鉴权） | `≤ 480` 行（实际 ~254 行） |
| `TraceMason-Service/backup/store.py` | CAS 路径 64-hex 校验与读写、单事务删改与防 TOCTOU 回调、24h `staged_chunks` TTL 孤儿 GC 与按空间统计 | `≤ 740` 行（硬上限 ≤ 800） |
| `TraceMason-Service/backup/asset_service.py` | 接收显式 `principal` / `space_id`，执行防探针 CAS、跨空间共享 Skill 确定性去重、白名单文件项落盘与属主写保护 | `≤ 720` 行（硬上限 ≤ 800） |
| `TraceMason-Service/accounts/clients.py` | 客户端 `sync_visibility` / `sync_space` / `allow_shared_skills` 默认私有与空间切换治理 | `≤ 640` 行（硬上限 ≤ 800） |
| `TraceMason-App/Sources/Backup/{DeviceSync,SyncRemoteAndActions,SyncSkillSheetsView}.swift` & `GatewayDevice.swift` | 解码可选 `read_only` / `shared_readonly` / `space_id`，区分本空间发布 vs 跨空间只读副本、按空间绑定回执、只读态隐藏远端删改并展示中英双语温和提示 | 增量清晰、零新增 `TMBadge` |

---

## 六、兼容性与回滚矩阵

| 组合场景 | 兼容性表现与操作说明 |
| :--- | :--- |
| **`v0.0.1`–`v0.0.6` 老客户端 → `v0.0.7` 新服务端** | **100% 兼容**：老设备自动迁入 `default` 空间，所有既有接口路径与必填字段不变，新增 JSON 字段均为向后兼容可选键；老客户端同样受到服务端硬隔离保护。 |
| **`v0.0.7` 新客户端 → `v0.0.6` 老服务端** | **100% 兼容**：新客户端将 `sync_visibility` / `sync_space` / `read_only` 解码为可选字段，缺省时无缝回退为标准显示。 |
| **升级前保护与回滚至 `v0.0.6`** | 由于 `v0.0.7` 会将 `device-sync.sqlite3` 的 `versions` / `tombstones` 主键扩展为含 `space_id` 的复合主键，服务端首次迁移前**自动在同一目录生成一次性热备份** `device-sync.sqlite3.pre-v007.bak`（权限 `0600`）。如需回滚至冻结镜像 `tracemason:v0.0.6`：停止容器、恢复备份或仅保留 `default` 空间导出，切回 `tracemason:v0.0.6` 与 `build 61` DMG 即可无损回滚。 |

---

## 七、永久架构不变量（自 `v0.0.7` 起强制执行）

### 1. `INV-SYNC-ACL-01`：全同步端点强制空间归属鉴权（零默认全局桶）
- 所有 `/sync/{catalog,versions,history,tombstones}` 读写删接口**必须**基于服务端鉴权后的 `SyncPrincipal.effective_space` 执行硬过滤；严禁信任客户端传入的 `client_id` / `space_id` / `machine_id` 作为放权依据。
- 新建客户端默认 `sync_visibility = 'private'`（最小权限）；存量既有客户端平滑迁入 `default` 空间。

### 2. `INV-SYNC-ACL-02`：空间级复合主键防碰撞与 `scope=machine` 服务端硬写保护
- `versions` 与 `tombstones` 必须以 `space_id` 参与复合主键，保证不同空间上传同名资产互不碰撞、互不污染墓碑。
- 同空间内 `scope == 'machine'` 资产对异机仅只读可见，服务端对非属主设备的 `PUT`/`DELETE` 强制返回 `403`。

### 3. `INV-SYNC-ACL-03`：CAS 数据块零存在性预言机与零跨空间去重侧信道
- `HEAD /sync/chunks/{hash}`、`GET /sync/chunks/{hash}` 与 `commit_version` 均必须校验目标块已在调用方有权访问的空间（`chunk_refs` / `staged_chunks` / 已授权的 `shared_readonly` Skill）登记；未授权哈希一律返回 `404` / `missing_chunk`。

### 4. `INV-SYNC-ACL-04`：跨空间共享仅限显式标记的只读 `Skill` 且脱敏来源
- 严禁对 `Session / TraceBundle / Memory / Rule / Artifact / McpProfile` 开启 `shared_readonly`。
- 跨空间共享 `Skill` 返回视图必须强制标记 `read_only: true` 并剥离来源设备名、`client_id` 与本机绝对路径；非属主空间对其 `DELETE` 必须返回 `403`。

---

## 八、严禁复发的反模式清单（Code Review 否决项）

- ❌ 在 `backup/routes.py` 中调用 `query_catalog` / `read_version_manifest` / `delete_item` / `fetch_chunk` 时忽略 `SyncPrincipal`；
- ❌ 将新建客户端的默认 `sync_visibility` 改回全员互通或绕过空间校验；
- ❌ 允许 `HEAD /sync/chunks/{hash}` 或 `commit_version` 直接复用来历不明的其他空间 CAS 文件而跳过 `chunk_refs` / `staged_chunks` 校验；
- ❌ 允许管理员或 API 对非 `Skill` 资产开启 `shared_readonly`；
- ❌ 在跨空间返回共享 `Skill` 时泄露来源 `device` 名、`client_id` 或工作区绝对路径；
- ❌ 仅在 SwiftUI / Web UI 层隐藏按钮而不在服务端接口执行硬鉴权。
