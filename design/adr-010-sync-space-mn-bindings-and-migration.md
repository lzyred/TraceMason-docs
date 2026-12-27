# ADR-010：同步空间一等公民化、空间↔客户端多对多绑定（M:N）与原子迁移交换架构

- **状态 (Status)**：`Accepted & Active`（`TraceMason-Service v0.0.11` Alembic `0003` + `TraceMasonOne v0.0.8` 现役运行）
- **关联宪章与前置 ADR**：[soul-and-craft-charter.md](soul-and-craft-charter.md) · [ADR-006](adr-006-sync-space-visibility-acl.md) · [ADR-008](adr-008-enterprise-api-v1-dual-storage-architecture.md) · [ADR-009](adr-009-web-console-modern-spa-openapi-sdk-sse.md)
- **自动化门禁**：`TraceMason-Service/tests/integration/test_space_mn_bindings_and_migration.py`、`audit_live_service_client_contract.mjs`、`TraceMasonOne/tests/verify-phase-a-gates.mjs`

---

## 1. 现状与背景实证 (Context)

在多设备与多空间协同场景下，仅靠单列指针 `clients.sync_space` 存在 3 处治理盲区：
1. **专属私有空间隐身**：若 `private:<client_id>` 分区不作为一等公民写入 `sync_spaces` 表并在管理面可见，管理员在控制塔无法直观查看各私有空间的资产规模、CAS 密文占用与加密指纹。
2. **缺乏多对多（M:N）空间挂载能力**：开发者常需让一台主力设备持有自己的 `primary` 读写主空间，同时挂载（`mounted`）另一台工作站或共享空间为只读/读写视图。
3. **空间切换易留孤岛数据或引发 `409` 冲突风暴**：在空间之间搬迁或互换资产时，需要带冲突明细表与 `e2ee.key_fingerprint` 一致性校验的单事务原子迁移/交换/清空机制，同时客户端需在空间重绑后通过明文哈希比对静默采纳同内容远端修订而不误报 `409`。

---

## 2. 数据模型与幂等迁移 (Data Model & Schema Migration)

由 Alembic 迁移 `migrations/versions/0002_space_bindings_v011.py` 与 `0003_space_id_width_v011.py` 版本化管理（模型定义于 `src/tracemason_service/adapters/db/models.py`）：
1. **`SyncSpaceRow`（`sync_spaces`）一等公民化与 `128` 字符主键宽度**：
   - `id VARCHAR(128) PRIMARY KEY`（完整容纳 `private:<client_id>` 等长标识，消除 PostgreSQL 64 字符截断风险）、`label`、`kind`（`'system' | 'shared' | 'private'`）、`owner_client_id`、`is_system`、`created_at`。
2. **`ClientSpaceBindingRow`（`client_space_bindings`）多对多关系表**：
   - `PRIMARY KEY (client_id, space_id)`，`role`（`'primary' | 'mounted'`），`access_mode`（`'read_write' | 'read_only'`）。
   - 每台有效客户端严格持有 **有且仅有 1 条 `role='primary'`（强制 `read_write`）** 记录及 `0..N` 条 `role='mounted'` 记录。
3. **启动幂等对账（`domains/spaces/service.py`）**：
   - 自动物化所有存量客户端及 `sync_versions`/`sync_tombstones` 中出现过的 `private:*` 空间与主绑定行，确保云端任何一字节同步数据永不隐身。

---

## 3. 接口与跨栈协议契约 (API & Protocol Contract)

1. **管理面 `/api/v1/sync-spaces/*` 与设备空间绑定 API（导出至 `contracts/openapi.v1.json`）**：
   - `GET /api/v1/sync-spaces`：返回全部 `system` / `shared` / `private` 空间、绑定设备明细、空间级资产计数、CAS 字节统计与 `key_fingerprints`。
   - `POST /api/v1/sync-spaces` / `PATCH /api/v1/sync-spaces/{space_id}` / `DELETE /api/v1/sync-spaces/{space_id}`（保护 `default` 与非空空间 `409 space_in_use`）。
   - `PUT /api/v1/sync-spaces/{space_id}/bindings` & `PUT /api/v1/clients/{client_id}/spaces`：从空间或设备双视角原子维护 `primary` + `mounted` 绑定（新建设备 `DeviceCreateDrawer.tsx` 亦支持原子指定主空间与挂载空间）。
   - `POST /api/v1/sync-spaces/{space_id}/clear`：清空指定空间内的资产版本、墓碑与孤儿块引用。
   - `POST /api/v1/sync-spaces/migrate` & `POST /api/v1/sync-spaces/swap`：支持 `dry_run: true` 冲突表与 E2EE 密钥指纹差异预检，正式执行在单数据库事务内原子完成（`swap` 资产模式采用 `__tm_swap_<uuid7>__` 三段无碰撞置换，支持 `Idempotency-Key`）。
   - `POST /api/v1/sync/assets/{item_id}/transfer`：单条资产跨空间迁移。
2. **数据面与 `TraceMasonOne` 多空间同步契约**：
   - `/device/me` 与 `/device/state` 下发 `space_bindings`、`effective_space_label`、`readable_spaces` 与 `writable_spaces`。
   - `/sync/{catalog,versions,history,chunks}` 支持可选 `?space_id=` 与 `?dedupe=0` 精准定位挂载空间。
   - `TraceMasonOne/extension/src/services/{syncAssetService,backupService}.ts` 在空间迁移或重绑后自动对比远端解密内容哈希与本地内容哈希，一致时静默采纳远端 `revision` 更新本地 `sync_receipts`，彻底消除虚假 `409` 冲突风暴。
