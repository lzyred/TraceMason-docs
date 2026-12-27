# TraceMason 单一架构事实源与演进文档 (`Service v0.0.11` · `TraceMasonOne v0.0.8`)

本仓库是 TraceMason 现役三仓（`TraceMason-Service`、`TraceMasonOne`、`TraceMason-docs`）的 **唯一架构契约、运维规范与版本事实源**。所有现役目录与线上生产代码保持 `1:1` 语义对齐，早期历史版本与过渡文档统一物理隔离在只读 [`archive/`](archive/) 目录下。

---

## 一、现役生产基线概览

1. **云端控制塔与隐私网关（`TraceMason-Service v0.0.11` · 现网 `https://t.l2do.com`）**：
   - Python 3.13 + `uv` + FastAPI 六边形模块化单体（`ADR-008` · **80 条** OpenAPI 3.1.0 路径，含 **78 条** `/api/v1/*` + `/healthz` + `/readyz` · RFC 9457 · UUIDv7 · 全异步 `SQLite/LocalFS/Memory` ⇄ `PostgreSQL 17/S3/Redis 7` 双存储端口）。
   - React 19 + TypeScript 5.8 + Tailwind v4 控制塔 SPA（`ADR-009` · 6 大路由 + `⌘K` 命令面板 + 零耦合 OpenAPI SDK + 单连接被动 SSE + 严苛零内联 CSP）。
   - 同步空间一等公民与 M:N 多对多绑定、冲突预检原子迁移/交换（`ADR-010` · Alembic `0003`）+ 公有云强制 TOTP 2FA 与 `TMBAK1` 流式加密迁云（`ADR-007`）。
2. **主力客户端（[`TraceMasonOne`](https://marketplace.visualstudio.com/items?itemName=TraceMason.tracemason-one) `v0.0.8` · `ADR-011`）**：
   - 严格 TypeScript 5.8 五层架构（**78 个**手写模块全部 `<= 600` LOC，`301 KiB` / `19` 个 `extension/` 载荷文件，`0` 原生二进制 Universal VSIX）。
   - 4 类零双侧栏原生入口（右上角 `editor/title` 品牌图标 + 左侧自动收起 `tracemasonOne.launcher` + `Cmd+Alt+M` + `StatusBar`/`QuickPick`/`vscode.diff`）+ 单左栏 3 组×6 项 React 19 `--vscode-*` 工作台。
   - 后台 Worker + SQLite WAL/FTS5（`Schema v4`）三端同构流式采集（`SCANNER_VERSION = 6`）、内置 **`principal-output-gate`** 通用质量门禁种子技能（`Seed-Once + Cloud-First`）与零依赖 MCP `2025-03-26`（5 工具）。

---

## 二、权威文档目录结构（零历史噪音）

- **机器单一版本事实源**：
  - [versions/release-matrix.json](versions/release-matrix.json) · [versions/manifest.json](versions/manifest.json)
- **灵魂宪章与现役永久架构决议（`ADR-005` – `ADR-011`）**：
  - [产品灵魂与工程宪章](design/soul-and-craft-charter.md)
  - [ADR-005 默认直连服务端、Codex 槽位锁定与跨端技能矩阵语义](design/adr-005-direct-gateway-codex-migration-skills.md)
  - [ADR-006 多客户端同步空间隔离、全链路 ACL 与防探测 CAS](design/adr-006-sync-space-visibility-acl.md)
  - [ADR-007 `TMBAK1` 加密迁云、原生 MCP 接管与内置种子技能](design/adr-007-portable-server-backup-and-mcp-takeover.md)
  - [ADR-008 2026 企业级 `/api/v1` OpenAPI 3.1 与全异步双存储六边形底座](design/adr-008-enterprise-api-v1-dual-storage-architecture.md)
  - [ADR-009 个人 AI 控制塔现代 React 19 SPA（OpenAPI SDK + 被动 SSE）](design/adr-009-web-console-modern-spa-openapi-sdk-sse.md)
  - [ADR-010 同步空间一等公民化、M:N 绑定与原子迁移交换](design/adr-010-sync-space-mn-bindings-and-migration.md)
  - [ADR-011 `TraceMasonOne` 严格 TS 5.8 五层架构、三端流式采集与 MCP 2025-03-26](design/adr-011-tracemason-one-ts-native-sdk-mcp.md)
- **下一里程碑 Pre-Code 预锁契约（`v0.0.12` 底座收官 × `TraceMasonOne v0.0.9`）**：
  - [`v0.0.12` 底座收官产品设计规范](design/v0.0.12-foundation-closure-design.md) · [ADR-012 协议桥接、4 协议 OTel 用量持久化与 Subagent 图谱](design/adr-012-protocol-bridge-otel-usage-subagent-graph.md) · [`v0.0.12` 预锁验收契约（`PRE-CODE LOCKED`）](acceptance/v0.0.12-acceptance-criteria.md)
- **现役基线验收、发布与运维**：
  - [现役三仓统一基线验收契约](acceptance/v0.0.11-acceptance-criteria.md) · [双语发布说明](releases/v0.0.11-release-notes.md) · [版本总台账](releases/RELEASE_LEDGER.md)
  - [`v0.0.12` – `v0.3.0` 五平面完整架构演进蓝图](roadmap/v0.1.0-v0.3.0-architecture-roadmap.md) · [GCP 公有云零信任部署与运维指南](deployment/gcp-public-cloud-deployment.md)
- **可视化静态门户与历史归档**：
  - [统一文档门户 `index.html`](index.html) · [现役架构全景 `architecture.html`](architecture.html) · [只读历史归档 `archive/`](archive/)

---

## 三、本地一致性验证

```sh
npm test                     # 校验 release-matrix、manifest、台账、门户链接与零历史残留
python3 -m http.server 8773  # 浏览器访问 http://127.0.0.1:8773/ 预览静态架构门户
```
