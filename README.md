# TraceMason v0.0.11 统一文档、架构与交互原型

TraceMason `v0.0.11`（服务端与文档 `v0.0.11` · 主力 VS Code 官方商店插件 [`TraceMasonOne`](https://marketplace.visualstudio.com/items?itemName=TraceMason.tracemason-one) `v0.0.6`）完成 **个人 AI 基础设施控制塔现代 SPA 重构（`ADR-009`）**、**同步空间一等公民化 / M:N 多设备绑定 / 原子迁移交换（`ADR-010`）**、**模型渠道两步向导与探测闭环**，以及 **`TraceMasonOne v0.0.6` 多空间同步协议与迁移零冲突采纳（Wave 1–4 全量 26 项闭环）**。

- **本地预览统一门户**：
  ```sh
  python3 -m http.server 8773
  ```
  启动后打开 `http://127.0.0.1:8773/`（入口 [index.html](index.html)）：
  - ① **产品交互原型**：[design/gemini-vision/index.html](design/gemini-vision/index.html)
  - ② **永久灵魂宪章与核心 ADR**：[design/soul-and-craft-charter.md](design/soul-and-craft-charter.md) · [ADR-005 直连网关与技能矩阵](design/adr-005-direct-gateway-codex-migration-skills.md) · [ADR-006 多客户端同步空间隔离](design/adr-006-sync-space-visibility-acl.md) · [ADR-007 便携加密迁云与 VS Code MCP 接管](design/adr-007-portable-server-backup-and-mcp-takeover.md) · [ADR-008 2026 企业级 `/api/v1` 与全异步双存储架构](design/adr-008-enterprise-api-v1-dual-storage-architecture.md) · **[ADR-009 Web 控制台现代 SPA（React 19 + OpenAPI SDK + SSE）](design/adr-009-web-console-modern-spa-openapi-sdk-sse.md)** · **[ADR-010 同步空间一等公民、M:N 绑定与原子迁移交换](design/adr-010-sync-space-mn-bindings-and-migration.md)**
  - ③ **系统架构总览（`v0.0.11` SPA 控制塔 + M:N 空间定稿）**：[architecture.html](architecture.html)
  - ④ **演进架构与小版本路线图（`v0.0.3` → `v0.3.0`）**：[roadmap/v0.0.3-v0.3.0-personal-agent-evolution-spec.md](roadmap/v0.0.3-v0.3.0-personal-agent-evolution-spec.md) · **[v0.0.11 Web 控制台现代 SPA 重构设计](design/v0.0.11-web-console-modern-spa-design.md)** · **[v0.0.11 验收标准与对抗安全矩阵](acceptance/v0.0.11-acceptance-criteria.md)** · [v0.0.9 企业级后端底座设计](design/v0.0.9-enterprise-backend-api-foundation-design.md) · [v0.0.8 迁云与切换设计](design/v0.0.8-server-migration-and-vscode-cutover-design.md)
  - ⑤ **公有云安全部署与运维**：**[GCP 公有云安全部署与运维指南（`t.l2do.com`）](deployment/gcp-public-cloud-deployment.md)**
  - ⑥ **专题技术规范**：[v0.0.2-product-design-spec.html](v0.0.2-product-design-spec.html)、[cli-takeover.html](cli-takeover.html)、[privacy-audit-spec.html](privacy-audit-spec.html)、[session-skill-sync-spec.html](session-skill-sync-spec.html)、[device-auth-spec.html](device-auth-spec.html)、[deploy-settings-spec.html](deploy-settings-spec.html)
  - ⑦ **版本管理、发布说明与不可变快照**：[versions/manifest.json](versions/manifest.json)、**[全仓已发布 Tag 总台账（`v0.0.1` ~ `v0.0.11` + `TraceMasonOne v0.0.6`）](releases/RELEASE_LEDGER.md)**、[v0.0.11 中英双语发布说明](releases/v0.0.11-release-notes.md)、[v0.0.11 验收测试报告](acceptance/v0.0.11-test-report.md)、[v0.0.11 封板签收](acceptance/v0.0.11-release-signoff.md)（历史版本 `versions/v0.0.1-r1..r5/` 至 `versions/v0.0.10/` 全部不可变只读归档）
- 在仓库根目录运行 `npm test`（等价于 `node acceptance/verify_repairs.js`）可复查全部 26 项原型契约回归。
