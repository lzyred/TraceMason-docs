# ADR-009：Web Console 大师级 SPA 控制塔架构（React 19 + TypeScript 5.8 + Vite 6 + Tailwind v4 + TanStack Router/Query + 共享 OpenAPI 3.1 SDK + SSE）

- **状态（Status）**：`ACCEPTED & IMPLEMENTED (v0.0.11 · 6/6 Independent Review Board APPROVED)`
- **目标版本**：`v0.0.11`（`v0.1.0` 现代底座三部曲 Phase 2 永久基线）
- **关联产品设计**：[v0.0.11 个人 AI 基础设施控制塔与黑匣子设计规范](v0.0.11-web-console-modern-spa-design.md)
- **关联验收标准**：[v0.0.11 预锁验收标准与对抗安全矩阵](../acceptance/v0.0.11-acceptance-criteria.md)
- **自动化门禁**：`V011-WEB-SPA-01`（`audit_cross_stack_and_hygiene.py` 20/20）、`biome check`、`tsc --noEmit`、`vitest run`、OpenAPI 3.1 → SDK 零漂移校验、升级后的行为级 `browser-check.mjs` & `browser-privacy-check.mjs`、`audit_web_ui.mjs --strict-warnings`、`audit_web_ergonomics.mjs --strict-warnings`、`audit_bilingual_and_interactions.mjs`、`run_runtime_audit.sh --fail-on-p1`

---

## 一、现状缺陷与代码实证

对已冻结基线 `v0.0.10`（`TraceMason-Service@f6131a0`）实测确认以下 6 类架构与产品体验根因债务：

1. **后端 2026 契约与前端完全断层**：`TraceMason-Service/web/` 18 文件（10,361 行）中含 **87 处**弃用 `/api/*` 裸字符串调用、**0 处** `/api/v1/*` 调用、**0 处** `EventSource` SSE 订阅，全部流经 `src/tracemason_service/legacy_compat/router.py:62-422` 与 `src/tracemason_service/legacy_compat/sync_privacy_router.py:21-508`。
2. **`/api/v1/*` 控制面存在 5 处聚合与等价缺口**：
   - `src/tracemason_service/domains/ops/service.py:114-166` 的 `health_summary()` 已并发聚合 providers/clients/sync/security，但缺少 24h 网关按 `cli_tool` 拆分、24h 分时桶、设备时钟偏差计数与近期事件预览，无法单请求驱动 `/` 3 秒控制塔。
   - `src/tracemason_service/domains/privacy/router.py:108-178` 缺少 `query`/`since`/`until` 搜索、`metrics` 汇总、`review_available`/`review_expires_in`、`/records/export`、`/records/{record_id}/recovery`、`/cli-checks` 及上下文恢复所需的 `/tasks/*` + `/releases/*` v1 路由（目前仅挂在 `legacy_compat/sync_privacy_router.py:262-508`）。
   - `src/tracemason_service/domains/sync/router.py:63-99` 缺少 `exclusive_only`/`shared_only`/`client_id` 过滤，且 `CursorPage`（`src/tracemason_service/core/ids.py:56-62`）剥离了 `facets`；另缺 `POST /api/v1/sync/devices/legacy-pair` 与 `DELETE /api/v1/sync/devices/{device_id}`。
   - `src/tracemason_service/domains/clients/router.py:22-30` 返回的 `ClientPublic` 未填充 `sync_counts`。
   - `publish_event` 目前仅存在于 `clients/service.py:66`、`sync/service.py:460`、`backup/service.py:101` 与 `gateway/proxy_router.py:181`，缺少 `providers`、`privacy` 与 `spaces` 变更广播。
3. **高风险安全与维护债务**：前端含 **31 处裸 `.innerHTML =`**、**8 处 `!important`**、6 个 900–1,910 行上帝文件（`app.css` 1,910L、`i18n.js` 1,462L DOM 扫描、`hub.js` 1,115L、`admin-auth.js` 933L 猴补 `window.fetch`、`clients.js` 930L、`workbench.css` 900L）与 **0 个前端单测**。
4. **MPA 模板同步查库与无哈希缓存**：`src/tracemason_service/main.py:297-355` 每次返回 HTML 同步执行 4 次查询拼接占位符，全部静态资源被迫使用 `Cache-Control: no-cache`。
5. **产品形态被 2025 测试选择器反向锁死**：`scripts/browser-check.mjs:35,152,191` 与 `scripts/browser-privacy-check.mjs:44,48` 直接耦合旧 `.html` 导航路径、原生 `.onclick` 属性与旧手工工作台表单骨架，若盲目 1:1 搬家会彻底丧失现代前端重构的产品跃迁价值。

