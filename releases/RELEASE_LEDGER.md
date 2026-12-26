# TraceMason 已发布版本总台账（全仓 Tag 映射与产物校验）

> **更新时间**：2026-12-26  
> **活跃三仓（自 `v0.0.8` 起）**：`TraceMason-Service`、`TraceMasonOne`（主力 VS Code 官方商店客户端）、`TraceMason-docs`  
> **退役归档仓**：`TraceMason-App`（原独立 macOS SwiftUI 客户端，已归档于 `v0.0.7-legacy-final`，不再发布新 DMG）  
> **当前最新封板**：**`v0.0.11`**（服务端/文档 `v0.0.11` · 主力客户端 `TraceMasonOne v0.0.6`） · **历史封板基线**：`v0.0.10`、`v0.0.9`、`v0.0.8`、`v0.0.7-fix-1`（`build 63`）、`v0.0.7`（`build 62`）、`v0.0.6-fix-1`（`build 61`）、`v0.0.6`（`build 60`）、`v0.0.5-fix-2`（`build 59`）、`v0.0.5-fix-1`（`build 58`）、`v0.0.5`（`build 57`）、`v0.0.4-fix-1`（`build 53`）、`v0.0.4`（`build 52`）、`v0.0.3`（`build 47`）、`v0.0.2`（`build 42`）、`v0.0.1`（`build 30`）

---

## 一、全仓 Tag 与精确 Commit 基线矩阵

| 发布 Tag | 冻结/维护分支 | 冻结时间 | `TraceMason-Service` | 客户端（`TraceMasonOne` / 旧 `TraceMason-App`） | `TraceMason-docs` | 核心产物 | 状态 |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- | :---: |
| **`v0.0.11`** | `release/v0.0.11` (`TraceMasonOne: main`) | `2026-12-26` | `05417d0` | **`TraceMasonOne v0.0.6`** (`7469534`，Universal VSIX 290 KB / 14 精简产物) | `release/v0.0.11`（见 `v0.0.11` Tag） | React 19 + OpenAPI 3.1 SDK + SSE 控制塔 SPA（`ADR-009`）+ 同步空间一等公民与 M:N 绑定/迁移/交换（`ADR-010` · Alembic `0003`）+ `TraceMasonOne v0.0.6` 严格 TS 5.8 / React 19 / 方案 A 零双侧栏 + 自包含 3 组×6 项左栏工作台 + `VSC-PERF-01` Worker/SQLite 持久化纳秒缓存 / MCP 2025-03-26 重塑（`ADR-011` · `sha256: cab982da...` · 64MB 冷启 `2.0ms` / Event Loop 最大卡顿 `11.0ms` / 128MB 真机握手 `33ms`）+ 零 Mock 跨仓对抗一致性审计 **31/31 GREEN**（Gate 14 + pre-commit-guard）+ GCP `https://t.l2do.com`（`339` 资产零丢失）+ 14/14 三仓封板 + 21/21 跨栈 + 38/38 运行时探针 | 已冻结（不可变） |
| **`v0.0.10`** | `release/v0.0.10` (`TraceMasonOne: main`) | `2026-12-21` | `f6131a0` | **`TraceMasonOne v0.0.5`** (`f51f514`，Universal VSIX 244 KB) | `release/v0.0.10`（见 `v0.0.10` Tag） | VS Code Marketplace `TraceMason.tracemason-one@0.0.5` (`sha256: 844cb655...`) + GCP `https://t.l2do.com` (`v0.0.10`) + OpenAPI 3.1.0 (`0.0.10`) + 13/13 三仓封板门禁 + 31/31 全栈探针 | 已冻结（不可变） |
| **`v0.0.9`** | `release/v0.0.9` (`TraceMasonOne: main`) | `2026-12-20` | `517ae22` | **`TraceMasonOne v0.0.4`** (`a70b1f3`，零改直连兼容) | `release/v0.0.9`（见 `v0.0.9` Tag） | Docker `tracemason:v0.0.9-rc`（实构冷启 PASS）+ GCP `https://t.l2do.com` (`v0.0.9`) + OpenAPI 3.1.0 契约 + 13/13 企业架构审计 | 已冻结（不可变） |
| **`v0.0.8`** | `release/v0.0.8` (`TraceMasonOne: main`) | `2026-12-19` | `34007c6` | **`TraceMasonOne v0.0.4`** (`a70b1f3`) · 旧 `TraceMason-App` 归档 `v0.0.7-legacy-final` (`ca049a5`) | `release/v0.0.8`（见 `v0.0.8` Tag） | VS Code Marketplace `TraceMason.tracemason-one@0.0.4` (Universal VSIX 228 KB) + GCP `https://t.l2do.com` (`v0.0.8`) | 已冻结（不可变） |
| **`v0.0.7-fix-1`** | `fix/v0.0.7-fix-1` | `2026-12-16` | `447b612` | `TraceMason-App` `1e24a05`（`build 63`） | `1da9cd8` | Universal DMG `build 63`（14 MB）+ Docker `tracemason:v0.0.7-fix-1` | 已冻结（不可变） |
| **`v0.0.7`** | `release/v0.0.7` | `2026-12-15` | `80b487e` | `TraceMason-App` `68d6cc0`（`build 62`） | `385efb3` | Universal DMG `build 62`（14 MB）+ Docker `tracemason:v0.0.7` | 已冻结（不可变） |
| **`v0.0.6-fix-1`** | `fix/v0.0.6-fix-1` | `2026-12-14` | `54bb21f`（沿用 `v0.0.6`） | `TraceMason-App` `2b9d007`（`build 61`） | `d34fb54` | Universal DMG `build 61`（14 MB）+ Docker `tracemason:v0.0.6` | 已冻结（不可变） |
| **`v0.0.6`** | `release/v0.0.6` | `2026-12-14` | `54bb21f` | `TraceMason-App` `6a49624`（`build 60`） | `b44da99` | Universal DMG `build 60`（14 MB）+ Docker `tracemason:v0.0.6` | 已冻结（不可变） |
| **`v0.0.5-fix-2`** | `fix/v0.0.5-fix-1` | `2026-12-14` | `a047ee8` | `TraceMason-App` `bbc2c9c`（`build 59`） | `327c117` | Universal DMG `build 59`（14 MB）+ Docker `tracemason:v0.0.5-fix-2` | 已冻结（不可变） |
| **`v0.0.5-fix-1`** | `fix/v0.0.5-fix-1` | `2026-12-14` | `be98950` | `TraceMason-App` `bf5726e`（`build 58`） | `0d80fa9` | Universal DMG `build 58`（14 MB）+ Docker `tracemason:v0.0.5-fix-1` | 已冻结（不可变） |
| **`v0.0.5`** | `release/v0.0.5` | `2026-12-13` | `8256204` | `TraceMason-App` `636939b`（`build 57`） | `e2b6eff` | Universal DMG `build 57`（14 MB）+ Docker `tracemason:v0.0.5` | 已冻结（不可变） |
| **`v0.0.4-fix-1`** | `fix/v0.0.4-fix-1` | `2026-12-11` | `af76836`（沿用 `v0.0.4`） | `TraceMason-App` `0c26677`（`build 53`） | `9aeff8a` | Universal DMG `build 53`（13 MB）+ Docker `tracemason:v0.0.4` | 已冻结（不可变） |
| **`v0.0.4`** | `release/v0.0.4` | `2026-12-10 22:35 +0800` | `af76836` | `TraceMason-App` `a558381`（`build 52`） | `295e300` | Universal DMG `build 52`（13 MB）+ Docker `tracemason:v0.0.4` | 已冻结（不可变） |
| **`v0.0.3`** | `release/v0.0.3` | `2026-12-09 20:50 +0800` | `455f821` | `TraceMason-App` `7bd7d17`（`build 47`） | `45153bd` | Universal DMG `build 47`（11 MB）+ Docker `tracemason:v0.0.3` | 已冻结（不可变） |
| **`v0.0.2`** | `release/v0.0.2` | `2026-12-08 20:08 +0800` | `590c093` | `TraceMason-App` `8e9ccf8`（`build 42`） | `4e79c39` | Universal DMG `build 42`（10 MB）+ Docker `tracemason:v0.0.2` | 已冻结（不可变） |
| **`v0.0.1`** | `release/v0.0.1` | `2026-12-03 10:07 +0800` | `74d76cd` | `TraceMason-App` `cb78a55`（`build 30`） | `3cd347d` | Universal DMG `build 30`（12 MB）+ Docker `tracemason:v0.0.1` | 已冻结（不可变） |

