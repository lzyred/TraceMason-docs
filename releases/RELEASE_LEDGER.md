# TraceMason 已发布版本总台账（三仓 Tag 映射与产物校验）

> **更新时间**：2026-12-13  
> **覆盖仓库**：`TraceMason-Service`、`TraceMason-App`、`TraceMason-docs`  
> **当前最新正式封板基线**：`v0.0.5`（`build 57`） · **历史封板基线**：`v0.0.4-fix-1`（`build 53`）、`v0.0.4`（`build 52`）、`v0.0.3`（`build 47`）、`v0.0.2`（`build 42`）、`v0.0.1`（`build 30`）

---

## 一、三仓 Tag 与精确 Commit 基线矩阵

| 发布 Tag | 冻结/维护分支 | 冻结时间 | `TraceMason-Service` | `TraceMason-App` | `TraceMason-docs` | 核心产物 | 状态 |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- | :---: |
| **`v0.0.1`** | `release/v0.0.1` | `2026-12-03 10:07 +0800` | `74d76cd` | `cb78a55`（`build 30`） | `3cd347d` | Universal DMG `build 30`（12 MB）+ Docker `tracemason:v0.0.1` | 已冻结（不可变） |
| **`v0.0.2`** | `release/v0.0.2` | `2026-12-08 20:08 +0800` | `590c093` | `8e9ccf8`（`build 42`） | `4e79c39` | Universal DMG `build 42`（10 MB）+ Docker `tracemason:v0.0.2` | 已冻结（不可变） |
| **`v0.0.3`** | `release/v0.0.3` | `2026-12-09 20:50 +0800` | `455f821` | `7bd7d17`（`build 47`） | `45153bd` | Universal DMG `build 47`（11 MB）+ Docker `tracemason:v0.0.3` | 已冻结（不可变） |
| **`v0.0.4`** | `release/v0.0.4` | `2026-12-10 22:35 +0800` | `af76836` | `a558381`（`build 52`） | `295e300` | Universal DMG `build 52`（13 MB）+ Docker `tracemason:v0.0.4` | 已冻结（不可变） |
| **`v0.0.4-fix-1`** | `fix/v0.0.4-fix-1` | `2026-12-11` | `af76836`（沿用 `v0.0.4`） | `0c26677`（`build 53`） | `9aeff8a` | Universal DMG `build 53`（13 MB）+ Docker `tracemason:v0.0.4` | 已冻结（不可变） |
| **`v0.0.5`** | `release/v0.0.5` | `2026-12-13` | `8256204` | `636939b`（`build 57`） | `release/v0.0.5`（见 `v0.0.5` Tag） | Universal DMG `build 57`（14 MB）+ Docker `tracemason:v0.0.5` | 当前正式封板 |

> **注**：除正式发布标签外，`TraceMason-Service` 与 `TraceMason-App` 另保留早期历史快照标签 `pre-r3-snapshot`（仅作 `v0.0.1-r3` 前回溯参考，不作为对外发布版本）。

---

## 二、各版发布产物校验和与验收记录

### 0A. `v0.0.5`（当前正式封板基线 · 2026-12-13）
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
| **`v0.0.4-fix-1` → `v0.0.5`** | **100% 向前平滑兼容**：沿用既有服务端数据卷、`/keys/master.key` 与客户端三端配置，零 Schema 破坏；新增 `/api/ops/health-summary`、`/api/settings/runtime` 热配置与 `X-Request-Id` 追踪头对老客户端无感知。 |
| **`v0.0.5` → `v0.0.4-fix-1`（回滚）** | 冻结基线 `v0.0.4` / `v0.0.4-fix-1` 完整保留；重装 `build 53` DMG 并将服务端容器切回 `tracemason:v0.0.4` 即可无损恢复。 |
| **`v0.0.5` → `v0.0.6`（后续演进）** | 详见 [灵魂宪章](../design/soul-and-craft-charter.md) 与 [v0.0.3–v0.3.0 路线图](../roadmap/v0.0.3-v0.3.0-personal-agent-evolution-spec.md)：下一阶段 `v0.0.6` 聚焦自动化无感体验与自治自愈闭环。 |
