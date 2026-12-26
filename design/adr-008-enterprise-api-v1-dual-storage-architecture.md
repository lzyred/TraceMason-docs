# ADR-008：2026 企业级 `/api/v1` OpenAPI 3.1、RFC 9457 / UUIDv7 / Cursor / SSE、全异步双存储与 OpenTelemetry 架构

- **状态（Status）**：`PROPOSED — PRE-CODE LOCKED (2026 Standard)`
- **目标版本**：`v0.0.9`（永久架构基线）
- **遵循通用架构 Skill**：[`enterprise-backend-architecture`](../../.agents/skills/enterprise-backend-architecture/SKILL.md)
- **关联产品设计**：[v0.0.9 产品与平台重构设计规范](v0.0.9-enterprise-backend-api-foundation-design.md)
- **关联验收标准**：[v0.0.9 预锁验收标准与对抗安全矩阵](../acceptance/v0.0.9-acceptance-criteria.md)
- **自动化门禁**：`audit_enterprise_backend.py --strict`（8/8）、`V009-ENTERPRISE-API-01`（`audit_cross_stack_and_hygiene.py`）、`uv run ruff check`、`uv run ty check`、`uv run pytest`（SQLite + PostgreSQL 双库回归）、OpenAPI 3.1 漂移测试

---

## 一、现状缺陷与代码实证

对已冻结 `v0.0.8`（`TraceMason-Service@34007c6`）逐文件审计及 `audit_enterprise_backend.py --root TraceMason-Service` 实测（**`1 PASS / 7 FAIL`**）确认以下 7 处根因债务：

1. **旧式依赖管理与零类型检查（`ARCH-TOOLING-01 FAIL`）**：仅依赖 `TraceMason-Service/requirements.txt` 与旧 `pip`，无 `pyproject.toml`、`uv.lock`、`Ruff`、`ty` 严格静态检查。
2. **上帝入口 `server.py` 与 3 套并存 `web.Application`（`ARCH-LOC-01 FAIL` / `ARCH-LAYOUT-01 FAIL`）**：`TraceMason-Service/server.py:610-723`（845 行）同时实例化并重复挂载 `app`、遗留 `gateway`、遗留 `public` 三个 `aiohttp.web.Application`，以 15+ 个隐式 `request.app[KEY]` 全局字典键传递依赖。
3. **5 处字符串反射与巨型分支 Handler（`ARCH-REFLECT-01 FAIL`）**：`TraceMason-Service/http_api/devices.py:53-110` 单函数塞入 8 个操作并调用 `repo.call('device_call', 'manage', action, ...)`，经 `TraceMason-Service/accounts/service.py:122` `getattr(self, method)` 反射分发；`TraceMason-Service/backup/routes.py:263-265` 用通配 `* /sync/{action}/{id}` 分发全部数据面路由；`TraceMason-Service/privacy/routes.py:199-221` 以压缩单行手写路由校验。
4. **分裂三库、散落 DDL 与跨库内存拼接（`ARCH-DDL-01 FAIL`）**：`accounts.sqlite3`、`device-sync.sqlite3`、`privacy.sqlite3` 分裂建表于 `accounts/repository.py:26-30`、`accounts/clients.py:69-80`、`accounts/spaces.py:18`、`backup/store.py:333-349`、`privacy/repository.py:51-124`、`http_api/admin_auth.py:186-190`、`ops/runtime_settings.py:139`，甚至在 `TraceMason-Service/ops/server_backup.py:440` 复制粘贴 `policies` DDL；`http_api/devices.py:58-85` 被迫在 HTTP 层跨库手写内存循环拼接统计。
5. **零 OpenAPI 3.1 契约与旧式协议（`ARCH-OPENAPI-01 FAIL`）**：无 `/api/v1/`、无 `contracts/openapi.v1.json`、错误结构自造、列表返回不统一（裸数组 vs `{"spaces": [...]}` vs `{"items": [...]}`）、无 Cursor 分页、无实时 SSE 事件流。
6. **认证写死在 KV 表且不可扩展**：`http_api/admin_auth.py:186` 将管理员密码/TOTP 混存进 `admin_settings(key, value)`，无法承接 Passkey/WebAuthn 与 OIDC SSO。
7. **缺少 `/readyz` 与 OpenTelemetry 观测（`ARCH-HEALTH-01 FAIL`）**：仅暴露 `/healthz`，无依赖就绪检查，无 OTel 分布式追踪与 `gen_ai.*` 网关遥测。

