# ADR-007：服务端可移植加密迁移包（`TMBAK1`）、原生 MCP 接管与内置种子技能机制

- **状态 (Status)**：`Accepted & Active`（`TraceMason-Service v0.0.11` + `TraceMasonOne v0.0.8` 现役强制执行）
- **关联宪章**：[soul-and-craft-charter.md](soul-and-craft-charter.md)
- **自动化门禁**：`audit_cross_stack_and_hygiene.py`（`ADR-007-SEED-ACTIVE`）、`TraceMason-Service/tests/integration/test_backup_v1_roundtrip.py`、`audit_transcript_adapter_parity.mjs`

---

## 1. 现状与背景实证 (Context)

在本地单机与公有云实例（`https://t.l2do.com`）及多台开发机之间迁移演进时，需要解决 3 个跨环境工程问题：
1. **跨 `master.key` 实例无法直接拷库**：服务端上游渠道密钥与磁盘 CAS 块均由当前实例独占的 `master.key`（AES-256-GCM）封装，且数据库内混存目标环境专属的管理员密码、Google Authenticator 2FA 密钥、CIDR 白名单与已配对设备会话，直接复制 SQLite/磁盘目录既无法解密又会冲掉目标端安全边界。
2. **反向代理请求体体积限制**：公网 Nginx 默认限制单次请求体（如 `32 MiB`），包含数百兆 CAS 密文的全量迁移包必须支持有界分片流式上传与提交前预检。
3. **跨客户端 MCP 配置接管与通用质量护栏跨机播种**：历史 CLI 配置中残留的旧外部 MCP 路径需无损原子切换至 `TraceMasonOne` 内置零依赖 `mcpStdio.cjs`；同时核心通用输出门禁技能（`principal-output-gate`）需随插件开箱内置并遵循「仅首次播种 + 云端优先防覆盖」规则参与多机 `TME1` 同步。

---

## 2. 数据模型与幂等迁移 (Data Model & Schema Migration)

1. **`TMBAK1` 流式帧认证加密归档格式（`TraceMason-Service/src/tracemason_service/domains/backup/tmbak_codec.py`）**：
   - 文件头：`b"TMBAK1\x00\x01"` + `16B salt` + `PBKDF2-HMAC-SHA256 (600,000 iterations)` + 分帧尺寸。
   - 加密帧：每帧独立 `12B nonce + AES-256-GCM`，AAD 绑定帧序号与 `is_final` 终止位（防截断、防重排、防篡改），内层流式打包 `manifest.json`、`providers`（源端解封后重加密）、`privacy_policies`、`sync_spaces` 及可选 `scope="full"` 的 `sync_versions`/`sync_tombstones`/`sync_chunk_refs`/CAS 块（客户端 `TME1` 端到端密文全程保持零知识密文态）。
2. **内置种子技能水合状态（`TraceMasonOne/extension/src/services/seedSkillService.ts`）**：
   - 插件静态内置 `extension/resources/seed-skills/principal-output-gate/`（与工作区 `.agents/skills/principal-output-gate/` 保持 SHA-256 1:1 一致）。
   - 在 `catalog.sqlite3` 的 `kv_meta`（`seedSkills.hydrated.v1`）记录一次性播种标记；若目标统一技能库目录已存在（例如已从云端拉取了用户演进版或本地已修改），或者已播种后被用户主动删除，均绝不强行覆盖或回写。

---

## 3. 接口与跨栈协议契约 (API & Protocol Contract)

1. **服务端 `/api/v1/backups/*` 分片迁移契约（`domains/backup/router.py` & `web-src/src/features/settings/PortableBackupCard.tsx`）**：
   - `POST /api/v1/backups/export`：校验管理员会话 + CSRF，流式输出 `.tmbak` 加密流（`Cache-Control: no-store`，`O(1)` 内存占用）。
   - `POST /api/v1/backups/imports` → `PUT /api/v1/backups/imports/{upload_id}/parts/{index}`（`<= 8 MiB`/片，暂存于 `0700` `.backup-stage`）→ `POST /api/v1/backups/imports/{upload_id}/inspect`（Dry-Run 校验口令、磁盘余量、冲突列表与显式排除的环境安全项 `EXCLUDED_ENV_ITEMS`）→ `POST /api/v1/backups/imports/{upload_id}/commit`（支持 `Idempotency-Key`，用目标端 `master.key` 流式重封装落库）→ `DELETE /api/v1/backups/imports/{upload_id}`。
