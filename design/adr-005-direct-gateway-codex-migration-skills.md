# ADR-005：默认直连服务端、Codex 一键托管零隔离与技能矩阵语义铁律

- **状态**：已采纳并永久强制执行（自 `v0.0.5-fix-1` 起）
- **关联宪章**：[soul-and-craft-charter.md](soul-and-craft-charter.md)
- **自动化门禁**：`audit_cross_stack_and_hygiene.py`（`ADR-005-INVARIANTS`）、`TraceMason-Service/tests/test_cloud_ops_contract.py`、`TraceMason-App/config-editor` Rust 单测、`TraceMason-App/tests/Features.swift` & `R3BoardAndCaptureTests.swift`

---

## 一、背景与历史退化根因

在 `v0.0.1`–`v0.0.5` 迭代中，以下 4 类设计债务反复造成用户困惑、配置割裂与易用度下降：

1. **默认本地桥接（`:18769/bridge/account/<id>`）反客为主**：为绕开少数远端自签 HTTPS 证书报错与 7 天换 Key，把所有本机/正规 HTTPS 用户强制绑进 `CLI → :18769 (Client Mini) → :8769 (Server) → 上游` 的双跳链路。退出桌面应用即导致三端 CLI 全线断网，且在 L1 主界面和托盘暴露大量 `:18769 / Bridge / 传输模式` 工程黑话。
2. **Codex 本地认证配置迁往服务端缺闭环且存在 Session 隔离与凭据残留风险**：
   - 客户端仅能把本地 Codex 导入为本地 Keychain 线路，无法一键托管至服务端；
   - 服务端只存单一 `api_key`，不支持加密托管 `extra_headers`（如 `[model_providers.OpenAI].http_headers` 中的 `x-openai-actor-authorization`），客户端切换时也不清理这类自定义认证头；
   - 仅临时读取磁盘当前 `model_provider`，一旦先切到官方订阅（清空 `model_provider`）再切回托管网关，就会退化写成 `"custom"`，导致原槽位（如 `"OpenAI"` 下 2,118 条历史会话）被 Codex 隔离无法 `resume`。
3. **项目技能矩阵左右语义打架**：左侧贴「项目自动生效」，右侧 3 列却显示未标明作用域的灰色关闭开关，诱使用户把项目专属技能误软链到全机全局目录，污染其他仓库。
4. **原生目录技能置灰锁死与 `adoptIntoLibrary` 断链 Bug**：原生目录（`.nativeSelf`）渲染为无解释的 `opacity(0.36)` 淡蓝禁用开关；且「收入统一库」只做复制未将原目录替换为指向统一库的软链，导致出现两条重复技能并触发 `.occupied` 永久置灰死锁。

---

## 二、四项永久架构红线（不可违背）

### 1. `INV-DIRECT-01`：默认直连服务端，L1 彻底去除桥接心智
- 新配对与标准升级（非自签证书固定场景）默认采用 **`direct_tls`（直连服务端）**，三端 CLI 直连 `<server>/proxy/<accountId>`（Codex 带 `/v1`）。
- 关闭或重启 `TraceMason Client Mini` 桌面应用时，三端 CLI 必须保持 100% 可用。
- L1 主界面、设备主卡、标题副文与菜单栏托盘**严禁暴露** `Bridge`、`:18769`、`/bridge/account/` 或“CLI 传输模式”单选组；自签 HTTPS 远端兼容中继仅允许收纳在 L3 折叠区（`TMTechnicalDetailsDisclosure`）按需开启。
- 受管线路展示名直接使用干净的服务端账号名，禁止拼接 `" (Bridge)"` 或 `" (Direct)"` 噪音后缀。

### 2. `INV-CODEX-SLOT-01`：Codex 一键托管零 Session 隔离与 `extra_headers` 加密托管
- 服务端 Provider 模型支持可选 AES-256-GCM 密文托管的 `extra_headers`（对外公开 DTO 仅返回 `extra_header_names` 与 `has_extra_headers`，永不明文回显值）与可选 `codex_provider_id` 槽位锁定字段。
- 上游转发层（`provider/auth.py`）必须剥离客户端同名透传头后统一注入服务端解密后的 `extra_headers`。
- 客户端与服务端提供端到端 `POST /device/providers/onboard` 一键托管流程（先验上游连通、拒绝静默覆盖已有账号、单事务加密落盘并仅授权本设备），成功后本地原地改写 `[model_providers.<codex_provider_id>]` 并剥离已托管的 `http_headers` 密钥。
- `Connection` 持久化 `codexProviderID`；无论经历「托管网关 → 官方订阅 → 托管网关」多少次切换，切回托管网关必须始终恢复原始 `model_provider` 槽位名（例如 `"OpenAI"`），确保历史会话 100% 零隔离。
- 官方 ChatGPT OAuth 登录（`~/.codex/auth.json` 含 `tokens`）严禁搬运 OAuth Token 至服务端。

### 3. `INV-SKILL-SCOPE-01`：技能矩阵清晰区分「项目内自动生效」与「全局软链提升」
- 矩阵工具列表头必须明确标示右侧动作语义为「全局启用（跨项目）」。
- 项目技能（`.agents/skills/` 等）在未全局软链时，在其自动生效的工具列不得显示容易误读为“未安装/已关闭”的普通灰色开关，必须清晰呈现 **`项目生效`** 状态；用户主动提升为全局软链前必须经过轻确认提示“将在所有项目中加载”。
- 已全局软链的项目技能可一键关闭恢复为仅项目内生效（仅删全局软链，绝不动项目源文件）。

### 4. `INV-SKILL-ADOPT-01`：原生技能状态可解释 + `adoptIntoLibrary` 原子软链替换
- 原生本体目录（`.nativeSelf`）与同名占坑（`.occupied`）禁止呈现无解释的淡色置灰开关；必须使用清晰可读的状态标签（`原生常驻` / `同名占用` / `内置`），并在点击原生状态时直达「一键收入统一库（转为受管软链）」引导。
- `SkillStateInspector.adoptIntoLibrary` 对原生工具全局目录技能执行原子复制至 `~/.tracemason/skills/<name>` 后，**必须原子地将原工具目录替换为指向统一库的受管符号链接**（先重命名为同级临时备份 → 创建软链 → 校验 `SKILL.md` 可读 → 清理备份；任一步失败立即还原原目录，保证零数据丢失），彻底消除重复条目与 `.occupied` 死锁。

---

## 三、严禁复发的反模式清单（Code Review 否决项）

- ❌ 将 `DeviceBinding.effectiveTransportMode` 或 `activate(...)` 缺省值改回 `.localBridge`；
- ❌ 在 L1 主界面、主窗标题或托盘重新展示 `:18769` / `Bridge` / `本地回环桥接`；
- ❌ 在服务端公开 API 或日志中回显 `extra_headers` 的明文值；
- ❌ 仅靠临时读取磁盘 `model_provider` 来决定 Codex 槽位名而不读取持久化的 `codexProviderID`；
- ❌ 将项目技能在矩阵中重新渲染成 3 个无说明的灰色 OFF 开关；
- ❌ `adoptIntoLibrary` 只做 `copyItem` 而不将原生工具全局目录原子替换为指向统一库的软链。