---

## 二、数据模型与幂等迁移

### 2.1 数据库 Schema（零变更）

本版本**不修改任何 SQLite / PostgreSQL 表结构**，不新增 Alembic 迁移（保持 `migrations/versions/0001_initial_v009.py` 为 `head`）。`PrivacyRecordRow`（已含 `cli_tool`/`decision`/`state`/`created_at` 索引）、`ProviderRow`、`ClientRow` 与 `SyncVersionRow` 直接支撑 `/` 控制塔 24h 分时与三端流量统计。

### 2.2 源码布局、零耦合共享 OpenAPI SDK 与容器多阶段构建

```text
TraceMason-Service/
├── contracts/openapi.v1.json          # 唯一后端 API 3.1 契约真源（pytest 零漂移校验）
├── web-src/                           # 2026 现代前端 TypeScript 工程（Node 24 + npm）
│   ├── package.json / package-lock.json
│   ├── biome.json / tsconfig.json / vite.config.ts
│   ├── scripts/verify-web-contracts.mjs
│   ├── public/{favicon.svg,favicon.ico,apple-touch-icon.png}
│   └── src/
│       ├── sdk/                       # 零 React/DOM 耦合纯 TS SDK（供 v0.0.12 TraceMasonOne 直接复用）
│       │   ├── schema.gen.ts          # openapi-typescript 自动生成（禁止手改）
│       │   ├── client.ts              # openapi-fetch 封装 + CSRF/401/RFC 9457 中间件
│       │   └── problem.ts             # ApiProblemError 类型解析器
│       ├── api/{events,queryKeys}.ts  # 单连接 SSE 管理器 + TanStack QueryKey 工厂
│       ├── auth/{AuthContext,LoginModal,TotpSetupDialog,IdleGuard}.tsx
│       ├── i18n/{I18nContext,zh,en,format}.ts
│       ├── styles/{tokens,console}.css
│       ├── components/{AppShell,Sidebar,TopBar,CommandPalette,SlideDrawer,ConfirmDialog,ToastHost,Icons,StatusPill,CopyChip,Sparkline,DataState}.tsx
│       └── features/
│           ├── overview/              # / 3 秒控制塔（健康脉冲 + 4 实况卡 + 24h SVG 微图 + SSE 实时流 + 周报）
│           ├── providers/             # /providers 模型渠道（列表 + 编辑 + 详情 + 实时探测 + 接入指引）
│           ├── gateway/               # /gateway 网关审计（实时流 + 检查器 + AES-GCM 揭秘 + 上下文拦截恢复 Option A + 策略试跑）
│           ├── vault/                 # /vault 加密同步库（空间治理栏 + Skill Hub + 会话 + 7 类资产 + 墓碑 + 历史抽屉）
│           ├── devices/               # /devices 设备与配对（车队列表 + 遥测 + 配对签码 + 空间 ACL + 双域续期/吊销）
│           └── settings/              # /settings 系统与安全（端点 TLS + 2FA/CIDR + 运行时热配 + TMBAK1 迁云 + L3 折叠区）
└── web/                               # Vite 构建静态产物（index.html + assets/*-<hash>.{js,css} + icons）
```

1. **零 Node.js 生产运行时**：`TraceMason-Service/Dockerfile` 升级为 `FROM node:24-slim AS web-builder`（`npm ci && npm run build`）→ `FROM python:3.13-slim` 仅拷贝编译产出的 `/app/web`；GCP 生产包与本地 `uv run` 均直接托管静态 `web/`，服务器零 Node 依赖。
2. **SDK 前瞻复用边界**：`web-src/src/sdk/` 严禁导入 `react`、`window` 或 DOM API（仅依赖标准 `fetch` 与 `schema.gen.ts`），确保 `v0.0.12` 重构 `TraceMasonOne` 时可直接抽离/共享同一契约客户端。

