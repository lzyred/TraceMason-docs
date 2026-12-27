# ADR-005：默认直连服务端、Codex 槽位锁定与跨端技能矩阵语义不变量

- **状态 (Status)**：`Accepted & Active`（永久架构不变量，现役由 `TraceMasonOne` 与 `TraceMason-Service` 强制执行）
- **关联宪章**：[soul-and-craft-charter.md](soul-and-craft-charter.md)
- **自动化门禁**：`audit_cross_stack_and_hygiene.py`（`ADR-005-ACTIVE`）、`audit_provider_and_cli_parity.mjs`

---

## 1. 现状与背景实证 (Context)

跨端 CLI 路由托管与统一技能库治理中存在 4 类极易破坏开发者日常体验的结构性风险：
1. **本地中继进程单点脆弱性**：若让 CLI 依赖本地桌面进程中继转发，一旦关闭编辑器或客户端即导致终端 `codex` / `claude` / `gemini` 全部断网。
2. **Codex `model_provider` 槽位漂移与自定义头泄露**：Codex 历史会话按 `model_provider` 槽位归属；若从托管网关切回官方订阅再切回网关时丢失原槽位名（如 `"OpenAI"`），会导致数千条历史会话被隔离无法 `codex resume`；同时本地 `http_headers` 自定义认证头若不迁移并清理会造成凭据残留。
3. **项目技能误提升污染全局**：未区分「项目目录内自动生效（`.agents/skills/`）」与「跨项目全局软链（`~/.claude/skills` / `~/.codex/skills` / `~/.gemini/config/skills`）」，极易诱使用户把项目专属技能挂到全机全局目录。
4. **原生目录技能收编断链风险**：将工具原生目录技能收入统一技能库时，若只复制不原子替换为符号链接或缺少崩溃恢复日志，会产生重复技能条目或中断丢文件。

---

## 2. 数据模型与幂等迁移 (Data Model & Schema Migration)

1. **服务端渠道模型（`TraceMason-Service/src/tracemason_service/adapters/db/models.py`）**：
   - `ProviderRow` 持久化 `config_json`（含锁定字段 `codex_provider_id` 与公开头名列表 `extra_header_names`）、`secret_blob`（`master.key` AES-256-GCM 封装的上游 API Key）与 `extra_headers_blob`（AES-256-GCM 封装的自定义请求头字典，永不明文回显）。
2. **客户端本地状态与收编日志（`TraceMasonOne/extension/src/services/`）**：
   - `routeService.ts` 与 `tomlSurgical.ts` 在本地保存线路元数据中持久化 `codexProviderId` 并在切换前保存原子恢复快照。
   - `skillService.ts` 在 `globalStorageUri` 下维护 `skill-adopt-journal.json` 崩溃恢复日志，确保原生技能目录向统一库 `library/skills/<name>` 迁移与软链替换具备幂等自愈能力。

---

## 3. 接口与跨栈协议契约 (API & Protocol Contract)

1. **直连网关数据面**：CLI 工具直接请求 `https://<server>/proxy/<provider_id>`（Codex 使用 `/v1` 后缀），携带设备级 `tmk_` 网关密钥；服务端 `TraceMason-Service/src/tracemason_service/adapters/upstream/httpx_proxy.py` 剥离客户端同名头后注入解密后的上游凭据与 `extra_headers`。
2. **Codex 一键迁云托管接口**：`POST /device/providers/onboard`（定义于 `TraceMason-Service/contracts/device-routes.json` 并同步至 `TraceMasonOne/extension/src/protocol/deviceRoutes.ts`）支持客户端先探活上游、单事务加密托管 API Key + `extra_headers` + `codex_provider_id` 并自动将该渠道授权给当前配对设备。
3. **技能作用域 RPC 契约**：`TraceMasonOne/extension/src/protocol/dto.ts` 与 `rpcSkillHandlers.ts` 显式区分 `scope: "project" | "global" | "builtin"`，项目技能提升为全局软链时强制走显式二次确认参数。

---

## 4. 安全与威胁模型 (Security & Threat Model)