2. **原生 MCP 接管与向后兼容垫片（`TraceMasonOne/extension/src/core/mcpTakeover.ts`）**：
   - `takeoverNativeMcp` 原子扫描并迁移 Codex（`~/.codex/config.toml`）、Claude Code（`~/.claude.json`）、Antigravity（`~/.gemini/config/plugins/tracemason/mcp_config.json`）与 Gemini CLI 的 MCP 入口至 `globalStorageUri/mcp/mcpStdio.cjs`（同时落盘 3 行 `mcpStdio.js` 兼容垫片与恢复快照），杜绝双重复注册。

---

## 4. 安全与威胁模型 (Security & Threat Model)

| 威胁向量 | 现役代码防御机制 | 预期结果 |
| :--- | :--- | :--- |
| **导入包覆盖目标端密码 / 2FA / CIDR / 设备令牌** | `domains/backup/service.py` 硬编码 `EXCLUDED_ENV_ITEMS`，导出与导入均严禁触碰 `auth_users`、`auth_credentials`、`auth_sessions`、`auth_security_policies`、`clients` 与网关/同步密钥表 | 目标实例安全边界 `100%` 原样保留 |
| **篡改/截断 `.tmbak` 或路径穿越** | 帧级 AAD `AES-256-GCM` 验签 + `tar` 成员白名单与 64-hex 块哈希校验，禁止 `..`、绝对路径与软硬链接 | 任一字节异常即 `400 backup_decrypt_failed` 原子中止 |
| **大归档导出/导入撑爆内存（OOM）** | `tmbak_codec.py` 与 `import_sync.py` 全程流式分块读写，禁止整包读入 `BytesIO` 或内存字典（`ARCH-STREAM-MEM-01`） | 百兆/GB 级归档恒定低内存通过 |
| **插件升级覆盖用户已定制或云端同步的内置技能** | `seedSkillService.ts:ensureSeedSkillsHydrated` 严格检查目录存在性与 `kv_meta` 水合回执（`Seed-Once + Cloud-First`） | 本地定制与云端新版本 `100%` 零覆盖丢失 |

---

## 5. 模块拆分与代码卫生 (Module Decomposition <= 600 LOC)

- `TraceMason-Service/src/tracemason_service/domains/backup/{router,schemas,service,tmbak_codec,import_sync}.py`：分片上传生命周期、`TMBAK1` 流式帧加解密与跨 `master.key` 重封装导入（每文件 `<= 600` LOC）。
- `TraceMason-Service/web-src/src/features/settings/PortableBackupCard.tsx`：Web 控制塔导出与分片预检导入交互（`<= 600` LOC）。
- `TraceMasonOne/extension/src/core/mcpTakeover.ts`：四工具 MCP 原子接管、去重与快照恢复（`<= 600` LOC）。
- `TraceMasonOne/extension/src/services/seedSkillService.ts`：内置种子技能 `Seed-Once + Cloud-First` 水合服务（`<= 600` LOC）。

---

## 6. 升级兼容与回滚矩阵 (Compatibility & Rollback)

| 场景 | 兼容与回滚保证 |
| :--- | :--- |
| **单机 Docker / 本地 `.data` 迁往公有云 GCP** | 源端纯只读导出 `.tmbak`；云端分片上传并通过 `inspect` 预览确认后原子导入，保留含 `private:<client_id>` 在内的全部空间拓扑 |
| **MCP 接管一键回滚** | 接管前保存原始配置快照，支持在设置页或断开清理向导中无损恢复原配置文件 |

---

## 7. 永久架构不变量 (Permanent Invariants)

1. **`INV-BACKUP-01`（环境安全边界硬隔离）**：`TMBAK1` 导出与导入在任何模式下均严禁包含或修改管理员认证、TOTP 2FA、CIDR 策略、设备配对及会话令牌。
2. **`INV-BACKUP-02`（跨主密钥流式重封装与 Fail-Closed）**：跨实例导入必须流式解封并用目标端 `master.key` 重加密渠道密钥与 CAS 块；口令错误或帧篡改必须零脏写失败关闭。
3. **`INV-BACKUP-03`（分片上传 + 预检确认 + 内置技能云端优先）**：Web 导入必须走 `<= 8 MiB` 分片上传与 `inspect` 预检确认；客户端内置种子技能必须遵循 `Seed-Once + Cloud-First` 绝不覆盖既有同名技能。

---

## 8. 严禁反模式清单 (Anti-Pattern Reject List)

- 严禁在备份导入导出中将全量归档或全量 CAS 块一次性加载进内存（`BytesIO` / `dict[sha, bytes]`）或将明文密钥落盘 `/tmp`。
- 严禁在 `tar` 解包中使用未校验成员路径的 `extractall()`。
- 严禁在接管 MCP 时同时残留旧 `[mcp_servers.tracemason]` 与新 `[mcp_servers.tracemason_memory]` 双条目。
- 严禁插件每次启动时无条件覆盖 `library/skills/principal-output-gate/` 冲掉用户本地修改或云端同步版本。
