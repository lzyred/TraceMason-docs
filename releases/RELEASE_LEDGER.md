# TraceMason 已发布版本总台账（三仓 Tag 映射与产物校验）

> **更新时间**：2026-12-08  
> **覆盖仓库**：`TraceMason-Service`、`TraceMason-App`、`TraceMason-docs`  
> **当前最新冻结标签**：`v0.0.2`（`build 42`） · **历史基线标签**：`v0.0.1`（`build 30`）

---

## 一、三仓 Tag 与精确 Commit 基线矩阵

| 发布 Tag | 冻结分支 | 冻结时间 | `TraceMason-Service` | `TraceMason-App` | `TraceMason-docs` | 核心产物 | 状态 |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- | :---: |
| **`v0.0.1`** | `release/v0.0.1` | `2026-12-03 10:07 +0800` | `74d76cd` | `cb78a55`（`build 30`） | `3cd347d` | Universal DMG `build 30`（12 MB）+ Docker `tracemason:v0.0.1` | 已冻结（不可变） |
| **`v0.0.2`** | `release/v0.0.2` | `2026-12-08 20:08 +0800` | `590c093` | `8e9ccf8`（`build 42`） | `4e79c39` | Universal DMG `build 42`（10 MB）+ Docker `tracemason:v0.0.2` | 当前最新冻结版 |

> **注**：除正式发布标签外，`TraceMason-Service` 与 `TraceMason-App` 另保留早期历史快照标签 `pre-r3-snapshot`（仅作 `v0.0.1-r3` 前回溯参考，不作为对外发布版本）。

---

## 二、两版发布产物校验和与验收记录

### 1. `v0.0.2`（当前正式版 · 2026-12-08）
- **版本定位**：透明观察代理网关、零隔离本机 CLI 接管、真流式 SSE 桥接与菜单栏常驻、双端 Skill Hub 统一口径与 PreScan 闭环、中英双语、架构评审 9 项缺陷清零及「曜石月白玄玉太极」全端品牌视觉统一。
- **macOS Client Mini Universal DMG (`x86_64` + `arm64`)**：
  - 文件：`TraceMason-App/dist/TraceMason-Client-Mini-0.0.2-build42-macOS-universal.dmg`（`10M`，`build 42`）
  - SHA-256：`b3e1e7da17a14c59298566f3ab792fac8b9afb5bb70583fc0c02ce874f133881`（`hdiutil verify` VALID）
- **Server Docker 镜像**：
  - 镜像：`tracemason:v0.0.2`
  - Digest：`sha256:321f1ded8143c088c168bc8a49bbdce7bdda10ecd4cdd0615c281de70b08e8b2`（`running (healthy)`）
- **门禁与评审**：Track A `15/15 PASS (0 warnings)` + 全栈运行时探针 `26/26 PASS` + Track B 6 角色评审委员会全票 `GO`（0 延后项）。
- **关联文档**：[v0.0.2 发布说明](v0.0.2-release-notes.md) · [v0.0.2 测试报告](../acceptance/v0.0.2-test-report.md) · [v0.0.2 封板签收](../acceptance/v0.0.2-release-signoff.md) · [v0.0.2 冻结快照](../versions/v0.0.2/architecture.html)

### 2. `v0.0.1`（初代正式封板基线 · 2026-12-03）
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
| **`v0.0.2` → `v0.0.3+`（演进规划）** | 详见 [v0.0.3–v0.3.0 个人智能体演进架构与路线图](../roadmap/v0.0.3-v0.3.0-personal-agent-evolution-spec.md)：云端扩展 6 类一等资产与 3 级作用域，保持 `v0.0.2` 老客户端同步零回归。 |
