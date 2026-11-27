# 第 4 批验收回执与 0.0.1 全量交付复核总表

- **复核日期**：2026-11-28
- **最终三仓基线（分支 `v0.0.1`）**：
  - `TraceMason-Service`：`fbd332d`（累计包含第 1 批 `524ce9c`、第 2 批 `97a3b4f`、第 4 批 `4defdfa`、方案 A 到期字段 `51cbd77`、4 一级菜单与独立设置页对齐 `fbd332d`）
  - `TraceMason-App`：`797c0db`（累计包含第 2 批 `6b4211a`、第 3 批 `6215db0`、第 4 批 `a0c4318`、方案 A 六项功能/UI 接线 `4c75497`、4 一级导航对齐 `797c0db`）
  - `TraceMason-docs`：包含 6 份全部补齐的设计规范、4 份开发验收回执与本机独立验收报告 [build4-local-review.html](build4-local-review.html)
- **最终通用安装包构建产物**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.1-build5-macOS-universal.dmg`（9.3 MB，macOS Universal `x86_64` + `arm64`）
  - SHA-256：`8e3802b0fa073d5177cc2082d25f5f5737cfeb4dc0f8a19bded3f7e5f222dcf0`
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

> **收口全量验证汇总**：`TraceMason-Service/scripts/test.sh` **57/57 PASS**；`browser-check.mjs`（4 一级菜单跨页实操）**PASS**；`browser-privacy-check.mjs`（4 一级菜单与模型网关 3 子页跨页实操）**PASS**；`TraceMason-App/scripts/test.sh` **Rust 64/64 + Smoke + Readiness + Features 全过**（`--require-sync` 5/5 组零跳过实连已验）；全量 `swiftc -typecheck` **0 错 0 警告**；`TraceMason-docs` `npm test` **14/14 PASS**；`release-version.py` 返回 `0.0.1`；`TraceMason-Client-Mini-0.0.1-build5-macOS-universal.dmg` 签名与 `hdiutil verify` **VALID**。

---

## 四、八页一级入口逐页对照表（原型 vs `v0.0.1` 实际实现，已全部在本版对齐）

不再将八页导航对齐延期至 `v0.0.2`，本版（Service `fbd332d` / App `797c0db`）已逐页完成 4+4 一级入口对齐，并同步重构浏览器回归用例为按对应菜单点击完成操作：

| # | 端侧 | 原型一级入口 | 实际入口与源码实现 | 子页面 / 内部切换 | 回归用例核验方式 |
|---|---|---|---|---|---|
| **1** | Server | **Provider 接入** | `/`（`web/index.html`、`web/app.js`） | 账号列表、添加/编辑、目录发现、非默认模型测试 | `browser-check.mjs`：验证 4 个一级入口文案与链接，完成 3 家 Provider CRUD、非默认模型测试与删除持久化 |
| **2** | Server | **模型网关** | `/privacy.html`（`web/privacy.html`、`web/privacy.js`） | 展开 3 子菜单：`防护工作台`（`#workspace`）、`外发记录`（`#records`）、`防护边界`（`#policy`），面包屑 `模型网关 / <子页>` | `browser-privacy-check.mjs`：验证 4 个一级入口 + 3 子菜单，执行完整工作台/策略/拦截恢复流程并经侧栏往返 `/settings.html` |
| **3** | Server | **客户端管理** | `/clients.html`（`web/clients.html`、`web/clients.js`） | 设备列表、同名稳定 ID、激活码/会话/网关 Key 到期展示、授权与撤销 | `browser-check.mjs`：从侧栏点击「客户端管理」创建 `Browser Mini`、签发激活码并核验「激活码有效至」卡片 |
| **4** | Server | **设置** | `/settings.html`（`web/settings.html`、`web/settings.js`，新增） | `服务与入口信息`（`/api/server-info` 只读展示 + 复制设备入口 + 三类凭据边界表） / `备份服务配对`（`device_sync.py pair` 说明与复制） | `browser-check.mjs` & `browser-privacy-check.mjs`：从侧栏点击「设置」核验 `#settings-device-url` 渲染、切换「备份服务配对」验证命令模板，再点回主菜单；`test_service.py` 校验 200 与 `?v={{VERSION}}` |
| **5** | Client Mini | **开发工具** | `MainView.swift`（`Page.tools`） | 顶部 `Codex` / `Claude Code` / `Gemini CLI` 分段切换，当前配置、线路切换、活动连接「待应用/放弃草稿」、CLI 验证 | `Smoke` + `Readiness` + `Features` + 全量 `swiftc` 通用构建（`build5`） |
| **6** | Client Mini | **会话** | `MainView.swift`（`Page.sessions` → `SessionBrowser.swift`） | 全部/本机/服务器筛选、正文搜索、版本历史展开预览/取回、未配对行内引导、会话纠偏→技能草稿差异预览 | `Features`（纠偏草稿/冲突保护）+ `SyncRoundTrip --require-sync`（版本与历史 `[2,1]`） |
| **7** | Client Mini | **技能** | `MainView.swift`（`Page.skills` → `SyncPanel.swift` + `SkillToolSelection.swift`） | 已安装/服务器切换、库中存在/写入目标/CLI 发现三态、权限失败同行重试、真实历史列表接线、未配对行内引导 | `Features`（三态/占用保护/单行重试）+ `SyncRoundTrip --require-sync`（分块与原子替换） |
| **8** | Client Mini | **设置** | `MainView.swift`（`Page.settings`） | 分段切换：`设备与服务器`（网关设备身份/分层到期/每工具轮换重试 + 独立备份服务器）、`常规与目录`（语言/托盘/CLI 目录）、`调试与诊断`（原侧栏独立 `Debug` 并入） | `Features`（设备到期解码）+ 全量 `swiftc` 通用构建（`build5`）；桌面实机交互待人工走查 |