> **注**：除正式发布标签外，`TraceMason-Service` 与 `TraceMason-App` 另保留早期历史快照标签 `pre-r3-snapshot`（仅作 `v0.0.1-r3` 前回溯参考，不作为对外发布版本）。

---

## 二、各版发布产物校验和与验收记录

### 0K. `v0.0.11`（当前封板 · 2026-12-25，2026 底座三部曲收口：现代 Web 控制塔 SPA、同步空间 M:N 治理 + `TraceMasonOne v0.0.6` 原生 TypeScript 重塑 · `ADR-009` / `ADR-010` / `ADR-011`）
- **版本定位**：统一收口 2026 底座三部曲（服务端 `ADR-008` + Web 控制塔与多空间 `ADR-009/010` + 主力客户端 `TraceMasonOne v0.0.6` 原生重塑 `ADR-011`）：
  1. **个人 AI 控制塔现代 SPA（`ADR-009`）**：基于 React 19 + TypeScript + Vite 6 + Tailwind v4 + TanStack Router/Query + 零 React 强类型 OpenAPI 3.1 SDK + 单一持久 SSE 实时事件流重塑 6 大路由与 `⌘K` 全局命令面板，全仓模块 `≤ 600` 行、手写 CSS `1,104` 行、`0` `!important`、`0` 旧 `/api/*` 请求、严苛 CSP。
  2. **同步空间一等公民化与 M:N 多设备绑定/迁移交换（`ADR-010` · Alembic `0003_space_id_width_v011`）**：128 位私有专属空间自动物化、新建/编辑设备原子绑定任意主空间与多个挂载空间（RO/RW）、清空空间（`POST /api/v1/sync-spaces/{id}/clear`）与单资产迁至空间、带完整冲突表与 E2EE 指纹核验二次确认的原子迁移/交换、按空间精准统计 CAS 密文占用，以及老版 `TMBAK1` 导入自动补齐空间。
  3. **模型渠道两步向导与探测闭环**：5 模板选型卡（自定义全宽对称）+ 真实厂商推荐模型（`gpt-5.4` / `claude-sonnet-4-5` / `deepseek-chat` / `gemini-2.5-pro`）+ 密钥显隐与防自动填充 + 一键「保存并测试连通性」+ 探测抽屉上游模型搜索设默认与 401 就地换钥 + 全站 `noValidate` 双语行内校验。
  4. **主力客户端 `TraceMasonOne v0.0.6` 原生 TypeScript 旗舰重塑与方案 A 零双侧栏架构（`ADR-011` + `VSC-PERF-01` + Wave 4 多空间协议）**：彻底清零旧松散 JS 与冗余 Activity Bar 双侧栏，全仓重构为严格 TypeScript 5.8 + Biome + Vitest + esbuild/Vite 6 五层架构（`77/77` 模块 `≤ 600` 行、`0` `: any`、`13/13` `audit_vscode_extension --strict` PASS）；以底部单状态栏入口（点击直接打开工作台 + 悬停内联快捷链接）+ `showQuickPick` + `vscode.diff` 作为极简原生入口；自包含 React 19 + 100% `--vscode-*` 语义主题 Workbench 内置与 Web 控制塔 1:1 呼应的 3 组×6 项固定左栏导航（`开发工具/技能库`、`会话与接力/记忆审核`、`加密同步/设置`，零 `.top-tabs`、底部状态栏无裁切、移除冗余「返回代码」按钮、首屏 `!ready` 静谧骨架反假空态 + 显错重试、后台 Worker 线程 `catalogWarmup` 与 SQLite 持久化纳秒缓存 `sessionCatalogCache.v1` 彻底消除 600MB+ 大会话阻塞与 `UNRESPONSIVE`、规则提取去噪 + 1 键「全部忽略」）；SQLite 无损升级 Schema v4（`tool_calls` 归一化 `error_signature` + `memory_proposals`）与零依赖 MCP `2025-03-26` 5 工具引擎（附 `mcpStdio.js` 零停机垫片）。
- **主力客户端（VS Code Marketplace Universal VSIX）**：
  - 商店标识：`TraceMason.tracemason-one@0.0.6`
  - 本地包：`TraceMasonOne/packaging/dist/tracemason-one-0.0.6-universal.vsix`（`290K`，14 个纯净构建文件，0 原生二进制）
  - SHA-256：`cab982da203e5d23ad89d56856c75f4b8d379a43e6354e97bee4cc0a92e71ae4`
- **生产云端服务（GCP `https://t.l2do.com`）**：
  - 升级前在线热备：`/root/tracemason-backups/tracemason-pre-v011-w14.sqlite3`（`5.0M`, `0600`）
  - Alembic 平滑升级至 `0003_space_id_width_v011`（`providers=3`, `clients=1`, `sync_spaces=2`, `sync_versions=339` 零丢失，新进程 PID `620275` 0 报错）
- **门禁与验片实绩**：`audit_acceptance_criteria.py --stage signoff`（Web + `TraceMasonOne` 双签收）PASS、`run_adversarial_parity_audit.sh --fail-on-p1` **31/31 GREEN（零 Mock 实测，已接入 Gate 14 与 pre-commit-guard）**、`audit_release_freeze.sh` **14/14 PASS（0 告警）**、`run_runtime_audit.sh --fail-on-p1` **38/38 CLEAN**、`probe_vscode_runtime_and_perf.mjs` **7/7 PASS**（64MB 冷启 `2.0ms`、Event Loop 最大卡顿 `11.0ms`、128MB 真机握手 `33ms`）、`audit_enterprise_backend.py --strict` **13/13 PASS**、`audit_vscode_extension.mjs --strict` **13/13 PASS**、`audit_cross_stack_and_hygiene.py` **21/21 PASS**（含 `V010-VSCODE-NATIVE-01`）、真实 VS Code `1.151.1` Electron E2E **7/7 PASS**、Web `32/32` UI & `21/21` 人体工学 & `19/19` 双语 0 告警、25 张（Web 13 + 客户端 12）2× Retina 实图人工验片通过。
- **关联文档**：[v0.0.11 发布说明](v0.0.11-release-notes.md) · [v0.0.11 测试报告](../acceptance/v0.0.11-test-report.md) · [v0.0.11 封板签收](../acceptance/v0.0.11-release-signoff.md) · [v0.0.11 Web/空间验收](../acceptance/v0.0.11-acceptance-criteria.md) · [v0.0.11 插件原生重塑验收](../acceptance/v0.0.11-tracemason-one-acceptance-criteria.md) · [ADR-009](../design/adr-009-web-console-modern-spa-openapi-sdk-sse.md) · [ADR-010](../design/adr-010-sync-space-mn-bindings-and-migration.md) · [ADR-011](../design/adr-011-tracemason-one-ts-native-sdk-mcp.md) · [v0.0.11 冻结快照](../versions/v0.0.11/architecture.html)

### 0J. `v0.0.10`（历史封板 · 2026-12-21，生产并发同步零 500、GCP Nginx 白名单限流、Web 移动端/暗色无障碍修补与 `TraceMasonOne v0.0.5` 状态真相全对齐）
- **版本定位**：围绕公有云实机同步与浏览器控制台实测暴露出的全部并发、摘要漂移、会话截断、边缘限流与视觉无障碍问题完成全栈清零：
  1. **服务端与边缘加固（`TraceMason-Service v0.0.10`）**：`domains/sync/service.py` 捕获并发同 `base` 写冲突 `IntegrityError`（含 SQLAlchemy autoflush）转为幂等 `200` 或 RFC 9457 `409`（新增 6 路并发集成测试，0 `HTTP 500`）；GCP Nginx 拆分 `tm_console (10r/s, burst=60)` 白名单放行管理台与 `/api/`、同时锁死 `tm_activate (5r/m)` 登录与 `tm_auth (60r/m)` 扫描器兜底；`web/admin-auth.js` 跨页持久化 `lastPingMs` 消除冗余保活；`web/app.css` 修复暗色错误文案 WCAG 对比度（`#FDA4AF`，28/28 视图 0 Blocker）及 `390px` 移动端已登录顶栏零溢出。
  2. **主力客户端状态真相与 1:1 同步闭环（`TraceMasonOne v0.0.5`）**：清零全部 `F-01..F-12` 事实矛盾；新增进程内单飞锁 + SQLite 跨窗口 `BEGIN IMMEDIATE` 租约 + 6 路有界并发分块上传；消除 `McpProfile`/`Memory` 易变摘要刷版本；升级会话与 `TraceBundle` 备份至 `5000` 轮完整覆盖并纳入归档目录会话与 `~/.codex/memories_v2`；精确摘要 PreScan 人工放行闭环（已同步同摘要自动清零横幅、文件内容变动自动重拦）；新增 12 核心 + 5 Webview `verify-state-truth-matrix.mjs` 永久门禁。
  3. **实机 1:1 零损耗对账与全门禁通过**：本机 `catalog.sqlite3` 与 GCP 私有空间 `private:7aa8c1677ca54301a3d6e7b2f7528b3b` 完成全量重建对账（`123 : 123` 单一密钥指纹、全量 `v1` 稳定零漂移、`outbox=0`、`conflicts=0`、外加 2 个待人工放行项目技能合计 125 项完整覆盖）；`audit_release_freeze.sh` **13/13 PASS**、`run_runtime_audit.sh --fail-on-p1` **31/31 PASS**、`audit_enterprise_backend.py --strict` **13/13 PASS**。
