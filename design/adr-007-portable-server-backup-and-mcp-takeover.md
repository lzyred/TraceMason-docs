# ADR-007：服务端可移植加密迁移包（`TMBAK1`）与 `TraceMasonOne` 原生 MCP 平滑接管

- **Status / 状态**：Approved
- **关联产品设计**：`TraceMason-docs/design/v0.0.8-server-migration-and-vscode-cutover-design.md`

---

## 1. 现状与问题实证 (Context)

1. `TraceMason-Service/accounts/service.py`（L217–L235）与 `TraceMason-Service/backup/asset_service.py`（L520–L571）均使用当前实例独享的 `/keys/master.key` 分别对上游账号凭据（`credential` / `extra_headers_blob`）及磁盘 CAS 分块（`nonce + AESGCM(master_key).encrypt(nonce, data, sha256)`）进行服务端封装加密。直接复制 `/data` 到拥有独立 `master.key` 的 GCP 实例会导致 `InvalidTag` 解密失败。
2. `TraceMason-Service/http_api/admin_auth.py` 与 `TraceMason-Service/accounts/clients.py` 将环境强耦合的管理员密码哈希、Google Auth `totp_secret`、`cidr_mode`、`admin_sessions` 及旧设备会话/网关密钥与业务账号同存于 `accounts.sqlite3`，导致无法整库覆盖迁移。
3. GCP 反代 `/etc/nginx/sites-available/t.l2do.com.conf` 配置 `client_max_body_size 32m`，而本地 `/data/cas` 实测达 `1,311.2 MB`（4,008 个活跃分块），单请求上传必然触发 `413 Request Entity Too Large`。
4. 本地 `~/.codex/config.toml` 与 `~/.gemini/config/plugins/tracemason/mcp_config.json` 指向 `~/.tracemason/bin/tracemason-mcp`（软链至 `TraceMason Client Mini.app/Contents/MacOS/tracemason-mcp`），而 `TraceMasonOne/extension/src/core/configOps.js` 尚未提供旧 MCP 配置接管与失效服务端账号提醒。

---

## 2. 数据模型与格式定义 (Schema & `TMBAK1` Format)

- **零破坏现有表结构**：不修改现有 SQLite 表结构，无破坏性 schema 变更。
- **`TMBAK1` 单文件流式加密归档格式**：
  - 头部（JSON + `\n` 前置或定长帧）：`magic = b'TMBAK1\x00\x01'` + `16B salt` + `4B kdf_iters (600000)` + `4B chunk_size (1 MiB)`；
  - 派生 32B AEAD 密钥：`PBKDF2-HMAC-SHA256(passphrase, salt, 600000)`；
  - 载荷：顺序流式 `AES-256-GCM` 加密帧（每帧 `12B nonce + 4B len + ciphertext + 16B tag`，AAD 绑定 `b'TMBAK1:' + frame_index + is_final`，防止帧重排、删帧或截断攻击），内层为标准 `tar.gz` 流，包含：
    - `manifest.json`（格式版本、`scope`、导出时间、对象计数、非环境 `runtime_settings`、明文参考清单、各子文件 SHA-256）；
    - `accounts.json`（已用源 `master.key` 解封的上游账号配置、API Key、自定义请求头与启停状态；**不含**旧 `probe`、`audit`、`checks`）；
    - `privacy_policies.json`（`privacy.sqlite3` 的 `policies` 表）；
    - `sync_spaces.json`（`accounts.sqlite3` 的 `sync_spaces` 表）；
    - （仅 `scope=full`）`sync_catalog.json`（`versions`、`tombstones`、`chunk_refs`）与 `cas/<h[:2]>/<h[2:4]>/<h>.bin`（用源 `master.key` 解封后的原始上传载荷；客户端 `TME1` 密文块仍为端到端密文）。

---

## 3. 跨栈接口与协议契约 (API Contract)

- **服务端管理 API（全部要求有效 Admin Cookie + CSRF + MFA）**：
  - `POST /api/admin/backup/export`
    - Body：`{"passphrase": "<>=12 chars>", "scope": "config" | "full"}`
    - Response：`200 application/octet-stream`（流式输出 `.tmbak`，`Content-Disposition: attachment; filename="tracemason-backup-<scope>-<ts>.tmbak"`，`Cache-Control: no-store`）。
  - `POST /api/admin/backup/import/init` → `200 {"upload_id", "part_size_bytes": 8388608, "free_bytes"}`
  - `PUT /api/admin/backup/import/{upload_id}/part/{index}`（raw binary ≤ 8 MiB）→ `200 {"upload_id", "index", "size"}`
  - `POST /api/admin/backup/import/{upload_id}/inspect`（`{"passphrase": "..."}`）→ `200 {"ok": true, "scope", "counts", "conflicts": [...], "excluded_env_items": [...], "estimated_bytes", "free_bytes", "disk_ok"}`；口令错或篡改返回 `400 backup_decrypt_failed`。
  - `POST /api/admin/backup/import/{upload_id}/commit`（`{"passphrase": "...", "conflict_mode": "skip_existing" | "overwrite_accounts"}`）→ `200 {"ok": true, "imported": {...}, "skipped": {...}}`，完成后自动删除暂存文件。
  - `DELETE /api/admin/backup/import/{upload_id}` → 清理暂存文件。