---

## 二、数据模型与幂等迁移（全异步 SQLAlchemy 2.0 + Async Alembic）

### 2.1 统一数据库 Schema（SQLite 3.45+ `aiosqlite` & PostgreSQL 17/18 `asyncpg`/`psycopg3` 双兼容）

全部 DDL 唯一由 `src/tracemason_service/adapters/db/models/` 与 `migrations/versions/0001_initial_v009.py` 管理，业务与备份层严禁出现裸 `CREATE TABLE`/`ALTER TABLE`；新建实体主键全面采用 **RFC 9562 UUIDv7**（`VARCHAR(36)` 通用文本表示，兼顾 SQLite 索引局部性与 PostgreSQL 兼容性，保留历史迁移记录的既有字符串 ID）：

| 表名 | 核心主键 / 外键与索引 | 领域 | 双库方言与演进说明 |
| :--- | :--- | :---: | :--- |
| `system_meta` | `id INTEGER PRIMARY KEY CHECK (id = 1)`（`generation`, `sentinel BYTEA/BLOB`） | `core` | `LargeBinary` |
| `auth_users` | `id VARCHAR(36) PRIMARY KEY`（UUIDv7）· `username UNIQUE` · `role` · `disabled_at` | `auth` | 取代单行 KV 密码，预留多管理员扩展 |
| `auth_credentials` | `id VARCHAR(36) PRIMARY KEY` · FK `user_id -> auth_users.id ON DELETE CASCADE` · `kind`（`password_scrypt`/`password_argon2`/`totp`/`webauthn_passkey`/`oidc_subject`/`recovery_code`）· `credential_id` · `secret_blob` · `metadata_json` | `auth` | **一次到位**：当前承载密码 + TOTP + 恢复码，原生兼容 Passkey & OIDC |
| `auth_sessions` | `token_hash VARCHAR(64) PRIMARY KEY` · FK `user_id -> auth_users.id ON DELETE CASCADE` · `amr_json` · `mfa_setup_only` · `last_activity_at` · `expires_at` · 索引 `(expires_at)` | `auth` | 完整保留空闲自动登出与跨端吊销 |
| `auth_security_policies` | `id INTEGER PRIMARY KEY CHECK (id = 1)`（`cidr_mode`, `allowed_cidrs_json`, `idle_timeout_minutes`, `require_totp`, `public_admin`） | `auth` | 强类型结构化替代散落 KV |
| `runtime_settings` | `key VARCHAR(128) PRIMARY KEY` · `value_json` · `updated_at` | `ops` | 三层配置中心热生效策略 |
| `providers` | `id VARCHAR(128) PRIMARY KEY` · `config_json` · `secret_blob` · `extra_headers_blob` · `enabled` · `updated_at` | `providers` | 保留既有 ID 与 `master.key` 密文 |
| `provider_audit` | `id VARCHAR(36) PRIMARY KEY`（UUIDv7）· FK `provider_id -> providers.id ON DELETE SET NULL` · 索引 `(provider_id, created_at)` | `providers` | 支持 Cursor 游标分页 |
| `provider_checks` | `id VARCHAR(36) PRIMARY KEY`（UUIDv7）· FK `provider_id -> providers.id ON DELETE CASCADE` · 索引 `(provider_id, checked_at)` | `providers` | 连通性探测历史 |
| `sync_spaces` | `id VARCHAR(64) PRIMARY KEY` · `label` · `is_system` · `created_at` | `spaces` | 预置 `default` 系统空间 |
| `clients` | `client_id VARCHAR(64) PRIMARY KEY` · FK `sync_space -> sync_spaces.id` · `sync_visibility` · `allow_shared_skills` · `revision` · `metadata_json` · 索引 `(revoked, last_seen_at)` | `clients` | 完整保留 `ADR-006` 隔离字段与遥测 |
| `client_grants` | `PRIMARY KEY (client_id, provider_id)` · 双向 FK `ON DELETE CASCADE` | `clients` | 数据库级外键防孤儿授权 |
| `client_gateway_keys` | `token_hash VARCHAR(64) PRIMARY KEY` · FK `client_id -> clients.id ON DELETE CASCADE` · 索引 `(client_id, retired_at)` | `clients` | 7 天/原地续期凭据 |
| `client_sync_keys` | `token_hash VARCHAR(64) PRIMARY KEY` · FK `client_id -> clients.id ON DELETE CASCADE` · 索引 `(client_id, revoked_at)` | `clients` | 独立同步域撤销 |
| `legacy_sync_devices` | `token_hash VARCHAR(64) PRIMARY KEY` · `name` · `device_id` | `sync` | 历史只读兼容 |
| `sync_versions` | `PRIMARY KEY (space_id, item_id, revision)` · 索引 `(space_id, kind, updated_at, item_id)` · `(shared_read_only, kind)` | `sync` | 复合主键 + 支持 Cursor 游标索引 |
| `sync_tombstones` | `PRIMARY KEY (space_id, item_id)` · `deleted_at` | `sync` | 空间级防重传墓碑 |
| `sync_chunk_refs` | `PRIMARY KEY (space_id, chunk_hash)` · 索引 `(chunk_hash)` | `sync` | `ADR-006` 防存在性探测与 GC |
| `sync_staged_chunks` | `PRIMARY KEY (space_id, chunk_hash)` · 索引 `(created_at)` | `sync` | 24h TTL 暂存保护 |
| `privacy_policies` | `account_id VARCHAR(128) PRIMARY KEY` · `revision` · `policy_json` | `privacy` | 唯一权威表（消灭 `server_backup.py:440` 重复 DDL） |
| `privacy_policy_changes` | `id VARCHAR(36) PRIMARY KEY`（UUIDv7）· 索引 `(account_id, changed_at)` | `privacy` | 策略变更审计 |
| `privacy_records` | `id VARCHAR(64) PRIMARY KEY`（新记录 UUIDv7）· `account_id` · `cli_tool` · `detail_blob` · 索引 `(created_at, id)` · `(account_id, created_at)` | `privacy` | 支持 Cursor 游标分页与 `cli_tool` 筛选 |
| `privacy_settings` | `key VARCHAR(128) PRIMARY KEY` · `value_json` | `privacy` | 全局隐私设置 |

