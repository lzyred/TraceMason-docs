# ADR-008：2026 企业级 `/api/v1` OpenAPI 3.1、RFC 9457 / UUIDv7 / SSE 与六边形全异步双存储底座

- **状态 (Status)**：`Accepted & Active`（`TraceMason-Service v0.0.11` 生产现网 `https://t.l2do.com` 运行基线）
- **关联宪章与演进 ADR**：[soul-and-craft-charter.md](soul-and-craft-charter.md) · [ADR-009](adr-009-web-console-modern-spa-openapi-sdk-sse.md) · [ADR-010](adr-010-sync-space-mn-bindings-and-migration.md)
- **自动化门禁**：`TraceMason-Service/scripts/audit_enterprise_backend.py --strict`（`13/13` PASS）、`TraceMason-Service/scripts/test.sh`（Ruff + `ty` + Pytest + OpenAPI 3.1 零漂移校验）

---

## 1. 现状与背景实证 (Context)

为确保服务端既能以**单节点零外部依赖模式**（嵌入式 SQLite WAL + 本地磁盘 CAS + 内存状态）供个人开发者开箱即用，又能**零代码重写**平滑扩展至企业多副本高可用集群（PostgreSQL 17 + S3 对象存储 + Redis 7 + OpenTelemetry），`TraceMason-Service` 彻底确立了契约先行（Contract-First）的 Python 3.13 六边形模块化单体架构，消除了早期多库分裂、业务层内嵌 DDL、字符串反射分发与非标错误响应。

---

## 2. 数据模型与幂等迁移 (Data Model & Schema Migration)

全部 ORM 模型唯一集中于 `TraceMason-Service/src/tracemason_service/adapters/db/models.py`，全部 DDL 唯一由异步 Alembic 迁移链（`migrations/versions/0001_initial_v009.py` → `0002_space_bindings_v011.py` → `0003_space_id_width_v011.py`）管理：

| 领域 | 核心数据表 | 主键与关键工程约束 |
| :--- | :--- | :--- |
| **Core / Ops** | `system_meta`, `runtime_settings` | 系统代际元数据与三层运行时热配置 |
| **Auth** | `auth_users`, `auth_credentials`, `auth_sessions`, `auth_security_policies` | UUIDv7 用户与凭证表（承载密码哈希、AES-GCM TOTP 密钥与 8 组恢复码，原生预留 Passkey/OIDC 扩展）、空闲超时会话与 CIDR/2FA 策略 |
| **Providers** | `providers`, `provider_audit`, `provider_checks` | 上游渠道配置、`master.key` 封装密钥/自定义头、UUIDv7 审计与探活历史 |
| **Spaces & Clients** | `sync_spaces` (`VARCHAR(128)`), `clients`, `client_space_bindings`, `client_grants`, `client_gateway_keys`, `client_sync_keys` | 一等公民空间（`system`/`shared`/`private`）、M:N 设备空间绑定、渠道授权外键与网关/同步双域独立密钥 |
| **Sync** | `sync_versions`, `sync_tombstones`, `sync_chunk_refs`, `sync_staged_chunks`, `legacy_sync_devices` | `(space_id, item_id[, revision])` 复合主键与防探测 CAS 空间引用表；大二进制密文块 `100%` 走 `BlobStore` 端口，关系库 `0` 大对象 BLOB |
| **Privacy** | `privacy_policies`, `privacy_policy_changes`, `privacy_records`, `privacy_settings` | 按渠道/工具审计记录（新记录 UUIDv7 + Cursor 游标索引）与策略演进历史 |

- **双数据库零方言泄漏**：所有 `domains/*/repository.py` 仅使用标准异步 `SQLAlchemy 2.0` 表达式（`0` 业务层裸 DDL、`0` SQLite 专有方言），由 `tests/integration/test_dual_db_parity.py` 持续验证。
- **历史库无损升级**：`adapters/db/legacy_migrator.py` 在检测到早期分裂三库时自动生成 `0600` 在线热备并单事务流式迁入统一库与 `BlobStore`，失败即刻 Fail-Closed。

---

## 3. 接口与跨栈协议契约 (API & Protocol Contract)

1. **OpenAPI 3.1.0 单一契约真源（`contracts/openapi.v1.json`）**：
   - 导出 **80 条标准路径**（含 **78 条** `/api/v1/*` 版本化控制面接口 + `GET /healthz` 零元数据存活探针 + `GET /readyz` 数据库/存储/迁移头就绪探针；本地开发态挂载 `/api/v1/docs` Scalar 文档，公网生产模式匿名请求严格返回 `404`）。
2. **2026 HTTP 协议卫生**：
   - **RFC 9457 Problem Details**（`core/errors.py`）：所有 4xx/5xx 统一输出 `application/problem+json`（`type, title, status, detail, instance, code, request_id, trace_id`）。
   - **UUIDv7 + Cursor 分页 + `Idempotency-Key`**（`core/ids.py`）：高变更流统一返回 `CursorPage[T]`（`items, next_cursor, has_more, total`）；创建与迁移提交接口原生支持 `Idempotency-Key` 幂等防重。
   - **单连接被动 SSE 事件总线**（`GET /api/v1/events/stream`）：支持 `Last-Event-ID` 断线续传（`MemoryStateStore` 与 `RedisStateStore` 双端等价回放），严格绑定被动鉴权绝不刷新管理员空闲登出倒计时。
3. **数据面与过渡兼容层分离**：
   - 数据面网关（`gateway/{proxy_router,device_router,sync_router}.py`）承载高吞吐 `/proxy/*`、`/catalog/*`、`/device/*`（导出 `contracts/device-routes.json` 供 `TraceMasonOne` 零漂移消费）与 `/sync/*`。
   - 旧 `/api/*` 路由隔离在零业务逻辑、零直接 SQL 的 `legacy_compat/` 垫片中并附带 `Deprecation: true` 响应头，计划于 `v0.3.0` 正式下线。