- **主力客户端（VS Code Marketplace Universal VSIX）**：
  - 商店标识：`TraceMason.tracemason-one@0.0.5`
  - 本地包：`TraceMasonOne/packaging/dist/tracemason-one-0.0.5-universal.vsix`（`244K`）
  - SHA-256：`844cb655cb6b62aca0b3e4be96e40fabc42337c45206b2e8cfcd15e1ef12a4e4`
- **关联文档**：[v0.0.10 发布说明](v0.0.10-release-notes.md) · [v0.0.10 测试报告](../acceptance/v0.0.10-test-report.md) · [v0.0.10 封板签收](../acceptance/v0.0.10-release-signoff.md) · [GCP 部署指南](../deployment/gcp-public-cloud-deployment.md) · [v0.0.10 冻结快照](../versions/v0.0.10/architecture.html)

### 0I. `v0.0.9`（正式封板 · 2026-12-20，2026 企业级后端架构、全异步双存储、O(1) 流式迁移备份与 OpenTelemetry 底座 · `ADR-008`）
- **版本定位**：在不中断现役商店客户端 `TraceMasonOne v0.0.4` 与既有 Web Console 的前提下，将 `TraceMason-Service` 彻底重构为符合 2026 工业级标准的六边形模块化单体，并沉淀可复用通用 `enterprise-backend-architecture`（**13/13 严格自动化检查**）：
  1. **契约先行与 2026 协议栈**：Python 3.13.18 · `uv.lock` · `Ruff` · `ty` · `FastAPI` + `Pydantic v2`，固化 56 条 `/api/v1/*` OpenAPI 3.1.0 契约 + Scalar 文档 + RFC 9457 `application/problem+json` + UUIDv7 + Cursor 游标分页 + `Idempotency-Key` + 被动不续期 SSE 实时事件流。
  2. **六边形 8 领域拆分与零重写双存储**：全源码模块 `<= 600` 行，零字符串反射、零业务 DDL；全异步 `SQLAlchemy 2.0` + `Alembic`、`BlobStore`（LocalFS ⇄ S3）、`StateStore`（Memory ⇄ Redis 7，含 `Last-Event-ID` 等价回放），Docker 真实 `postgres:17-alpine` + `redis:7-alpine` 全量 **25/25 测试 0 跳过通过**。
  3. **可观测性、零信任与全量对抗/容量审查收口**：原生 OpenTelemetry（W3C `traceparent` + 脱敏 `gen_ai.*`）+ `structlog` + `/healthz` & `/readyz`；完成全部 5 P0 + 7 P1 清零（Dockerfile & `.dockerignore` 白名单、可信反代直连校验、`Host` HTML 转义、`Path.is_relative_to`、Redis SSE 回放、非饿死空闲超时检测、网关无效令牌限流与流取消状态、以及 **GB 级生产卷 `v0.0.8` 迁移与 `TMBAK1` 全量导出/导入 O(1) 有界内存流式重构**，`ARCH-STREAM-MEM-01` 永久门禁）并实测非 root 只读容器冷启动全绿。
  4. **零中断迁移与向后兼容**：`v0.0.8` 三库自动 `0600` `pre-v009-backup/` 热备并单事务原子迁入统一库（Fail-Closed 回滚，流式逐块迁入 `BlobStore` 峰值内存 `< 4 MiB`），零 SQL `legacy_compat/` 附 `Deprecation: true` 支撑既有 Web Console。
- **关联文档**：[v0.0.9 发布说明](v0.0.9-release-notes.md) · [v0.0.9 测试报告](../acceptance/v0.0.9-test-report.md) · [v0.0.9 封板签收](../acceptance/v0.0.9-release-signoff.md) · [v0.0.9 验收标准](../acceptance/v0.0.9-acceptance-criteria.md) · [ADR-008](../design/adr-008-enterprise-api-v1-dual-storage-architecture.md) · [v0.0.9 设计规范](../design/v0.0.9-enterprise-backend-api-foundation-design.md) · [v0.0.9 冻结快照](../versions/v0.0.9/architecture.html)

### 0H. `v0.0.8`（历史正式封板 · 2026-12-19，公有云零信任部署、便携加密迁云与 VS Code 插件正式切换 · `ADR-007`）
- **版本定位**：完成 `v0.0.x` 基础设施与客户端载体全面收敛，正式由本地 Docker + 独立 macOS App 切换至 **GCP 公有云（`https://t.l2do.com`）+ 官方 VS Code Marketplace 插件（`TraceMasonOne v0.0.4`）**，并将 `TraceMason-App` 退役归档至 `v0.0.7-legacy-final`：
  1. **GCP 公有云零信任部署与强制 2FA**：上线 `https://t.l2do.com`（Nginx TLS 1.3 + ACME EC-384 + Cloudflare Real-IP + `tm_sync`/`tm_backup_upload` 分场景限流 + `systemd` 非特权沙箱）；启用 `TRACEMASON_PUBLIC_ADMIN=1` + 首次强制绑定 Google Authenticator TOTP + 默认 15 分钟空闲自动登出（Web 控制台热修改）+ `TRACEMASON_REQUIRE_SIGNED_CONTROL=1` + `TRACEMASON_REQUIRE_E2EE=1`。
  2. **跨 `master.key` 便携加密迁云（`ADR-007` · `TMBAK1`）**：新增 `ops/tmbak_codec.py`、`ops/server_backup.py`、`http_api/backup_admin.py` 与 `web/settings-backup.js`，支持流式 PBKDF2-HMAC-SHA256 + AES-256-GCM 导出与 8 MiB 分片导入（数据卷 `.backup-stage` 零 `/tmp` 溢出）、Dry-Run 冲突预览与目标端环境配置 100% 隔离；实机 1.31 GB Docker 数据（账号/空间/648 版本/4,010 CAS 分块）零损耗迁入 GCP，并清理 23 条历史 Guardian 评审会话 + 执行 CAS GC。
  3. **主力客户端切换至 `TraceMasonOne v0.0.4`（官方商店 OIDC 信任发布）**：上线 `TraceMason.tracemason-one@0.0.4` Universal VSIX（`validated`）；内置基于微软签名 `Code Helper (Plugin)` 的零外部依赖 `mcpStdio.js`（一键接管原生 MCP）、流式 Codex/Claude/Antigravity 全量索引与去噪（0 `$HOME` 污染、0 Guardian 噪声）、单侧边栏无重复顶栏 UI、原地不中断网关凭据续期与失效服务端账号告警；原 `TraceMason-App` 正式归档为 `v0.0.7-legacy-final`。
  4. **网关观测闭环与 Web 控制台精修**：网关 429 代理限流与设备 401/403 鉴权隔离、`privacy/service.py` 按请求头自动推断 `cli_tool`（`codex` / `claude`）；Web 控制台去除桌面端冗余顶栏、升级双语自定义 `.tmbak` 上传框与左对齐 Apple Switch。
  5. **新三仓治理切换**：`AGENTS.md`、`pre-commit-guard.sh`（覆盖 `TraceMasonOne`）、`audit_release_freeze.sh`（13/13 新三仓门禁）与 `generate_release_bundle.sh` 全面切换至 `TraceMason-Service + TraceMasonOne + TraceMason-docs`。
- **主力客户端（VS Code Marketplace Universal VSIX）**：
  - 商店标识：`TraceMason.tracemason-one@0.0.4`（GitHub Actions OIDC `validated`）
  - 本地包：`TraceMasonOne/packaging/dist/tracemason-one-0.0.4-universal.vsix`（`228K`）
  - SHA-256：`fb35bc0f194984c8ad3e243f9b85a51bf6d161b04e1bc71ef3c2d25062584b9b`
- **生产云端服务（GCP）**：
  - 入口：`https://t.l2do.com`（`TraceMason-Service v0.0.8`，`systemd` + Nginx TLS 1.3 + `SIGNED_CONTROL=1` + `E2EE=1`）