3. **两步模型渠道向导与双语内联校验（`web-src/src/features/providers/`）**：
   - `ProviderStepPicker.tsx` + `ProviderEditorDrawer.tsx` 采用「5 预设模板选型 → 协议联动表单 + `noValidate` 双语内联校验 + 保存并探测（`ProviderProbeDrawer.tsx`）」，并将 `SKILL.md` 多行 YAML `description: >-` 折叠块解析在 `TraceMasonOne/extension/src/services/skillDiscovery.ts` 与 `VaultAssetRow.tsx` 双端对齐。

---

## 4. 安全与威胁模型 (Security & Threat Model)

| 威胁向量 | 现役代码防御机制 | 预期结果 |
| :--- | :--- | :--- |
| **伪造 `?space_id=` 访问未挂载空间** | `gateway/sync_router.py` 严格校验 `space_id in principal.readable_spaces / writable_spaces` | 未绑定空间统一返回 `404 Not Found` |
| **`read_only` 挂载空间越权写入或删除** | 数据面写/删校验 `target_space in principal.writable_spaces` | 强制拦截 `403 space_mount_readonly` |
| **不同 E2EE 口令空间误合并导致密文不可解** | `SpaceTransferDrawer.tsx` 强制先执行 `dry_run: true` 展示冲突明细表与双方 `key_fingerprints` 比对告警，二次确认后方可提交 | 管理员事前清晰感知密钥指纹差异 |
| **交换资产中途异常导致半迁移脏数据** | `domains/spaces/migration_ops.py` 全程单事务 + 唯一临时空间三段置换 | 原子成功或 `100%` 零改动回滚 |

---

## 5. 模块拆分与代码卫生 (Module Decomposition <= 600 LOC)

- `TraceMason-Service/src/tracemason_service/domains/spaces/{router,schemas,service,migration_ops,clear_ops}.py`：空间 CRUD、启动幂等物化、M:N 绑定、清空与单事务迁移/交换（每文件 `<= 600` LOC）。
- `TraceMason-Service/web-src/src/features/vault/{VaultPage,SpaceHeaderBar,SpaceManageDrawer,SpaceTransferDrawer,AssetTransferDialog,VaultAssetRow}.tsx`：控制塔空间治理与迁移预检交互（每文件 `<= 600` LOC）。
- `TraceMason-Service/web-src/src/features/providers/{ProviderStepPicker,ProviderEditorDrawer,ProviderProbeDrawer,providerValidation}.tsx`：两步渠道向导与探活抽屉（每文件 `<= 600` LOC）。
- `TraceMasonOne/extension/webview-src/src/features/{SkillsView,SyncVaultView,SettingsView}.tsx`：客户端空间筛选器、权限角色徽章与已绑定 M:N 空间表（每文件 `<= 600` LOC）。

---

## 6. 升级兼容与回滚矩阵 (Compatibility & Rollback)

| 场景 | 兼容与回滚保证 |
| :--- | :--- |
| **存量生产库升级 Alembic `0002` + `0003`** | 自动扩展 `sync_spaces.id` 至 `128` 字符并物化全部存量 `private:<client_id>` 空间与主绑定，线上同步版本 `100%` 零丢失保留 |
| **连接无 `space_bindings` 旧服务端降级** | `TraceMasonOne` 对缺省多空间字段平滑回退单主空间展示，不抛错、不阻断本地功能 |

---

## 7. 永久架构不变量 (Permanent Invariants)

1. **`INV-SPACE-MN-01`（零隐身空间）**：所有客户端专属 `private:<client_id>` 分区与含数据分区必须在 `sync_spaces` 表中物化并对管理员透明可见。
2. **`INV-SPACE-MN-02`（单主可写 + 多挂载最小权限）**：每台有效设备严格持有 1 个 `primary (read_write)` 空间与 `0..N` 个 `mounted` 空间，数据面严格拒绝未绑定访问（`404`）与只读挂载写删（`403`）。
3. **`INV-SPACE-MN-03`（预检确认与单事务原子迁移/交换）**：空间迁移与交换必须经过 `dry_run` 冲突及 E2EE 指纹预检并在单事务内原子执行；客户端重绑同内容修订静默采纳回执零 `409` 风暴。
4. **`INV-PROVIDER-UX-01`（两步渠道选型与双语 `noValidate` 校验）**：渠道新建保持预设选型渐进披露，全站表单统一使用双语内联校验，零原生浏览器英文气泡。

---

## 8. 严禁反模式清单 (Anti-Pattern Reject List)

- 严禁在 `SpaceService.list_spaces()` 中过滤隐藏 `private:` 空间。
- 严禁只改 `clients` 表旧字段而不同步更新 `client_space_bindings` 主绑定记录。
- 严禁在 `swap` 资产交换中直接原地 `UPDATE` 造成 `(space_id, item_id, revision)` 主键碰撞。
- 严禁放任原生 HTML5 `required` 英文校验气泡或单行截断 `SKILL.md` 多行 YAML 描述。
