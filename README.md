# TraceMason v0.0.8 统一文档、架构与交互原型

TraceMason `v0.0.8` 正式完成 **公有云生产落地（GCP `https://t.l2do.com`）、跨 `master.key` 便携加密迁移（`ADR-007` · `TMBAK1`）与主力客户端切换至官方 VS Code 插件 [`TraceMasonOne`](https://marketplace.visualstudio.com/items?itemName=TraceMason.tracemason-one)（`v0.0.4`）**，同时将原独立 macOS 客户端 `TraceMason-App` 正式退役归档至 `v0.0.7-legacy-final`（活跃治理体系正式切换为新三仓：`TraceMason-Service` + `TraceMasonOne` + `TraceMason-docs`）。

- **本地预览统一门户**：
  ```sh
  python3 -m http.server 8773
  ```
  启动后打开 `http://127.0.0.1:8773/`（入口 [index.html](index.html)）：
  - ① **产品交互原型**：[design/gemini-vision/index.html](design/gemini-vision/index.html)
  - ② **永久灵魂宪章与核心 ADR**：[design/soul-and-craft-charter.md](design/soul-and-craft-charter.md) · [ADR-005 直连网关与技能矩阵](design/adr-005-direct-gateway-codex-migration-skills.md) · [ADR-006 多客户端同步空间隔离](design/adr-006-sync-space-visibility-acl.md) · **[ADR-007 便携加密迁云与 VS Code MCP 接管](design/adr-007-portable-server-backup-and-mcp-takeover.md)**
  - ③ **系统架构总览（`v0.0.8`）**：[architecture.html](architecture.html)
  - ④ **演进架构与小版本路线图（`v0.0.3` → `v0.3.0`）**：[roadmap/v0.0.3-v0.3.0-personal-agent-evolution-spec.md](roadmap/v0.0.3-v0.3.0-personal-agent-evolution-spec.md) · [v0.0.8 迁云与切换设计](design/v0.0.8-server-migration-and-vscode-cutover-design.md) · [VS Code 客户端设计草案（已落地归档）](design/vscode-client-proposal.md)
  - ⑤ **公有云安全部署与运维**：**[GCP 公有云安全部署与运维指南（`t.l2do.com`）](deployment/gcp-public-cloud-deployment.md)**
  - ⑥ **专题技术规范**：[v0.0.2-product-design-spec.html](v0.0.2-product-design-spec.html)、[cli-takeover.html](cli-takeover.html)、[privacy-audit-spec.html](privacy-audit-spec.html)、[session-skill-sync-spec.html](session-skill-sync-spec.html)、[device-auth-spec.html](device-auth-spec.html)、[deploy-settings-spec.html](deploy-settings-spec.html)
  - ⑦ **版本管理、发布说明与不可变快照**：[versions/manifest.json](versions/manifest.json)、**[全仓已发布 Tag 总台账（`v0.0.1` ~ `v0.0.8` + `TraceMasonOne v0.0.4`）](releases/RELEASE_LEDGER.md)**、[v0.0.8 中英双语发布说明](releases/v0.0.8-release-notes.md)、[v0.0.8 验收标准](acceptance/v0.0.8-acceptance-criteria.md)、[v0.0.8 测试报告](acceptance/v0.0.8-test-report.md)、[v0.0.8 封板签收](acceptance/v0.0.8-release-signoff.md)（历史版本 `versions/v0.0.1-r1..r5/` 至 `versions/v0.0.7/` 全部不可变只读归档）
- 在仓库根目录运行 `npm test`（等价于 `node acceptance/verify_repairs.js`）可复查全部 26 项原型契约回归。