---

## 五、商用上游生成 vs 设备临时 Key 经 CLI 托管调用（严格区分证据）

| 验证维度 | 链路路径 | 证据来源 | 当前实测结果 | 未覆盖边界 |
|---|---|---|---|---|
| **A · 商用 Provider 账号生成测试** | Server 管理页 → `/api/providers/{id}/models` + `/api/providers/test` → **真实商用上游** | 独立本机验收报告 [build4-local-review.html](build4-local-review.html)（本机容器沿用原有 3 个商用账号与密钥卷） | **3/3 PASS**：<br>• OpenAI：目录 8 个，实测 `gpt-5.6-sol`，`HTTP 200`，2180 ms，`rid: 81221df4cf204292a82a55437004bf4b`<br>• Gemini：目录 15 个，实测 `gemini-3.5-flash-lite`，`HTTP 200`，22782 ms，`rid: c3380e57f082486b94ad5fdbe6ba3184`<br>• Claude：目录 17 个，实测 `claude-fable-5`，`HTTP 200`，1746 ms，`rid: 16e7c8bfa05d4928996d3f6c77e85335` | 仅证明 Server 管理台与商用上游直通正常，**不代表**设备临时 Key + CLI 托管转发已通过商用实测 |
| **B1 · 设备临时 Key 经真实 CLI 托管调用（受控上游）** | 真实 CLI 二进制 → `18769/proxy/{id}`（`tmk_` 临时网关 Key）→ 隐私审计 → **本地受控上游** | 开发第 2 批实测回执 [batch2_deploy_device_cli_evidence.md](batch2_deploy_device_cli_evidence.md) | **2/3 CLI PASS（受控上游）**：<br>• `codex-cli 0.171.0`：`exit 0`，命中 `/up-openai/v1/responses`，返回 `OK_FROM_MANAGED_GATEWAY`，审计 `redacted`/`completed`<br>• `gemini 0.71.1`：`exit 0`，命中 `/up-gemini/v1beta/models/gemini-live-m:streamGenerateContent?alt=sse`，返回 `OK_FROM_MANAGED_GEMINI_GATEWAY`，审计 `release`/`completed`<br>• `claude`：本机 PATH 未安装，仅验证配置接管/回滚/就绪检查 | 受控本地上游，非商用上游；缺少真实 `claude` 二进制 |
| **B2 · 设备临时 Key 经真实 CLI 托管调用（商用上游）** | 安装版 Mini 激活设备 → 真实 CLI 携 `tmk_` Key → `8769/proxy/{id}` → 隐私审计 → **真实商用上游** | 独立本机验收报告 [build4-local-review.html](build4-local-review.html) | **待独立复核（尚未宣称通过）** | 需独立验收在已部署容器与安装版 `build5` Mini 上完成：设备激活 + 真实 CLI 商用托管实发、空闲轮换、安装版语言与托盘、Terminal 会话续聊、技能 CLI 发现；`claude` 需在已装环境补测 |
