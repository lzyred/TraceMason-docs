# TraceMason 产品灵魂与工程宪章（现役双端永久基准）

> **现役基线**：`TraceMason-Service v0.0.12`（`https://t.l2do.com`） + `TraceMasonOne v0.0.10`（VS Code Marketplace `TraceMason.tracemason-one`）  
> **核心信仰**：**「外如 Apple 原生应用般静谧、通透、直觉、润物无声；内如全球顶级云服务（AWS / 阿里云）般秩序井然、默认安全、自治自愈、坚如磐石。」**

---

## 一、双端产品定位与工程标杆（不可偏移）

TraceMason 聚焦服务 **「1 个高标准开发者 + 3 个异构编码智能体（Claude Code / OpenAI Codex / Google Antigravity）× 多台开发设备」**，提供控制面线路治理、零知识 `TME1` 端到端加密多空间同步与跨端认知记忆总线。

| 现役载体 / 层级 | 标杆参照 | 必须达成的气质与标准 | 严禁出现的反模式 |
| :--- | :--- | :--- | :--- |
| **主力客户端（`TraceMasonOne` VS Code 通用插件）** | **官方 Claude Code / Codex 插件 × Apple 克制美学** | 零原生二进制 Universal VSIX（`<= 500 KB`，冷激活 `< 80ms`）；右上角 `editor/title` 图标 + 左侧零双侧栏自动收起启动器 + `Cmd+Alt+M` + `StatusBar`/`QuickPick`/`vscode.diff`；React 19 `100% --vscode-*` 3 组×6 项固定左栏工作台；后台 Worker 扫描与 SQLite 纳秒缓存确保 600MB+ 日志零阻塞 | 假原生 Webview 侧栏、双侧栏重叠、顶部重复 `.top-tabs`、全量 DOM 清空重绘、主线程同步全盘扫描引发 `UNRESPONSIVE`、内置臃肿聊天框 |
| **云端控制塔（`TraceMason-Service/web-src`）** | **Linear / Vercel × 云管控台秩序** | React 19 + TypeScript 5.8 + Tailwind v4 + TanStack Router/Query + 零 React 耦合 OpenAPI 3.1 SDK + 单连接被动 SSE；3 组×6 路由（`/` 总览、`/providers`、`/gateway`、`/vault`、`/devices`、`/settings`）与 `⌘K` 命令面板；严苛零内联 CSP | 旧 `/api/*` 裸请求、`!important` 补丁叠写、`dangerouslySetInnerHTML`、内联 `style={{...}}`、外链 CDN、30 秒定时轮询 |
| **后端与跨端架构底座** | **2026 六边形模块化单体（Well-Architected）** | Python 3.13 + `uv` + FastAPI `/api/v1/*`（`80` 条 OpenAPI 3.1 路径、RFC 9457、UUIDv7、Cursor 分页）+ 全异步双存储端口（`SQLite/LocalFS/Memory` ⇄ `PostgreSQL 17/S3/Redis 7`）；双端全部手写模块严格 `<= 600` LOC | 上帝大文件（`> 600` LOC）、字符串反射调用、散落业务 DDL、关系库直接存大二进制 BLOB、暴露本地中继端口 |
| **双层正交 AI 技能治理** | **通用可移植护栏 × 项目专属确定性门禁** | **通用层**（`principal-output-gate` 内置随插件跨机同步 + `enterprise-backend-architecture`）与 **TraceMason 专属层**（`tracemason-precode-spec` / `tracemason-vscode-architecture` / `tracemason-ui-craft` / `tracemason-verify-and-release`）职责正交、100% 绑定现役真代码 | 通用技能混入项目私有路径、专属门禁校验退役归档代码（假绿僵尸测试）、大厂 PMO 签收公文仪式、事后被动回放伪需求 |

---

## 二、三层渐进式披露与自然人话词典（L1 / L2 / L3 硬规范）