| 威胁向量 | 现役代码防御机制 | 预期结果 |
| :--- | :--- | :--- |
| **`extra_headers` 明文回显泄露** | `domains/providers/service.py` 仅输出 `has_extra_headers: bool` 与 `extra_header_names: list[str]`，密文仅在 `httpx_proxy.py` 出站瞬间内存解封 | 控制面 API 与日志 `0` 处回显头值 |
| **ChatGPT OAuth 令牌被误上传托管** | `TraceMasonOne/extension/src/services/routeService.ts` 检测 `~/.codex/auth.json` OAuth 登录态时禁止将订阅 OAuth Token 迁往服务端 | 仅静态 API Key 线路允许迁云托管 |
| **收编技能中途崩溃导致文件丢失** | `skillService.ts` 先写 `skill-adopt-journal.json` 与同级备份目录，验证 `SKILL.md` 软链可读后再清理备份；异常启动自动按日志回滚恢复 | 任意步骤中断 `0` 文件丢失 |
| **未受信任工作区软链劫持** | `host/hostContext.ts` 在所有配置与技能软链修改前强制执行 `assertSafeWrite()` | 未受信任工作区拒绝一切写盘操作 |

---

## 5. 模块拆分与代码卫生 (Module Decomposition <= 600 LOC)

- `TraceMason-Service/src/tracemason_service/domains/providers/service.py`：渠道 CRUD、`codex_provider_id` 锁定与 `extra_headers_blob` 加密封装（`<= 600` LOC）。
- `TraceMason-Service/src/tracemason_service/adapters/upstream/httpx_proxy.py`：同名请求头剥离、服务端凭据注入与流式代理（`<= 600` LOC）。
- `TraceMasonOne/extension/src/core/tomlSurgical.ts`：保留注释的 `~/.codex/config.toml` 外科级区块读写与 `http_headers` 清理（`<= 600` LOC）。
- `TraceMasonOne/extension/src/services/routeService.ts`：三端 CLI 直连线路切换、槽位恢复与失效账号检测（`<= 600` LOC）。
- `TraceMasonOne/extension/src/services/skillDiscovery.ts` & `skillService.ts`：跨端技能实路径去重、作用域判定与日志化原子收编（均 `<= 600` LOC）。

---

## 6. 升级兼容与回滚矩阵 (Compatibility & Rollback)

| 场景 | 兼容与回滚保证 |
| :--- | :--- |
| **关闭 VS Code / 卸载插件后终端 CLI 可用性** | 因采用直连服务端 URL 写入 CLI 原生配置文件，关闭 VS Code 后终端 `codex` / `claude` / `gemini` 保持 `100%` 正常通信 |
| **托管网关 ↔ 官方订阅往返切换** | 持久化的 `codexProviderId` 确保切回托管线路时原样恢复 `[model_providers.<slot>]`，历史会话 `100%` 可 `resume` |
| **技能软链回退** | `skillService.ts` 支持一键解除全局软链或将受管软链还原为独立原生目录，绝不破坏项目内 `.agents/skills/` 源文件 |

---

## 7. 永久架构不变量 (Permanent Invariants)

1. **`INV-DIRECT-01`（纯直连零本地中继）**：CLI 托管线路必须直连服务端 HTTPS `/proxy/<provider_id>`，严禁引入任何本地常驻端口转发进程或在界面暴露中继模式开关。
2. **`INV-CODEX-SLOT-01`（Codex 槽位锁定与请求头加密托管）**：必须持久化 `codex_provider_id` 保证往返切换零会话隔离，并由服务端 AES-256-GCM 托管 `extra_headers`、本地切换时剥离明文头。
3. **`INV-SKILL-SCOPE-01`（项目生效 vs 全局软链严格分离）**：项目技能默认仅标注项目内生效，提升为跨项目全局软链必须经用户显式二次确认，且关闭全局软链绝不删除项目源文件。
4. **`INV-SKILL-ADOPT-01`（原生技能日志化原子软链收编）**：收编原生目录技能必须经崩溃恢复日志保护，原子完成「复制入统一库 → 原路径替换为受管软链 → 校验可读 → 清理备份」。

---

## 8. 严禁反模式清单 (Anti-Pattern Reject List)

- 严禁引入任何依赖 IDE 或守护进程存活的本地 HTTP 代理端口。
- 严禁在服务端任何公开 DTO、探针响应或日志中输出 `extra_headers` 明文值。
- 严禁仅靠临时读取当前磁盘 `config.toml` 猜测 Codex 槽位名而丢弃持久化的 `codexProviderId`。
- 严禁 `adoptNativeSkill` 只复制目录而不将原目录原子替换为受管符号链接。
