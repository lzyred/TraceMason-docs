# ADR-006：多客户端同步空间隔离、全链路 ACL 与防探测 CAS 架构

- **状态 (Status)**：`Accepted & Active`（在 `ADR-010` 中扩展为 M:N 空间绑定，核心 ACL 与防探测 CAS 不变量永久生效）
- **关联宪章与演进 ADR**：[soul-and-craft-charter.md](soul-and-craft-charter.md) · [ADR-005](adr-005-direct-gateway-codex-migration-skills.md) · [ADR-010](adr-010-sync-space-mn-bindings-and-migration.md)
- **自动化门禁**：`audit_cross_stack_and_hygiene.py`（`ADR-006-010-ACTIVE`）、`TraceMason-Service/tests/integration/test_sync_acl_v009.py`、`audit_live_service_client_contract.mjs`

---

## 1. 现状与背景实证 (Context)

多设备共用同一台云端控制塔（`https://t.l2do.com`）时，若同步数据面采用全局扁平命名空间，会产生 4 类安全隔离缺陷：
1. **跨设备目录窥探与水平越权（IDOR）**：不同配对设备若默认落入同一全局桶，任意 `tms_` 同步令牌均可枚举、下载或删除其他设备的工作区会话与记忆。
2. **跨空间同名资产主键碰撞**：客户端资产逻辑 ID 由 `SHA-256(tool/kind/[project/]name)` 确定性派生；若数据库表不将 `space_id` 纳入复合主键，两个隔离空间上传同名 `Skill` 会发生主键冲突与版本覆盖。
3. **CAS 分块存在性预言机（Existence Oracle）**：若 `HEAD /sync/chunks/{sha256}` 或 `PUT /sync/versions/{id}` 直接查询全局磁盘块而不校验当前空间引用权，攻击者可通过哈希探测其他私有空间是否上传过特定文件。
4. **同空间机器专属配置误覆盖**：`McpProfile` 等 `scope='machine'` 资产代表单台机器的本地环境快照，同空间另一台设备虽可读参考，但绝不应直接覆盖或删除原属主机器的记录。

---

## 2. 数据模型与幂等迁移 (Data Model & Schema Migration)

统一定义于 `TraceMason-Service/src/tracemason_service/adapters/db/models.py` 并由 Alembic 版本化迁移管理（SQLite WAL 与 PostgreSQL 17 双引擎同构）：
1. **空间复合主键表**：
   - `SyncVersionRow`（`sync_versions`）：复合主键 `PRIMARY KEY (space_id, item_id, revision)`，含 `owner_client_id`、`scope` 与 `shared_read_only` 索引。
   - `SyncTombstoneRow`（`sync_tombstones`）：复合主键 `PRIMARY KEY (space_id, item_id)`，防回传墓碑严格按空间隔离。
2. **防探测 CAS 空间归属表**：
   - `SyncChunkRefRow`（`sync_chunk_refs`）：`PRIMARY KEY (space_id, chunk_hash, item_id)`，记录已提交版本在各空间内的合法块引用。
   - `SyncStagedChunkRow`（`sync_staged_chunks`）：`PRIMARY KEY (space_id, chunk_hash)`，记录 `PUT /sync/chunks/{hash}` 已上传但尚未 `commit_version` 的暂存块（24h TTL 孤儿回收）。

---

## 3. 接口与跨栈协议契约 (API & Protocol Contract)

数据面路由由 `TraceMason-Service/src/tracemason_service/gateway/sync_router.py` 经 `_resolve_sync_principal` 强类型鉴权后委托 `domains/sync/service.py` 执行：

| 数据面端点 | 空间隔离与权限规则 | 越权响应（RFC 9457） |
| :--- | :--- | :--- |
| `GET /sync/catalog` | 仅返回调用方授权可读空间（默认 `private:<client_id>` 主空间 + 已绑定挂载空间）的最新版本；当 `allow_shared_skills=True` 时附加其他空间显式开启 `shared_read_only=True` 的脱敏 `Skill` | 未授权空间条目 `0` 返回 |
| `GET /sync/versions/{id}[/{rev}]` & `GET /sync/history/{id}` | 严格在可读空间或已开启跨空间只读共享的 `Skill` 范围内检索；跨空间共享 `Skill` 经 `core/acl.py:scrub_shared_skill_manifest` 剥离 `device`、`client_id` 与本地绝对路径并附 `X-TraceMason-ReadOnly: 1` | `404 Not Found`（零存在性泄露） |
| `PUT /sync/versions/{id}` & `DELETE /sync/versions/{id}` | 目标空间必须位于调用方 `writable_spaces`；若同空间既有最新修订为 `scope='machine'` 且 `owner_client_id != caller.client_id`，强制拒绝；提交引用的所有 `chunk_hash` 必须已登记在本写入空间的 `sync_chunk_refs` 或 `sync_staged_chunks` | `403 machine_owner_required` / `403 space_mount_readonly` / `400 missing_chunk` |
| `HEAD /sync/chunks/{hash}` & `GET /sync/chunks/{hash}` | 仅当 `hash` 登记在调用方授权空间的 `sync_chunk_refs` / `sync_staged_chunks` 或被授权可见的 `shared_read_only` `Skill` 引用时返回 | `404 Not Found` |
| `PUT /api/v1/sync/skills/{item_id}/sharing` | 管理面仅允许对 `kind == 'Skill'` 切换跨空间只读共享，其余 6 类资产一律禁止公开共享 | `400 sharing_skills_only` |

