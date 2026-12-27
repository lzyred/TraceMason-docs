# ADR-011：`TraceMasonOne` 严格 TypeScript 5.8 五层架构、零双侧栏原生入口、三端同构流式采集与 MCP `2025-03-26`

- **状态 (Status)**：`Accepted & Active`（`TraceMasonOne v0.0.8` · VS Code Marketplace `TraceMason.tracemason-one@0.0.8` 现役架构）
- **关联宪章与前置 ADR**：[soul-and-craft-charter.md](soul-and-craft-charter.md) · [ADR-005](adr-005-direct-gateway-codex-migration-skills.md) · [ADR-007](adr-007-portable-server-backup-and-mcp-takeover.md) · [ADR-010](adr-010-sync-space-mn-bindings-and-migration.md)
- **自动化门禁**：`TraceMasonOne/scripts/audit_vscode_extension.mjs --root TraceMasonOne --strict`（`13/13` PASS）、`npm test`、`audit_transcript_adapter_parity.mjs`、`probe_vscode_runtime_and_perf.mjs`

---

## 1. 现状与背景实证 (Context)

作为 TraceMason 唯一主力桌面客户端，`TraceMasonOne` 必须直接对标 **Anthropic Claude Code** 与 **OpenAI Codex** 官方 VS Code 插件的原生工程水准，同时严守跨平台单包分发（Universal VSIX 零原生二进制）与大日志零卡顿底线：
1. **严格类型与模块卫生**：全仓采用 TypeScript 5.8（`strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`）+ Biome + Vitest + esbuild/Vite 6，全部 **78 个手写源码模块（`.ts` / `.tsx` / `.css`）严格 `<= 600` LOC**，`0` 遗留散装 `.js`，`0` 显式 `: any`。
2. **零双侧栏原生入口协同**：既要在有编辑器标签页时提供与 Claude Code / Codex 并排的右上角 `editor/title` 品牌图标，又要在空窗口（无打开文件）时让用户点击左侧 Activity Bar 图标即可一键直达工作台并自动收起空侧栏容器，彻底消除双侧栏挤压重叠。
3. **600MB+ 大日志主线程零阻塞（反 `UNRESPONSIVE`）**：Extension Host 主线程在 `state.ready` 首屏与后台增量推送中绝不同步扫描大 JSONL 会话文件，由后台 `scanWorker.ts` 线程配合 SQLite 纳秒级 `mtimeNs/size` 持久化目录缓存完成毫秒级冷启。
4. **三端（Codex / Claude Code / Antigravity）同构轨迹提取与内置通用质量技能**：精准对齐三端工具调用、目标文件路径、流式半行游标回退与因果验证后的错误修法归因，并内置 `principal-output-gate` 通用种子技能支持跨机云端优先同步。

---

## 2. 数据模型与幂等迁移 (Data Model & Schema Migration)

本地索引库 `globalStorageUri/catalog.sqlite3`（使用 Node 内置 `node:sqlite`、WAL 模式与 `0600` 权限，零第三方 C++ 原生二进制依赖）在 `extension/src/core/catalogSchema.ts` 中幂等维护 `SCHEMA_VERSION = 4`：
1. **基础索引与同步表**：`projects`、`events`、`events_fts`（FTS5 全文索引）、`watermarks`、`file_cursors`、`handoffs`、`correction_drafts`、`sync_receipts`、`outbox`、`kv_meta`（含 `sessionCatalogCache.v1` 与 `seedSkills.hydrated.v1`）。
2. **结构化工具调用与归一化报错指纹表（`tool_calls`）**：
   - 记录 `project_id, tool, thread_id, tool_name, target_paths_json, status, exit_code, error_signature, error_excerpt, resolution_excerpt, ts_ms`。
   - `extension/src/core/traceExtractor.ts` 剥离双层转义引号提取精确路径，并在 `attachResolutionsToErrors` 中仅当后续存在真实成功工具调用（`hasLaterSuccess`）且时间戳严格晚于报错（`r.tsMs > minReplyTs`）时才绑定 `resolution_excerpt`，杜绝未解决重试导致的假修法归因。
3. **$T_1$ 待审记忆提议表（`memory_proposals`）**：
   - 承接 MCP `tm_propose_memory` 写入的 `pending` 候选经验，必须经用户在工作台「记忆审核」页显式确认后方可落盘规则文件，杜绝 Agent 静默自写规则投毒。

---

## 3. 接口与跨栈协议契约 (API & Protocol Contract)

