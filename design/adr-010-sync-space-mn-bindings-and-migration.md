# ADR-010：同步空间一等公民化、空间↔客户端多对多绑定（M:N）与原子迁移交换架构

- **状态**：已采纳（Accepted · 自 `v0.0.11` 起永久生效）
- **目标版本**：`v0.0.11`
- **关联产品设计**：[v0.0.11 个人 AI 基础设施控制塔与黑匣子设计规范](v0.0.11-web-console-modern-spa-design.md)
- **关联验收标准**：[v0.0.11 预锁验收标准与对抗安全矩阵](../acceptance/v0.0.11-acceptance-criteria.md)
- **关联宪章与前置 ADR**：[soul-and-craft-charter.md](soul-and-craft-charter.md) · [ADR-006](adr-006-sync-space-visibility-acl.md) · [ADR-008](adr-008-enterprise-api-v1-dual-storage-architecture.md) · [ADR-009](adr-009-web-console-modern-spa-openapi-sdk-sse.md)
- **自动化门禁**：`TraceMason-Service/tests/integration/test_space_mn_bindings_and_migration.py`、`audit_cross_stack_and_hygiene.py`（`V007-SYNC-ACL-01` + `V011-WEB-SPA-01`）、`audit_enterprise_backend.py --strict`、`browser-check.mjs`

---

## 一、现状缺陷与代码实证

`v0.0.11` 首轮 GCP 线上实测（`https://t.l2do.com`）暴露出既有空间模型与前端引导流 4 处真实缺陷：

1. **私有空间未在控制面物化且被列表接口显式过滤隐藏**（`TraceMason-Service/src/tracemason_service/domains/clients/service.py:169-186`、`domains/spaces/service.py:75-108`）：
   - 新建客户端默认 `sync_visibility='private'`，但仅将 `clients.sync_space` 写为 `'default'` 占位，从未在 `sync_spaces` 表创建对应的私有空间行。
   - `SpaceService.list_spaces()` 仅按 `sync_visibility == 'space'` 统计 `client_counts`，并在第 107 行写死 `if sid.startswith('private:'): continue`，直接隐藏所有存有真实数据的 `private:<client_id>` 分区。结果线上 `vscode-intel`（`7aa8c167...`）的 127 条同步资产全在 `private:7aa8c167...`，但控制台「同步空间」下拉框仅显示 `Default Space (default) · 0`。
2. **仅支持 1 空间对 1 客户端隐式指针，缺少多对多绑定与迁移交换能力**（`adapters/db/models.py:166-195`、`domains/clients/service.py:216-226`）：
   - 切换设备 `sync_visibility` / `sync_space` 仅修改列值而不提供资产迁移或空间交换，极易把原私有空间的 127 条资产滞留成“孤岛数据”。
   - 无法满足“1 台设备同时读取多个业务/团队空间 + 1 个空间同时绑定多台配对设备”的真实多机治理需求。
3. **新建模型渠道表单未做先选型后配置且触发浏览器原生英文气泡**（`web-src/src/features/providers/ProviderEditorDrawer.tsx:198-320`）：
   - 11 组不同层级配置平铺穿插、供应商下拉与协议/URL/认证头不联动、`Codex 槽位标识` 向 Claude/Antigravity 暴露、Claude 前端默认 URL（`https://api.anthropic.com`）与后端 `profiles.py:114`（`https://api.anthropic.com/v1`）漂移；且依赖原生 HTML5 `required`，中文界面点击保存弹出 `Please fill out this field.`。
4. **技能摘要 YAML 多行折叠符 `>-` 截断泄漏**（`TraceMasonOne/extension/src/core/skillsManager.js:40`、`web-src/src/features/vault/VaultAssetRow.tsx:41`）：
   - 客户端单行正则将 `description: >-` 误截取为 `>-` 上传；Web Console 展示层原样渲染。

---

## 二、数据模型与幂等迁移

所有变更均通过 Alembic 正式版本迁移 **`migrations/versions/0002_space_bindings_v011.py`** 执行（SQLite + PostgreSQL 17/18 双引擎零方言泄漏，绝不在业务代码中写 DDL）。

### 2.1 `sync_spaces` 表扩展（一等公民化私有空间）