---

## 三、接口契约与跨端协议

### 3.1 后端 `/api/v1/*` 契约补齐（全部纳入 `contracts/openapi.v1.json`）

| 领域 | 新增或增强的 `/api/v1/*` 接口 | 作用与兼容性 |
| :--- | :--- | :--- |
| **Ops Overview** (`domains/ops/router.py` & `service.py`) | 新增 **`GET /api/v1/ops/overview`**（`window_hours: int = Query(default=24, ge=1, le=168)`）：一次返回 `readiness`、`health_summary`、`traffic_24h`（含 `total`/`completed`/`failed`/`flagged`/`redacted`/`blocked`、`by_cli_tool: {codex, claude, antigravity, other}`、24 个逐小时 `buckets: [{ts, total, flagged_or_blocked}]`）、`fleet_alerts`（`clock_skew_count`, `offline_count`, `expiring_soon_count`）与 `recent_records`（最近 8 条轻量审计摘要） | 1 次轻量查询直接驱动 `/` 3 秒控制塔与纯 SVG 24h 流量微图；纯增量路由，零破坏 |
| **Sync** (`domains/sync/router.py`) | 1. `GET /api/v1/sync/assets` 新增 `exclusive_only`、`shared_only`、`client_id` 查询参数，响应模型升级为 `SyncCatalogPage(CursorPage)` 保留 `facets`；<br>2. 新增 `POST /api/v1/sync/devices/legacy-pair`（201）与 `DELETE /api/v1/sync/devices/{device_id}` | 完整支持 `D-01` Antigravity 兼容视图、Legacy Gemini 动态芯片计数与设置页旧同步设备管理 |
| **Clients** (`domains/clients/router.py` & `schemas.py`) | `ClientPublic` 新增可选 `sync_counts`、`synced_skills_count`、`synced_sessions_count`、`synced_multi_assets_count`，`GET /api/v1/clients` 与 `GET /api/v1/clients/{id}` 统一返回 | `/devices` 页面 100% 脱离 `/api/clients` |
| **Privacy** (`domains/privacy/router.py`) | 1. `GET /api/v1/privacy/records` 新增 `query`、`since`、`until` 筛选，新增 `GET /api/v1/privacy/metrics` 返回全局与 24h 恒定聚合指标；<br>2. `GET /api/v1/privacy/records/{id}` 附带 `review_available`、`review_expires_in`；<br>3. 新增 `POST /api/v1/privacy/records/export`、`POST /api/v1/privacy/records/{id}/recovery`、`POST /api/v1/privacy/cli-checks`、`GET /api/v1/privacy/cli-checks/{marker}`；<br>4. 新增上下文拦截恢复所需 `/api/v1/privacy/tasks/*` 与 `/api/v1/privacy/releases/*` v1 路由（直接委托既有 `PrivacyWorkbench`，0 重复逻辑） | 支撑 `/gateway` 实时审计、策略模拟与 Option A 上下文拦截恢复流；`legacy_compat/` 继续委托同服务零退化 |
| **全领域 SSE 广播** (`providers`/`privacy`/`spaces` service) | 在 `ProviderService`、`PrivacyService` 与 `SpaceService` 写操作完成后发布轻量 `ServerEvent`（`provider.updated` / `provider.probed` / `privacy.policy_updated` / `privacy.records_changed` / `space.updated`），仅携带事件名、UUIDv7 ID 与非敏感实体 ID/摘要 | 与现有 `client.*`/`sync.*`/`gateway.*`/`backup.*` 汇合，覆盖 6 大视图实时联动 |

### 3.2 单连接被动 SSE 协议与事件失效矩阵

SPA 根壳维护唯一 `EventSource('/api/v1/events/stream', { withCredentials: true })`（仅在 `authenticated && !mfa_setup_required` 时激活），采用防抖失效 + 实时事件环缓冲（内存保留最近 50 条供 `/` 实时脉冲流与 `/gateway` 实时流展示）：