1. **L1（3 秒安心总览）**：只展示「当前是否一切正常」+「最多 1 个主动作」；绝不在主标题或一级徽章堆叠调试指标、协议名或底层哈希。
2. **L2（有序工作区与滑出抽屉）**：单行状态徽章 **≤ 2 个**，单视口严格 **1 个主按钮**，中文字号底线 `>= 12px`（正文 `14px`），所有指标启用 `tabular-nums`，中英双语词典编译期 `100%` 对称且英文模式零中文残留。
3. **L3（按需展开「技术详情 / Technical Details」）**：协议参数、密钥指纹、Client ID、`error_signature` 哈希、SQLite WAL 指标与原始 TOML/JSON Diff 收纳在折叠区或原生 `vscode.diff`。

| 底层工程概念（禁入 L1 主文案） | L1 中文自然人话 | L1 英文自然人话 |
| :--- | :--- | :--- |
| `TME1` / `ChaCha20-Poly1305` / `AES-256-GCM` | 端到端加密保护 | End-to-End Encrypted |
| `PreScan` 敏感命中暂缓 | 隐私保护已暂缓（待人工核对） | Held by Privacy Check |
| `mcpStdio.cjs` (`MCP 2025-03-26`) / `FTS5` | 跨端记忆与热接力连接 | Cross-Client Memory Link |
| `base_revision` HTTP 409 | 云端存在更新版本 | Newer Cloud Version |
| `tmfp_<hex>` / `key_fingerprint` | 设备标识 / 密钥指纹校验 | Device ID / Key Fingerprint |

---

## 三、现役永久架构红线索引（`ADR-005` – `ADR-012`）

- **[ADR-005](adr-005-direct-gateway-codex-migration-skills.md)**：三端 CLI 默认直连服务端（`INV-DIRECT-01`，零本地中继进程）、Codex 槽位名持久化锁定与 `extra_headers` 加密托管（`INV-CODEX-SLOT-01`）、项目技能与全局软链作用域分离（`INV-SKILL-SCOPE-01`）、原生技能日志化原子收编（`INV-SKILL-ADOPT-01`）。
- **[ADR-006](adr-006-sync-space-visibility-acl.md) & [ADR-010](adr-010-sync-space-mn-bindings-and-migration.md)**：新建设备默认物化专属 `private:<client_id>` 私有空间（零隐身分区）、M:N 主可写+多挂载空间绑定、空间级复合主键、防存在性探测 CAS 引用表与带冲突预检/密钥指纹校验的原子迁移交换。
- **[ADR-007](adr-007-portable-server-backup-and-mcp-takeover.md)**：`TMBAK1` 流式重封装加密迁云（环境安全配置硬隔离）、分片抗反代上传、原生 MCP 平滑接管与内置 `principal-output-gate` 种子技能（`Seed-Once + Cloud-First`）。
- **[ADR-008](adr-008-enterprise-api-v1-dual-storage-architecture.md) & [ADR-009](adr-009-web-console-modern-spa-openapi-sdk-sse.md)**：契约先行 OpenAPI 3.1（`80` 路径）、RFC 9457、UUIDv7、全异步双存储六边形端口、原生 OpenTelemetry `gen_ai.*` 脱敏观测与零耦合 OpenAPI SDK + 单连接被动 SSE 控制塔 SPA。
- **[ADR-011](adr-011-tracemason-one-ts-native-sdk-mcp.md)**：`TraceMasonOne` 严格 TypeScript 5.8 五层架构（`81` 模块 `<= 600` LOC）、4 类零双侧栏原生入口、双向 `requestId` 增量域事件 RPC、三端同构流式采集与零依赖 MCP `2025-03-26` 五工具引擎。
- **[ADR-012](adr-012-protocol-bridge-otel-usage-subagent-graph.md)**：网关 `Responses ⇄ Chat Completions` 流式协议桥接与无状态 `400` 防呆（`INV-PROTO-BRIDGE-01`）、Claude 5 层模型变量原子同步与回退（`INV-CLAUDE-TIER-ENV-01`）、4 协议 `64 KiB` 零拷贝 SSE 用量落库（`INV-GENAI-USAGE-01` · Alembic `0004`）、SQLite `Schema v5` / `SCANNER_VERSION = 7` 三端 Subagent 因果图谱与单工具原生 Memory 穿透召回（`INV-SUBAGENT-GRAPH-01`），以及强制相对路径 Glob 作用域且零时间戳的规则契约（`INV-SCOPED-RULE-01`）。
