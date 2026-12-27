# 第 3 批验收回执 · 网关隐私三路径审计、七天临时 Key 轮换与双端设置/Debug

- **验收日期**：2026-11-27
- **规范与提交（`v0.0.1` 分支）**：
  - 规范文档：[privacy-audit-spec.html](../privacy-audit-spec.html)（三路径鉴权/脱敏/拦截/审计对照与合成样本矩阵）、[rotation-spec.html](../rotation-spec.html)（精确对齐 `/device/rotations` 与 `/device/rotations/ack` 路径与 `S1–S9` 状态迁移）
  - `TraceMason-App` 代码修正：
    - [GatewayDevice.swift](../../TraceMason-App/Sources/Device/GatewayDevice.swift#L179-L185)：落地已定案的**零受管 CLI 策略**（`guard !required.isEmpty` 禁止空集合自动 ACK，保留待确认代次并允许旧凭据自然到期）；面板补齐最早续领时间（`expires - 86400`）与手动「发起续领 / 继续轮换」按钮。
    - [MainView.swift](../../TraceMason-App/Sources/Application/MainView.swift#L310)：向 `GatewayBindingPanel` 传入 `store`，全量 Swift 源码通过 `xcrun swiftc -typecheck` 与 `./scripts/test.sh`。

---

## 一、网关隐私三路径与合成样本验证（全部 PASS）

| 检查项 | 实测结果 | 脱敏证据 |
|---|---|---|
| Headless Chrome 隐私工作台与三协议 SSE 回归（`node scripts/browser-privacy-check.mjs`） | **PASS** | 覆盖任务创建、身份复核、私密材料排除、真实外发、三协议拆字节 UTF-8 SSE、二轮别名保持、账号策略/试运行、拦截恢复、删除预检与确认、HTTP 401 失败、浏览器零敏感存储 |
| 托管放行（`release`） | **PASS** | `request_id = b2a9e12ee46b4bfc9d67ce32d833039e`，上游实收 1 次，`decision=release`、`forward_state=completed` |
| 托管脱敏（`redacted`） | **PASS** | 含虚构邮箱 `canary_batch3@example.net`，`request_id = 75a53b83490449f2a2238fe4cf9f72c4`，上游收到占位符不含原邮箱，上游 1 次 |
| 托管拦截（`blocked`） | **PASS** | 含虚构密码 `BlockedCanary991!`，返回 `HTTP 409`，`request_id = 8b33ba284d264b148cb086ef0b606ef3`，**上游调用 0 次** |
| 并发 `TM_VERIFY_*` marker 隔离 | **PASS** | 并发两条验证各自通过独立 marker 精准反查对应 `request_id`，无串用 |
| `privacy.sqlite3` 磁盘字节明文扫描 | **PASS** | 扫描整个 `privacy.sqlite3` 文件字节，虚构密码、虚构邮箱及上游 API Key 命中数均为 **0** |

---

## 二、七天临时 Key 轮换边界与零受管 CLI 验证（全部 PASS）

| 场景 | 实测结果 | 实得状态与行为 |
|---|---|---|
| 剩余 `86401s` 发起续领（`POST /device/rotations`） | **PASS** | 返回 `409 rotation_unavailable`，0 待确认代次 |
| 剩余 `86400s` 发起续领 | **PASS** | 返回 `200`，签发 `Gen 2 (pending=1)`，`Gen 1` 与 `Gen 2` 同时可用 |
| 同 `operation_id` 幂等重试 / 异 `operation_id` 冲突 | **PASS** | 同 ID 返回同一 `Gen 2` Key；异 ID 返回 `409 rotation_pending` |
| 授权 `revision` 过时调用 ACK（`POST /device/rotations/ack`） | **PASS** | 返回 `409 client_changed`，拒绝提前退役 `Gen 1` |
| 正常 ACK 后旧代退役 | **PASS** | `Gen 1` 虽未到物理过期时间，立即返回 `401`（上游调用 **0 次**）；`Gen 2` 持续 `200` |
| **零受管 CLI（`required.isEmpty`）** | **PASS（代码已锁定 + 编译通过）** | `GatewayDevice.reconcile` 显式拦截空集合不调 ACK，保留 `pending`，界面提示「当前无生效中的托管 CLI，暂不自动退役旧凭据」 |

---

## 三、双端设置、语言与 Debug 脱敏边界核查

- **语言偏好**：`MainView.swift:9-11,86-89` 使用 `@AppStorage("clientLanguage")` 持久化 `system` / `zh-Hans` / `en`，退出重进自动回读并切换界面语言。
- **Debug 开关与脱敏日志**：`ConfigurationStore.swift:30-88` 与 `LocalDiagnostics.swift` 持久化 `UserDefaults("localDiagnostics")`；开启时通过仅同用户 `0700` Unix socket 输出脱敏 JSON 状态（仅含 `pid`、`time`、`build`、`selectedTool`、`connectionCount`、`matchesLastWrite`、`checks`、`events`、`readState`，零凭据明文）；关闭时立刻取消监听、删除临时 socket 目录并清空内存事件。
- **桌面 GUI 交互手测备注**：语言切换视觉重启与菜单栏托盘点击需在 macOS 桌面会话双击安装后的 `TraceMason Client Mini.app` 人工复看。