- **退役归档基线**：
  - `TraceMason-App` 归档标签：`v0.0.7-legacy-final`（分支 `archive/v0.0.7-legacy-final`，commit `ca049a5`，只读历史基线，不再发布新 DMG）
- **门禁与实机实绩**：新三仓封板门禁 `audit_release_freeze.sh` **13/13 PASS（0 FAIL / 0 SKIP / 0 告警）**（含 `TraceMasonOne` 4/4 套件 + 真实 VS Code Electron E2E、`TraceMason-Service` 110/110 单测、`verify-reliability.py`、`browser-check.mjs`、`browser-privacy-check.mjs`、Web UI 28/28 & 人体工学 18/18 & 双语 14/14 零告警、`TraceMason-docs` 26/26）、跨栈红队守卫 `18/18 PASS`（含 `V008-BACKUP-01`）、全栈动态运行时探针 `31/31 PASS · CLEAN`、预锁验收标准 `audit_acceptance_criteria.py --stage signoff` PASS。
- **关联文档**：[v0.0.8 发布说明](v0.0.8-release-notes.md) · [v0.0.8 测试报告](../acceptance/v0.0.8-test-report.md) · [v0.0.8 封板签收](../acceptance/v0.0.8-release-signoff.md) · [v0.0.8 验收标准](../acceptance/v0.0.8-acceptance-criteria.md) · [ADR-007](../design/adr-007-portable-server-backup-and-mcp-takeover.md) · [GCP 部署指南](../deployment/gcp-public-cloud-deployment.md) · [v0.0.8 冻结快照](../versions/v0.0.8/architecture.html)

### 0G. `v0.0.7-fix-1`（历史维护封板 · 2026-12-16，基于 `v0.0.7`，逻辑闭环修复与前后端全量接通）
- **修补定位**：在不改动已冻结 `v0.0.7` 标签与不可变快照 `versions/v0.0.7/` 的前提下，针对 `v0.0.7` 逐行复核查出的 4 项逻辑缺陷、3 项前后端未接通/原始聚合与 2 处文档表述失实一次性彻底收口：
  1. **【P0】修复跨空间共享「项目技能（`tool=project`）」100% 安装失败**：服务端 `backup/acl.py` `scrub_shared_skill_manifest()` 在继续彻底剥离 `project` / `workspace` / `device` / `client_id` 的同时下发服务端验证的 `shared_source_id`，macOS `DeviceSync.manifest()` 对跨空间共享只读技能校验 `shared_source_id == row.id`（同时仍严格拒收伪造不匹配 ID），使跨空间共享项目技能可 100% 安装至统一技能库或指定项目目录。
  2. **【P1】补齐零知识 E2EE 跨空间共享密钥契约与双端引导**：服务端 `PUT /api/backup/skills/{id}/sharing` 返回 `e2ee` 与 `key_fingerprint`；Web 同步中心开启 E2EE 技能共享时明确提示接收端需配置相同恢复口令；macOS `SyncCrypto.matchesKeyFingerprint` 在云端技能副标题前置提示 `需匹配源恢复口令`，且 `DeviceSync.restore()` 遇到密钥不匹配时抛出明确中英双语恢复口令指引。
  3. **【P1】根除共享技能安装 15s 后被自动备份反传遮蔽源更新的逻辑回路**：`DeviceSync.restore()` 为跨空间只读技能记录带 `isSharedOrigin=true` 与纯文件哈希 `plainFilesDigest` 的来源基线回执；`AutoBackupEngine` 跳过未修改的共享来源副本（持续接收源空间 `v2`/`v3` 更新），仅当用户本地实际编辑文件后才以 `base=0` 干净克隆进己方空间。
  4. **【P1】心跳实时同步空间范围变更**：`accounts/clients.py` `heartbeat()` 新增返回 `revision` / `sync_enabled` / `sync_status` / `sync_visibility` / `sync_space` / `effective_space` / `allow_shared_skills`，`GatewayDevice.sendHeartbeat()` 自动检测差异并持久化刷新 macOS 客户端 UI，无需重启 App 或手动刷新。
  5. **Web 控制台补齐真正的「同步空间管理」抽屉与防孤儿空间创建**：在「客户端管理」（`#manage-spaces`）与「同步中心」（`#hub-manage-spaces`）双入口接入完整 `GET / POST / DELETE /api/sync-spaces` 抽屉（支持自定义显示名新建、设备/资产实时统计、使用中安全禁用与内联二步确认删除）；客户端编辑表单改由 `POST/PATCH /api/clients` 事务内原子建空间，彻底根除校验失败遗留孤儿空间。
  6. **Hub 按空间全面联动 KPI / CAS / Facets / 深链与「仅看跨空间共享」开关**：`hub.js` 切换空间同步请求 `GET /api/backup/overview?space_id=...`；后端 `store.py` 按 `chunk_refs` 核算单空间真实 CAS 块数与字节数、`asset_service.py` `_compute_facets` 按 `space_id` 过滤工具与设备计数；接入 `#skill-shared-only`（`shared_only=1`）与 `/hub.html?space_id=...` 深链；收紧 `SyncReceipt` 缺 `spaceID` 跳过检查并消除同名设备重复叠加迁移前历史计数。
  7. **修正文档路径笔误**：将 `manifest.json`、`v0.0.7-release-notes.md` 与 `v0.0.7-release-signoff.md` 中的 `/api/backup/skills/share` 更正为代码实际路由 `PUT /api/backup/skills/{id}/sharing`。
- **macOS Client Mini Universal DMG (`x86_64` + `arm64`)**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.7-build63-macOS-universal.dmg`（`14M`，`build 63`）
  - SHA-256：`40d4cdb097142fc2daccd05499dac7dc15a2517728b651f06c1da3ec7ab341a9`
- **Server Docker 镜像**：
  - 镜像：`tracemason:v0.0.7-fix-1`
  - Digest：`sha256:88beefcb67c08f1e1b125a2bd27ab97ded81cb0073b1107b99768580a07199b2`（`running (healthy)`）
- **门禁与真机实绩**：`TraceMason-Service` `95/95 PASS`、`TraceMason-App` `6/6 PASS`（0 编译告警，含 `live-cs-e2e.py --require-sync` 全量通过）、`audit_cross_stack_and_hygiene.py` `17/17 PASS`、`audit_web_ui.mjs --strict-warnings` `28/28 (0 告警)`、`audit_web_ergonomics.mjs --strict-warnings` `18/18 (0 告警)`、`audit_bilingual_and_interactions.mjs` `14/14 (0 泄露)`、`run_runtime_audit.sh --fail-on-p1` `31/31 PASS · CLEAN`、4 张新增空间管理与 Hub 空间联动 2× Retina 实图人工验片通过；真机上线 `build 63` 后 `codesign --verify --deep --strict` OK、`lipo` `x86_64 arm64`、`MCP_UI_FRAMEWORKS=0`、`:18769 = 0`、线上容器遥测实时确认 `jq's MacBook Pro space default 0.0.7 63 direct_tls`。

### 0F. `v0.0.7`（历史正式封板 · 2026-12-15，多客户端同步数据可见性隔离、空间治理与跨空间只读共享技能 · ADR-006）
- **版本定位**：落实 [ADR-006](../design/adr-006-sync-space-visibility-acl.md) 四项永久不变量（`INV-SYNC-ACL-01..04`）与[产品设计规范](../design/v0.0.7-sync-visibility-design.md)，在不破坏既有设备同步习惯的前提下，交付云级多客户端同步数据可见性隔离与空间治理闭环：
  1. **新设备默认私密 + 老设备单事务原子平滑升级（`INV-SYNC-ACL-01`）**：新配对/新建客户端默认 `sync_visibility=private`（专属空间 `private:<client_id>`，彼此完全不可见）；既有设备与历史资产首次升级前先以 `0600` 权限落盘 `/data/device-sync.sqlite3.pre-v007.bak` 热备份，再通过单 `BEGIN IMMEDIATE` 事务原子迁移至 `default` 空间并回填 `chunk_refs`。
  2. **空间级复合主键与抗探测 CAS（`INV-SYNC-ACL-02`）**：解耦控制面 `backup/admin_routes.py`（315L）与数据面 `backup/routes.py`（254L）+ `acl.py` + `migrations.py`；`versions` / `tombstones` 升级为 `space_id` 复合主键，新增 `chunk_refs` 归属表、`staged_chunks` 24h TTL 暂存表与严格 64-hex/文件清单白名单校验，封堵跨空间目录枚举、直接 ID 越权与 CAS 分片探测（统一 `404`）。
  3. **管理员可控跨空间只读共享 Skill（`INV-SYNC-ACL-03`）**：仅管理员可在 Web 同步中心切换 Skill 的跨空间只读共享（自动清洗 `private:*` / `project` / `category` 隐私元数据并按 `(updated, revision, space_id)` 确定性去重）；消费端拉取只读（`HEAD 404` / `GET 200`）、隐藏云端删键并在本地编辑后自动以 `base=0` 克隆至己方空间演进；源空间所有者保有完整读写删权限。
  4. **同空间本机隔离写保护与原子删除防竞态（`INV-SYNC-ACL-04`）**：同空间内 `scope=machine` 资产仅归属 `machine_id` 可写可删（越权返回 `403` 且零泄露归属机 ID），删除前校验通过 `store_lock` 内原子 `pre_delete_check` 回调彻底消除 TOCTOU 竞态。
  5. **双端克制体验与全量防退化守卫（`V007-SYNC-ACL-01`）**：Web 控制台补齐空间管理、客户端抽屉可见性/空间切换与同步中心空间筛选（UI / 人体工学 / 双语 `0` 告警）；macOS Client Mini L1 仅增加 1 行静谧空间范围提示（`TMBadge` 保持 `38 ≤ 48`）与 `spaceID` 绑定的 `SyncReceipt`；新增跨栈永久守卫 `V007-SYNC-ACL-01`（`17/17 PASS`）及实时双客户端隔离探针 `SYNC-ACL-01/02`（`31/31 PASS`）。