```sql
ALTER TABLE sync_spaces ADD COLUMN kind VARCHAR(16) NOT NULL DEFAULT 'shared';
ALTER TABLE sync_spaces ADD COLUMN owner_client_id VARCHAR(64) NULL;
CREATE INDEX ix_sync_spaces_kind ON sync_spaces(kind);
CREATE INDEX ix_sync_spaces_owner_client ON sync_spaces(owner_client_id);
```

- `kind` 枚举：`'system'`（仅 `default`）、`'shared'`（管理员创建的共享空间）、`'private'`（系统为每台客户端自动物化的专属私有空间，ID 保持 `private:<client_id>` 以 100% 兼容 `ADR-006`）。
- 兼容 `sync_spaces.id` 长度扩展：保持 `String(128)`（覆盖 `private:<uuid7>` 44 字符与历史 ID，SQLite/Postgres 均安全）。

### 2.2 新增 `client_space_bindings` 多对多关系表

```sql
CREATE TABLE client_space_bindings (
    client_id VARCHAR(64) NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    space_id VARCHAR(128) NOT NULL REFERENCES sync_spaces(id) ON DELETE RESTRICT,
    role VARCHAR(16) NOT NULL DEFAULT 'mounted',       -- 'primary' | 'mounted'
    access_mode VARCHAR(16) NOT NULL DEFAULT 'read_only', -- 'read_write' | 'read_only'
    created_at FLOAT NOT NULL,
    PRIMARY KEY (client_id, space_id)
);
CREATE INDEX ix_client_space_bindings_space ON client_space_bindings(space_id, role);
CREATE INDEX ix_client_space_bindings_client_role ON client_space_bindings(client_id, role);
```

- **不变量约束**：
  - 每台未撤销客户端在 `client_space_bindings` 中**严格有且仅有 1 条 `role='primary'` 记录**，其 `access_mode` 强制为 `'read_write'`。
  - 每台客户端可有 `0..N` 条 `role='mounted'` 记录，其 `access_mode` 默认 `'read_only'`，管理员可按需显式授权 `'read_write'`。
  - `clients.sync_visibility` 与 `clients.sync_space` 作为兼容镜像随 `primary` 绑定同步更新：当 `primary == f'private:{client_id}'` 时 `sync_visibility='private', sync_space='default'`；否则 `sync_visibility='space', sync_space=<primary_space_id>`（若指向另一命名空间且存在外键约束，对应 `sync_spaces` 行必然先存在）。

### 2.3 启动与迁移幂等回填（零数据丢失）

在 `0002_space_bindings_v011` 及服务端启动 `SpaceService.reconcile_client_spaces()` 中幂等执行：
1. 确保 `default` 空间 `kind='system'`、`is_system=True`。
2. 遍历所有现有客户端行：依据其 `effective_space = resolve_effective_space(id, sync_visibility, sync_space)`，若对应 `sync_spaces` 行缺失则自动物化（`private:<id>` 的 `label` 取客户端名，`kind='private'`，`owner_client_id=id`），并在 `client_space_bindings` 中幂等补齐 `(client_id, effective_space, 'primary', 'read_write')`。
3. 扫描 `sync_versions` 与 `sync_tombstones` 中存在但 `sync_spaces` 缺失的任何 `space_id`（含已删客户端遗留的 `private:*` 数据），自动物化为可见空间行，确保云端数据**永远不会隐身**。

---

## 三、接口契约与跨端协议

所有新增控制面端点均位于 `/api/v1/sync-spaces`，严格导出至 `contracts/openapi.v1.json` 与 `web-src/src/sdk/schema.gen.ts`：

### 3.1 空间与多对多绑定治理 API