> **方言纯洁性与未来 `pgvector` 预留**：全部 Repository 仅使用异步 `SQLAlchemy 2.0` Core/ORM 标准表达式（0 裸 `INSERT OR REPLACE`、0 业务层 `PRAGMA`）；PostgreSQL 模式支持独立迁移直接启用 `CREATE EXTENSION IF NOT EXISTS vector`，零重构承接 `v0.1.x+` 语义召回。

### 2.2 `v0.0.8` → `v0.0.9` 幂等自动迁移与遗留 BLOB 清理

首次在 `v0.0.8` 数据目录启动且目标库尚未初始化时：
1. 在 `<data-dir>/pre-v009-backup/`（`0700`/`0600`）用 SQLite 在线备份 API 备份全部旧三库；
2. 于 `<data-dir>/tracemason.sqlite3.migrating` 执行异步 `alembic upgrade head`；
3. 单事务按外键拓扑导入全部业务数据，并将 `admin_settings` 管理员密码哈希与 TOTP 密钥/恢复码映射入 `auth_users` + `auth_credentials` + `auth_security_policies`（**不重置密码、不失效 Google Authenticator 2FA**）；
4. 流式将旧 `device-sync.sqlite3` 中残留的 `chunks(hash, data)` BLOB 写入 `BlobStore` 并逐块校验 SHA-256；
5. 断言全表行数一致后 `fsync` + `os.replace` 原子生效；任何异常删除 `.migrating` 文件 Fail-Closed 退出，旧三库 0 字节改动。

---

## 三、接口契约与跨端协议（2026 Standard）