1. **4 类零双侧栏原生 VS Code 入口（`extension/package.json` & `extension/src/host/`）**：
   - 右上角编辑器标题栏图标：`menus["editor/title"]`（`group: "navigation"` → `tracemasonOne.openWorkbench`，配深浅色高对比 `icon-dark.svg` / `icon-light.svg`）。
   - 左侧一键自动收起启动器：`viewsContainers.activitybar` → `tracemasonOne.launcher`（激活即打开全宽工作台并调用 `workbench.action.closeSidebar` 自动收起侧栏）。
   - 全局快捷键：`Cmd+Alt+M`（Windows/Linux `Ctrl+Alt+M`）。
   - 底部状态栏 + 原生命令流：`statusBar.ts`（点击直达工作台 + 悬停内联快捷指令）、`quickPick.ts`（极速切线路/查空间/建交接）与 `diffProvider.ts`（原生 `vscode.diff`）。
2. **Host ↔ Webview 双向强类型 `requestId` RPC 与按域增量推送（`extension/src/protocol/rpc.ts`）**：
   - 请求/响应严格通过 `requestId` 关联 `Promise`；后台扫描与同步仅按 `tools | sessions | skills | memory | sync` 推送局部 `DomainEvent` 切片（`host/snapshotSlices.ts`），保持表单焦点、中文输入法合成态与滚动条零抖动。
   - `host/workbenchPanel.ts` 严格在赋值 `panel.webview.html` 之前注册 `onDidReceiveMessage`；Webview 在 `!state.ready` 期间展示静谧骨架屏并提供 `initError` + `retryInit` 显式重试，绝不闪现虚假“未配对/未配置”空态。
3. **三端同构流式采集器（`SCANNER_VERSION = 6`）**：
   - `core/codexAdapter.ts`、`core/claudeAdapter.ts`（双遍预扫延迟 `cwd` 防止早期轮次误绑 `~/.claude/projects`）、`core/agyGeminiAdapter.ts`（配对 `PLANNER_RESPONSE.tool_calls` ↔ `GENERIC` 结果、`safeRealpath` 工作区解析、首尾签名 `computeFileHeadTailSig` 以及流式未写完尾行 `lastLineBytes` 游标回退）。
4. **服务端零漂移契约与 MCP `2025-03-26` 五工具引擎**：
   - `scripts/sync-server-contracts.mjs --check` 强校验 `extension/src/protocol/deviceRoutes.ts` 与 `TraceMason-Service/contracts/device-routes.json` 零漂移。
   - `extension/src/workers/mcpStdio.ts` 暴露严格按工作区隔离的 **5 个高内聚工具**：`tm_recall`（支持 `error_sig`）、`tm_inspect`、`tm_recent_activity`、`tm_propose_memory`（仅写 $T_1$ 待审区）与 `tm_handoff`（只读工具均标注 `annotations.readOnlyHint: true`）。

---

## 4. 安全与威胁模型 (Security & Threat Model)

| 威胁向量 | 现役代码防御机制 | 预期结果 |
| :--- | :--- | :--- |
| **Webview XSS / 样式注入** | 严格 `nonce` CSP、`100% --vscode-*` 语义变量、`0` `dangerouslySetInnerHTML`、`0` 内联 `style={{...}}`、`0` `!important` | 恶意会话标题或记忆内容全部纯文本安全转义 |
| **未受信任或远程窗口越权写盘** | `host/hostContext.ts:assertSafeWrite()` 覆盖全部 20+ 个写操作 RPC（改配置、建软链、接管 MCP、上传同步、采纳规则） | 未受信任工作区写操作 `100%` Fail-Closed 拒绝 |
| **MCP 跨仓库串味与路径穿越** | `workers/mcpStdio.ts` 强制规范化 `workspace` 实路径并在 SQL 层绑定 `WHERE project_id = ?`；`tm_propose_memory` 过滤非法路径 | 跨仓库查询 `0` 泄露 |
| **凭据明文落盘** | 网关密钥、同步令牌、E2EE 口令与自定义线路密钥仅存 `vscode.SecretStorage`（`host/secretStore.ts`）；入库摘要统一经 `prescan.ts` 脱敏 | SQLite 与诊断包 `0` 明文密钥 |

---

## 5. 模块拆分与代码卫生 (Module Decomposition <= 600 LOC)