| 端点与方法 | 语义与请求/响应契约 | 状态码 / 幂等 |
| :--- | :--- | :--- |
| `GET /api/v1/sync-spaces` | 返回全部空间（含 `system` / `shared` / `private`），每项含 `id, label, kind, owner_client_id, owner_client_name, is_default, created_at, clients_count, primary_clients_count, mounted_clients_count, assets_count, key_fingerprints, bindings[]`（含已绑定客户端名称、角色与读写模式） | `200` |
| `POST /api/v1/sync-spaces` | 创建共享空间（禁止用户手建 `private:` 前缀，支持 `Idempotency-Key`） | `201` / `409 space_exists` |
| `PATCH /api/v1/sync-spaces/{space_id}` | 重命名空间 `label`（支持任意空间含 `private:<client_id>`） | `200` / `404` |
| `PUT /api/v1/sync-spaces/{space_id}/bindings` | 原子更新某空间与客户端的绑定列表：`bindings: [{client_id, role: 'primary'\|'mounted', access_mode: 'read_only'\|'read_write'}]`。若将某客户端设为此空间的 `primary`，自动降级或替换该客户端旧 `primary`；若移除某客户端当前的 `primary`，要求传入 `fallback_primary` 或自动回落到该客户端专属 `private:<client_id>`（绝不出现无主空间客户端） | `200` / `400` / `404` |
| `PUT /api/v1/clients/{client_id}/spaces` | 从设备视角原子更新单个客户端的主空间与挂载空间列表：`primary_space_id`, `mounted_spaces: [{space_id, access_mode}]`（同时兼容原有 `PATCH /api/v1/clients/{id}` 的 `sync_visibility`/`sync_space` 字段） | `200` / `400` / `404` |
| `POST /api/v1/sync-spaces/migrate` | 空间迁移：`source_space_id`, `target_space_id`, `mode: 'move'\|'copy'`, `conflict_strategy: 'skip_existing'\|'overwrite_target'\|'keep_newer'`, `rebind_clients: bool`, `include_tombstones: bool`, `dry_run: bool`。`dry_run=true` 返回影响统计、冲突列表、受影响客户端及双方 E2EE `key_fingerprints` 告警；`dry_run=false` 在单事务内原子执行（支持 `Idempotency-Key`） | `200` / `400` / `404` / `409` |
| `POST /api/v1/sync-spaces/swap` | 空间交换：`space_a_id`, `space_b_id`, `mode: 'bindings'\|'assets'`, `dry_run: bool`。`bindings` 模式瞬时互换两空间的客户端绑定集合；`assets` 模式经临时命名空间 `__tm_swap_<uuid7>__` 在单事务内原子互换两空间的 `sync_versions / sync_tombstones / sync_chunk_refs / sync_staged_chunks`（支持 `Idempotency-Key`） | `200` / `400` / `404` |
| `DELETE /api/v1/sync-spaces/{space_id}` | 保护 `default` 不可删；若仍有任意 `primary`/`mounted` 绑定、版本行或墓碑行返回 `409 space_in_use` | `200` / `400` / `409` |

### 3.2 数据面 `/sync/*` 多空间聚合与向下兼容契约

- **`SyncPrincipal` 扩展**：
  - `effective_space` = `primary_space`（默认写入空间，100% 兼容既有 `TraceMasonOne v0.0.5`）。
  - `mounted_spaces: tuple[MountedSpace, ...]`（`space_id`, `access_mode`）；`readable_spaces = {primary} | {m.space_id}`；`writable_spaces = {primary} | {m.space_id for m in mounted if m.access_mode == 'read_write'}`。
- **`GET /sync/catalog`**：
  - 优先返回 `primary_space` 的全部最新资产；
  - 合并返回所有 `mounted_spaces` 中不与 `primary_space` `item_id` 冲突的资产（若该挂载为 `read_only` 或条目的 `scope='machine'` 且非属主设备，强制标记 `read_only: true`）；
  - 若 `allow_shared_skills=True`，再附加其他未挂载空间的 `shared_readonly=1` Skill（保持脱敏）。
  - 支持可选 `?space_id=` 参数（仅允许位于 `principal.readable_spaces`，否则按未授权返回空集/`404`）。
- **`GET /sync/versions/{id}` & `GET /sync/history/{id}`**：
  - 支持可选 `?space_id=`（严格校验 `in principal.readable_spaces`，否则 `404`）；省略时按 `primary_space` → `mounted_spaces`（按绑定顺序）→ 跨空间 `shared_readonly` Skill 顺序解析，命中只读挂载时附带响应头 `X-TraceMason-ReadOnly: 1`。
- **`PUT /sync/versions/{id}` & `DELETE /sync/versions/{id}` & `PUT /sync/chunks/{h}`**：
  - 默认目标空间为 `primary_space`；可选 `?space_id=` 仅允许 `in principal.writable_spaces`（对 `read_only` 挂载空间写/删直接拒收 `403 space_mount_readonly`；对未绑定空间拒收 `404`）。
  - 即使挂载空间拥有 `read_write`，对异机 `scope='machine'` 资产仍强制执行 `403 machine_owner_required`。
- **`HEAD/GET /sync/chunks/{h}`**：
  - `HEAD /sync/chunks/{h}`（配合上传校验，可选 `?space_id=` 校验目标可写空间）；`GET /sync/chunks/{h}` 校验块存在于 `principal.readable_spaces` 或已授权 `shared_readonly` Skill，否则一律 `404`。

