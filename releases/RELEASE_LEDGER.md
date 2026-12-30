# TraceMason 版本发布总台账（Release Ledger）

> **活跃三仓（唯一 `main` 主干）**：`TraceMason-Service`（`https://t.l2do.com`）、`TraceMasonOne`（VS Code Marketplace 主力客户端）、`TraceMason-docs`（单一架构与版本事实源）  
> **机器可读权威矩阵**：[`versions/release-matrix.json`](../versions/release-matrix.json) · **历史版本归档目录**：[`archive/history/`](../archive/history/)

---

## 一、现役底座收官基线（`v0.0.x` Foundation Closure Baseline）

| 基线里程碑 | 主干分支 | `TraceMason-Service` | `TraceMasonOne`（主力客户端） | `TraceMason-docs` | 核心架构与交付产物 |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **`v0.0.12`** | `main` | `v0.0.12`<br>（`80` 条 OpenAPI 3.1 路径 · Alembic `0004`） | **`v0.0.10`**<br>`TraceMason.tracemason-one@0.0.10`<br>（`81` 模块 `<= 600` LOC · `308 KiB` / `19` 载荷文件 · `0` 原生二进制） | `v0.0.12`<br>（单一事实源矩阵 + 现役 `ADR-005..012`） | • **服务端**：Python 3.13 六边形双存储 `/api/v1`（`ADR-008`）+ DeepSeek V4（`deepseek-flash` 多模态 / `deepseek-v4-pro`）原生 `Responses` 与 `/catalog/{id}/codex` 1M 目录 + 多模态保真 `Responses ⇄ Chat Completions` 流式协议桥接 + 4 协议 `64 KiB` 零拷贝 SSE 用量与 TTFT 持久化（`ADR-012` · Alembic `0004`）+ React 19 6 路由控制塔 SPA（`ADR-009`）+ M:N 同步空间（`ADR-010`）<br>• **客户端**：严格 TS 5.8 五层架构 + 4 类零双侧栏原生入口 + SQLite `Schema v5` / `SCANNER_VERSION = 7` 三端 Subagent 因果图谱与原生 Memory 索引 + Claude 6 项双档变量同步（`OPUS -> deepseek-v4-pro`）+ 强制 `Paths:` 作用域规则契约 + 内置 `principal-output-gate` 种子技能 + MCP `2025-03-26` 五工具（`ADR-011/012`）<br>• **验真门禁**：语义事实源（`8/8`）、跨栈 ADR（`12/12`）、4 层零 Mock 对抗（`39/39`）、运行时性能（`17/17`）与封板总门禁（`13/13`）全绿 |

- **当前基线配套文档**：[双语发布说明](v0.0.12-release-notes.md) · [现役基线验收契约](../acceptance/v0.0.12-acceptance-criteria.md) · [灵魂与工程宪章](../design/soul-and-craft-charter.md) · [`v0.0.12`–`v0.3.0` 五平面演进蓝图](../roadmap/v0.1.0-v0.3.0-architecture-roadmap.md)

---

## 二、历史演进归档索引（Read-Only Historical Milestones）

早期迭代说明、阶段验收契约与历史原型快照均已物理归档至 [`archive/history/`](../archive/history/)（原独立桌面端 `TraceMason-App` 已于 `v0.0.7-legacy-final` 正式退役封存）：

| 历史标签 | 归档日期 | `TraceMason-Service` | 客户端版本 | 关键演进节点摘要 | 归档记录 |
| :---: | :---: | :---: | :--- | :--- | :---: |
| `v0.0.11` | `2026-12-27` | `0f910e0` | `TraceMasonOne v0.0.8` (`1dcc3b7`) | React 19 控制塔 SPA、M:N 同步空间原子迁移/交换、严格 TS 5.8 重构与双层 6 技能唯一 `main` 净仓（`ADR-009..011`） | [`archive/history/`](../archive/history/releases/v0.0.11-release-notes.md) |
| `v0.0.10` | `2026-12-21` | `f6131a0` | `TraceMasonOne v0.0.5` (`f51f514`) | 生产并发同步幂等防 `500`、Nginx 分域限流与客户端 7 类资产状态对账 | [`archive/history/`](../archive/history/releases/v0.0.10-release-notes.md) |
| `v0.0.9` | `2026-12-20` | `517ae22` | `TraceMasonOne v0.0.4` (`a70b1f3`) | 服务端升级 Python 3.13 + FastAPI `/api/v1` OpenAPI 3.1 六边形双存储底座（`ADR-008`） | [`archive/history/`](../archive/history/releases/v0.0.9-release-notes.md) |
| `v0.0.8` | `2026-12-19` | `34007c6` | `TraceMasonOne v0.0.4` (`a70b1f3`) | 正式切换 VS Code Universal VSIX 为唯一主力客户端，上线 GCP `t.l2do.com` 强制 2FA 与 `TMBAK1` 迁云（`ADR-007`） | [`archive/history/`](../archive/history/releases/v0.0.8-release-notes.md) |
| `v0.0.7` | `2026-12-15` | `80b487e` | Legacy App `v0.0.7-legacy-final` | 多客户端同步空间复合主键、ACL 硬隔离与防探测 CAS（`ADR-006`） | [`archive/history/`](../archive/history/releases/v0.0.7-release-notes.md) |
| `v0.0.1`–`v0.0.6` | `2026-12-03`–`12-14` | `74d76cd`..`54bb21f` | Legacy App `build 30..61` | 早期直连网关、Codex 槽位锁定、跨端技能软链（`ADR-005`）与 MCP 基础召回探索 | [`archive/history/`](../archive/history/releases/) |
