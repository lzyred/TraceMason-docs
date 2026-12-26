# ADR-011：`TraceMasonOne` 2026 原生 TypeScript 分层架构、双向强类型 RPC、原生 TreeView/QuickPick 与 MCP `2025-03-26` 升级

- **状态**：`ACCEPTED (Unified into v0.0.11 / TraceMasonOne v0.0.6)`
- **目标版本**：`v0.0.11`（`TraceMasonOne v0.0.6` · 与 `ADR-009/010` 统一收口底座三部曲）
- **关联产品设计**：[v0.0.11 `TraceMasonOne v0.0.6` 原生 VS Code 架构重塑设计规范](v0.0.11-tracemason-one-native-redesign.md)
- **关联验收标准**：[v0.0.11 TraceMasonOne 预锁验收标准与对抗安全矩阵](../acceptance/v0.0.11-tracemason-one-acceptance-criteria.md)
- **自动化门禁**：`audit_vscode_extension.mjs --strict`（12/12）+ `audit_cross_stack_and_hygiene.py`（新增 `V010-VSCODE-NATIVE-01`）+ `pre-commit-guard.sh`

---

## 一、现状缺陷与代码实证

对 `TraceMasonOne v0.0.6`（`2867fa0`）逐行审计与 `audit_vscode_extension.mjs --strict` 实跑结果（**`0 PASS / 12 FAIL`**）证实了 6 类结构性缺陷：

1. **无类型巨石文件堆积**：全仓共 `15,541` 行纯 CommonJS / 原始 DOM JS，`12` 个文件超过 `600` 行、`7` 个核心文件达 `800–1,024` 行：`extension/src/core/catalogStore.js`（1,024L）、`extension/media/workbench-i18n.js`（1,016L）、`extension/src/core/adapters.js`（1,007L）、`extension/src/core/assetCollector.js`（1,001L）、`extension/src/core/serverSync.js`（976L）、`extension/src/controller.js`（976L）、`extension/src/messageRouter.js`（971L）、`extension/src/core/configOps.js`（801L）。
2. **假原生 Webview 侧边栏**：`extension/src/extension.js:36` 与 `extension/package.json:53` 注册 `webview` 类型的 `tracemasonOne.navView`，通过 `extension/media/nav.js`（232L）常驻一个 Chromium 渲染进程仅绘制 5 个静态按钮，无 `TreeDataProvider`、无 `QuickPick`。
3. **8 个全局脚本 + 全页毁灭重绘**：`extension/src/panelHtml.js:35-69` 按顺序插入 8 个 `<script>` 标签并向 `window.__TM_*` 挂载全局对象（15 处）；`extension/media/workbench.js:68-100` 与 `extension/media/nav.js:116` 每次交互与后台广播均执行 `root.textContent = ''` + 手写 `el()` 全量重建 DOM，`extension/src/controller.js:840-845` 的 `broadcastAllState()` 每次都重扫并广播整包 JSON，导致输入法中断与滚动抖动。
4. **1,500 行无类型「射后不理」RPC**：`extension/src/messageRouter.js`（971L）+ `extension/src/routerParity.js`（529L）使用巨型 `switch (msg.type)`，前端 `postAction()` 无 `requestId` / `Promise` 关联，按钮无独立 pending/error 状态。
5. **契约与版本多处硬编码漂移**：`extension/src/core/serverSync.js` 手写全部 `/device/*` 与 `/sync/*` 路由，未对接 `TraceMason-Service/contracts/device-routes.json`；硬编码旧版本号在 `extension/src/core/mcpStdio.js:158`（`0.0.4`）、`extension/media/workbench.js:46`（`0.0.5`）等 7 处漂移。
6. **无现代构建管线与 MCP 协议滞后**：`packaging/build-universal-vsix.mjs` 直接将 42 个未压缩 `.js` 源码文件打入 VSIX；`extension/src/core/mcpStdio.js:156` 停留在 `2024-11-05` 协议、仅 3 工具、无 `readOnlyHint`，且 `extension/src/core/catalogSchema.js` 缺少 `tool_calls` / `error_signature` / `memory_proposals` 结构化表。

---

## 二、数据模型与幂等迁移（SQLite Schema v3 → v4）

在保留 `catalog.sqlite3` 既有全部 9 张表（`projects`、`events`、`events_fts`、`watermarks`、`file_cursors`、`handoffs`、`correction_drafts`、`sync_receipts`、`outbox`、`kv_meta`）100% 兼容的前提下，在 `extension/src/core/catalogSchema.ts` 中幂等升级至 `SCHEMA_VERSION = 4`（WAL 模式 + `0600` 权限）：