---

## 四、安全边界与威胁模型

| 编号 | 攻击向量 / 边界风险 | 架构级硬缓解措施 | 预期拦截表现 |
| :--- | :--- | :--- | :--- |
| **T1** | 客户端通过伪造 `?space_id=other` 越权读写未绑定空间 | `/sync/*` 仅校验服务端查库生成的 `principal.readable_spaces` / `writable_spaces`，绝不信任外部参数 | 未绑定空间一律 `404 Not Found`（零存在性泄露） |
| **T2** | 只读挂载（`mounted + read_only`）客户端尝试 `PUT`/`DELETE` 篡改或墓碑破坏共享空间资产 | 数据面写/删路径校验 `target_space in principal.writable_spaces` | 强制 `403 space_mount_readonly` |
| **T3** | 跨空间 CAS 去重侧信道在多空间挂载后复活 | `commit_version` 仍严格校验目标写入空间自身的 `sync_chunk_refs` / `sync_staged_chunks`，绝不跨空间隐式借用他空间块 | 未在本写入空间登记的块返回 `400 missing_chunk` |
| **T4** | 迁移或交换中途失败导致数据半迁移或主键冲突 | `migrate` 与 `swap` 均在单数据库事务内执行；`swap(assets)` 使用唯一临时命名空间 `__tm_swap_<uuid7>__` 完成三段原子置换；失败整事务回滚 | 原子成功或零变更回滚，绝无孤儿块/脏主键 |
| **T5** | 管理员误把不同 E2EE 加密口令的两空间合并/绑定，导致客户端无法解密密文 | Dry-Run 与空间绑定面板自动聚合展示各空间密文的 `e2ee.key_fingerprint` 集合；存在指纹差异时高亮风险提示（不破坏密文） | 清晰可感知的 E2EE 密钥指纹告警 |
| **T6** | 同空间多机读写时设备 B 覆盖设备 A 的 `scope='machine'` 本地配置 | 继续强制 `is_machine_owner()` 服务端校验，不因 `mounted + read_write` 放宽 | `403 machine_owner_required` |
| **T7** | `TMBAK1` 备份导出/导入含 `private:<client_id>` 空间时被旧正则拦截 | 备份编解码保留 `kind` / `owner_client_id`，导入时使用受控空间 ID 校验放行合法 `private:*` 空间而人工新建端点仍禁建 | 备份导出/导入 100% 往返无损 |

---

## 五、模块拆分与代码卫生预算（`ARCH-HYGIENE-01`）

严格遵循单文件目标 `≤ 600` 行、硬上限 `≤ 800` 行与控制面/数据面分离：

| 模块 | 职责边界 | 预算行数 |
| :--- | :--- | :---: |
| `migrations/versions/0002_space_bindings_v011.py`（新增） | Alembic 正式迁移：`sync_spaces` 扩展 + `client_space_bindings` 建表与存量幂等回填 | `≤ 180` |
| `domains/spaces/service.py`（重构） | 空间列表（含私有空间与绑定汇总）、创建/重命名/删除、启动幂等对账与多对多绑定治理 | `≤ 450` |
| `domains/spaces/migration_ops.py`（新增） | 空间 `migrate`（move/copy + 3 冲突策略 + Dry-Run + E2EE 指纹检测）与原子 `swap`（bindings/assets） | `≤ 420` |
| `domains/spaces/router.py` & `schemas.py` | 强类型 OpenAPI 3.1 空间 CRUD、绑定、迁移、交换路由与 Pydantic 模型 | `≤ 220` |
| `domains/clients/service.py` & `repository.py` | 创建客户端自动物化专属私有空间 + `primary` 绑定；同步更新 `authorize_sync` 返回多空间绑定上下文 | `≤ 590` |
| `web-src/src/features/providers/ProviderEditorDrawer.tsx` + `ProviderStepPicker.tsx`（新增） | 两步式渠道引导向导（Step 1 5 卡选型 → Step 2 精简表单 + L3 高级折叠 + 按协议显隐 Codex 槽位 + 双语内联校验） | 每文件 `≤ 450` |
| `web-src/src/features/vault/SpaceManageDrawer.tsx`（新增） & `SpaceTransferDrawer.tsx`（新增） | 空间多对多客户端绑定管理抽屉 + 空间迁移/交换（Dry-Run 预览 + E2EE 指纹提醒）抽屉 | 每文件 `≤ 460` |
| `TraceMasonOne/extension/src/core/skillsManager.js` | 修复 YAML frontmatter 多行 `description: >-` / `|` 块解析并补充单元测试 | 增量 ~25 行 |

