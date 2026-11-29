# TraceMason v0.0.1 统一文档与交互原型

TraceMason `v0.0.1` 的产品交互原型、架构与工程设计、专题规范与历史版本快照已整合至统一门户入口（当前定稿 **`v0.0.1-r4`**）。

- **统一文档与原型门户（唯一推荐入口）**：[index.html](index.html)（本地预览 `http://127.0.0.1:8773/`）
  - ① **产品交互原型**（当前 `v0.0.1-r4`）：[design/gemini-vision/index.html](design/gemini-vision/index.html)
  - ② **架构与工程设计**（当前 `v0.0.1-r4`）：[architecture.html](architecture.html)
  - ③ **专题规范与验收**：[handoff.html](handoff.html)、[delivery.html](delivery.html)、[acceptance/batch4_sync_and_final_review.md](acceptance/batch4_sync_and_final_review.md)
  - ④ **版本管理与快照清单**：[versions/manifest.json](versions/manifest.json)（已不可变归档 `v0.0.1-r3`、`v0.0.1-r2` 与 `v0.0.1-r1` 快照于 `versions/`）
- 在仓库根目录运行 `npm test`（等价于 `node acceptance/verify_repairs.js`）可复查全部 26 项原型契约回归。
