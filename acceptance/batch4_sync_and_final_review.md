# 第 4 批验收回执与 0.0.1 全量交付复核总表

- **复核日期**：2026-11-27
- **最终三仓基线（分支 `v0.0.1`）**：
  - `TraceMason-Service`：`51cbd77`（累计包含第 1 批 `524ce9c`、第 2 批 `97a3b4f`、第 4 批 `4defdfa`、方案 A 收口 `51cbd77`）
  - `TraceMason-App`：`4c75497`（累计包含第 2 批 `6b4211a`、第 3 批 `6215db0`、第 4 批 `a0c4318`、方案 A 六项功能/UI 接线收口 `4c75497`）
  - `TraceMason-docs`：包含 6 份全部补齐的设计规范与 4 份分批验收回执
- **最终通用安装包构建产物**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.1-build4-macOS-universal.dmg`（9.3 MB，macOS Universal `x86_64` + `arm64`）
  - SHA-256：`5eebc17c702cfe70167f0ab27e562f35dfbcbd95d0f5d6ba0bac8628b2f5f715`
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
| **1** | 部署与首次打开 | [deploy-settings-spec.html](../deploy-settings-spec.html) | Service `97a3b4f`、App `6b4211a` | [batch2回执](batch2_deploy_device_cli_evidence.md)（重启持久化、8766 误填 404、`/api/server-info`、`build4` DMG `hdiutil verify` VALID） | 生产异机 HTTPS 证书与真实桌面双击安装体验 |
| **2** | Provider 接入与非默认模型测试 | [delivery.html#2](../delivery.html) | Service `524ce9c` | [batch1回执](batch1_provider_evidence.md)（57/57 单测、`browser-check.mjs`、8 场景真实 Chrome + 三协议受控上游全过） | OpenAI / Claude / Gemini 商用真实上游按管理员凭据单列补测 |
| **3** | 设备授权与激活 | [device-auth-spec.html](../device-auth-spec.html) | Service `51cbd77`、App `4c75497` | [batch2回执](batch2_deploy_device_cli_evidence.md) + 方案 A 收口（`activate_until`/`session_until` 透出、真实 Chrome `clients.html` 展示、Mini 设备会话与密钥分层展示） | — |
| **4** | 三款 CLI 发现、安装与切换 | [cli-takeover.html](../cli-takeover.html) | App `4c75497` | [batch2回执](batch2_deploy_device_cli_evidence.md) + `tests/Features.swift`（三款磁盘差异与回滚、Gemini 双文件崩溃恢复、活动连接「待应用」徽标与「放弃草稿」、真实 `codex-cli 0.171.0` & `gemini 0.71.1` 托管实发） | 本机未安装 `claude` 二进制，真机 `claude -p` 实发待安装后补跑 |
| **5** | 网关转发与隐私处置 | [privacy-audit-spec.html](../privacy-audit-spec.html) | Service `51cbd77` | [batch3回执](batch3_privacy_rotation_settings_evidence.md)（`browser-privacy-check.mjs`、放行/脱敏/拦截 0 外发、并发 marker、`privacy.sqlite3` 零明文扫描） | — |
| **6** | 七天凭据与空闲重载 | [rotation-spec.html](../rotation-spec.html) | App `4c75497` | [batch3回执](batch3_privacy_rotation_settings_evidence.md) + 方案 A 收口（86401s/86400s/幂等/409/ACK 退役旧代、零受管 CLI 禁自动 ACK、每工具轮换状态行与单工具重试） | 真实桌面窗口长驻 60s 后台轮询与正在运行的真实 CLI 退出后触发 |
| **7** | 会话发现、备份与恢复 | [session-skill-sync-spec.html](../session-skill-sync-spec.html) | Service `4defdfa`、App `4c75497` | 本文第 1、3 节（`test_backup.py`、`SyncRoundTrip --require-sync` 5/5 组零跳过通过、会话页 `GET /sync/history/{id}` 展开预览/取回、未配对行内引导并返回原选中项） | 桌面弹窗选目录后拉起 Terminal.app 交互式续聊需人工目视走查 |
| **8** | 技能发现、启用与同步 | [session-skill-sync-spec.html](../session-skill-sync-spec.html) | Service `4defdfa`、App `4c75497` | 本文第 1、3 节（`SkillCorrectionDraft` 会话纠偏草稿差异预览与写前 SHA-256 冲突拦断、`SkillStateInspector` 三态展示与权限失败同行重试、`SyncPanel` 历史列表接线、Skill 原子替换） | 安装 `build4` App 后在桌面 UI 勾选三款 CLI 并进真实 CLI 菜单确认技能列表 |
| **9** | 设置、语言与故障定位 | [deploy-settings-spec.html](../deploy-settings-spec.html) | Service `51cbd77`、App `4c75497` | [batch3回执](batch3_privacy_rotation_settings_evidence.md)（`@AppStorage("clientLanguage")`、`LocalDiagnostics` 同用户 `0700` socket 脱敏与关闭清理） | 安装 `build4` DMG 后在 macOS 桌面手动切换语言重启与托盘点击复看 |

---

## 三、方案 A 六项功能与 UI 接线缺口收口证据（Service `51cbd77` / App `4c75497`）

| # | 收口项 | 涉及源码 | 自动化与实测结果 |
|---|---|---|---|
| **A1 (P0)** | 会话纠偏 → 技能草稿差异预览与摘要重验 | `Sources/Skills/SkillCorrectionDraft.swift`、`Sources/Sessions/SessionBrowser.swift` | `tests/Features.swift` **PASS**：对话拆段、新建/更新草稿 LCS 差异预览、取消零写入、写前外部篡改 SHA-256 冲突拦断、刷新差异后原子写入 |
| **A2 (P1)** | 会话与技能版本历史 UI 接线 | `Sources/Sessions/SessionBrowser.swift`、`Sources/Backup/SyncPanel.swift` | `SyncRoundTrip --require-sync` **PASS**（`history` `[2, 1]` 实连验证）+ 零警告全量 `swiftc -typecheck` 通过；移除 `1...row.revision` 假选择器，改为按需拉取 `client.history(row.id)` 展示 `device` 与时间戳并支持历史版预览/取回 |
| **A3 (P1)** | 未配对行内引导并返回原选中项 | `Sources/Sessions/SessionBrowser.swift`、`Sources/Backup/SyncPanel.swift` | 新增 `InlineBackupPairingSheet`，未配对或 `401` 时行内提示并验证写入 `Vault`，完成后保留原选中会话 ID / 技能路径并续接备份或比较操作 |
| **A4 (P1)** | 技能三态展示与单行重试 | `Sources/Skills/SkillToolSelection.swift`、`Sources/Backup/SyncPanel.swift` | `tests/Features.swift` **PASS**：区分「库中存在 / 写入目标 / CLI 实际发现」、非受管占用拒绝覆盖、目录 `0500` 写入失败后同行仅重试失败工具成功 |
| **A5 (P1)** | 激活码/设备会话到期透出与每 CLI 轮换重试 | `TraceMason-Service/accounts/clients.py`、`web/clients.js`、`Sources/Device/GatewayDevice.swift` | `TraceMason-Service/scripts/test.sh` **57/57 PASS**、真实 Chrome `clients.html` 实测（`activate_until` → 激活后转为 `session_until` + Gen 1 到期，0 JS 报错）、`tests/Features.swift` 新旧 JSON 兼容解码 PASS、Mini 增补每工具轮换状态行与 `onlyToolID` 单工具重试 |
| **A6 (P1)** | 活动连接「待应用」徽标与「放弃草稿」 | `Sources/Configuration/ConfigurationStore.swift`、`Sources/Application/MainView.swift` | `tests/Features.swift` **PASS**（修改活动连接模型立即检出待应用草稿、检测不触碰磁盘、回退快照后清零）+ `MainView` 行内展示「待应用」徽标与「放弃草稿」按钮 |

> **收口全量验证汇总**：`TraceMason-Service/scripts/test.sh` **57/57 PASS**；`browser-check.mjs` **PASS**；`browser-privacy-check.mjs` **PASS**；`clients.html` 真实 Chrome 到期展示 **PASS**；`TraceMason-App/scripts/test.sh --require-sync` **5/5 组零跳过 PASS**（Rust 64/64、Smoke、Readiness、Features、实连 SyncRoundTrip）；`TraceMason-docs` `npm test` **14/14 PASS**；`release-version.py` 返回 `0.0.1`；`TraceMason-Client-Mini-0.0.1-build4-macOS-universal.dmg` 签名与 `hdiutil verify` **VALID**。
> **暂缓至 `v0.0.2`**：Server Web 与 Client Mini 按 8 页日常 UI 原型的整体导航/版面重排（结构视觉改版）。