```sql
-- 1. 结构化工具调用与归一化报错指纹表（支持跨端同类报错召回）
CREATE TABLE IF NOT EXISTS tool_calls (
  call_key TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  tool TEXT NOT NULL,
  thread_id TEXT NOT NULL,
  tool_name TEXT NOT NULL,
  target_paths_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'ok',          -- ok | error | blocked
  exit_code INTEGER,
  error_signature TEXT NOT NULL DEFAULT '',   -- 去路径/时间戳/行号归一化指纹
  error_excerpt TEXT NOT NULL DEFAULT '',     -- 已脱敏错误摘要 (<= 400 chars)
  resolution_excerpt TEXT NOT NULL DEFAULT '',-- 同线程后续修复动作摘要
  ts_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tool_calls_proj_err ON tool_calls(project_id, error_signature, ts_ms DESC);
CREATE INDEX IF NOT EXISTS idx_tool_calls_proj_ts ON tool_calls(project_id, ts_ms DESC);

-- 2. T1 待审记忆提议表（Agent 通过 tm_propose_memory 写入，严禁直接写 T2/规则文件）
CREATE TABLE IF NOT EXISTS memory_proposals (
  proposal_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'workspace',    -- workspace | global
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  files_json TEXT NOT NULL DEFAULT '[]',
  source_client TEXT NOT NULL DEFAULT 'cli',
  evidence_trace_id TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',     -- pending | accepted | dismissed
  applied_target_path TEXT NOT NULL DEFAULT '',
  created_ms INTEGER NOT NULL,
  updated_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_mem_prop_proj_status ON memory_proposals(project_id, status, updated_ms DESC);
```

- **幂等性**：使用 `CREATE TABLE IF NOT EXISTS` 与 `PRAGMA user_version = 4`，重复启动零开销；升级失败整事务回滚，既有 `v3` 表数据零损。
- **隐私脱敏**：`error_excerpt` 与 `resolution_excerpt` 入库前必经 `scrubInlineSecrets()` 剥离 Token/Key/路径隐私。

---

## 三、接口契约与跨端协议

### 3.1 Host ↔ Webview 双向强类型 RPC（`extension/src/protocol/rpc.ts`）

彻底取代 `switch (msg.type)` 与全量 `broadcastAllState()`：

```ts
export interface RpcRequest<M extends RpcMethod = RpcMethod> {
  kind: 'request';
  requestId: string;
  method: M;
  params: RpcMethodMap[M]['params'];
}

export interface RpcResponse<M extends RpcMethod = RpcMethod> {
  kind: 'response';
  requestId: string;
  ok: true;
  data: RpcMethodMap[M]['result'];
} | {
  kind: 'response';
  requestId: string;
  ok: false;
  error: { code: string; message: string; requestId?: string };
}

export type DomainEvent =
  | { kind: 'event'; topic: 'tools'; payload: ToolsDomainState }
  | { kind: 'event'; topic: 'sessions'; payload: SessionsSummaryPatch }
  | { kind: 'event'; topic: 'skills'; payload: SkillsDomainState }
  | { kind: 'event'; topic: 'memory'; payload: MemoryDomainState }
  | { kind: 'event'; topic: 'sync'; payload: SyncStatusDto }
  | { kind: 'event'; topic: 'toast'; payload: { level: 'info' | 'ok' | 'warn' | 'error'; message: string } };
```

- Webview 调用 `rpc.invoke('route.switch', params)` 返回强类型 `Promise`，单按钮独立持有 `pending`/`error` 状态。
- 后台扫描或心跳完成时仅推送对应 `topic` 的 `DomainEvent`（如 `topic: 'sync'`），React 19 仅更新订阅该域的组件，绝不卸载输入框或滚动容器。

### 3.2 与服务端零漂移契约层（`extension/src/protocol/serverContract.ts`）

- 引入 `scripts/sync-server-contracts.mjs`（校验模式 `--check`）：校验 `extension/src/protocol/deviceRoutes.ts` 与 `TraceMason-Service/contracts/device-routes.json` 全部 12 条 `/device/*` 路由及 `/sync/*` 响应 DTO（含 `space_bindings`、`effective_space_label`、`readable_spaces`、`writable_spaces`、`shared_readonly`）100% 同步；编译时由 `esbuild` 注入 `__TM_EXT_VERSION__`（唯一事实源为 `extension/package.json`）。

### 3.3 MCP `2025-03-26` 五工具契约（`extension/src/workers/mcpStdio.ts`）