### 3.1 控制面规范（`/api/v1/*` · OpenAPI 3.1 · RFC 9457 · Cursor · SSE · Idempotency-Key）

1. **RFC 9457 Problem Details（`application/problem+json`）**：全部 4xx/5xx 返回 `{type, title, status, detail, instance, code, request_id, trace_id, errors}`，`code` 永久稳定。
2. **Cursor 游标分页**：所有列表接口统一返回 `CursorPage[T]`（`{"items": [...], "next_cursor": str | null, "has_more": bool, "total": int | null}`），支持 `?limit=50&cursor=<opaque>`（`limit` 上限 `200`）。
3. **SSE 实时事件流（`GET /api/v1/events/stream`）**：
   - 推送强类型事件：`client.status_changed`、`gateway.request_recorded`、`sync.asset_updated`、`backup.job_progress`、`system.heartbeat`；
   - 支持 `Last-Event-ID` 断线续传；经 `StateStore` Pub/Sub 驱动（单机内存队列 / 企业 Redis Pub/Sub）；**被动流绝不刷新管理员 `last_activity_at` 空闲计时**。
4. **`Idempotency-Key` 幂等保障**：`POST /api/v1/clients`、`POST /api/v1/sync-spaces`、`POST /api/v1/backups/imports/{id}/commit`、`POST /api/v1/sync/gc` 原生支持 `Idempotency-Key` 头（24h 缓存，同键不同载返回 `409 idempotency_conflict`）。
5. **OpenAPI 3.1 + Scalar**：CLI `uv run tracemason export-openapi --out contracts/openapi.v1.json` 导出确定性契约并在 CI 强校验零漂移；`/api/v1/docs` 挂载 **Scalar**（仅本地或已认证管理员可访问，公网匿名 `404`）。
6. **核心 `/api/v1/*` 资源矩阵**（1 资源 = 1 Router，彻底废除 8 合 1 Handler）：
   - **探针与观测**：`GET /healthz`、`GET /readyz`、`GET /api/v1/events/stream`
   - **认证与安全（`/api/v1/auth`）**：`GET /status`、`POST /login`、`POST /login/totp`、`POST /logout`、`POST /ping`、`PUT /password`、`POST /totp/setup`、`POST /totp/confirm`、`DELETE /totp`、`GET/PUT /security`
   - **模型账号（`/api/v1/providers`）**：`GET/POST ""`、`GET/PATCH/DELETE /{provider_id}`、`POST /{provider_id}/test`、`GET /{provider_id}/models`、`GET /profiles`
   - **客户端设备（`/api/v1/clients`）**：`GET/POST ""`、`GET/PATCH/DELETE /{client_id}`、`DELETE ""?status=revoked`、`POST /{client_id}/{activation|revoke|revoke-sync|renew-gateway}`
   - **同步空间（`/api/v1/sync-spaces`）**：`GET/POST ""`、`DELETE /{space_id}`
   - **同步资产治理（`/api/v1/sync`）**：`GET /overview`、`GET /assets`、`GET/DELETE /assets/{item_id}`、`GET /assets/{item_id}/history`、`PUT /skills/{item_id}/sharing`、`GET /tombstones`、`DELETE /tombstones/{item_id}`、`POST /gc`
   - **隐私审计与工作台（`/api/v1/privacy`）**：`GET/PUT /settings`、`GET /policies`、`GET/PUT /policies/{account_id}`、`POST /policies/simulate`、`GET /records`、`GET /records/{record_id}`、`GET /records/{record_id}/sensitive-details`、`POST /records/{record_id}/recover`、`POST /records/export`、`POST /records/deletions`、`POST /records/deletions/{id}/confirm`、`/tasks/*`
   - **便携加密备份（`/api/v1/backups`）**：`POST /export`、`POST /imports`、`PUT /imports/{upload_id}/parts/{index}`、`POST /imports/{upload_id}/inspect`、`POST /imports/{upload_id}/commit`、`DELETE /imports/{upload_id}`
   - **运维与概览（`/api/v1/ops`）**：`GET /server-info`、`GET /health-summary`、`GET /weekly-digest`、`GET/PUT /runtime-settings`、`POST /runtime-settings/reset`

