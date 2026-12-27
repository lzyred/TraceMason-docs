# TraceMason 单一架构事实源与演进文档 (`v0.0.11` · `TraceMasonOne v0.0.8`)

本仓库是 TraceMason 活跃三仓（`TraceMason-Service`、`TraceMasonOne`、`TraceMason-docs`）的 **唯一架构、契约、运维与版本事实源**：

- **云端控制塔与隐私网关（`TraceMason-Service v0.0.11` · 现网 `https://t.l2do.com`）**：2026 六边形模块化后端（`ADR-008` · Python 3.13 · FastAPI · **80 条** OpenAPI 3.1.0 契约 · RFC 9457 · UUIDv7 · 全异步双存储）+ 现代 React 19 控制塔 SPA（`ADR-009`）+ 同步空间一等公民与 M:N 绑定迁移（`ADR-010`）+ 公有云强制 TOTP 2FA 与 `TMBAK1` 加密迁云（`ADR-007`）。
- **主力客户端（[`TraceMasonOne`](https://marketplace.visualstudio.com/items?itemName=TraceMason.tracemason-one) `v0.0.8` · `ADR-011`）**：严格 TypeScript 5.8 五层架构（全模块 `<= 600` LOC、零原生二进制 Universal VSIX）、右上角 `editor/title` 图标 + 左侧零双侧栏启动器 + `Cmd+Alt+M`、内置 **`principal-output-gate`** 通用质量门禁种子技能（支持三端全局软链与 `TME1` 云端优先同步）、Worker + SQLite WAL/FTS5 三端全量流式索引与 MCP `2025-03-26`（5 工具）。
- **退役历史归档**：原独立 macOS 客户端 `TraceMason-App` 已正式封存于 `v0.0.7-legacy-final`；`v0.0.8` 之前的早期 HTML 专题稿与旧路线图统一归档于 [`archive/pre-v0.0.8/`](archive/pre-v0.0.8/)。

---

## 核心导航目录

1. **机器单一版本矩阵与发布总台账**：
   - [versions/release-matrix.json](versions/release-matrix.json) · [versions/manifest.json](versions/manifest.json) · [releases/RELEASE_LEDGER.md](releases/RELEASE_LEDGER.md) · [releases/v0.0.11-release-notes.md](releases/v0.0.11-release-notes.md)
2. **灵魂宪章与现役架构决议（`ADR-005` – `ADR-011`）**：
   - [灵魂与工程宪章](design/soul-and-craft-charter.md)
   - [ADR-005 直连服务端默认传输、Codex 槽位锁定与跨端技能矩阵](design/adr-005-direct-gateway-codex-migration-skills.md)
   - [ADR-006 多客户端同步空间可见性隔离与抗探测 CAS](design/adr-006-sync-space-visibility-acl.md)
   - [ADR-007 `TMBAK1` 跨主密钥便携迁云与原生 MCP 接管](design/adr-007-portable-server-backup-and-mcp-takeover.md)
   - [ADR-008 2026 企业级 `/api/v1` 与全异步双存储六边形底座](design/adr-008-enterprise-api-v1-dual-storage-architecture.md)
   - [ADR-009 个人 AI 控制塔现代 React 19 SPA（OpenAPI SDK + 单一 SSE）](design/adr-009-web-console-modern-spa-openapi-sdk-sse.md)
   - [ADR-010 同步空间一等公民化、M:N 绑定与原子迁移交换](design/adr-010-sync-space-mn-bindings-and-migration.md)
   - [ADR-011 `TraceMasonOne` 原生 TypeScript 五层架构与 MCP 2025-03-26](design/adr-011-tracemason-one-ts-native-sdk-mcp.md)
3. **演进路线图与公有云运维**：
   - **[`v0.1.0` – `v0.3.0` 架构演进路线图（Universal VSIX × Cloud 基线）](roadmap/v0.1.0-v0.3.0-architecture-roadmap.md)**
   - **[GCP 公有云零信任部署与运维指南（`t.l2do.com`）](deployment/gcp-public-cloud-deployment.md)**
4. **本地门户预览与一致性门禁**：
   ```sh
   npm test                     # 校验 release-matrix、manifest、台账、门户链接与快照 SHA-256 零漂移
   python3 -m http.server 8773  # 浏览器访问 http://127.0.0.1:8773/ 查看 index.html 与 architecture.html
   ```