- 升级 `protocolVersion: '2025-03-26'`、`serverInfo.version: __TM_EXT_VERSION__`，复用到进程级只读 WAL 连接（自动重试忙锁）降低每调用延迟。
- 严格控制在 **5 个高内聚工具**（防 Tool Sprawl）：
  1. `tm_recall(workspace, query?, tool?, error_sig?, limit?)` — `annotations: { readOnlyHint: true, openWorldHint: false }`；新增 `error_sig` 维度优先返回历史报错与修复摘要，严格按 `workspace` 隔离。
  2. `tm_inspect(workspace, id)` — `annotations: { readOnlyHint: true, openWorldHint: false }`；按需展开单条事件或工具调用详情。
  3. `tm_recent_activity(workspace, since_hours=24, exclude_client?)` — `annotations: { readOnlyHint: true, openWorldHint: false }`；返回近 24h 其他客户端在该仓库的会话摘要、触碰文件与报错修复。
  4. `tm_propose_memory(workspace, title, content, scope='workspace', files?, source_client?, evidence_trace_id?)` — `annotations: { readOnlyHint: false, destructiveHint: false }`；**仅写入 `memory_proposals`（$T_1$ 待审区），绝不直接改写 `AGENTS.md`/`CLAUDE.md`**。
  5. `tm_handoff(action, workspace, ...)` — 延续 `list | create | pickup | complete` 完整热接力生命周期。

---

## 四、安全边界与威胁模型

| 威胁面 / 攻击向量 | 缓解措施 | 预期行为与验证手段 |
| :--- | :--- | :--- |
| **Webview XSS / 恶意脚本注入** | 严格 `nonce` CSP（`default-src 'none'; script-src 'nonce-...'`）、React 文本转义、`0` `dangerouslySetInnerHTML`、`0` 内联 `style=` | 含 `<script>`/`<img onerror>` 的会话标题与记忆内容均按纯文本渲染（`Vitest` XSS 单测 + `VSC-WEBVIEW-01`） |
| **未受信任工作区任意写盘** | `HostContext.assertSafeWrite()` 在所有配置修改、技能软链、MCP 安装、备份上传及 $T_1$ 记忆落盘前强制门禁 | 未受信任或 Remote 窗口下全部写操作 Fail-Closed 拒绝，只读浏览正常（`SEC-02`） |
| **MCP 跨仓库信息泄漏（串味）** | 所有 5 个工具强制 `workspace` 必填并走 `fs.realpathSync` 规范化计算 `project_id`，SQL 强制 `WHERE project_id = ?` | 传其他仓库的 `event_key`/`packet_id` 一律查无结果或拒绝（`SEC-03`） |
| **Agent 自写记忆投毒（Self-Poisoning）** | `tm_propose_memory` 严格只入 `memory_proposals`（`status='pending'`）；必须由用户在工作台点击「采纳」后原子写入 `.agents/rules/tracemason-learned.md` | Agent 无法直接修改任何规则文件或 $T_2$ 生效区（`SEC-04`） |
| **明文密钥/敏感凭据落盘或泄漏** | 全部设备会话、网关 Key、E2EE 口令与本地线路 Key 仅存 `vscode.SecretStorage`；`tool_calls` 与 `memory_proposals` 入库前必经 `scrubInlineSecrets()` | `catalog.sqlite3` 与诊断导出 0 明文密钥（`SEC-05`） |
| **多空间只读越权与 403 误锁整机** | 延续 `COMP-26`：4 类条目/空间 ACL `403` 抛出 `PermissionError` 绝不暂停设备认证；只读挂载隐藏删除按钮 | 只读挂载写入失败后主空间同步保持正常（`SEC-06`） |

---

## 五、模块拆分与代码卫生预算（`ARCH-HYGIENE-01`）

彻底解散 12 个超 600 行旧文件，按单一职责重组（**全仓硬顶 `≤ 600` LOC，目标 `≤ 450` LOC**）：

