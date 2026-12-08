# TraceMason v0.0.2 统一文档与交互原型

TraceMason `v0.0.2` 的产品与交互设计总规范、执行计划、缺陷台账、系统架构、五大专题规范、封板签收报告与不可变历史快照已整合至统一门户入口（当前演进版本：**`v0.0.2`**）。

- **本地预览统一门户**：
  ```sh
  python3 -m http.server 8773
  ```
  启动后打开 `http://127.0.0.1:8773/`（入口 [index.html](index.html)）：
  - ① **产品交互原型**：[design/gemini-vision/index.html](design/gemini-vision/index.html)
  - ② **系统架构总览**：[architecture.html](architecture.html)
  - ③ **`v0.0.2` 产品、架构与交互设计总规范（ADR-01..03 & D-01..D-10）**：[v0.0.2-product-design-spec.html](v0.0.2-product-design-spec.html)
  - ④ **`v0.0.2` 执行计划与缺陷台账**：[acceptance/v0.0.2-execution-plan.md](acceptance/v0.0.2-execution-plan.md)、[acceptance/v0.0.2-defect-ledger.md](acceptance/v0.0.2-defect-ledger.md)
  - ⑤ **五大专题规范（已对齐 `v0.0.2`）**：[cli-takeover.html](cli-takeover.html)、[privacy-audit-spec.html](privacy-audit-spec.html)、[session-skill-sync-spec.html](session-skill-sync-spec.html)、[device-auth-spec.html](device-auth-spec.html)、[deploy-settings-spec.html](deploy-settings-spec.html)
  - ⑥ **版本管理、发布说明与不可变快照**：[versions/manifest.json](versions/manifest.json)、[三仓已发布 Tag 总台账（`v0.0.1` / `v0.0.2`）](releases/RELEASE_LEDGER.md)、[v0.0.1 发布说明](releases/v0.0.1-release-notes.md)、[v0.0.2 中英双语发布说明](releases/v0.0.2-release-notes.md)、[v0.0.2 测试报告](acceptance/v0.0.2-test-report.md)、[v0.0.1 签收](acceptance/v0.0.1-release-signoff.md)、[v0.0.2 签收](acceptance/v0.0.2-release-signoff.md)（已不可变归档 `versions/v0.0.2/` 与 `versions/v0.0.1-r1..r5/`）
  - ⑦ **下一步演进架构与小版本路线图（`v0.0.3` → `v0.3.0`）**：[roadmap/v0.0.3-v0.3.0-personal-agent-evolution-spec.md](roadmap/v0.0.3-v0.3.0-personal-agent-evolution-spec.md)（2026 三家官方规范基线、四层个人智能体认知总线、防烂尾 9 小版路线与 ROI 出口评估）
- 在仓库根目录运行 `npm test`（等价于 `node acceptance/verify_repairs.js`）可复查全部 26 项原型契约回归。