### 3.2 稳定数据面线协议（100% 向后兼容 `v0.0.8`）与 `legacy_compat/`

- **数据面网关（`gateway/`）**：`/proxy/{account_id}/{tail:path}`、`/catalog/{account_id}`、`/device/*`（12 条）、`/sync/*`（**拆为 8 条显式路由函数，彻底消灭通配 `handle_sync`**），线协议与 `v0.0.8` 100% 一致，现役 `TraceMasonOne v0.0.4` 与本地 Codex/Claude 零修改即用。
- **控制面过渡层（`legacy_compat/`）**：仅承接旧 `/api/*` 路径转发至 `domains/*/service.py`，附 `Deprecation: true` 响应头，**0 业务逻辑、0 直接 DB 访问**，在 `v0.0.10` 新 React SPA 落地后整目录删除。

---

## 四、安全边界与威胁模型

| 威胁向量 | 攻击手段 | `v0.0.9` 防御机制 | 预期结果 |
| :--- | :--- | :--- | :--- |
| **跨空间水平越权 / CAS 探测** | 伪造 `?space_id=default`、遍历他空间 `item_id` / `chunk_hash` | `SyncPrincipal` 强类型 `Depends` 派生不可伪造 `effective_space`，仓储查询强制绑定 `space_id` 复合条件 + `sync_chunk_refs` 校验 | 统一 `404`（RFC 9457），完整守住 `ADR-006` |
| **多副本重放与爆破绕过** | K8s 多副本下轮询不同 Pod 绕过内存态登录限流、HMAC Nonce 或 30s TOTP 重放 | 全部经 `StateStore` 端口抽象；单机用有界内存，多副本切 `RedisStateStore`（`SET NX EX` 原子防重放） | 单机与多副本均严格 `429` / `401` |
| **公网 Scalar / OpenAPI 暴露** | 匿名访问 `/api/v1/docs` 或 `/openapi.json` 侦察管理面 | 公网模式（`TRACEMASON_PUBLIC_ADMIN=1`）默认拦截匿名文档请求，仅本地或已认证管理员可见 | 匿名返回 `404` |
| **跨平面凭据提权** | 用 `tmk_` 调 `/api/v1/*` 或 `/sync/*`，或用 `tms_` 代理模型 | 4 套独立强类型 FastAPI `Depends` 守卫严格隔离平面 | `401` / `403` |
| **SSE 流绕过空闲自动登出** | 长连接 SSE 误刷新 `last_activity_at` 导致管理员永不登出 | SSE 心跳与推送标记为被动流量，绝不更新 `auth_sessions.last_activity_at`；会话超期立即向该连接发 `session_expired` 并关闭流 | 空闲到点自动断流并登出 |
| **上游 SSRF 与 OTel 脱敏泄露** | 配置 `169.254.169.254` 或上游 302 重定向窃密；OTel Span 误记录明文 Prompt/Key | `httpx(follow_redirects=False)` + 出站元数据地址拦截 + OTel/structlog 强制敏感字段脱敏处理器（仅记录 `gen_ai.*` 统计量，0 原文/密钥） | 拦截 `400`，Trace/日志 0 密钥泄露 |
| **恶意 `.tmbak` 迁移包** | 路径穿越、符号链接、篡改密文、注入 `auth_users`/`auth_security_policies` | 继承 `ADR-007` `TMBAK1` 流式 AEAD 与白名单表导入，严格隔离目标端认证/2FA/CIDR/域名 | `400 backup_decrypt_failed`，目标零改动 |

---

## 五、模块拆分与代码卫生预算（`ARCH-HYGIENE-01` & 2026 布局）

