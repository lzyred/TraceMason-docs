# ADR-009：个人 AI 控制塔现代 React 19 SPA 架构（零耦合 OpenAPI 3.1 SDK + 单连接被动 SSE + 严苛 CSP）

- **状态 (Status)**：`Accepted & Active`（`TraceMason-Service v0.0.11` 现役 Web 控制塔架构）
- **关联宪章与前置 ADR**：[soul-and-craft-charter.md](soul-and-craft-charter.md) · [ADR-008](adr-008-enterprise-api-v1-dual-storage-architecture.md) · [ADR-010](adr-010-sync-space-mn-bindings-and-migration.md)
- **自动化门禁**：`TraceMason-Service/web-src/scripts/verify-web-contracts.mjs`、`browser-check.mjs`、`browser-privacy-check.mjs`、`audit_web_ui.mjs --strict-warnings`、`audit_web_ergonomics.mjs --strict-warnings`、`audit_bilingual_and_interactions.mjs`

---

## 1. 现状与背景实证 (Context)

为彻底根治早期多页模板（MPA）存在的裸 `/api/*` 字符串调用、`.innerHTML` 拼接、`!important` 样式层叠、DOM 扫描式伪双语及缺位的前端单测，`TraceMason-Service/web-src/` 采用 React 19 + TypeScript 5.8 + Vite 6 + Tailwind CSS v4 + TanStack Router/Query 重构为 **3 分组 × 6 路由个人 AI 控制塔 SPA**，通过自动生成的零 React 耦合 OpenAPI 3.1 SDK 与单一持久被动 SSE 事件流，实现 3 秒全局态势感知、`⌘K` 键盘优先操控与严苛 CSP 安全边界。

---

## 2. 数据模型与幂等迁移 (Data Model & Schema Migration)

1. **数据库零破坏复用**：控制塔总览（`GET /api/v1/ops/overview`）直接聚合 `ProviderRow`、`ClientRow`、`SyncVersionRow` 与 `PrivacyRecordRow` 的索引统计，无需破坏性 Schema 变更。
2. **前端工程与多阶段零 Node 运行时构建布局**：
   ```text
   TraceMason-Service/
   ├── contracts/openapi.v1.json          # 后端导出的唯一 OpenAPI 3.1 契约（80 条路径，含 78 条 /api/v1/*）
   ├── web-src/                           # TypeScript 5.8 + React 19 + Vite 6 + Biome + Vitest 源码工程
   │   ├── scripts/verify-web-contracts.mjs
   │   └── src/
   │       ├── sdk/{schema.gen,client,problem}.ts       # 零 React/DOM 耦合的强类型 OpenAPI SDK
   │       ├── api/{client,events,queryKeys}.ts         # 单连接被动 SSE 引擎与 QueryKey 工厂
   │       ├── auth/{AuthContext,LoginModal,TotpSetupDialog}.tsx
   │       ├── i18n/{I18nContext,zh,zhSpacesProviders,en,enSpacesProviders,format}.ts
   │       ├── styles/{tokens,shell,console}.css        # 手写 CSS <= 1,200 LOC，0 !important
   │       ├── components/{AppShell,Sidebar,TopBar,CommandPalette,SlideDrawer,ConfirmDialog,ToastHost,Sparkline,Icons,StatusPill,CopyChip,SecretInput,DataState,PreferencesContext,useFocusTrap}.tsx
   │       └── features/{overview,providers,gateway,vault,devices,settings}/*
   └── web/                               # Vite 生产构建静态产物（index.html + 内容哈希 /assets/*）
   ```
   `Dockerfile` 在 `node:24-slim` 构建阶段产出静态 `web/` 后仅将其拷入 `python:3.13-slim` 运行阶段，生产容器与 GCP 宿主机保持 **零 Node.js 运行时依赖**。

---

## 3. 接口与跨栈协议契约 (API & Protocol Contract)

1. **6 大规范 SPA 路由与历史书签兼容（`web-src/src/router.tsx` & `src/tracemason_service/main.py`）**：
   - 监控与路由：`/(总览)`、`/providers(模型渠道)`、`/gateway(网关审计，含抽屉内上下文脱敏复核放行与策略试跑)`。
   - 资产与设备：`/vault(加密同步库)`、`/devices(设备与配对)`。
   - 系统治理：`/settings(系统与安全)`。
   - 旧书签路径（`/index.html`、`/privacy.html`、`/hub.html`、`/clients.html`、`/settings.html`）自动无损重定向至对应现代路由；一切非白名单未知路径严格返回 RFC 9457 `404`。
2. **纯 `/api/v1/*` 强类型 SDK 契约**：`web-src/src/sdk/schema.gen.ts` 由 `openapi-typescript` 从 `../contracts/openapi.v1.json` 生成，前端 `0` 处调用旧 `/api/*` 兼容路由。
3. **单连接被动 SSE 实时失效矩阵（`web-src/src/api/events.ts`）**：
   - 仅当 `authenticated && !mfa_setup_required` 时建立唯一 `EventSource('/api/v1/events/stream')`。
   - 按 `provider.*`、`gateway.*`/`privacy.*`、`sync.*`、`client.*`、`space.*`、`backup.*` 事件前缀精准失效对应 TanStack Query 缓存；收到 `session_expired` 立即关闭流、清空内存 CSRF 并原位弹出登录锁屏。