```text
TraceMasonOne/
├── package.json / tsconfig.json / biome.json / vitest.config.ts / esbuild.config.mjs
├── extension/
│   ├── package.json              # main: "./dist/extension.cjs", contributes native TreeView + QuickPick commands
│   ├── dist/                     # 仅 4 个生产构建产物 (不入 git, 打入 VSIX)
│   │   ├── extension.cjs         # esbuild 打包扩展宿主 (< 180 KB)
│   │   ├── scanWorker.cjs        # esbuild 打包扫描 Worker 线程
│   │   ├── mcpStdio.cjs          # esbuild 零依赖单文件 MCP Server
│   │   └── webview/              # Vite 6 打包 React 19 Workbench (index.js + index.css)
│   ├── src/
│   │   ├── protocol/             # 零 vscode / 零 React 契约层
│   │   │   ├── rpc.ts            # (~220L) 双向请求/响应与 DomainEvent 强类型定义
│   │   │   ├── deviceRoutes.ts   # (~120L) 与 Service/contracts/device-routes.json 对齐
│   │   │   └── dto.ts            # (~260L) SyncSpace, Asset, Tool, Session, Proposal DTO
│   │   ├── core/                 # 纯 Node 领域核心 (0 vscode 导入)
│   │   │   ├── catalogSchema.ts  # (~240L) Schema v4 + FTS5 + 幂等迁移
│   │   │   ├── catalogStore.ts   # (~420L) 精简核心查询 + 事务封装
│   │   │   ├── traceExtractor.ts # (~320L) tool_calls 与 error_signature 归一化提取
│   │   │   ├── codexAdapter.ts   # (~280L) Codex sessions/sqlite/memories_v2 扫描
│   │   │   ├── claudeAdapter.ts  # (~260L) Claude projects/memory/plans 扫描
│   │   │   ├── agyAdapter.ts     # (~280L) Antigravity 3 运行面 + brain/knowledge 扫描
│   │   │   ├── transcriptReader.ts # (~220L) 流式只读解析
│   │   │   ├── tme1Crypto.ts     # (~280L) ChaCha20-Poly1305 / PBKDF2-SHA256
│   │   │   ├── prescan.ts        # (~120L) 高精度本地密钥预检
│   │   │   ├── tomlSurgical.ts   # (~250L) Codex TOML 外科级读写
│   │   │   └── mcpTakeover.ts    # (~300L) 原生 MCP 接管与快照回滚
│   │   ├── services/             # 单一职责应用服务 (均 <= 480L)
│   │   │   ├── syncHttpClient.ts # (~300L) HTTPS + HMAC + 单飞 Token 刷新 + ACL 403 隔离
│   │   │   ├── syncSpacesClient.ts # (~260L) 多空间 ?space_id= 读写、目录与迁移采纳
│   │   │   ├── assetCollector.ts # (~420L) 7 类资产采集与主空间严格比对
│   │   │   ├── backupService.ts  # (~340L) 单飞锁 + 跨窗口租约 + 6 路并发分块 + 退避
│   │   │   ├── routeService.ts   # (~440L) 4 工具实态探测、安全切换、快照回滚与探活
│   │   │   ├── skillService.ts   # (~460L) 统一技能库、项目提升与软链原子切换
│   │   │   └── proposalService.ts# (~220L) T1 待审记忆审阅与规则采纳/撤销
│   │   ├── host/                 # 薄 VS Code 宿主适配层 (均 <= 350L)
│   │   │   ├── extension.ts      # (~130L) 按需激活 (<80ms) 与命令注册
│   │   │   ├── treeProvider.ts   # (~320L) 真原生 Activity Bar TreeDataProvider (4 组树)
│   │   │   ├── quickPick.ts      # (~240L) 原生 QuickPick 极速切线路/空间/交接/备份
│   │   │   ├── statusBar.ts      # (~120L) 状态栏实时指示与一键触发 QuickPick
│   │   │   ├── workbenchPanel.ts # (~240L) Webview 宿主 + 强类型 RPC 分发器
│   │   │   ├── rpcHandlers.ts    # (~360L) 轻量路由委托至各 domain services
│   │   │   └── diffProvider.ts   # (~80L) 原生 DiffEditor 提供器
│   │   └── workers/
│   │       ├── scanWorker.ts     # (~90L) Worker Thread 非阻塞全量/增量扫描
│   │       └── mcpStdio.ts       # (~280L) 零依赖 MCP 2025-03-26 5 工具服务
│   └── webview-src/              # React 19 + Tailwind v4 + Vite 6 Workbench
│       └── src/                  # tokens.css (--vscode-*), rpcClient.ts, store.ts, i18n/{zh,en}.ts, features/{tools,sessions,skills,memory,settings}/*.tsx (全员 <= 450L)
```

---

## 六、兼容性与回滚矩阵