| SSE 事件前缀 | TanStack Query 精准失效键 | 实时脉冲流行为 |
| :--- | :--- | :--- |
| `provider.*` | `['ops', 'overview']`、`['providers']` | 推入脉冲流，点击跳 `/providers` 并开对应渠道详情抽屉 |
| `gateway.*` / `privacy.*` | `['ops', 'overview']`、`['privacy', 'metrics']`、`['privacy', 'records']`、`['privacy', 'policies']` | 推入脉冲流；若 `/gateway` 未暂停则实时滚入顶部，暂停时累计未读数徽章 |
| `sync.*` | `['ops', 'overview']`、`['sync', 'overview']`、`['sync', 'assets']`、`['sync', 'tombstones']`、`['clients']` | 推入脉冲流（250ms 合并防抖），点击跳 `/vault` 对应资产历史 |
| `client.*` | `['ops', 'overview']`、`['clients']`、`['sync', 'devices']` | 推入脉冲流，点击跳 `/devices` 并开对应设备抽屉 |
| `space.*` | `['spaces']`、`['sync']`、`['clients']`、`['ops', 'overview']` | 立即失效空间切换器与概览 |
| `backup.*` | 全局主要控制面 QueryKey | 立即失效并在设置页刷新导出/导入状态 |
| `session_expired` | 立即 `es.close()`、清内存 CSRF、关 `⌘K`/抽屉、弹出 `#tm-admin-login-dialog` | 零重试、即时安全锁屏 |

### 3.3 SPA 静态托管、白名单路由回退与缓存策略（`src/tracemason_service/main.py`）

- **显式白名单 SPA 入口**（返回 `web/index.html`，`Cache-Control: no-store`）：
  - 现代规范路径：`/`, `/providers`, `/gateway`, `/vault`, `/devices`, `/settings`
  - 兼容历史书签路径：`/index.html`, `/privacy.html`, `/privacy`, `/hub.html`, `/hub`, `/clients.html`, `/clients`, `/settings.html`
- **零 DB 阻塞直出 `index.html`**：`main.py` 仅替换 `<meta name="tm-version" content="{{VERSION}}">` 与 `<meta name="tm-console-address" content="{{CONSOLE_ADDRESS}}">` 两个零 IO 常量，移除原有每次页面请求查 4 个表的模板拼接瓶颈。
- **严格 Fail-Closed 404**：任何不在上述白名单且非 `web/` 下合法文件的路径（包括 `/../master.key`、`/wp-admin/probe`、`/api/v1/unknown`）继续严格返回 RFC 9457 `404`。
- **内容哈希强缓存**：`/assets/*` 返回 `Cache-Control: public, max-age=31536000, immutable`；`favicon.*` / `apple-touch-icon.png` 返回 `Cache-Control: public, max-age=86400`。

### 3.4 语义行为 E2E 门禁升级（解除 2025 DOM 锁死、覆盖率只增不减）

本版显式升级 5 份浏览器审计脚本，**绝不削弱任何业务、安全、视觉或人体工学断言**，反而增补 `/` 控制塔、`⌘K` 命令面板、实时 SSE 推送与 Option A 上下文拦截恢复验证：
1. `TraceMason-Service/scripts/browser-check.mjs`：迁移至新规范路径（`/`, `/providers`, `/gateway`, `/vault`, `/devices`, `/settings`）与稳定语义 `data-testid` / ARIA 选择器；保留 100% 原有实网校验（3+1 Provider 创建/加密键保留编辑/启停/401 同抽屉恢复/慢探测取消/删除持久化、同名设备双域独立吊销、Skill Hub `D-01` Antigravity 兼容与墓碑删除、Settings CIDR/CAS GC/旧配对确认吊销、历史 `.html` 书签映射验证），新增 `/` 控制塔健康脉冲 + `⌘K` 命令面板 + SSE 无刷新推送校验。
2. `TraceMason-Service/scripts/browser-privacy-check.mjs`：聚焦真实高危链路——透明代理 >64 KiB 放行与审计记录、策略版本演进与零外发试跑、409 严格拦截记录详情与按需 AES-256-GCM 解密/隐藏、**Option A 上下文「脱敏复核并放行」完整恢复链路**（真实上游仅收到脱敏正文且保留原始 `temperature`/`model` 参数）、全局 KPI 恒定性、两步删除确认与 `localStorage.length + sessionStorage.length === 0` 隐私零落盘断言。
3. `audit_web_ui.mjs` / `audit_web_ergonomics.mjs` / `audit_bilingual_and_interactions.mjs` / `probe_web_runtime_contracts.mjs`：同步覆盖全部 **6 大视图 + 抽屉 + `⌘K` 命令面板**，保持 Light/Dark × 1680/1280/820/390 全 0-Warn、0 WCAG 违规、0 CJK < 12px、0 英文中文泄漏、0 溢出、`AUTH-01`/`AUTH-02`/`D01`/`D06`/`D07`/`D08`/`CONTRACT-01` 全绿；前端仍暴露薄只读桥接 `window.TMI18n` 与 `window.TMAdminAuth.getCsrf` 兼容自动化探针。

