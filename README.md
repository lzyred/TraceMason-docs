# TraceMason v0.0.4 统一文档与交互原型

TraceMason `v0.0.4` 的跨端 MCP 实时召回与热接力（`tracemason-mcp` Stdio 3 工具）、6 类一等资产底座、个人智能体演进规范、系统架构、历史版本设计总规范、五大专题规范、封板签收报告与不可变历史快照已整合至统一门户入口（当前版本：**`v0.0.4`**）。

- **本地预览统一门户**：
  ```sh
  python3 -m http.server 8773
  ```
  启动后打开 `http://127.0.0.1:8773/`（入口 [index.html](index.html)）：
  - ① **产品交互原型**：[design/gemini-vision/index.html](design/gemini-vision/index.html)
  - ② **系统架构总览（`v0.0.4`）**：[architecture.html](architecture.html)
  - ③ **演进架构与小版本路线图（`v0.0.3` → `v0.3.0`）**：[roadmap/v0.0.3-v0.3.0-personal-agent-evolution-spec.md](roadmap/v0.0.3-v0.3.0-personal-agent-evolution-spec.md)
  - ④ **基线设计总规范与缺陷台账（`v0.0.2`）**：[v0.0.2-product-design-spec.html](v0.0.2-product-design-spec.html)、[acceptance/v0.0.2-execution-plan.md](acceptance/v0.0.2-execution-plan.md)、[acceptance/v0.0.2-defect-ledger.md](acceptance/v0.0.2-defect-ledger.md)
  - ⑤ **五大专题规范**：[cli-takeover.html](cli-takeover.html)、[privacy-audit-spec.html](privacy-audit-spec.html)、[session-skill-sync-spec.html](session-skill-sync-spec.html)、[device-auth-spec.html](device-auth-spec.html)、[deploy-settings-spec.html](deploy-settings-spec.html)
  - ⑥ **版本管理、发布说明与不可变快照**：[versions/manifest.json](versions/manifest.json)、[三仓已发布 Tag 总台账（`v0.0.1` / `v0.0.2` / `v0.0.3`）](releases/RELEASE_LEDGER.md)、[v0.0.4 中英双语发布说明](releases/v0.0.4-release-notes.md)、[v0.0.4 测试报告](acceptance/v0.0.4-test-report.md)、[v0.0.4 签收](acceptance/v0.0.4-release-signoff.md)、[v0.0.3 发布说明](releases/v0.0.3-release-notes.md)、[v0.0.2 发布说明](releases/v0.0.2-release-notes.md)、[v0.0.1 发布说明](releases/v0.0.1-release-notes.md)（已不可变归档 `versions/v0.0.4/`、`versions/v0.0.3/`、`versions/v0.0.2/` 与 `versions/v0.0.1-r1..r5/`）
- 在仓库根目录运行 `npm test`（等价于 `node acceptance/verify_repairs.js`）可复查全部 26 项原型契约回归。