- **macOS Client Mini Universal DMG (`x86_64` + `arm64`)**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.7-build62-macOS-universal.dmg`（`14M`，`build 62`）
  - SHA-256：`b96507217444d47e0cab993f185c820f0e073e9e4b96e8ab9579fe9302b689eb`
- **Server Docker 镜像**：
  - 镜像：`tracemason:v0.0.7`
  - Digest：`sha256:38cd38222022c4fc57d26060267d27e3868cd4bed0f68e110ff2699f0a7a0373`（`running (healthy)`）
- **门禁与真机实绩**：
  - **门禁**：Track A `15/15 PASS`（`0` 告警，含 `TraceMason-Service 94/94`、`TraceMason-App 6/6` 0 编译告警、`Live HTTPS C/S E2E + --require-sync`、`TraceMason-docs 26/26`）+ 跨栈红队 `17/17 PASS`（含 `V007-SYNC-ACL-01`）+ 动态运行时探针 `31/31 PASS · 0 SKIP · CLEAN`（含真机 `SYNC-ACL-01/02`）+ 预锁验收标准 `18/18 PASS · SIGNED OFF` + Track B 6 角色联合评审全部 P0/P1/P2 零延期清零（6/6 `GO`）+ 11 张 2× Retina 双端实图人工验片通过。
  - **真机平滑升级回执**：线上容器由 `v0.0.6` 升级 `v0.0.7` 自动落盘 `/data/device-sync.sqlite3.pre-v007.bak`（`0600`，`1,179,648` B），既有设备 `jq's MacBook Pro` 自动归属 `('space', 'default')`，**`151` 项资产 / `644` 条历史版本 / `4,004` 条 `chunk_refs`** 100% 零损耗继承；真机安装 `build 62` 后 `codesign --verify --deep --strict` OK、`lipo` `x86_64 arm64`、`MCP_UI_FRAMEWORKS=0`、`:18769 = 0`、服务端实时遥测 `0.0.7 / build 62 / direct_tls`。
- **关联文档**：[v0.0.7 发布说明](v0.0.7-release-notes.md) · [v0.0.7 测试报告](../acceptance/v0.0.7-test-report.md) · [v0.0.7 封板签收](../acceptance/v0.0.7-release-signoff.md) · [v0.0.7 预锁验收标准](../acceptance/v0.0.7-acceptance-criteria.md) · [ADR-006](../design/adr-006-sync-space-visibility-acl.md) · [v0.0.7 冻结快照](../versions/v0.0.7/architecture.html)

### 0E. `v0.0.6-fix-1`（历史维护封板 · 2026-12-14，基于 `v0.0.6`，静谧无感闭环加固与零告警补丁）
- **修补定位**：在不改动已冻结 `v0.0.6` 标签、`TraceMason-Service` 镜像与历史快照的前提下，针对 `v0.0.6` 封板后自查梳理出的 5 项高价值工程与体验缺口落地闭环加固：
  1. **Claude Code Auto Memory 1.5s 增量保鲜（`KnowledgeIncrementalSync.swift`）**：新增 `resolveClaudeMemoryWorkspace` 对 `~/.claude/projects/<encoded>/memory/*.md` 实现 O(1) 已知工作区精准映射，严格拒绝将未匹配目录降级为 `global`（永久守住 `0 串味` 隔离硬边界）。
  2. **`session-index.sqlite3` 空闲 WAL 养护与 `0600` 加固（`AmbientAutopilotEngine.swift` + `KnowledgeIncrementalSync.swift`）**：将本机 109 MB+ 会话索引库（含 `-wal` / `-shm`）纳入 `O_NOFOLLOW` + `fchmod 0600` 自愈清单与非阻塞空闲 `PRAGMA wal_checkpoint(PASSIVE)` + `PRAGMA optimize` 养护（真机上线即在 `15ms` 内无感归并 `365` 页 WAL，WAL 体积降至 `28K` 且健康态零弹窗打扰）。
  3. **7 日静谧概览卡补齐真实巡检时间戳与 2× Retina 双端复验（`CalmDigestCardView.swift`）**：展开底栏真实展示 `上次巡检 HH:mm` / `Checked HH:mm`（首次巡检前为 `待首次巡检` / `Awaiting check`），修正英文单复数并完成 macOS 浅/深/中/英/窄窗与 Web 控制台有数据态 `#calm-digest` 2× Retina 实图人工验片。
  4. **`AutoBackupEngine.runOnce()` 真协议故障注入集成验证（`R3AmbientV006Tests.swift`）**：引入 `MockFaultSyncURLProtocol` 端到端验证批次中途 `HTTP 503` 触发指数退避、唤醒后 `HTTP 401` 永久清退（零死循环重试）与后续 `200/204` 正常恢复全链路。
  5. **Swift/Rust 全工具链零编译告警与并发安全加固**：清零全部 3 处剩余编译告警（`ModelChoices.swift`、`tests/SyncRoundTrip.swift`、`jsonc_document.rs`），为 `ResilientSyncQueue` 补齐 `NSLock` 并发读写保护并明确 `onNetworkRestoredOrWake` 的 `@MainActor` 标注。