```text
TraceMason-Service/
├── .python-version                      # 3.13
├── pyproject.toml                       # 唯一权威依赖、ruff、ty、pytest-asyncio 配置
├── uv.lock                              # 确定性锁文件
├── alembic.ini                          # 异步 Alembic 配置
├── contracts/
│   └── openapi.v1.json                  # CI 守卫的 OpenAPI 3.1 唯一契约
├── migrations/
│   ├── env.py                           # Async SQLAlchemy + Alembic（SQLite + PostgreSQL）
│   └── versions/0001_initial_v009.py    # 唯一权威 DDL
├── src/tracemason_service/
│   ├── main.py                          # ≤ 180L：纯净 FastAPI create_app() + lifespan
│   ├── cli.py                           # ≤ 180L：serve / migrate / export-openapi / reset-totp
│   ├── core/
│   │   ├── settings.py                  # ≤ 220L：pydantic-settings（单机默认 + 企业 PG/S3/Redis/OTel）
│   │   ├── errors.py                    # ≤ 160L：DomainError -> RFC 9457 ProblemDetail 映射器
│   │   ├── ids.py                       # ≤ 60L：RFC 9562 UUIDv7 与 Cursor 编解码
│   │   ├── crypto.py                    # ≤ 240L：master.key AES-256-GCM、TOTP、HMAC-SHA256
│   │   ├── telemetry.py                 # ≤ 200L：OpenTelemetry Tracer/Meter（含 gen_ai.*）+ structlog 脱敏
│   │   └── middleware.py                # ≤ 260L：Host/HTTPS/SecurityHeaders/RequestId/Traceparent
│   ├── ports/
│   │   ├── blob_store.py                # ≤ 90L：BlobStore Protocol
│   │   ├── state_store.py               # ≤ 100L：StateStore Protocol（限流/防重放/幂等/PubSub）
│   │   └── auth_provider.py             # ≤ 90L：AuthProvider Protocol（Password+TOTP / Passkey / OIDC）
│   ├── adapters/
│   │   ├── db/
│   │   │   ├── engine.py                # ≤ 160L：Async Engine（aiosqlite WAL / asyncpg & psycopg3 Pool）
│   │   │   ├── models.py                # ≤ 440L：统一 SQLAlchemy 2 ORM 表定义
│   │   │   └── legacy_migrator.py       # ≤ 420L：v0.0.8 三库 0600 热备 + 幂等迁移器
│   │   ├── blobs/
│   │   │   ├── local_fs.py              # ≤ 180L：分片原子 CAS（0600, fsync + rename）
│   │   │   └── s3_store.py              # ≤ 220L：S3 / R2 / MinIO 异步适配器
│   │   ├── state/
│   │   │   ├── memory.py                # ≤ 180L：单机有界 TTL + asyncio.Queue PubSub
│   │   │   └── redis_store.py           # ≤ 180L：多副本 Redis/Valkey 原子操作 + PubSub
│   │   └── upstream/
│   │       └── httpx_proxy.py           # ≤ 380L：httpx HTTP/2 真流式 SSE + gzip + OTel gen_ai.*
│   ├── domains/                         # 8 个高内聚领域（每文件目标 ≤ 450L，硬红线 ≤ 600L）
│   │   ├── auth/                        # schemas.py / repository.py / service.py / router.py
│   │   ├── providers/
│   │   ├── clients/
│   │   ├── spaces/
│   │   ├── sync/
│   │   ├── privacy/
│   │   ├── backup/
│   │   └── ops/                         # 含 healthz/readyz & /api/v1/events/stream SSE
│   ├── gateway/                         # 数据面独立路由（/proxy, /catalog, /device, /sync）
│   │   ├── proxy_router.py              # ≤ 260L
│   │   ├── device_router.py             # ≤ 320L
│   │   └── sync_router.py               # ≤ 320L（8 条显式路由）
│   └── legacy_compat/                   # 薄过渡层（/api/* -> domains services，v0.0.10 整删）
│       └── router.py                    # ≤ 480L
└── tests/
    ├── unit/
    ├── integration/                     # Async ASGI + SQLite & PostgreSQL 双库等价测试
    └── contract/                        # OpenAPI 3.1 漂移 + v0.0.8 迁移 + 线协议回归
```

---

## 六、兼容性与回滚矩阵