| 维度 | 向前/向后兼容保证 | 回滚策略 |
| :--- | :--- | :--- |
| **本地数据库 (`catalog.sqlite3`)** | Schema v3 → v4 仅新增表 `tool_calls` 与 `memory_proposals`，不修改旧表列结构 | 回退安装 `v0.0.5` VSIX 时旧版本直接无视新增表，历史会话、交接包与同步回执 100% 完好 |
| **本地钥匙串 (`SecretStorage`)** | 100% 沿用 `tracemasonOne.{deviceIdentity,e2eePassphrase,savedRoutes}.v1` | 升降级零重配对、零重输口令 |
| **既有 CLI MCP 配置** | `stageMcpBundle()` 部署 `mcpStdio.cjs` 同时生成 3 行 `mcpStdio.js` 转发器 `require('./mcpStdio.cjs')` | 已写入 Claude/Codex/Antigravity 的旧路径无需重写即可立即享受到 MCP `2025-03-26` 与 5 工具 |
| **服务端兼容 (`v0.0.9` ~ `v0.0.11`)** | 完美兼容 `v0.0.11` 多空间协议，对旧版无 `space_bindings` 服务端平滑降级为单空间视图 | 服务端与客户端可完全独立升级或回滚 |

---

## 七、永久架构不变量（`INV-VSCODE-01..06`）

- **`INV-VSCODE-01`（零原型回退与严格类型卫生）**：`TraceMasonOne` 源码 100% 采用严格 TypeScript 5.8（`"strict": true`）+ Biome + Vitest，手写模块一律 `≤ 600` LOC，`0` 处显式 `: any` / `as any` / `@ts-ignore`，`0` 处遗留未打包 `.js` 源码。
- **`INV-VSCODE-02`（真原生 VS Code 载体优先）**：Activity Bar 侧边栏永久使用原生 `TreeDataProvider`（严禁恢复 Webview 假侧栏 `nav.js`），高频切换与同步状态查询必须提供原生 `QuickPick` 入口，代码/配置比对必须使用原生 `DiffEditor`。
- **`INV-VSCODE-03`（强类型双向 RPC 与零全页重绘）**：Host ↔ Webview 全部通信经 `protocol/rpc.ts` 带 `requestId` 强类型校验，后台增量事件按域推送；严禁引入 `window.__TM_*` 全局变量或 `root.textContent = ''` 全页 DOM 清空重建。
- **`INV-VSCODE-04`（原生 `--vscode-*` 主题与严苛 CSP）**：Workbench 基于 React 19 + Tailwind v4 100% 映射 `--vscode-*` 语义色阶，强制 `nonce` CSP、`0` `dangerouslySetInnerHTML`、`0` 内联 `style={{}}`、`0` `!important`。
- **`INV-VSCODE-05`（精简生产打包与零原生依赖）**：Universal VSIX 仅封装 `dist/{extension,scanWorker,mcpStdio}.cjs` + `dist/webview/` 4 组构建产物（`≤ 500 KB`、冷启 `< 80ms`、`0` 原生二进制），`mcpStdio.cjs` 保持零 `vscode`/第三方依赖由微软签名运行时托管。
- **`INV-VSCODE-06`（服务端契约零漂移与 5 工具安全 MCP）**：客户端路由/DTO 契约与 `TraceMason-Service/contracts/device-routes.json` 自动校验零漂移；MCP 遵循 `2025-03-26`（≤ 5 工具 + `readOnlyHint`），`tm_propose_memory` 永久隔离于 $T_1$ 待审区禁止静默自写规则。

---

## 八、严禁复发的反模式清单（Anti-Pattern Reject List）

1. **禁止「改后缀换壳」**：严禁把旧 `.js` 直接重命名为 `.ts` 并加 `// @ts-nocheck` 或到处写 `any` 蒙混过关。
2. **禁止「机械拆行数」**：严禁把 975 行上帝类硬切为 `controllerA.ts` / `controllerB.ts` 而不做真实领域服务解耦。
3. **禁止「空壳 TreeView」**：原生侧边栏树必须直接展示实时线路、绑定空间、最近会话与待办交接并支持单行快捷操作，禁止仅放 5 个跳转链接按钮。
4. **禁止「继续全量广播冲掉焦点」**：后台扫描/心跳不得重建 Webview 表单或打断中文 IME 输入与滚动位置。
5. **禁止「散装源码打进 VSIX」**：禁止把 `src/*.ts` 或 40+ 个未打包 `.js` 塞进发布包，必须经 `esbuild` + `Vite` 树摇打包验证。
6. **禁止「跳过插件架构门禁」**：`audit_vscode_extension.mjs --strict`（12/12）与 `V010-VSCODE-NATIVE-01` 接入 `pre-commit-guard.sh` 及 `audit_release_freeze.sh`，任何 1 项失败即拒绝提交与封板。
