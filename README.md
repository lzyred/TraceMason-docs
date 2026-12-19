# TraceMason v0.0.6 统一文档与交互原型

> **方案评审** · [VS Code 插件与跨工具接力设计草案](design/vscode-client-proposal.md)（独立探索，未纳入 v0.0.6 交付）
TraceMason `v0.0.6` 的自动化无感体验与自治自愈闭环（`AmbientAutopilotEngine`、`FSEvents` 1.5s 增量索引与空闲 WAL 维护、Shannon 熵低噪预检与 `15s→300s` 弹性队列、纯本地跨端延续建议与双端 7 日静谧概览 `/api/ops/weekly-digest`）、永久灵魂宪章（`Apple 原生质感 × 全球顶级云服务秩序`）、`ADR-005` 永久不变量、云级三层配置解耦、GB 级 O(1) 流式分片默认不限上传、三端统一「官方订阅登录 + 直连服务端 / API」、跨端 MCP 实时召回与热接力、6 类一等资产底座与不可变历史快照已整合至统一门户入口（当前版本：**`v0.0.6`**）。

- **本地预览统一门户**：
  ```sh
  python3 -m http.server 8773
  ```
  启动后打开 `http://127.0.0.1:8773/`（入口 [index.html](index.html)）：
  - ① **产品交互原型**：[design/gemini-vision/index.html](design/gemini-vision/index.html)
  - ② **永久灵魂与工程工艺宪章（`v0.0.5`+）**：[design/soul-and-craft-charter.md](design/soul-and-craft-charter.md) · [ADR-005 永久不变量](design/adr-005-direct-gateway-codex-migration-skills.md)
  - ③ **系统架构总览（`v0.0.6`）**：[architecture.html](architecture.html)
  - ④ **演进架构与小版本路线图（`v0.0.3` → `v0.3.0`）**：[roadmap/v0.0.3-v0.3.0-personal-agent-evolution-spec.md](roadmap/v0.0.3-v0.3.0-personal-agent-evolution-spec.md)
  - ⑤ **基线设计总规范与缺陷台账（`v0.0.2`）**：[v0.0.2-product-design-spec.html](v0.0.2-product-design-spec.html)、[acceptance/v0.0.2-execution-plan.md](acceptance/v0.0.2-execution-plan.md)、[acceptance/v0.0.2-defect-ledger.md](acceptance/v0.0.2-defect-ledger.md)
  - ⑥ **五大专题规范与公有云部署**：[cli-takeover.html](cli-takeover.html)、[privacy-audit-spec.html](privacy-audit-spec.html)、[session-skill-sync-spec.html](session-skill-sync-spec.html)、[device-auth-spec.html](device-auth-spec.html)、[deploy-settings-spec.html](deploy-settings-spec.html)、**[GCP 公有云安全部署与运维指南（`t.l2do.com`）](deployment/gcp-public-cloud-deployment.md)**
  - ⑦ **版本管理、发布说明与不可变快照**：[versions/manifest.json](versions/manifest.json)、[三仓已发布 Tag 总台账（`v0.0.1` ~ `v0.0.6`）](releases/RELEASE_LEDGER.md)、[v0.0.6 中英双语发布说明](releases/v0.0.6-release-notes.md)、[v0.0.6 测试报告](acceptance/v0.0.6-test-report.md)、[v0.0.6 签收](acceptance/v0.0.6-release-signoff.md)、[v0.0.5 发布说明](releases/v0.0.5-release-notes.md)、[v0.0.4 发布说明](releases/v0.0.4-release-notes.md)、[v0.0.3 发布说明](releases/v0.0.3-release-notes.md)、[v0.0.2 发布说明](releases/v0.0.2-release-notes.md)、[v0.0.1 发布说明](releases/v0.0.1-release-notes.md)（已不可变归档 `versions/v0.0.6/`、`versions/v0.0.5/`、`versions/v0.0.4/`、`versions/v0.0.3/`、`versions/v0.0.2/` 与 `versions/v0.0.1-r1..r5/`）
- 在仓库根目录运行 `npm test`（等价于 `node acceptance/verify_repairs.js`）可复查全部 26 项原型契约回归。
