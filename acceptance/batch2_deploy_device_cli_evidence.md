# 第 2 批验收回执 · 部署与持久化、设备身份授权、DMG 打包与三款 CLI 接管实测

- **验收日期**：2026-11-27
- **代码提交（`v0.0.1` 分支）**：
  - `TraceMason-Service`：`97a3b4f`（新增只读 `/api/server-info`、`clients.html` 入口复制与刷新、同名设备稳定 ID 与授权范围确认框）
  - `TraceMason-App`：`6b4211a`（修复 Codex `auth.json` 磁盘登录态 `requires_openai_auth` 判断、当前线路编辑后「应用修改」入口、设备 404 错端口提示与绑定面板账号列表）
- **安装包构建产物**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.1-build1-macOS-universal.dmg`（8.7 MB，macOS Universal `x86_64` + `arm64`）
  - SHA-256：`3514fb4586aa6a996c8a5b66fadd55f3310270df14ef26ecc44268899f633953`
  - 签名与校验：`codesign --verify --deep --strict` PASS、包内 `Smoke` 22 项 PASS、`hdiutil verify` VALID
- **自动化回归**：
  - `TraceMason-Service/scripts/test.sh`：**56/56 PASS**
  - `TraceMason-App/scripts/test.sh`：Rust **64/64 PASS**，Swift **Smoke PASS**（含 Codex `auth.json` 共存断言），Swift **Readiness PASS**，Swift **SyncRoundTrip 编译校验 PASS**（运行待第 4 批提供 `TEST_SERVER`/`TEST_A`/`TEST_B`）

---

## 一、部署、重启持久化与错误入口验证

| 检查项 | 实测结果 | 脱敏证据 |
|---|---|---|
| 干净目录启动真实 `server.py` | **PASS** | 独立 `--data-dir` 与 `--master-key-file` 监听 `18766`（管理）、`18768`（本机代理）、`18769`（设备入口） |
| 只读 `/api/server-info` 与管理台展示 | **PASS** | 返回 `version: 0.0.1`、`admin_url`、`gateway_url`、`device_url`、`sync_url`、`device_tls: false`；`clients.html` 顶部卡片展示并支持一键复制设备入口 |
| 停服重启持久化 | **PASS** | `SIGTERM` 停止后复用原 `--data-dir` 与 `--master-key-file` 重启，3 个加密账号（`openai-acct`、`claude-acct`、`gemini-acct`）与凭据状态全部保留 |
| 误填管理端口激活（`18766/device/activate`） | **PASS** | 服务端返回 `HTTP 404`，`GatewayDevice.call` 映射为明确提示「请核对是否为 8769 设备入口，勿误填 8766 管理入口或 8768 代理入口」 |

---

## 二、同名设备隔离、一次性激活与撤销验证（真实 Headless Chrome + `clients.html`）

| 检查项 | 实测结果 | 脱敏证据 |
|---|---|---|
| 两台同名 `Mac mini` 稳定 ID 区分 | **PASS** | 设备 1：`6079e365568b4a43a1bd18fc6aa23caa`（授权 `openai-acct`）；设备 2：`86f5967456f2422584f56d3534d00b56`（授权 `openai-acct`、`gemini-acct`） |
| 一次性激活与重放拒绝 | **PASS** | 设备 1 首次激活 `200`，用原码重放返回 `401` |
| 无授权账号隔离 | **PASS** | 设备 1 持有效网关 Key 访问未授权的 `claude-acct` 返回 `403 route_denied`，上游调用次数 **0** |
| 刷新与撤销确认框内容校验 | **PASS** | 点击刷新后两台设备状态均更新为「已绑定」；点设备 1「撤销身份」确认框同时展示 `Mac mini`、稳定 ID `6079e365568b4a43a1bd18fc6aa23caa` 与影响账号 `openai-acct` |
| 撤销后精准隔离 | **PASS** | 设备 1 的 `/device/me` 与 `/proxy/openai-acct` 均立即返回 `401`（上游调用 **0**）；同名设备 2 的 `/device/me` 与 `/proxy/openai-acct` 保持 **`200`** 正常可用 |

---

## 三、三款 CLI 接管矩阵、双文件崩溃回滚与真实 CLI 实发验证

| CLI 工具 | 磁盘接管、保留字段、取消与恢复 | 双文件回滚 / 特殊边界 | 本机真实 CLI 二进制实发结果（经 `18769` 托管网关） |
|---|---|---|---|
| **Codex** | **PASS**：已有 `config.toml`（含 `# User comment kept` + `[mcp_servers.demo]`）+ ChatGPT `auth.json`；预览取消零字节改动；写入后 `requires_openai_auth = true` 且 `auth.json` 字节完全未变（摘要 `73:6d9c15ce2edca111`）；恢复原配置精确逐字节一致 | 同步修复 `config-editor/src/main.rs:316` 与 `Core.swift:340`，不覆写 `auth.json` | **PASS（`codex-cli 0.171.0`，`/usr/local/bin/codex`）**：`exit_code = 0`，命中受控上游 `POST /up-openai/v1/responses`（1 次），`-o answer.txt` 收到 `OK_FROM_MANAGED_GATEWAY`，隐私审计记录 `request_id=f017ad204d814c7680ab9427c443b34e`（`decision=redacted`, `forward_state=completed`，自动脱敏本机路径） |
| **Gemini CLI** | **PASS**：已有 `.env`（含 `# mine`、`GEMINI_SANDBOX=docker`、`DEBUG=1`）+ `settings.json`（含 `mcpServers`、`ui.theme`、`oauth-personal`）；预览取消零改动；应用后保留全部用户字段并写引号转义 `.env` + `gemini-api-key`；恢复原配置双文件逐字节一致 | **PASS**：构造 `.env` 已写入而 `settings.json` 未写入的 `pending.json` 半写状态，执行 `engine.recover()` 自动将 `.env` 精确回滚至原字节并清理 `pending.json` | **PASS（`gemini 0.71.1`，nvm Node 24）**：在隔离 `GEMINI_CLI_HOME` 写入 `trustedFolders.json` 信任目录后，`exit_code = 0`，命中受控上游 `POST /up-gemini/v1beta/models/gemini-live-m:streamGenerateContent?alt=sse`（1 次），`stdout` 收到 `OK_FROM_MANAGED_GEMINI_GATEWAY`，审计记录 `request_id=8178307a45ca4b978518b891d95b1266`（`decision=release`, `forward_state=completed`） |
| **Claude Code** | **PASS**：已有 `settings.json`（含 `hooks.PreToolUse`、`permissions.allow`、`DISABLE_TELEMETRY`）与空目录两类场景；预览取消零改动；写入保留全部用户键；恢复原配置精确还原（空目录恢复后删除新建文件） | 云模式/helper 边界已在 `Smoke` 与 `cli-takeover.html` 锁定 | **本机未安装（受限边界）**：`ToolReadiness.locate("claude") == nil`，本机缺少 `claude` 可执行文件，真实 `claude -p` 实发需在安装 `claude` 二进制后补跑；所有配置读写、回滚与 `ToolReadiness` 逻辑已通过自动化验证 |

> **实测新发现（已回写 [cli-takeover.html](../cli-takeover.html)）**：`gemini 0.71.1` 在非默认隔离目录（通过 `GEMINI_CLI_HOME` 指定）下启用目录信任校验，若未信任该目录会返回退出码 `41` 拒绝加载 `.gemini/.env`；`VerificationPanel.swift:65` 已专门识别退出码 `41` 并提示用户检查目录信任与认证设置。
