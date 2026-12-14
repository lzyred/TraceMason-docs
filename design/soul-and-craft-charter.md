# TraceMason 产品灵魂宪章、高标准工程与设计规范（`v0.0.5`+ 永久基准）

> **生效基线**：`v0.0.5`（2026-12-11 起永久执行）  
> **核心信仰**：**「外如 Apple 原生应用般静谧、通透、直觉、润物无声；内如全球顶级云服务（AWS / 阿里云）般秩序井然、默认安全、自治自愈、坚如磐石。」**

---

## 一、双标杆定位（不可偏移）

| 界面 / 层级 | 标杆参照 | 必须达成的气质与标准 | 严禁出现的反模式 |
| :--- | :--- | :--- | :--- |
| **macOS 客户端（`TraceMason-App`）** | **Apple 全家原生应用**（系统设置、密码、健康、备忘录、天气） | 安静、留白呼吸感、原生 `InsetGrouped` 分组质感与 Vibrancy 材质、三层渐进式披露、自然人话表达 | 卡片套卡片、彩色胶囊墙、Web 后台硬搬桌面、L1 裸露底层工程术语（`E2EE`/`PreScan`/`FTS5`/`Stdio`/`LocalBridge`/`baseRev`） |
| **服务端控制台（`TraceMason-Service/web`）** | **AWS Cloudscape / 阿里云管控台 × Apple 审美克制** | 全站 5 页统一控制台骨架（清爽页头/统一筛选栏/有序列表与表格/右侧滑出检查器/高危操作确认）、克制中性色阶与清晰排印 | 补丁式 `!important` CSS 层叠、各页布局割裂、装饰性 KPI 堆砌、缺少操作影响提示与审计线索 |
| **双端代码架构与可靠性** | **AWS / 阿里云 Well-Architected 工程体系** | 控制面与数据面解耦、单一职责小模块（目标 ≤ 600 行，硬上限 ≤ 800 行）、统一 `X-Request-Id` 与错误契约、默认可观测与自愈 | 千行上帝文件、路由/校验/业务/存储揉在一起、只能靠猜的黑盒延迟与故障 |
| **自动化体验（`v0.0.6` 核心）** | **Apple Handoff / iCloud × 云托管自治系统** | 静默自愈、事件驱动毫秒增量保鲜、低噪高置信隐私守护、无缝跨端续接 | 频繁弹窗打断、要求用户人工巡检同步与装配、高误报率隐私拦截 |

---

## 二、渐进式披露与人话词典（L1 / L2 / L3 硬规范）

1. **L1（3 秒安心总览）**：只展示「当前是否一切正常」+「最多 1 个主动作」；绝不堆叠调试指标、协议名或底层路径。
2. **L2（有序内容与管理）**：单行状态徽章 **≤ 2 个**，卡片最大嵌套层级 `= 1`，单视口严格 **1 个主按钮**。
3. **L3（按需展开「技术详情 / Technical Details」）**：端口、协议、哈希校验、原始 JSON/TOML、分段毫秒耗时全部收纳在可展开检查器里——随时可查，日常零噪音。

| 底层工程词（禁入 L1 主文案） | L1 中文自然人话 | L1 英文自然人话 |
| :--- | :--- | :--- |
| `E2EE` / `ChaCha20-Poly1305` / `AES-256-GCM` | 端到端加密守护 | End-to-End Protected |
| `PreScan` 命中 / 暂缓 | 隐私保护已拦截 / 待确认 | Privacy Hold |
| `LocalBridge` (`127.0.0.1:18769`) | 本机安全通道 | Local Secure Channel |
| `tracemason-mcp` (`Stdio`) / `FTS5` | 跨端记忆连接 | Cross-Client Memory Link |
| `baseRev` 409 / `remember_skip` | 云端有更新版本 / 已记住忽略 | Newer Cloud Version / Remembered Skip |
| `tmfp_<hex>` / `SHA-256` | 设备标识 / 完整性校验 | Device ID / Integrity Hash |

---

## 三、双端工程与门禁红线

- **`ARCH-HYGIENE-01`（架构与代码健康门禁）**：
  - `TraceMason-Service`：`backup/routes.py` 拆分为薄路由 + 序列化器 + 领域服务；全站挂载 `X-Request-Id` 与统一标准化错误封包；提供 `/api/ops/health-summary` 控制面/数据面聚合健康摘要。
  - `TraceMason-App`：核心拆解模块（`KnowledgeDB` / `KnowledgeIngestion` / `KnowledgeRecallEngine` / `HandoffStore` / `MCPUsageTelemetry`、`SecretScrubber` / 各厂商采集适配器）遵循单一职责与行数红线；保持 `tracemason-mcp` 纯无头双架构（0 SwiftUI/AppKit/Metal）。
- **`UX-CALM-01`（Apple 减噪与云秩序门禁）**：
  - 严控客户端主力视图徽章密度与 L1 黑话暴露；Web 控制台严守零 `!important` 补丁叠写、严格 CSP、DOM 契约与全量中英双语零泄露。
- **既有红线零退让**：15 项发布冻结门禁 + 29 项全栈运行时探针（含 `DATA-PARITY-01` 逐条交集与 `SKIP` 不误报）+ 零改写 `~/.gemini/config/config.json` + 100% 向前兼容既有数据卷与配置。
- **`ADR-005-INVARIANTS`（`v0.0.5-fix-1`+ 永久架构铁律）**：详见 [adr-005-direct-gateway-codex-migration-skills.md](adr-005-direct-gateway-codex-migration-skills.md)——强制执行默认直连服务端与 L1 去桥接（`INV-DIRECT-01`）、Codex 槽位名锁定与 `extra_headers` 加密托管（`INV-CODEX-SLOT-01`）、项目技能「项目生效 vs 全局提升」语义分离（`INV-SKILL-SCOPE-01`）以及原生技能原子软链入库零重复零死锁（`INV-SKILL-ADOPT-01`）。