- **macOS Client Mini Universal DMG (`x86_64` + `arm64`)**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.6-build61-macOS-universal.dmg`（`14M`，`build 61`）
  - SHA-256：`d23b3a01bc9262e461aacbd57db0f31f5e62fddd82b84c49da210d5e5a12c212`
- **Server Docker 镜像**：沿用 `tracemason:v0.0.6`（`sha256:3653fa14c07774688a4857e8300a30070a3276e7cbe01b2f6988f3cc49e0c852`，`running (healthy)`，代码零改动）。
- **门禁与真机实绩**：全套编译构建与 `TraceMason-App/scripts/test.sh` 6/6 套件（含 74/74 Rust）**0 编译告警**全绿；跨栈红队审计 `16/16 PASS`（含 `V006-AMBIENT-01`）、`audit_macos_ux.sh` & `audit_swiftui_ui.sh` `0` 违规；全栈动态运行时探针 `29/29 PASS · 0 SKIP · CLEAN`（真机 `Codex 1460/1460 = 100.00%`、`tm_recall wall = 107ms`）；真机上线 `build 61` 后 `codesign --verify --deep --strict` OK、`:18769 = 0`、服务端实时遥测 `0.0.6 / build 61 / direct_tls`、`session-index.sqlite3` = `0600` 且自动完成 365 页 WAL 归并。

### 0D. `v0.0.6`（正式封板基线 · 2026-12-14，灵魂融入——自动化无感体验）
- **版本定位**：在完整守住 `v0.0.5-fix-2` 与 [ADR-005](../design/adr-005-direct-gateway-codex-migration-skills.md) 四项永久不变量（`INV-DIRECT-01` / `INV-CODEX-SLOT-01` / `INV-SKILL-SCOPE-01` / `INV-SKILL-ADOPT-01`）的前提下，将永久灵魂宪章（`Apple 原生静谧质感 × 顶级云服务自治自愈`）融入五大日常无感闭环：
  1. **静谧自治自愈守护（`AmbientAutopilotEngine`）**：接入 `NWPathMonitor` 网络恢复与 `NSWorkspace.didWakeNotification` 系统唤醒监听，使用 `lstat` + `O_NOFOLLOW` + `fchmod` 无感自愈 `tracemason-mcp` 软链与 `~/.tracemason` / `Application Support` 本地隐私权限（绝不触碰 `~/.gemini/config/config.json`），串行原子落盘 `0600` 审计流水（`~/.tracemason/autopilot-audit.jsonl`），健康态 L1 零打扰并在设置页支持一键暂停/恢复。
  2. **事件驱动增量知识保鲜与空闲 WAL 维护（`KnowledgeIncrementalSync`）**：真实 `FSEvents` 路径抽取 + 1.5s 防抖（6s 防饥饿上限 + Codex `state_*.sqlite` 优先）驱动单文件增量入库/FTS5 `doc_id` 真清理与 Codex 增量同步（保留 `onDemandTranscriptMarker` 并过滤 `guardian_review`），严格守住 0 跨仓串味硬边界与同 ID 防重复；空闲自动执行非阻塞 `PRAGMA wal_checkpoint(PASSIVE)` + `PRAGMA optimize`；`MCPUsageTelemetry` 仅对 `tm_recall`（排除 `selftest`）统计真实 P50/P95/刷新/查询分段耗时。
  3. **低噪上下文隐私预检与 iCloud 级弹性队列（`ResilientSyncQueue`）**：`LocalPrivacyPreScan` 融合 Shannon 信息熵与精准上下文降噪（100% 保持真实高熵密钥、原始字符串 PEM 私钥与常规上下文密码零漏报）；`AutoBackupEngine` 区分瞬断与永久 401/403 错误，瞬断按 `15s→300s` 指数退避并在唤醒/恢复即时清队，永久错误立即清退零 5s 重试风暴。
  4. **纯本地跨端延续建议与双端 7 日清晰概览（`/api/ops/weekly-digest`）**：`AmbientContinuityEngine` 纯本地 `0600` 感知三端近期工作区进度（绝不自动写入仓库规则文件），在「记忆与资产」与菜单栏托盘提供 1 键生成接力包/复制续接提示（含可关闭回执）；客户端默认折叠 `CalmDigestCardView`（0 新增 `TMBadge`）与服务端 `ops/digest.py`（`GET /api/ops/weekly-digest`，强制管理员鉴权 + 网关转发精准过滤）+ Web 控制台默认折叠静谧概览条全量落地（0 告警）。
  5. **跨栈永久守卫与 Track B 6 角色联合评审零延期清零**：新增 `V006-AMBIENT-01`（`16/16 PASS`），Track B 6 角色评审检出的全部 P0/P1/P2 缺陷 100% 修复并补齐对抗性回归与真机闭环验证。
- **macOS Client Mini Universal DMG (`x86_64` + `arm64`)**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.6-build60-macOS-universal.dmg`（`14M`，`build 60`）
  - SHA-256：`855f64fae24d7b593f854530429005f73916ce6645002ffc26c34d43902c07dd`
- **Server Docker 镜像**：
  - 镜像：`tracemason:v0.0.6`
  - Digest：`sha256:3653fa14c07774688a4857e8300a30070a3276e7cbe01b2f6988f3cc49e0c852`（`running (healthy)`）
- **门禁与真机实绩**：Track A `15/15 PASS`（0 告警，含 `Live HTTPS C/S E2E + --require-sync`）+ 全栈动态运行时探针 `29/29 PASS · CLEAN`（真机 `Codex 1459/1459 = 100%`、`tm_recall wall = 99ms`）+ Track B 6 角色全票 `GO`（6/6，0 遗留 P0/P1/P2）；真机上线 `build 60` 后 `:18769 = 0`、`tracemason-mcp = 0.0.6`、服务端实时遥测 `0.0.6 / build 60 / direct_tls`、145 项（1.04 GB）加密同步资产零损耗继承。
- **关联文档**：[v0.0.6 发布说明](v0.0.6-release-notes.md) · [v0.0.6 测试报告](../acceptance/v0.0.6-test-report.md) · [v0.0.6 封板签收](../acceptance/v0.0.6-release-signoff.md) · [v0.0.6 冻结快照](../versions/v0.0.6/architecture.html)

### 0C. `v0.0.5-fix-2`（历史维护封板 · 2026-12-14，真机全量直连终验补丁）
- **修补定位**：在真机将全量客户端与服务端切至直连服务端（`http://127.0.0.1:8769/proxy/<accountId>`）并实测真实 `codex-cli 0.172.0` 与 `claude 2.1.332` 过程中，捕获并彻底修复 3 项仅在真实上游流式环境下暴露的边界缺陷：
  1. **修复 OpenAI `>2 KiB` `response.completed` SSE 事件误判 `cancelled`（`TraceMason-Service/provider/transport.py`）**：原 `sse_tail = (sse_tail + chunk)[-2048:]` 会在匹配前截断 OpenAI Responses API ~3 KiB 终态事件，导致 `codex exec` 已返回 `OK` 但服务端记录 `forward_state = cancelled`（进而阻塞直连 7 天凭据自动轮换校验）；改为先在完整 `sse_tail + chunk` 窗口匹配终态标记再保留 128B 跨块重叠，并补齐回归单测（服务端 `87/87 PASS`）。
  2. **切换直连 / 托管 Codex 后即时同步心跳（`TraceMason-App/Sources/Device/GatewayDevice.swift`）**：`switchTransportMode` 与 `onboardLocalCodexProvider` 立即触发 `sendHeartbeat()`，确保服务端控制台毫秒级切换显示为 `直连服务端`（不再滞后显示旧 `local_bridge`）。
  3. **自动清理已删除/停用旧中继残留线路（`TraceMason-App/Sources/Configuration/ConfigurationStore.swift`）**：`provisionManagedRoutes` 自动清除服务端已删账号的旧 `(Bridge)` 连接并平滑迁移停用/旧 `gemini` 线路至直连地址。
- **macOS Client Mini Universal DMG (`x86_64` + `arm64`)**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.5-build59-macOS-universal.dmg`（`14M`，`build 59`）
  - SHA-256：`97eea1f1288e39388701dc34f01b943b74c3ff9d7efd8a67dcf708807d980c4b`
- **Server Docker 镜像**：
  - 镜像：`tracemason:v0.0.5-fix-2`
  - Digest：`sha256:a2c2e8535f5c9fda28d6153e1f73679685b3e9b8f2c54501baa8c282ff7ceff9`（`running (healthy)`）
- **真机直连双端终验实绩**：桌面端关闭且 `:18769` 零监听下，真实 `codex exec`（`OpenAI` 槽位锁定、本地敏感头已剥离、2,118 条历史会话零隔离）与真实 `claude -p` 均返回 `OK` 且服务端审计均记录 `forward_state = completed`；双端隐私探针均 `HTTP 200`；直连 E2EE 同步目录 `HTTP 200`（112 项）；`build 59` 客户端启动后 `:18769` 保持 `0` 监听且服务端遥测实时显示 `direct_tls / build 59`。

### 0B. `v0.0.5-fix-1`（历史维护封板 · 2026-12-14，基于 `v0.0.5`）
- **修补定位**：在不改动已冻结 `v0.0.5` 标签与快照的前提下，针对真实宿主 Codex 迁移、直连服务端易用性与技能中心语义四项体验根因落地完整修复，并确立永久防退化架构记录 [ADR-005](../design/adr-005-direct-gateway-codex-migration-skills.md) 与自动化守卫 `ADR-005-INVARIANTS`：
  1. **`INV-DIRECT-01`（默认直连服务端，去 L1 桥接噪声）**：将默认 CLI 接入模式由本地回环中继改为直连服务端（`direct_tls`，`<server>/proxy/<accountId>[/v1]`），移除 L1 页面、菜单栏托盘与路由后缀中的 `:18769` / `Bridge` 干扰，仅将自签名 HTTPS 中继保留在 L3「技术细节」折叠层；为旧版中继绑定提供「一键切为直连」（自动规范化本机回环 `https://127.0.0.1:8769` → `http://127.0.0.1:8769` 并清理自签名指纹），桌面端关闭后三端 CLI 仍直连可用。
  2. **`INV-CODEX-SLOT-01`（Codex 1 键加密上云与零会话隔离）**：服务端 `accounts` 表幂等新增 `extra_headers_blob`（AES-256-GCM 加密存储自定义上游请求头如 `x-openai-actor-authorization`，对外仅返回脱敏头名列表，转发时自动剔除客户端重复头并服务端注入）；新增 `POST /device/providers/onboard`（预检连通 + 防同名覆盖 409 + 自动授权当前设备）；Rust `config-editor` 跨官方订阅往返永久锁定原始 `codex_provider_id`（如 `OpenAI`，不再回退为 `custom`）并在托管后清理本地敏感 `http_headers`；客户端在 `开发工具 → Codex` 提供一键「托管到服务端」向导，2,118+ 条历史会话 100% 连续不隔离。
  3. **`INV-SKILL-SCOPE-01`（技能矩阵明确区分项目生效与全局开关）**：矩阵表头清晰标注「全局启用（跨项目）」，项目级技能行以 `• 项目生效` 清晰呈现当前工作区自动加载态，开启任意全局开关前弹出确认提示（防误提权至全局）；以可点击 `原生常驻` / `同名占用` / `内置` 胶囊替换难以辨认的置灰开关，并增强 `TMToolSwitch` 关闭态对比度。
  4. **`INV-SKILL-ADOPT-01`（原生技能原子入库转软链，根除同名占用死锁）**：`SkillStateInspector.adoptIntoLibrary` 升级为原子复制至 `~/.tracemason/skills/<name>` 并将原生工具全局目录替换为受管软链（失败自动回滚恢复原目录），实现一键纳管后立即可三端自由开关、零重复行、零 `.occupied` 死锁。