---

## 四、安全边界与威胁模型

| 威胁 / 攻击向量 | 架构级缓解措施 | 预期 HTTP / 数据 / UI 行为 |
| :--- | :--- | :--- |
| **CSP 绕过 / XSS / 第三方外链** | 保持 `core/middleware.py:20-30` 严苛策略：`default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`；Tailwind v4 静态编译 CSS；纯 SVG 微图；门禁严禁 `dangerouslySetInnerHTML`、JSX `style={{...}}`、HTML `style="..."` 与外域 CDN | 0 条 CSP 违规、0 条外部网络请求；恶意 `<img onerror=...>` 写入 Provider/Skill/Device/审计后以纯文本安全转义 |
| **敏感信息落盘与内存残留** | 密码、API Key、TOTP 密钥、AES-GCM 揭秘敏感命中仅驻留组件局部内存，抽屉卸载即销毁；严格遵循 `INV-WEB-SPA-03` 零未请求本地存储写入 | 隐私全流程后 `localStorage.length + sessionStorage.length === 0`；`localStorage` 零 `browser-secret`；隐藏/关抽屉后敏感原文从 DOM 彻底移除 |
| **CSRF 与 401/403 绕过** | 彻底移除 `window.fetch` 猴补；所有请求统一经 `src/sdk/client.ts` 中间件自动附带 `X-TraceMason-Token` 与 `If-Match`/`Idempotency-Key`；任意 `401` 或 `403 mfa_setup_required` 立刻驱动 Auth 状态机锁屏并取消未完成查询 | 缺 CSRF 拒收 `403`；服务端清会话后操作立即拉起 `#tm-admin-login-dialog`；`mfa_setup_only` 越权调用业务接口返回 `403` |
| **SSE 绕过空闲自动登出** | SSE 后端固定绑定 `require_admin_passive`（`touch=False`），每 20 秒核验空闲过期并发送 `session_expired`；前端仅在真实用户点击/按键时按 60s 节流调用 `POST /api/v1/auth/ping` | 挂起控制塔与 SSE 达空闲超时后准确触发 `session_expired` 并锁屏登出 |
| **SPA 回退引发路径穿越或扫描伪 200** | `main.py` 仅对显式白名单 SPA 路径回退 `index.html`，强制 `resolve().is_relative_to(web_root)` 并显式拒绝 `api/`, `device/`, `sync/`, `proxy/`, `catalog/` 及 `..` | `/../master.key`、`/wp-admin/probe`、`/api/v1/missing` 均返回 RFC 9457 `404` |
| **命令面板（`⌘K`）未认证数据泄漏** | 未登录或待绑 2FA 时禁止挂载 `CommandPalette` 且禁用全部业务 Query，内存中不存在任何业务实体缓存 | 未登录按 `⌘K` 无响应，0 业务数据暴露 |

---

## 五、模块拆分与代码卫生预算（`ARCH-HYGIENE-01`）