---

## 六、兼容性与回滚矩阵

| 组合场景 | 兼容性表现与操作说明 |
| :--- | :--- |
| **`TraceMasonOne v0.0.5`（现役商店版） → `v0.0.11` 新服务端** | **100% 无缝兼容**：主空间仍通过 `effective_space` 与 `X-Sync-Space` 返回；多挂载空间通过标准 `/sync/catalog` 聚合下发（只读项附带 `read_only: true`），无需客户端升级即可立即享受私有空间可见、多机共享空间、挂载拉取与后台迁移/交换。 |
| **存量 GCP `v0.0.10` 数据升级至 `v0.0.11`** | Alembic 自动执行 `0002_space_bindings_v011` 并回填 `vscode-intel` 的 `private:7aa8c167...` 空间与主绑定，127 条存量资产与 1,302 条审计记录 0 丢失、0 搬迁、秒级可见。 |
| **回滚至 `v0.0.10` / 升级前快照** | 升级前继续保留 `/root/tracemason-backups/tracemason-pre-v011.sqlite3`（`0600`）与 `/opt/tracemason-service.prev-v0.0.10`；亦可执行 `alembic downgrade 0001_initial_v009` 完整回退 `0002` 表结构。 |

---

## 七、永久架构不变量（自 `v0.0.11` 起强制执行）

### 1. `INV-SPACE-MN-01`：无隐身空间原则（零黑盒数据分区）
- 任何新创建的隔离客户端必须在 `sync_spaces` 表中同步物化具名专属空间，且 `GET /api/v1/sync-spaces` 必须返回全部含数据或含绑定的空间（含 `private:*`），严禁在控制面静默过滤隐藏。

### 2. `INV-SPACE-MN-02`：单主写入 + 多挂载严格最小权限（Primary-1 + Mounted-N）
- 每台有效客户端严格持有 1 个 `role='primary'` 可写空间和 `0..N` 个 `role='mounted'` 挂载空间（默认 `read_only`）；数据面 `/sync/*` 严禁访问未绑定空间（`404`），严禁对 `read_only` 挂载空间写入或删除（`403 space_mount_readonly`），并持续守护 `ADR-006` 全部 4 条不变量（`INV-SYNC-ACL-01..04`）。

### 3. `INV-SPACE-MN-03`：空间迁移与交换的事务原子性与预检透明性
- `migrate` 与 `swap` 必须在单事务内原子完成版本/墓碑/块引用/绑定切换（失败整事务回滚），必须支持 `dry_run: true` 预览且向管理员显式暴露双方 `e2ee.key_fingerprint` 差异，正式提交必须支持 `Idempotency-Key`。

### 4. `INV-PROVIDER-UX-01`：引导式渠道接入与全站双语内联校验
- 新建模型渠道必须遵循「Step 1 供应商选型 → Step 2 核心配置 + L3 高级折叠」渐进披露，`Codex 槽位标识` 仅在 OpenAI 协议族展示，前端预设 Base URL / 协议 / 认证头必须以服务端 `/api/v1/providers/profiles` 为单一真源；全站表单禁止依赖浏览器原生英文校验气泡（统一 `noValidate` + 双语内联字段错误提示）。

---

## 八、严禁复发的反模式清单（Code Review 否决项）

- ❌ 在 `SpaceService.list_spaces()` 中再次过滤 `sid.startswith('private:')` 导致私有空间和资产在控制台隐身；
- ❌ 仅更新 `clients.sync_visibility`/`sync_space` 而不同步维护 `client_space_bindings` 主绑定行；
- ❌ 允许客户端在 `/sync/*` 上传入未绑定空间的 `?space_id=` 或绕过 `read_only` 挂载写保护；
- ❌ 在 `swap(assets)` 中直接原地 `UPDATE space_id = B WHERE space_id = A` 导致复合主键碰撞；
- ❌ 在新建模型渠道抽屉把 11 组全量协议/槽位/请求头字段堆叠在首屏或放任原生浏览器英文 `Please fill out this field.` 气泡出现；
- ❌ 用单行正则解析 YAML `SKILL.md` 的多行 `description: >-` 块。