现役 `TraceMasonOne` 共 **78 个手写源码文件**（最高 `596` LOC，全部严格 `<= 600` LOC），打包输出白名单 Universal VSIX（`307,867` 字节 / `19` 个 `extension/` 纯净载荷文件 / `0` 原生二进制）：
- `extension/src/protocol/`（4 文件）：`deviceRoutes.ts`、`dto.ts`、`rpc.ts`、`toolCompat.ts`。
- `extension/src/core/`（17 文件）：`agyGeminiAdapter.ts`、`claudeAdapter.ts`、`codexAdapter.ts`、`traceExtractor.ts`、`transcriptReader.ts`、`catalogSchema.ts`、`catalogStore.ts`、`catalogEventRepo.ts`、`catalogHandoffRepo.ts`、`catalogMemory.ts`、`catalogPaths.ts`、`tme1Crypto.ts`、`prescan.ts`、`tomlSurgical.ts`、`mcpTakeover.ts`、`providerProbe.ts`、`fsUtils.ts`。
- `extension/src/services/`（14 文件）：`assetCandidates.ts`、`backupService.ts`、`mcpProfileCollector.ts`、`proposalService.ts`、`routeService.ts`、`seedSkillService.ts`、`sessionCatalogCache.ts`、`skillDiscovery.ts`、`skillService.ts`、`syncAssetService.ts`、`syncDeviceService.ts`、`syncHttpClient.ts`、`toolInspectService.ts`、`testFacade.ts`。
- `extension/src/host/`（15 文件）：`extension.ts`、`hostContext.ts`、`workbenchPanel.ts`、`statusBar.ts`、`quickPick.ts`、`diffProvider.ts`、`secretStore.ts`、`backgroundRunner.ts`、`snapshotBuilder.ts`、`snapshotSlices.ts`、`rpcToolHandlers.ts`、`rpcSkillHandlers.ts`、`rpcSessionHandlers.ts`、`rpcMemoryHandlers.ts`、`rpcDeviceHandlers.ts`。
- `extension/src/workers/`（2 文件）：`scanWorker.ts`、`mcpStdio.ts`。
- `extension/webview-src/src/`（26 文件）：`main.tsx`、`App.tsx`、`lib/{rpcClient,store}.ts`、`i18n/{index,zh,en}.ts`、`components/{NavIcons,WorkbenchSidebar,UiPrimitives,RouteEditorModal,PreScanAndRevertModals,WorkbenchModals}.tsx`、`features/{OnboardingView,ToolsView,SkillsView,SessionsView,MemoryReviewView,HandoffsPanel,UsagePanel,SyncVaultView,SettingsView}.tsx`、`styles/{tokens,layouts,components}.css`。

---

## 6. 升级兼容与回滚矩阵 (Compatibility & Rollback)

| 场景 | 兼容与回滚保证 |
| :--- | :--- |
| **旧版插件平滑升级至 `v0.0.8`** | 完整保留 `SecretStorage` 既有配对身份与 E2EE 口令；`catalog.sqlite3` 自动幂等升级 Schema v4 并因 `SCANNER_VERSION = 6` 自动无损补齐三端工具调用轨迹；首次激活自动播种 `principal-output-gate` |
| **已配置 `mcpStdio.js` 的存量 CLI** | 启动时同步生成 `mcpStdio.js` 兼容转发垫片指向 `mcpStdio.cjs`，终端运行中的 CLI 零中断升级至 MCP `2025-03-26` |

---

## 7. 永久架构不变量 (Permanent Invariants)

1. **`INV-VSCODE-01`（严格 TS 5.8 五层净架构与 `<= 600` LOC）**：全仓 `0` 松散遗留 `.js`、`0` `: any` / `@ts-ignore`，纯领域层（`protocol/`、`core/`、`workers/`）`0` `vscode` 导入，单文件硬上限 `<= 600` LOC。
2. **`INV-VSCODE-02`（4 类零双侧栏原生入口协同）**：永久保持 `editor/title` 右上角图标 + 自动收起的 `tracemasonOne.launcher` + `Cmd+Alt+M` + `StatusBar`/`QuickPick`/`vscode.diff`，严禁引入假 Webview 侧栏或常驻双侧栏。
3. **`INV-VSCODE-03`（双向 `requestId` RPC、首屏骨架反假空态与 Worker 纳秒缓存）**：`state.ready` 严禁在主线程同步扫大文件，监听注册必须早于 `webview.html` 赋值，后台增量事件不得打断表单焦点与输入法。
4. **`INV-VSCODE-04`（三端同构轨迹精度与因果修法归因）**：Codex / Claude / Antigravity 适配器必须提取真实工具名与去引号路径、在流式半行处回退游标，且仅在后续存在已验证成功调用时绑定 `resolution_excerpt`。
5. **`INV-VSCODE-05`（白名单轻量 Universal VSIX 与 5 工具安全 MCP）**：VSIX 体积 `<= 500 KB` 且 `0` 原生二进制；MCP 严格保持 `2025-03-26` 5 工具与工作区实路径隔离。

---

## 8. 严禁反模式清单 (Anti-Pattern Reject List)

- 严禁在 Extension Host 主线程同步读取或全量扫描多兆 JSONL 会话日志。
- 严禁恢复 `nav.js` 假侧栏或在打开全宽工作台后残留展开状态的侧栏造成双侧栏重叠。
- 严禁使用 `window.__TM_*` 全局变量、`root.textContent = ''` 全页重绘、`dangerouslySetInnerHTML`、内联 `style={{...}}` 或 `!important`。
- 严禁将未编译 `.ts` 源码、测试文件或任何原生 `.node`/`.dylib`/`.exe` 二进制打入 VSIX。