---

## 4. 安全与威胁模型 (Security & Threat Model)

| 威胁向量 | 架构级硬缓解措施 | 预期结果 |
| :--- | :--- | :--- |
| **伪造代理头绕过 IP 限流或 CIDR** | `core/middleware.py` 与 `domains/auth/network_policy.py` 仅当直接 TCP 对端属于受信任回环/反代网段时才解析 `CF-Connecting-IP` / `X-Forwarded-For`（`ARCH-PROXY-TRUST-01`） | 直连伪造头 `100%` 被忽略 |
| **网关无效 Token 洪泛耗尽数据库** | `gateway/proxy_router.py` 在解析与查库校验 `tmk_` 令牌前先行执行 `check_rate_limit` | 恶意扫描在内存/Redis 限流层直接 `429` 拦截 |
| **跨平面凭据混用提权** | `core/deps.py` 严格隔离管理员 Cookie+CSRF+2FA、设备控制令牌、`tmk_` 代理密钥与 `tms_` 同步密钥四套 FastAPI `Depends` 守卫 | 跨平面调用一律 `401` / `403` |
| **上游 SSRF 与遥测敏感泄漏** | `adapters/upstream/httpx_proxy.py` 禁用自动重定向并拦截内网/云元数据地址；`core/telemetry.py` 仅输出脱敏 `gen_ai.*` 统计属性与 `traceparent`，绝不记录 Prompt 原文或密钥 | SSRF 返回 `400`，日志与 OTel Span `0` 密钥泄露 |
| **静态路径穿越与 Host 反射** | 静态文件解析统一使用 `Path.is_relative_to()`，绝不反射未转义 `Host` 头（`ARCH-PATH-XSS-01`） | 越界路径严格返回 RFC 9457 `404` |

---

## 5. 模块拆分与代码卫生 (Module Decomposition <= 600 LOC)

`TraceMason-Service/src/tracemason_service/` 全部 Python 模块严格 `<= 600` LOC，遵循单向六边形依赖（`gateway & routers -> domains/*/service -> ports <- adapters`）：
- `main.py` & `cli.py`：纯净 `create_app()` 组装与 `serve / migrate / export-openapi / reset-admin-totp` CLI。
- `core/`：`settings.py`、`container.py`、`deps.py`、`acl.py`、`crypto.py`、`errors.py`、`ids.py`、`middleware.py`、`telemetry.py`、`qr_svg.py`。
- `ports/`：`auth_provider.py`、`blob_store.py`、`state_store.py`。
- `adapters/`：`db/{base,engine,models,migrator_runner,legacy_migrator,legacy_migrator_helpers}.py`、`blobs/{local_fs,s3_store}.py`、`state/{memory,redis_store}.py`、`upstream/httpx_proxy.py`。
- `domains/`：`auth/`、`providers/`、`clients/`、`spaces/`、`sync/`、`privacy/`、`backup/`、`ops/` 八大高内聚限界上下文。
- `gateway/`：`proxy_router.py`、`device_router.py`、`sync_router.py`。

---

## 6. 升级兼容与回滚矩阵 (Compatibility & Rollback)

| 场景 | 兼容与回滚保证 |
| :--- | :--- |
| **单机默认模式 ⇄ 企业 PostgreSQL + S3 + Redis 高可用模式** | 仅通过 `TRACEMASON_DATABASE_URL`、`TRACEMASON_BLOB_STORE_URL`、`TRACEMASON_REDIS_URL` 环境变量切换，`0` 行应用代码改动 |
| **容器与宿主机部署安全性** | 多阶段 `Dockerfile` 以非特权用户运行并内建 `/healthz` 探针，生产镜像零 Node.js 运行时依赖（`ARCH-DOCKER-01`） |

---

## 7. 永久架构不变量 (Permanent Invariants)

1. **`INV-API-V1-01`（OpenAPI 3.1 零漂移契约真源）**：所有控制面接口声明于 `/api/v1/*`，与 `contracts/openapi.v1.json` 保持 CI 强校验零漂移。
2. **`INV-API-V1-02`（RFC 9457 + UUIDv7 + Cursor + 被动 SSE）**：错误响应统一遵循 RFC 9457；新实体主键采用 UUIDv7；列表采用 Cursor 分页；实时推送走被动 SSE。
3. **`INV-API-V1-03`（六边形显式依赖注入与零反射）**：严禁 `getattr` 字符串业务分发、全局隐式应用字典或 `> 600` LOC 上帝文件。
4. **`INV-API-V1-04`（唯一 Alembic 迁移源与双存储端口解耦）**：业务层 `0` DDL、仓储层 `0` 方言泄漏、二进制块 `100%` 经 `BlobStore`、有状态限流/防重放/事件流 `100%` 经 `StateStore`。
5. **`INV-API-V1-05`（2026 Python 3.13 工具链与 `13/13` 架构门禁）**：强制通过 `uv`、`Ruff`、`ty`、`pytest` 与 `scripts/audit_enterprise_backend.py --strict`（`13/13`）。

---

## 8. 严禁反模式清单 (Anti-Pattern Reject List)

- 严禁回退 `requirements.txt` 或在异步仓储中混用同步 `sqlite3`。
- 严禁在 `migrations/` 之外编写 `CREATE TABLE` / `ALTER TABLE` 或将二进制分块塞入数据库 `BLOB` 列。
- 严禁无条件信任客户端传入的 `X-Forwarded-For` / `CF-Connecting-IP` 头而不校验直接 TCP 对端。
- 严禁在公网生产模式下匿名暴露 `/api/v1/docs` 或 `/openapi.json`。