- **macOS Client Mini Universal DMG (`x86_64` + `arm64`)**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.5-build58-macOS-universal.dmg`（`14M`，`build 58`）
  - SHA-256：`08b4f0bca99623028bca5738c2afab646b09d46f71cd8f2f176606412e9b4182`
- **Server Docker 镜像**：
  - 镜像：`tracemason:v0.0.5-fix-1`
  - Digest：`sha256:5804ee140d1754e803e3120542ec3ec77bf30e65027fdf61569c551eb31c2b00`（`running (healthy)`）
- **门禁与验证**：`TraceMason-Service` `86/86 PASS`、`TraceMason-App` 6 套件（含 74/74 Rust + ADR-005 专项回归）全绿、跨栈红队审计 `15/15 PASS`（含 `ADR-005-INVARIANTS`）、Web UI / 人体工学 / 双语 `0` 告警、`audit_macos_ux.sh` / `audit_swiftui_ui.sh` `0` 违规、2× Retina 双端实图验片闭环与运行时探针 `29/29 PASS`。
- **永久架构记录**：[ADR-005 永久不变量](../design/adr-005-direct-gateway-codex-migration-skills.md) · [灵魂宪章](../design/soul-and-craft-charter.md)

### 0A. `v0.0.5`（历史正式封板基线 · 2026-12-13）
- **版本定位**：正式确立 TraceMason 永久灵魂与工程工艺宪章（`design/soul-and-craft-charter.md` ——「外如 Apple 原生应用般静谧通透，内如全球顶级云服务般秩序井然」），在 100% 兼容 `v0.0.4-fix-1` 数据卷与三端配置的前提下完成全栈云级架构解耦（服务端三层拆分 + `X-Request-Id` + `/api/ops/health-summary` + 三层配置中心 `/api/settings/runtime`；客户端 20+ 单一职责模块拆分）、**GB 级 O(1) 512 KiB 流式分片上传与默认 `0` 不限实际字节配额**、**Codex / Claude Code / Antigravity 三端 100% 统一「官方订阅登录无损切回 + API / 托管网关」与托盘快捷切换**，以及双端 Apple Sequoia × Cloudscape 克制美学升级（`TMBadge` 削减 68% 至 38 处，Web 完整适配浏览器记住密码与双语零泄露）。
- **macOS Client Mini Universal DMG (`x86_64` + `arm64`)**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.5-build57-macOS-universal.dmg`（`14M`，`build 57`）
  - SHA-256：`5e81452ee006736e174e30df2f90e227830cc035ab162f6e565d8481d8961e9c`
- **Server Docker 镜像**：
  - 镜像：`tracemason:v0.0.5`
  - Digest：`sha256:b8345f9c54eee69187937487e330ea29ee4216696506ae25e3b63b90dd3ce552`（`running (healthy)`，含完整 Web favicon/touch-icon 资产）
- **门禁与验收说明**：Track A `15/15 PASS`（0 告警）+ 全栈动态运行时探针 `29/29 PASS` + Track B 6 角色联合评审委员会全票 `GO`（全部 P0/P1/P2 零延期清零）。
- **关联文档**：[v0.0.5 发布说明](v0.0.5-release-notes.md) · [v0.0.5 测试报告](../acceptance/v0.0.5-test-report.md) · [v0.0.5 封板签收](../acceptance/v0.0.5-release-signoff.md) · [v0.0.5 冻结快照](../versions/v0.0.5/architecture.html)

### 0. `v0.0.4-fix-1`（历史维护补丁 · 2026-12-11，基于 `v0.0.4`）
- **修补定位**：响应独立复核反馈，在不改动已冻结 `v0.0.4` 标签的前提下落地 3 项精准治理：
  1. **消除 `DATA-PARITY-01` 误报并改为逐条集合交集**：`probe_macos_lifecycle_and_promises.py` 拆出静态守卫 `DATA-PARITY-STATIC` 与真机探针 `DATA-PARITY-01`/`02`，WAL 只读支持 `?mode=ro` → `?mode=ro&immutable=1` 回退，任何未完成真实宿主读取的情况严格记为 `SKIP`（绝不标 `PASS`）；覆盖率按源线程 ID/`rollout_path` 与索引集逐条交集计算（并显式核算用户 `prescan-decisions.json` `remember_skip` 排除项）。
  2. **`tm_recall` 分段耗时可观测（不重写引擎）**：新增 `KnowledgeRecallTiming`（`resolve_ws` / `ensure_fresh` / `fts_match` / `row_scan` / `total` / `freshness`），消除 `MCPProtocolEngine` 重复调用 `resolveWorkspaceTarget`，并为 `mcp_usage_events` 幂等扩展 `fresh_ms` / `query_ms` 列用于持续定位冷启动与并发锁长尾。
  3. **文档台账与验收口径收窄**：补齐 `RELEASE_LEDGER.md` 中的 `v0.0.4` 记录，区分「工程交付已签收」与「1 周真实工作流效率收益验证进行中」，并将「全资产零明文入库」精确限定为「敏感凭据零明文入库（本地 `0600` 脱敏可检索索引 + 云端 E2EE 加密）」。
- **macOS Client Mini Universal DMG (`x86_64` + `arm64`)**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.4-build53-macOS-universal.dmg`（`13M`，`build 53`）
  - SHA-256：`2784be78af63f3ab7b16294544484f6b57e0cb044b5b637800ae768ba7055bb2`
- **Server Docker 镜像**：沿用 `tracemason:v0.0.4`（`sha256:d58086cb6c5c02bb9fe64bcdb1154028753e60daf755930e0c6a232ef384c2e4`）。

### 1. `v0.0.4`（正式封板基线 · 2026-12-10）
- **版本定位**：随 macOS Client Mini 内置纯无头原生编译型 `tracemason-mcp`（Stdio · 3 工具 `tm_recall` / `tm_inspect` / `tm_handoff`，零 SwiftUI/AppKit/Metal），本地 `0600` SQLite3 WAL + CJK/Latin 5 列 BM25 FTS5 知识库，原生全量接入 Codex `state_*.sqlite` + `session_index.jsonl` 与按需 `rollout_path` 脱敏加载，三端（Antigravity + OpenAI Codex `0.172.0` + Claude Code `2.1.332`）零审批直连装配与热接力闭环。
- **macOS Client Mini Universal DMG (`x86_64` + `arm64`)**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.4-build52-macOS-universal.dmg`（`13M`，`build 52`）
  - SHA-256：`e2323bfe96a2c2c64a7ea7d6f4d7fd962abf4b6d2b0498664d6254a02bc1f6ab`
- **Server Docker 镜像**：
  - 镜像：`tracemason:v0.0.4`
  - Digest：`sha256:d58086cb6c5c02bb9fe64bcdb1154028753e60daf755930e0c6a232ef384c2e4`（`running (healthy)`）
- **门禁与验收说明**：Track A `15/15 PASS` + `--strict-git` `GO FOR RELEASE FREEZE (v0.0.4)` + 三端活体联调闭环通过；工程交付已签收，真实 1 周工作流效率收益验证按路线图持续记录中（注：原 `build 52` 冻结测试报告中 `DATA-PARITY-01` 的 `OperationalError` 误报已在 `v0.0.4-fix-1` 修正）。
- **关联文档**：[v0.0.4 发布说明](v0.0.4-release-notes.md) · [v0.0.4 测试报告](../acceptance/v0.0.4-test-report.md) · [v0.0.4 封板签收](../acceptance/v0.0.4-release-signoff.md) · [v0.0.4 冻结快照](../versions/v0.0.4/architecture.html)