客户端 `TraceMasonOne/extension/src/services/syncHttpClient.ts` 与 `syncAssetService.ts` 将条目级 `403`（如只读挂载或异机 `machine` 保护）隔离为局部权限错误，绝不误触发整机 `authPaused` 断连。

---

## 4. 安全与威胁模型 (Security & Threat Model)

| 威胁向量 | 架构级硬缓解措施 | 预期拦截表现 |
| :--- | :--- | :--- |
| **水平越权拉取他机清单/历史** | 所有查询绑定服务端鉴权派生的空间集合，不信任客户端未授权参数 | 统一返回 `404 Not Found` |
| **跨空间 CAS 哈希侧信道探测** | 即使底层 `BlobStore` 已存在同哈希密文文件，未在本空间 `sync_chunk_refs`/`sync_staged_chunks` 登记前 `HEAD`/`GET` 一律 `404`、`PUT /sync/versions` 一律报 `400 missing_chunk` | 强制本空间真实上传证明拥有权 |
| **跨空间共享泄露设备名或非技能隐私** | 服务端硬校验仅 `Skill` 可共享，并在出站前剥离来源设备名、`client_id` 与工作区路径 | 非 `Skill` 返回 `400`，共享视图零设备指纹 |
| **异机篡改 `scope='machine'` 资产** | 服务端写/删路径强校验 `owner_client_id == principal.client_id` | `403 machine_owner_required` |

---

## 5. 模块拆分与代码卫生 (Module Decomposition <= 600 LOC)

- `TraceMason-Service/src/tracemason_service/core/acl.py`：`SyncPrincipal` 权限模型、空间解析、`machine` 属主校验与共享 `Skill` 清单脱敏（`<= 600` LOC）。
- `TraceMason-Service/src/tracemason_service/gateway/sync_router.py`：8 条显式数据面 `/sync/*` 路由与 HMAC/Bearer 鉴权注入（`<= 600` LOC）。
- `TraceMason-Service/src/tracemason_service/domains/sync/{service,catalog_query,maintenance,repository}.py`：复合主键版本提交、防探测 CAS 校验与孤儿块 GC（每文件 `<= 600` LOC）。
- `TraceMasonOne/extension/src/services/{syncAssetService,backupService}.ts`：客户端按空间回执对账、只读徽章呈现与单条 `403` 隔离（每文件 `<= 600` LOC）。

---

## 6. 升级兼容与回滚矩阵 (Compatibility & Rollback)

| 场景 | 兼容与回滚保证 |
| :--- | :--- |
| **新配对客户端默认隔离** | 新建设备默认绑定其自动物化的 `private:<client_id>` 专属私有空间，开箱零跨机串数据，同时默认可只读消费管理员显式公开的 `shared_read_only` 技能 |
| **客户端离线与只读降级** | 只读挂载或跨空间共享技能在 `TraceMasonOne` 中隐藏远端删除动作，支持一键解密拉取至本地统一技能库 |

---

## 7. 永久架构不变量 (Permanent Invariants)

1. **`INV-SYNC-ACL-01`（全同步端点强制空间归属鉴权与新建默认私有）**：所有 `/sync/*` 接口必须基于服务端鉴权生成的 `SyncPrincipal` 过滤空间；新设备默认落入专属 `private:<client_id>` 空间。
2. **`INV-SYNC-ACL-02`（空间复合主键与 `scope=machine` 属主硬保护）**：`sync_versions` 与 `sync_tombstones` 必须包含 `space_id` 复合主键；同空间非属主设备写/删 `scope='machine'` 资产强制返回 `403`。
3. **`INV-SYNC-ACL-03`（CAS 零存在性预言机）**：`HEAD/GET /sync/chunks/{hash}` 与 `commit_version` 必须校验调用方空间块引用权，禁止跨空间无授权去重探测。
4. **`INV-SYNC-ACL-04`（跨空间共享仅限脱敏只读 `Skill`）**：严禁对非 `Skill` 资产开启跨空间共享；跨空间 `Skill` 视图必须剥离来源设备与本地路径且不可被非属主删除。

---

## 8. 严禁反模式清单 (Anti-Pattern Reject List)

- 严禁在任何 `/sync/*` 查询或写入中跳过 `SyncPrincipal` 直接按裸 `item_id` 或裸 `chunk_hash` 访问全局表。
- 严禁将新建配对设备的默认空间改回全局共享桶。
- 严禁对 `Session`、`TraceBundle`、`Memory`、`Rule`、`Artifact` 或 `McpProfile` 开放 `shared_read_only`。
- 严禁客户端在收到条目级 ACL `403` 时将整台设备的同步凭证标为失效暂停。
