# TraceMason 版本发布总台账（Release Ledger）

> **活跃三仓（唯一 `main` 主干）**：`TraceMason-Service`（`https://t.l2do.com`）、`TraceMasonOne`（VS Code Marketplace 主力客户端）、`TraceMason-docs`（单一架构与版本事实源）  
> **机器可读权威矩阵**：[`versions/release-matrix.json`](../versions/release-matrix.json) · **历史版本归档目录**：[`archive/history/`](../archive/history/)

---

## 一、现役生产封板基线（`v0.0.x` Final Baseline）

| 基线里程碑 | 主干分支 | `TraceMason-Service` | `TraceMasonOne`（主力客户端） | `TraceMason-docs` | 核心架构与线上产物 |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **`v0.0.11`** | `main` | Tag `v0.0.11`<br>（`80` 条 OpenAPI 3.1 路径 · Alembic `0003`） | **Tag `v0.0.8`** (`1dcc3b7`)<br>`TraceMason.tracemason-one@0.0.8`<br>（`78` 模块 `<= 600` LOC · `301 KiB` / `19` 载荷文件 · `0` 原生二进制） | Tag `v0.0.11`<br>（单一事实源矩阵 + 现役 `ADR-005..011`） | • **服务端**：Python 3.13 六边形双存储 `/api/v1`（`ADR-008`）+ React 19 6 路由控制塔 SPA（`ADR-009`）+ 一等公民 M:N 同步空间与原子迁移/交换（`ADR-010`）+ GCP `https://t.l2do.com`<br>• **客户端**：严格 TS 5.8 五层架构 + 4 类零双侧栏原生入口 + Worker/SQLite `Schema v4` 纳秒缓存 + 三端同构流式采集（`SCANNER_VERSION = 6`）+ 内置 `principal-output-gate` 通用种子技能 + MCP `2025-03-26` 五工具（`ADR-011`）<br>• **验真门禁**：语义事实源、跨栈 ADR、4 层零 Mock 对抗（`36/36`）、运行时性能（`17/17`）与精简封板门禁（`13/13`）全绿 |

- **当前基线配套文档**：[双语发布说明](v0.0.11-release-notes.md) · [现役基线验收契约](../acceptance/v0.0.11-acceptance-criteria.md) · [灵魂与工程宪章](../design/soul-and-craft-charter.md) · [`v0.1.0`–`v0.3.0` 演进路线图](../roadmap/v0.1.0-v0.3.0-architecture-roadmap.md)

---

## 二、历史演进归档索引（Read-Only Historical Milestones）

早期迭代说明、阶段测试记录与历史原型快照均已物理归档至 [`archive/history/`](../archive/history/)（原独立桌面端 `TraceMason-App` 已于 `v0.0.7-legacy-final` 正式退役封存）：

| 历史标签 | 归档日期 | `TraceMason-Service` | 客户端版本 | 关键演进节点摘要 | 归档记录 |
| :---: | :---: | :---: | :--- | :--- | :---: |
| `v0.0.10` | `2026-12-21` | `f6131a0` | `TraceMasonOne v0.0.5` (`f51f514`) | 生产并发同步幂等防 `500`、Nginx 分域限流与客户端 7 类资产状态对账 | [`archive/history/`](../archive/history/releases/v0.0.10-release-notes.md) |
| `v0.0.9` | `2026-12-20` | `517ae22` | `TraceMasonOne v0.0.4` (`a70b1f3`) | 服务端升级 Python 3.13 + FastAPI `/api/v1` OpenAPI 3.1 六边形双存储底座（`ADR-008`） | [`archive/history/`](../archive/history/releases/v0.0.9-release-notes.md) |
| `v0.0.8` | `2026-12-19` | `34007c6` | `TraceMasonOne v0.0.4` (`a70b1f3`) | 正式切换 VS Code Universal VSIX 为唯一主力客户端，上线 GCP `t.l2do.com` 强制 2FA 与 `TMBAK1` 迁云（`ADR-007`） | [`archive/history/`](../archive/history/releases/v0.0.8-release-notes.md) |
| `v0.0.7` | `2026-12-15` | `80b487e` | Legacy App `v0.0.7-legacy-final` | 多客户端同步空间复合主键、ACL 硬隔离与防探测 CAS（`ADR-006`） | [`archive/history/`](../archive/history/releases/v0.0.7-release-notes.md) |
| `v0.0.1`–`v0.0.6` | `2026-12-03`–`12-14` | `74d76cd`..`54bb21f` | Legacy App `build 30..61` | 早期直连网关、Codex 槽位锁定、跨端技能软链（`ADR-005`）与 MCP 基础召回探索 | [`archive/history/`](../archive/history/releases/) |