### 2. `v0.0.3`（历史封板基线 · 2026-12-09）
- **版本定位**：6 类一等资产（`TraceBundle` / `Memory` / `Rule` / `Skill` / `Artifact` / `McpProfile`）与 3 级作用域（`global` / `machine` / `workspace`）协议底座（100% 兼容 `v0.0.2`）、Antigravity 三运行面（`app` / `ide` / `cli`）一等采集 + 路径漂移校准、Claude Code / Codex 原生记忆与规则采集、`McpProfile` 结构化密钥脱敏（fail-closed 零明文）及双端「记忆与多类资产中心」闭环。
- **macOS Client Mini Universal DMG (`x86_64` + `arm64`)**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.3-build47-macOS-universal.dmg`（`11M`，`build 47`）
  - SHA-256：`d49a2b3166c462a17ea516a01c07d4cec17fc13df83e724195e875682eebebda`（`hdiutil verify` VALID、`codesign --verify --deep --strict` OK）
- **Server Docker 镜像**：
  - 镜像：`tracemason:v0.0.3`
  - Digest：`sha256:89245468b1047636ceff18c176034624df6f71f9f6524b0929634f2c21483784`（`running (healthy)`）
- **门禁与双端实测**：Track A `15/15 PASS (0 FAIL, 0 warnings)` + 全栈动态运行时探针 `26/26 PASS (0 P0/P1/P2)` + Web 控制台 & macOS SwiftUI 双端仿人类点击 E2E 与 2× Retina 实图验片全绿。
- **关联文档**：[v0.0.3 发布说明](v0.0.3-release-notes.md) · [v0.0.3 测试报告](../acceptance/v0.0.3-test-report.md) · [v0.0.3 封板签收](../acceptance/v0.0.3-release-signoff.md) · [v0.0.3 冻结快照](../versions/v0.0.3/architecture.html)

### 3. `v0.0.2`（历史封板基线 · 2026-12-08）
- **版本定位**：透明观察代理网关、零隔离本机 CLI 接管、真流式 SSE 桥接与菜单栏常驻、双端 Skill Hub 统一口径与 PreScan 闭环、中英双语、架构评审 9 项缺陷清零及「曜石月白玄玉太极」全端品牌视觉统一。
- **macOS Client Mini Universal DMG (`x86_64` + `arm64`)**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.2-build42-macOS-universal.dmg`（`10M`，`build 42`）
  - SHA-256：`b3e1e7da17a14c59298566f3ab792fac8b9afb5bb70583fc0c02ce874f133881`（`hdiutil verify` VALID）
- **Server Docker 镜像**：
  - 镜像：`tracemason:v0.0.2`
  - Digest：`sha256:321f1ded8143c088c168bc8a49bbdce7bdda10ecd4cdd0615c281de70b08e8b2`（`running (healthy)`）
- **门禁与评审**：Track A `15/15 PASS (0 warnings)` + 全栈运行时探针 `26/26 PASS` + Track B 6 角色评审委员会全票 `GO`（0 延后项）。
- **关联文档**：[v0.0.2 发布说明](v0.0.2-release-notes.md) · [v0.0.2 测试报告](../acceptance/v0.0.2-test-report.md) · [v0.0.2 封板签收](../acceptance/v0.0.2-release-signoff.md) · [v0.0.2 冻结快照](../versions/v0.0.2/architecture.html)

### 4. `v0.0.1`（初代正式封板基线 · 2026-12-03）
- **版本定位**：单端口 8769 智能传输（本地 HTTP / 远程 HTTPS）、本地回环桥接、客户端默认 E2EE 端到端加密与上传前本地隐私预检、Sync Hub / Skill Hub 卡片墙、全局 `~/.agents/skills` 与项目级技能同步、双端 Flagship UX 与 macOS 四模式窗口/托盘。
- **macOS Client Mini Universal DMG (`x86_64` + `arm64`)**：
  - 文件：`TraceMason-Client-Mini-0.0.1-build30-macOS-universal.dmg`（`12 MB`，`build 30`）
  - SHA-256：`693156d20638ccce56d32b70013ce4aacc4ba20608bb7c289d9136990e20eaec`（`hdiutil verify` VALID）
- **Server Docker 镜像**：
  - 镜像：`tracemason:v0.0.1`
  - Digest：`sha256:2cd14e6c42282b34ce98b2b3eb60fa7b30fbe5695402a`（`healthy`）
- **门禁与评审**：Track A `14/14 PASS` + Track B 5 角色联合评审委员会全票 `GO`（6 项 P0 + 12 项 P1 全量清零）。
- **关联文档**：[v0.0.1 发布说明](v0.0.1-release-notes.md) · [v0.0.1 封板签收](../acceptance/v0.0.1-release-signoff.md) · [v0.0.1-r5 冻结快照](../versions/v0.0.1-r5/architecture.html)

---

## 三、版本升级与回滚兼容矩阵

| 路径 | 兼容性与操作说明 |
| :--- | :--- |
| **`v0.0.1` → `v0.0.2`** | **100% 向前平滑兼容**：沿用既有 SQLite 数据卷（`accounts.sqlite3`、`privacy.sqlite3`、`device-sync.sqlite3`）与 `/keys/master.key`，服务启动自动执行幂等 Schema 迁移与旧版重复技能安全去重，零数据丢失。 |
| **`v0.0.2` → `v0.0.1`（回滚）** | **须先还原升级前备份的数据卷**：因 `v0.0.2` 向 `privacy.sqlite3`（`policies` / `policy_changes`）扩展了新列，而 `v0.0.1` 存在无列名 `INSERT`，切勿用 `v0.0.1` 镜像直接挂载已被 `v0.0.2` 迁移过的数据卷。 |
| **`v0.0.2` → `v0.0.3`** | **100% 向前平滑兼容**：沿用既有 SQLite 数据卷（`accounts.sqlite3`、`privacy.sqlite3`、`device-sync.sqlite3`）与 `/keys/master.key`，自动为 `versions` 表幂等增加 `scope` / `machine_id` / `source_surface` / `legacy_path` 可空列；`v0.0.2` 老客户端调用裸 `GET /sync/catalog` 零回归。 |
| **`v0.0.3` → `v0.0.2`（回滚）** | 冻结基线 `release/v0.0.2` 与标签 `v0.0.2` 完整保留；如需回滚，先还原升级前备份的 `/data/device-sync.sqlite3`，切回容器镜像 `tracemason:v0.0.2` 并重装 `build 42` DMG。 |
| **`v0.0.3` → `v0.0.4` / `v0.0.4-fix-1`** | **100% 向前平滑兼容**：沿用既有服务端数据卷与客户端配置；本地 `knowledge_fts.sqlite3` 自动幂等扩展 `fresh_ms` / `query_ms` 分段耗时列，零数据丢失。 |
| **`v0.0.4-fix-1` → `v0.0.3`（回滚）** | 冻结基线 `release/v0.0.3` 与标签 `v0.0.3` 完整保留；卸载三端 MCP 装配后重装 `build 47` DMG 并将服务端容器切回 `tracemason:v0.0.3` 即可无损恢复。 |
| **`v0.0.4-fix-1` → `v0.0.5` / `v0.0.5-fix-1`** | **100% 向前平滑兼容**：沿用既有服务端数据卷、`/keys/master.key` 与客户端三端配置，零 Schema 破坏；`v0.0.5-fix-1` 自动幂等新增 `accounts.extra_headers_blob` 列与 `POST /device/providers/onboard`，对老客户端无感知。 |
| **`v0.0.5-fix-1` → `v0.0.5` / `v0.0.4-fix-1`（回滚）** | 冻结基线 `v0.0.5` / `v0.0.4-fix-1` 完整保留；重装 `build 57` 或 `build 53` DMG 并将服务端容器切回 `tracemason:v0.0.5` 或 `tracemason:v0.0.4` 即可无损恢复。 |
| **`v0.0.5-fix-2` → `v0.0.6`** | **100% 向前平滑兼容**：零数据库 Schema 变更、零破坏性配置迁移，沿用既有服务端数据卷（`accounts.sqlite3`、`privacy.sqlite3`、`device-sync.sqlite3`）、`/keys/master.key` 与客户端直连路由；服务端新增管理员鉴权接口 `GET /api/ops/weekly-digest`，客户端默认开启可一键暂停的静谧无感守护与增量知识保鲜。 |
| **`v0.0.6` → `v0.0.5-fix-2`（回滚）** | 冻结基线 `v0.0.5-fix-2` / `v0.0.5` 完整保留且数据卷 100% 互通；重装 `build 59` DMG 并将服务端容器切回 `tracemason:v0.0.5-fix-2` 即可无损恢复。 |