---

## 4. 安全与威胁模型 (Security & Threat Model)

| 威胁向量 | 现役代码防御机制 | 预期结果 |
| :--- | :--- | :--- |
| **CSP 绕过 / XSS / 第三方外链** | 服务端强制 `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; frame-ancestors 'none'`；前端 `0` `dangerouslySetInnerHTML`、`0` JSX `style={{...}}`、`0` HTML 内联 `<script>`/`<style>`、`0` 外链 CDN | 浏览器控制台 `0` CSP 报错，`0` 外域请求 |
| **敏感原文或凭据残留浏览器存储** | 密码、API Key、TOTP 密钥与 `AuditDetailDrawer.tsx` 按需揭秘的 AES-GCM 敏感片段仅驻留局部组件内存，关闭抽屉或切页即刻执行 `setRevealed(null)` 销毁；`sessionStorage` 永远为 `0` 键 | 隐私回归测试后 `localStorage.length + sessionStorage.length === 0` |
| **未认证状态通过 `⌘K` 窥探元数据** | 未登录或 `mfa_setup_required` 期间禁用全部业务 Query 且不挂载 `CommandPalette.tsx` | 未认证内存 `0` 业务实体缓存 |
| **SSE 长连接阻止空闲自动登出** | SSE 端点绑定被动鉴权不刷新 `last_activity_at`；仅真实用户交互按节流触发 `/api/v1/auth/ping` | 空闲超时到期准时推送 `session_expired` 锁屏 |

---

## 5. 模块拆分与代码卫生 (Module Decomposition <= 600 LOC)

- `web-src/src/` 下全部手写 `.ts` / `.tsx` 模块严格 `<= 600` LOC，总手写 CSS（`tokens.css` + `shell.css` + `console.css`）严格 `<= 1,200` LOC 且 `0` `!important`。
- `web-src/scripts/verify-web-contracts.mjs` 在每次构建、提交门禁与 GitHub Actions CI 中自动强制校验：LOC 上限、CSS 行数与 `!important`、`src/sdk/` 零 React/DOM 导入、零旧 `/api/*` 引用、构建产物 `web/index.html` 零内联脚本/样式、五处版本号一致（`VERSION` / `pyproject.toml` / `__init__.py` / `web-src/package.json` / `openapi.v1.json`）以及 `schema.gen.ts` 零漂移。

---

## 6. 升级兼容与回滚矩阵 (Compatibility & Rollback)

| 场景 | 兼容与回滚保证 |
| :--- | :--- |
| **公网 Nginx 边缘缓存与限流协同** | `web/index.html` 返回 `Cache-Control: no-store`，带内容哈希的 `/assets/*` 返回 `max-age=31536000, immutable`，切版升级零陈旧缓存 |
| **与 `TraceMasonOne` 客户端独立演进** | 控制面 `/api/v1/*` SPA 升级不影响 `/device/*`、`/sync/*`、`/proxy/*` 数据面协议 |

---

## 7. 永久架构不变量 (Permanent Invariants)

1. **`INV-WEB-SPA-01`（纯 `/api/v1/*` 与零耦合 OpenAPI SDK）**：`web-src/src/` 严禁调用非 `/api/v1/*` 旧路由；`src/sdk/` 严禁依赖 React 或 DOM，且 `schema.gen.ts` 必须与 `contracts/openapi.v1.json` 零漂移。
2. **`INV-WEB-SPA-02`（严苛零内联 CSP 与零 `!important`）**：源码与构建产物中内联脚本、内联样式、`dangerouslySetInnerHTML`、`!important` 与外链 CDN 必须全部为 `0`。
3. **`INV-WEB-SPA-03`（零凭据落盘与内存即焚）**：严禁将任何凭据或解密敏感片段写入 `localStorage` / `sessionStorage`；审计抽屉关闭必须立即清空已揭秘原文。
4. **`INV-WEB-SPA-04`（单一被动 SSE 实时总线）**：全局仅维护单一被动 `EventSource`，严禁退回定时轮询或刷新空闲超时。
5. **`INV-WEB-SPA-05`（编译期双语全等与四视口零溢出）**：中英词典键集编译期 `100%` 对称，英文态 `0` 中文残留，`1680 / 1280 / 820 / 390` 视口 `0px` 横向溢出。

---

## 8. 严禁反模式清单 (Anti-Pattern Reject List)

- 严禁猴补 `window.fetch`、拼接 `.innerHTML`、编写 JSX `style={{...}}` 或使用 `!important`。
- 严禁跳过 `openapi.v1.json` → `npm run gen:api` 直接在前端手写未受契约约束的 `any` 请求。
- 严禁将未知 URL 通配回退至 `index.html` 掩盖 `404`。