- **服务端同构 CLI**：`python3 -m ops.server_backup {export|inspect|import} --data-dir ... --master-key-file ...`
- **`TraceMasonOne` Webview 消息协议**：
  - `heartbeat` 检测到 `revision` 变化时自动调用 `fetchDeviceState` 并更新本地受管线路；
  - `inspectAllToolsLive` 新增 `staleServerAccountId` 检测字段；
  - 新增 `takeoverNativeMcp` 消息，将 Codex 旧 `[mcp_servers.tracemason]` 与 Antigravity 旧 `~/.gemini/config/plugins/tracemason/mcp_config.json` 原子切向 `TraceMasonOne` 内置 `mcpStdio.js`。

---

## 4. 安全与威胁模型 (Security & Threat Model)

| 威胁向量 | 防护措施 |
| :--- | :--- |
| **误覆盖目标端安全边界**（密码、2FA、CIDR、TLS、`public_base_url`） | 导出白名单硬编码排除全部环境表与文件；导入代码仅操作 `accounts`、`sync_spaces`、`policies`、`versions`/`tombstones`/`chunk_refs`/`cas` 与白名单非环境 `runtime_settings`，严禁 `UPDATE admin_settings` |
| **迁移包被篡改/截断/帧重排** | `TMBAK1` 每帧使用 `AES-256-GCM` 并以帧序号与 `is_final` 标志作为 AAD；任一字节篡改、删尾或重排均触发 `InvalidTag` 并原子回滚 |
| **弱口令离线爆破** | 强制口令长度 ≥ 12 字符 + `PBKDF2-HMAC-SHA256 (600,000)` + 16B 随机 Salt |
| **归档路径穿越 / Zip Bomb** | 严格校验 `tar` 成员名（禁止 `..`、绝对路径、符号链接/硬链接、非白名单路径），分块哈希强校验 `HASH_RE`（64 位小写 hex） |
| **大包导入打满磁盘或 OOM** | 导出与导入全程流式分块读写；导入前校验目标盘剩余空间（至少保留 256 MB 缓冲）；暂存目录放在 `data_dir/.backup-stage`（`0700`）并自动 30 分钟超时清理 |
| **明文密钥泄露到日志/临时文件** | 绝不将口令、API Key、自定义请求头写入日志、异常信息或磁盘明文临时文件 |

---

## 5. 模块拆分与代码卫生 (Module Decomposition)

- `TraceMason-Service/ops/server_backup.py`（新增，预算 ≤ 550 LOC）：纯业务与 `TMBAK1` 加解密/流式打包/导入核心 + `__main__` CLI 入口，零 HTTP 依赖。
- `TraceMason-Service/http_api/backup_admin.py`（新增，预算 ≤ 220 LOC）：薄 HTTP 路由层，负责鉴权、分片暂存生命周期与流式响应。
- `TraceMason-Service/server.py`：仅注册路由（+10 行）。
- `TraceMason-Service/web/settings.html` / `web/settings.js` / `web/i18n.js`：增量添加迁移卡片与双语词条，不引入任何 `!important` 或内联样式。
- `TraceMasonOne/extension/src/core/configOps.js`、`controller.js`、`messageRouter.js`、`media/workbench-tools.js`、`media/workbench-memory.js`、`media/workbench-i18n.js`：增量收敛，保持每个模块 ≤ 800 LOC。

---

## 6. 兼容性与回滚策略 (Rollback)

- **向后兼容**：老客户端（`TraceMason Client Mini` 与 `TraceMasonOne`）连接升级后的服务端完全兼容。
- **迁移回滚**：迁移过程对源端本地 Docker 为**纯只读导出**；本地保留 `.tmbak` 与 Docker Volume 7 天观察期，如云端发生任何异常只需重启本地容器并切回本地线路即可分钟级无损回滚。
- **MCP 接管回滚**：`takeoverNativeMcp` 写入前落盘恢复快照，可原样恢复原有 `~/.codex/config.toml` 与 Antigravity 插件配置。

---

## 7. 永久不变量与反模式红线 (Permanent Invariants & Anti-Patterns)

- **`INV-BACKUP-01`（环境硬隔离不变量）**：服务端备份导出与导入在任何冲突模式下都**严禁**包含或修改 `admin_settings`、`admin_sessions`、`clients`、`gateway_keys`、`sync_keys`、`public_base_url` 与 `/data/tls`。
- **`INV-BACKUP-02`（跨 `master.key` 零知识重封装不变量）**：跨实例导入必须用目标端 `master.key` 重加密 `accounts.credential`、`accounts.extra_headers_blob` 及全部 CAS 分块；任何错误口令或被篡改分帧必须 fail-closed（`400 backup_decrypt_failed`）且零脏写。
- **`INV-BACKUP-03`（分片抗反代限流不变量）**：Web 端导入必须走分片上传（≤ 8 MiB/片）+ Dry-Run 预览确认，严禁单请求上传全量包体绕过确认直接覆盖。
- **反模式禁止清单 (Anti-Pattern Reject List)**：
  - 禁止在导入前将解密后的 `accounts.json` 或明文 API Key 落盘至 `/tmp`；
  - 禁止在 `tar` 解包时调用未过滤路径的 `extractall()`；
  - 禁止在 `TraceMasonOne` 接管 MCP 时同时保留旧 `[mcp_servers.tracemason]` 与新 `[mcp_servers.tracemason_memory]` 导致双重复注册。
