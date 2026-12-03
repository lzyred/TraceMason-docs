# TraceMason v0.0.1 统一文档与交互原型

TraceMason `v0.0.1` 的产品交互原型、架构与工程设计、版本演进规划、专题规范、封板签收报告与历史版本快照已整合至统一门户入口（当前正式封板：**`v0.0.1`** / 规划基线 `v0.0.1-r5`）。

- **本地预览统一门户**：
  ```sh
  python3 -m http.server 8773
  ```
  启动后打开 `http://127.0.0.1:8773/`（入口 [index.html](index.html)）：
  - ① **产品交互原型**：[design/gemini-vision/index.html](design/gemini-vision/index.html)
  - ② **架构与工程设计**：[architecture.html](architecture.html)
  - ③ **`v0.0.1-r5` 收官规划（Skill Hub、双端对齐与现代 UX 重构）**：[sync-hub-ux-spec.html](sync-hub-ux-spec.html)
  - ④ **专题规范与封板验收**：[session-skill-sync-spec.html](session-skill-sync-spec.html)、[handoff.html](handoff.html)、[delivery.html](delivery.html)、[acceptance/v0.0.1-release-signoff.md](acceptance/v0.0.1-release-signoff.md)
  - ⑤ **版本管理与快照清单**：[versions/manifest.json](versions/manifest.json)（已不可变归档 `v0.0.1-r4`、`v0.0.1-r3`、`v0.0.1-r2` 与 `v0.0.1-r1` 快照于 `versions/`）
- 在仓库根目录运行 `npm test`（等价于 `node acceptance/verify_repairs.js`）可复查全部 26 项原型契约回归。