| 模块路径 | 单一职责 | 行数预算 | 工程约束 |
| :--- | :--- | :---: | :--- |
| `web-src/src/sdk/*` | OpenAPI 生成类型 `schema.gen.ts`、`openapi-fetch` 中间件、`ApiProblemError` | 手写每文件 ≤ 200 | 零 React/DOM 依赖，供 `v0.0.12` 直接复用 |
| `web-src/src/api/*` | 单连接被动 SSE 引擎（带事件环缓冲与防抖失效）、QueryKey 工厂 | 每文件 ≤ 220 | 0 处旧 `/api/*` 路径 |
| `web-src/src/auth/*` | `AuthContext`、`LoginModal`、`TotpSetupDialog`、`IdleGuard` | 每文件 ≤ 320 | 零 `window.fetch` 猴补 |
| `web-src/src/i18n/*` | 编译期全等双语词典 `zh.ts`/`en.ts`、`I18nContext`、格式化器 | 每文件 ≤ 480 | `en satisfies Record<keyof typeof zh, string>` |
| `web-src/src/styles/*` | `tokens.css`（Tailwind v4 `@theme` + Light/Dark 阶梯）+ `console.css` | 合计 ≤ 1,200 | **0 `!important`**，零旧 `sub2api` 遗留 |
| `web-src/src/components/*` | `AppShell`、`Sidebar`、`TopBar`、`CommandPalette`、`SlideDrawer`、`ConfirmDialog`、`ToastHost`、`Sparkline`、`Icons`、`StatusPill`、`CopyChip` | 每文件 ≤ 280 | 统一设计语言、零 inline `style` |
| `web-src/src/features/overview/*` | `OverviewPage`、`HealthPulseStrip`、`TrafficSparklineCard`、`LiveActivityFeed`、`WeeklyDigestCard` | 每文件 ≤ 320 | 3 秒安心总览 |
| `web-src/src/features/providers/*` | `ProvidersPage`、`ProviderRow`、`ProviderEditorDrawer`、`ProviderDetailDrawer`、`ProviderProbeDrawer`、`ProviderConnectDialog` | 每文件 ≤ 420 | 完整上游渠道与探测流 |
| `web-src/src/features/gateway/*` | `GatewayPage`、`AuditStreamTab`、`AuditDetailDrawer`、`BlockedRecoveryFlow`、`PolicySimulatorTab` | 每文件 ≤ 450 | 实时流 + Option A 上下文恢复 + 策略试跑 |
| `web-src/src/features/vault/*` | `VaultPage`、`SpaceHeaderBar`、`SkillHubTab`、`SessionsTab`、`AssetsTab`、`TombstonesTab`、`AssetHistoryDrawer` | 每文件 ≤ 420 | 空间治理 + 7 类资产 + `D-01` + 墓碑 |
| `web-src/src/features/devices/*` | `DevicesPage`、`DeviceRow`、`DeviceDrawer`、`DeviceCreateForm`、`DeviceTelemetryCard` | 每文件 ≤ 420 | 车队遥测 + 配对 + 双域续期/吊销 |
| `web-src/src/features/settings/*` | `SettingsPage`、`EndpointCard`、`SecurityTotpCard`、`RuntimeConfigCard`、`PortableBackupCard`、`TechnicalLegacyCard` | 每文件 ≤ 420 | 2FA/CIDR + 热配置 + `TMBAK1` + L3 折叠区 |

工具链门禁：**Biome**（`biome check src` 0 错 0 警）+ **TypeScript 5.8**（`strict: true`, `noUncheckedIndexedAccess: true`, `tsc --noEmit` 0 错）+ **Vitest + Testing Library** 全绿。

---

## 六、兼容性与回滚矩阵

| 场景组合 | 行为与保障 |
| :--- | :--- |
| **`v0.0.11` 服务端 × 现役 `TraceMasonOne v0.0.5`** | `/device/*`、`/sync/*`、`/proxy/*` 零变动，100% 无缝兼容 |
| **`v0.0.11` SPA × 旧浏览器书签（`/*.html`）** | `/privacy.html` → `/gateway`、`/hub.html` → `/vault`、`/clients.html` → `/devices`、`/settings.html` → `/settings` 自动保留 `#hash` 与 `?tab=` 参数，零 404 |
| **`v0.0.11` 服务端 × 外部旧 `/api/*` 脚本** | `legacy_compat/` 继续全量挂载并带 `Deprecation: true` 头，不断流 |
| **`v0.0.11` 服务端 × GCP Nginx（`t.l2do.com.conf`）** | 既有 `*.html` 与 `/api/` 规则零中断；升级部署同步增补 `/assets/` 强缓存与 5 个无后缀路由至 `tm_console` 白名单并更新 `deployment/gcp-public-cloud-deployment.md` |
| **紧急回滚至 `v0.0.10`** | 零数据库迁移，切回 `Tag v0.0.10` 发布包或容器镜像并重启服务即可秒级无损回滚 |

