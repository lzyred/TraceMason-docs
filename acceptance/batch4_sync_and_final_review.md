# 第 4 批验收回执与 0.0.1 全量交付复核总表

- **复核日期**：2026-11-27
- **最终三仓基线（分支 `v0.0.1`）**：
  - `TraceMason-Service`：`4defdfa`（累计包含第 1 批 `524ce9c`、第 2 批 `97a3b4f`、第 4 批 `4defdfa`）
  - `TraceMason-App`：`a0c4318`（累计包含第 2 批 `6b4211a`、第 3 批 `6215db0`、第 4 批 `a0c4318`）
  - `TraceMason-docs`：包含 6 份全部补齐的设计规范与 4 份分批验收回执
- **最终通用安装包构建产物**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.1-build3-macOS-universal.dmg`（8.7 MB，macOS Universal `x86_64` + `arm64`）
  - SHA-256：`3d684eea9f76278175d4ab0b0d43d39515a8cc496db44c9aa4887a2786fbab68`
  - 校验状态：`codesign --verify --deep --strict` PASS、包内 `Smoke` 22 项 PASS、`hdiutil verify` VALID

---

## 一、第 4 批实测证据（Session & Skill 同步、历史接口与同名配对迁移）

| 检查项 | 执行方式 | 实测结果 | 脱敏证据 |
|---|---|---|---|
| 旧 2 列 `devices` 表兼容迁移与同名设备配对 | `TraceMason-Service/scripts/test.sh`（`tests.test_backup.BackupSyncTests`） | **PASS（57/57）** | 预置 2 列旧库 `(token, name)` → `initialize()` 幂等增补 `device_id` 并回填 `legacy:<name>`；旧 Bearer 令牌保持 `200` 可用；两台同名 `Mac mini` 分配独立 `device_id` 并存；歧义按名吊销拒绝，按 `--device-id` 精准吊销 |
| 新增 `GET /sync/history/{id}` 契约 | `tests.test_backup.BackupSyncTests` + `SyncRoundTrip.swift` | **PASS** | 无 Bearer 返 `401`、不存在返 `404`；连续上传 `v1..v4`（含恢复旧版后以最新 `base` 追加）返回倒序 `[4, 3, 2, 1]`，字段完整包含 `revision`、`device`、`updated` |
| **真机全组零跳过 `SyncRoundTrip`** | 启动真实 `server.py` + 两台同名 `Mac mini` 令牌（`f0bff78d…`、`4f985d87…`）执行 `TraceMason-App/scripts/test.sh --require-sync` | **PASS（4/4 组，0 SKIP）** | 1. Rust `config-editor` **64/64 PASS**<br>2. Swift `Smoke` **PASS**<br>3. Swift `Readiness` **PASS**<br>4. Swift `SyncRoundTrip` **PASS**：Session & Skill 分块上传、幂等重试、陈旧 `base` `409` 冲突、Skill 本地并发修改拦截与 `renameatx_np` 原子替换、`history` `[2, 1]` 倒序核对、Build 11 旧版 Codex API 卡片迁移 |

---

## 二、九项用户功能交付总核对表

| # | 功能域 | 详细设计规范 | 核心代码提交 | 自动化与实测证据 | 剩余人工 / 外部环境边界 |
|---|---|---|---|---|---|
| **1** | 部署与首次打开 | [deploy-settings-spec.html](../deploy-settings-spec.html) | Service `97a3b4f`、App `6b4211a` | [batch2回执](batch2_deploy_device_cli_evidence.md)（重启持久化、8766 误填 404、`/api/server-info`、`build3` DMG `hdiutil verify` VALID） | 生产异机 HTTPS 证书与真实桌面双击安装体验 |
| **2** | Provider 接入与非默认模型测试 | [delivery.html#2](../delivery.html) | Service `524ce9c` | [batch1回执](batch1_provider_evidence.md)（56+ 单测、`browser-check.mjs`、8 场景真实 Chrome + 三协议受控上游全过） | OpenAI / Claude / Gemini 商用真实上游按管理员凭据单列补测 |
| **3** | 设备授权与激活 | [device-auth-spec.html](../device-auth-spec.html) | Service `97a3b4f`、App `6b4211a` | [batch2回执](batch2_deploy_device_cli_evidence.md)（真实 Chrome 两台同名 `Mac mini` 确认框、重放 401、越权 403、精准撤销隔离） | — |
| **4** | 三款 CLI 发现、安装与切换 | [cli-takeover.html](../cli-takeover.html) | App `6b4211a` | [batch2回执](batch2_deploy_device_cli_evidence.md)（三款磁盘差异与回滚、Gemini 双文件崩溃恢复、真实 `codex-cli 0.171.0` & `gemini 0.71.1` 经 `18769` 实发） | 本机未安装 `claude` 二进制，真机 `claude -p` 实发待安装后补跑 |
| **5** | 网关转发与隐私处置 | [privacy-audit-spec.html](../privacy-audit-spec.html) | Service `4defdfa` | [batch3回执](batch3_privacy_rotation_settings_evidence.md)（`browser-privacy-check.mjs`、放行/脱敏/拦截 0 外发、并发 marker、`privacy.sqlite3` 零明文扫描） | — |
| **6** | 七天凭据与空闲重载 | [rotation-spec.html](../rotation-spec.html) | App `6215db0` | [batch3回执](batch3_privacy_rotation_settings_evidence.md)（86401s/86400s/幂等/409 冲突/revision 409/ACK 退役旧代 + 零受管 CLI 禁自动 ACK） | 真实桌面窗口长驻 60s 后台轮询与正在运行的真实 CLI 退出后触发 |
| **7** | 会话发现、备份与恢复 | [session-skill-sync-spec.html](../session-skill-sync-spec.html) | Service `4defdfa`、App `a0c4318` | 本文第 1 节（`test_backup.py`、`SyncRoundTrip --require-sync` 零跳过通过、`GET /sync/history/{id}`） | 桌面弹窗选目录后拉起 Terminal.app 交互式续聊需人工目视走查 |
| **8** | 技能发现、启用与同步 | [session-skill-sync-spec.html](../session-skill-sync-spec.html) | Service `4defdfa`、App `a0c4318` | 本文第 1 节（Skill 分块同步、本地并发修改拦截与原子替换） | 安装 App 后在桌面 UI 勾选三款 CLI 并进真实 CLI 菜单确认技能列表 |
| **9** | 设置、语言与故障定位 | [deploy-settings-spec.html](../deploy-settings-spec.html) | Service `97a3b4f`、App `6215db0` | [batch3回执](batch3_privacy_rotation_settings_evidence.md)（`@AppStorage("clientLanguage")`、`LocalDiagnostics` 同用户 `0700` socket 脱敏与关闭清理） | 安装 `build3` DMG 后在 macOS 桌面手动切换语言重启与托盘点击复看 |