| 场景组合 | 预期行为 | 验证方式 |
| :--- | :--- | :--- |
| **`TraceMasonOne v0.0.4` × `Service v0.0.9`** | 100% 无缝可用（激活、HMAC 心跳、`/device/me`、原地续期、`TME1` 同步、`/proxy/*`） | 线协议契约套件 + GCP 实机复测 |
| **既有 Web Console（`web/*.html`）× `Service v0.0.9`** | 100% 无回归（经 `legacy_compat/` 承接并附 `Deprecation: true`） | `browser-check` + `browser-privacy-check` + Web 28/28 0-Warn |
| **GCP `v0.0.8` 生产卷升级 `v0.0.9`** | 自动生成 `0600` `pre-v009-backup/` → 迁入 `tracemason.sqlite3` + `BlobStore` → 原密码与 2FA 100% 保留 | 真实 `v0.0.8` 样本迁移测试 + GCP 升级回执 |
| **紧急回滚 `v0.0.9` → `v0.0.8`** | 停服务，切回 `/opt/tracemason-service.v008`（旧三库只读保留或由 `pre-v009-backup/` 还原），重启即恢复 | 运维回滚步骤实演 |
| **企业切换 PostgreSQL 17/18 + S3 + Redis + OTel** | 仅切环境变量启动，自动 `alembic upgrade head`，零代码修改 | Docker Compose Postgres + Redis 集成测试 |

---

## 七、永久架构不变量（`INV-API-V1-01..07`）

1. **`INV-API-V1-01`（OpenAPI 3.1 单一事实源）**：所有控制面接口必须声明在 `/api/v1/*` 且与仓库 `contracts/openapi.v1.json` 逐字节一致。
2. **`INV-API-V1-02`（2026 协议卫生：RFC 9457 + UUIDv7 + Cursor + SSE）**：错误一律 RFC 9457 `application/problem+json`；新主键一律 UUIDv7；高频列表一律 Cursor 分页；状态变更经 `/api/v1/events/stream` 实时推送。
3. **`INV-API-V1-03`（零反射与显式依赖注入）**：严禁 `repo.call('method', ...)`、`getattr` 动态业务分发及 `request.app[KEY]` 全局隐式袋，全部走 FastAPI 强类型 `Depends`。
4. **`INV-API-V1-04`（唯一异步迁移源与双库同构）**：除 `migrations/versions/*.py` 外业务代码 0 `CREATE TABLE`/`ALTER TABLE`；Repository 严禁 SQLite 专有写语法，必须通过 SQLite + PostgreSQL 双库等价测试。
5. **`INV-API-V1-05`（六边形三端口解耦）**：二进制块走 `BlobStore`、限流/防重放/幂等/PubSub 走 `StateStore`、身份认证走 `AuthProvider`（规范化 `auth_users`/`auth_credentials`），实现单机零配置与企业 HA 零重写切换。
6. **`INV-API-V1-06`（原生 OpenTelemetry + 双探针）**：全链路 W3C `traceparent` + OTel `gen_ai.*` 脱敏指标 + 拆分 `/healthz`（存活）与 `/readyz`（就绪）。
7. **`INV-API-V1-07`（2026 工具链与兼容层隔离）**：使用 Python 3.13+ + `uv` + `Ruff` + `ty`；`legacy_compat/` 0 业务逻辑、0 SQL，并在 `v0.0.10` 新 Web SPA 上线后整删。

---

## 八、严禁复发的反模式清单（Anti-Pattern Reject List）

- **禁止**引入 `pip` / `requirements.txt` 手工锁依赖或回退老旧 `mypy` 替代 `uv` + `Ruff` + `ty`。
- **禁止**在异步 Repository 中用同步 `sqlite3` + `asyncio.to_thread` 拼装胶水层（必须全异步 `SQLAlchemy 2 asyncio`）。
- **禁止**单 Handler 用 `if request.method` + `action_map` 堆叠多个操作或通配 `* /sync/{action}` 分发。
- **禁止**新建多套 `FastAPI` / `ASGI` 子应用只为迎合旧单测夹具。
- **禁止**将二进制分块写入关系库 `BLOB`/`BYTEA` 列，或在业务/备份代码里复制粘贴 `CREATE TABLE`。
- **禁止**在无 `Passkey/OIDC` 扩展能力的 KV 表里硬编码新认证逻辑，或在公网生产模式匿名暴露 Scalar/OpenAPI。