---

## 七、永久架构不变量

以下 6 条不变量自 `v0.0.11` 起永久固化，由 `audit_cross_stack_and_hygiene.py` 新增守卫 **`V011-WEB-SPA-01`**（20/20）与 `scripts/pre-commit-guard.sh` 强制守护：

- **`INV-WEB-SPA-01`（纯 `/api/v1/*` 与零耦合共享 OpenAPI SDK）**：`TraceMason-Service/web-src/src/` 对非 `/api/v1/*` 旧路由的调用必须为 `0`；`src/sdk/schema.gen.ts` 与 `contracts/openapi.v1.json` 零漂移；`src/sdk/` 严禁导入 React/DOM API 以保证 `v0.0.12` 直接复用。
- **`INV-WEB-SPA-02`（严苛零 `unsafe-inline` CSP、零 XSS 注入点、零 `!important`）**：构建输出 `web/index.html` 与源码中 `0` 内联 `<script>`、`0` 内联 `<style>`、`0` HTML `style="..."`、`0` React `style={{...}}`、`0` `dangerouslySetInnerHTML`、`0` 外域 CDN；手写 CSS 合计 `≤ 1,200` 行且 `!important` 为 `0`。
- **`INV-WEB-SPA-03`（零未请求本地存储污染与零凭据落盘）**：未主动切换偏好且非受控鉴权心跳时，`localStorage` 与 `sessionStorage` 写入为 `0`；密码、API Key、TOTP 密钥、敏感解密原文永不落盘浏览器存储或 URL。
- **`INV-WEB-SPA-04`（单连接被动 SSE 实时控制塔）**：SPA 根壳维护唯一 `EventSource('/api/v1/events/stream')` 驱动实时脉冲流与 TanStack Query 精准失效；SSE 严格被动不延长空闲超时，收到 `session_expired` 即刻关闭连接并锁屏。
- **`INV-WEB-SPA-05`（编译期双语全等与零 CJK 英文泄漏）**：彻底消灭 DOM 文本扫描型 `i18n.js`，由 TypeScript 保证 `zh.ts`/`en.ts` 键集 100% 对等，英文模式全视图/抽屉/命令面板/选项 `0` 处中文泄漏。
- **`INV-WEB-SPA-06`（现代工程代码卫生与零 Node 生产运行时）**：`web-src/src/` 下全部手写 `.ts`/`.tsx` 模块 `≤ 600` 行（硬上限 `≤ 800` 行），`biome check` + `tsc --noEmit` + `vitest run` 全绿；`Dockerfile` 多阶段产出的生产镜像零 Node.js 依赖。

---

## 八、严禁复发的反模式清单

1. **禁止“1:1 迁就 2025 DOM 选择器”的换壳式搬家**：测试必须验证用户真实行为、安全边界与视觉人体工学，绝不能倒逼前端保留丑陋的旧表单或重复导航。
2. **禁止在 `web-src/` 混用旧 `/api/*` 路径或手写未对齐 OpenAPI 的 `any` DTO**：所有接口先改 Pydantic Schema → 导出 `openapi.v1.json` → 重跑 `npm run gen:api`。
3. **禁止将 2025 手工网页填表 Prompt 表单重新放回主导航**：仅保留为被拦截记录详情抽屉内的上下文恢复流（Option A）。
4. **禁止 `window.fetch` 全局猴补、禁止 `dangerouslySetInnerHTML`、禁止 `style={{...}}`、禁止 `!important`、禁止多页各自 `new EventSource()` 或退回 `setInterval` 轮询**。
5. **禁止将未知路径无条件通配回退到 `index.html`**：扫描探针与未知接口必须严格返回 RFC 9457 `404`。
