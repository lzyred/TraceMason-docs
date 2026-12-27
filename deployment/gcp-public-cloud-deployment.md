# TraceMason-Service 公有云（GCP）安全部署与运维指南

> **适用域名**：`t.l2do.com` · **部署架构**：`Cloudflare / Public Edge → UFW → Nginx (TLS 1.3 + ACME EC-384) → systemd 沙箱 TraceMason-Service (127.0.0.1:8769)`  
> **安全定位**：面向公网暴露的零信任传输与控制面隔离方案，遵循 *「默认拒绝、最小暴露、端到端加密、防重放防爆破、管理面零公网暴露」* 原则。

---

## 1. 架构拓扑与零信任分层

```mermaid
flowchart LR
    Client["TraceMasonOne (VS Code) & Managed CLIs<br/>HTTPS 强制 + HMAC-SHA256 防重放签名 + TME1 E2EE"] -->|TLS 1.3 :443| CF["DNS / Cloudflare Proxy<br/>(建议 SSL/TLS: Full Strict)"]
    CF -->|TLS 1.3 :443| UFW["GCP VPC + UFW 防火墙<br/>仅放行 22 / 80 / 443"]
    UFW --> Nginx["Nginx 反向代理<br/>EC-384 Let's Encrypt 证书<br/>直连 IP 444 / TLS 握手丢弃<br/>CF Real-IP + 边缘限流"]
    Nginx -->|HTTP 127.0.0.1:8769<br/>X-Real-IP / X-Forwarded-Proto| App["TraceMason-Service<br/>systemd 非特权沙箱用户 tracemason<br/>Host 白名单 + 双层限流 + HMAC 验签 + 强制 TME1"]
    Admin["管理员浏览器<br/>https://t.l2do.com/<br/>密码 + 强制 Google Authenticator + 空闲自动登出"] -->|TLS 1.3 :443| CF
    App --> DB[("/var/lib/tracemason<br/>0700 SQLite + 密文 CAS")]
    App --> Key[("/etc/tracemason/keys/master.key<br/>0600 独立密钥目录")]
```

### 核心安全设计清单（公有云加固前后对比）

| 安全维度 | 原始本地/内网默认行为 | 公有云加固方案（已落地并实测验证） |
| :--- | :--- | :--- |
| **管理面域名访问与强制 2FA（`/`、`/api/*`）** | 仅支持静态 CIDR 或无两步验证密码登录 | 启用 `TRACEMASON_PUBLIC_ADMIN=1` + `TRACEMASON_REQUIRE_ADMIN_TOTP=1`：允许通过 **`https://t.l2do.com/`** 访问管理台，但**首次密码登录后强制引导扫码绑定 Google Authenticator**（未绑定前业务 API 一律 `403 mfa_setup_required`），**第二次及后续登录必须通过 6 位动态验证码**（防重放 + 8 个一次性备用恢复码）；二维码 100% 本地 SVG 生成，密钥以 `master.key` AES-256-GCM 加密落库 |
| **空闲无操作自动登出** | 仅支持 7 天绝对会话有效期 | 默认 **15 分钟无任何操作自动登出**（支持在 Web 控制台「设置 → Google Authenticator 两步验证与自动登出」热修改 `1–1440` 分钟，即时生效无需重启）；**服务端 + 浏览器跨标签页双端强制**，后台 SSE 事件流（`/api/v1/events/stream`）与被动心跳检查附带 `X-TraceMason-Passive: 1` / `?passive=1`，绝不延长空闲倒计时 |
| **未登录状态信息面** | `/api/admin/status` 返回 `allowed_cidrs` 与 `admin_user` | 未认证响应严格最小化，不暴露白名单 CIDR 与管理员用户名；新增零信息泄露健康探针 `GET /healthz`（仅返回 `{"status":"ok"}`） |
| **传输加密（HTTPS）** | 仅直启 `--auto-tls` 时开启远程 HTTPS 强制；客户端未拦截远程明文 `http://` | 服务端新增 `TRACEMASON_ENFORCE_REMOTE_HTTPS=1`（反代模式下自动生效），非 HTTPS 返回 `426` + HSTS `max-age=31536000; includeSubDomains`；`TraceMasonOne` 客户端前置 `assertSecureServerUrl` 强拦非回环 `http://`、URL 内嵌凭据与 `3xx` 重定向 |
| **直连 IP 与 Host 伪造** | 依赖默认路由 | Nginx 默认 `:80` 直接 `return 444;`、默认 `:443` 启用 `ssl_reject_handshake on;`（不泄露域名证书）；服务端强制校验 `TRACEMASON_ALLOWED_HOSTS=t.l2do.com,127.0.0.1,localhost`（非法 Host 返回 `421`） |
| **防重放与防篡改** | 仅校验 Bearer Token | 新增 `RequestSignatureVerifier` + `TraceMasonOne` 自动签名：每次 `/device/*`、`/sync/*` 请求附带 `X-TM-Timestamp`、`X-TM-Nonce`、`X-TM-Signature`（`HMAC-SHA256(SHA256(token), METHOD\nRAW_PATH\nTS\nNONCE\nSHA256(BODY))`），±300 秒窗口 + 有界防重放 Nonce 缓存；线上已开启 `TRACEMASON_REQUIRE_SIGNED_CONTROL=1` 强制拒绝无签名控制面/同步面请求 |
| **强制端到端加密（E2EE）** | 允许明文同步块上传 | 服务端启用 `TRACEMASON_REQUIRE_E2EE=1`，同步分块必须以 `TME1` 密文头起头且清单必须携带 `e2ee` 元数据，明文上传直接 `400 e2ee_required` 拒收 |
| **防爆破与限流** | 仅管理登录有限流 | **Nginx 边缘 + 应用层双层限流**：Nginx 配置 `tm_activate (5r/m, burst=5)` 锁死登录与设备激活、`tm_console (10r/s, burst=60)` 专供白名单管理台静态页与已登录 `/api/`、`tm_auth (60r/m, burst=20)` 兜底收紧未知扫描路径、`tm_data (120r/m)`、`tm_sync (30r/s, burst=200)`、`tm_backup_upload (10r/s, burst=80, 32m)` 与并发连接上限；应用层 `PublicRateLimiter` 按真实客户端 IP 统计 `/device/activate`（5 次/5 分钟）与 Bearer 鉴权失败（20 次/5 分钟），超限返回 `429 + Retry-After` |
| **真实客户端 IP 还原** | 易误记为 `127.0.0.1` 或被伪造头绕过 | Nginx 配置 Cloudflare 官方 IPv4/IPv6 `set_real_ip_from` + `CF-Connecting-IP`（含每周自动更新脚本 `/etc/cron.weekly/update-cloudflare-realip`）；直连场景下自动忽略伪造 `CF-Connecting-IP`，仅信任 TCP 来源 IP |
| **进程与文件系统隔离** | 单目录存放代码、数据与密钥 | `systemd` 以无登录权限系统用户 `tracemason` 运行，启用 `ProtectSystem=strict`、`ProtectHome=yes`、`NoNewPrivileges=yes`、`PrivateTmp=yes`、`UMask=0077`；代码 `/opt/tracemason-service` 只读，数据 `/var/lib/tracemason (0700)`，主密钥 `/etc/tracemason/keys/master.key (0600)` 物理分离 |

---

## 2. 宿主机规格与目录约定（GCP 生产实例）

- **操作系统**：Debian GNU/Linux 13 (trixie) `x86_64`
- **运行环境**：Python 3.13（独立 venv `/opt/tracemason-service/.venv`）、Nginx、UFW、`acme.sh`
- **对外域名**：`t.l2do.com`（Let's Encrypt **EC-384** 证书，自动续期）

| 路径 | 属主与权限 | 用途说明 |
| :--- | :--- | :--- |
| `/opt/tracemason-service` | `root:tracemason` (`0755`) | 服务端代码与 `.venv`（运行用户仅只读，不可改写） |
| `/var/lib/tracemason` | `tracemason:tracemason` (`0700`) | 统一数据库 `tracemason.sqlite3`（从 `v0.0.8` 升级时自动热备 `pre-v009-backup/` 并原子迁移）与 `blobs/` `TME1` 加密分块库 |
| `/etc/tracemason/keys/master.key` | `tracemason:tracemason` (`0600`) | 服务端主加密密钥（**严禁提交到 Git，务必离线冷备**） |
| `/etc/tracemason/service.env` | `root:tracemason` (`0640`) | 生产环境变量与随机生成的强管理员密码（**严禁泄露**） |
| `/etc/tracemason/certs/{fullchain,privkey}.pem` | `root:root` (`0644` / `0600`) | `acme.sh` 签发并自动续期安装的 Let's Encrypt EC-384 证书 |
| `/var/www/acme` | `root:root` (`0755`) | ACME HTTP-01 验证与自动续期专用 webroot |
| `/etc/nginx/sites-available/t.l2do.com.conf` | `root:root` (`0644`) | 生产 Nginx TLS 1.3 反向代理与直连 IP 丢弃配置 |
| `/etc/nginx/conf.d/cloudflare-realip.conf` | `root:root` (`0644`) | Cloudflare 官方源站 IP 白名单（每周 cron 自动刷新） |
| `/etc/nginx/conf.d/tracemason-security.conf` | `root:root` (`0644`) | Nginx 边缘 `limit_req_zone` 与 `limit_conn_zone` 规则 |
| `/etc/systemd/system/tracemason-service.service` | `root:root` (`0644`) | 沙箱化 `systemd` 守护单元 |

---

## 3. 从零部署步骤（可复现 Runbook）

### 3.1 准备系统依赖与最小权限用户

```bash
ssh root@gcp
export DEBIAN_FRONTEND=noninteractive
apt-get update && apt-get install -y nginx ufw python3-venv python3-pip cron socat curl ca-certificates

id -u tracemason >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin tracemason
mkdir -p /opt/tracemason-service /var/lib/tracemason /etc/tracemason/keys /etc/tracemason/certs /var/www/acme
chown tracemason:tracemason /var/lib/tracemason /etc/tracemason/keys
chmod 0700 /var/lib/tracemason /etc/tracemason/keys
chown root:tracemason /etc/tracemason && chmod 0750 /etc/tracemason
chmod 0755 /etc/tracemason/certs /var/www/acme
```

### 3.2 打包并同步服务端代码（`v0.0.11+` · `uv` + Python 3.13 + Vite SPA 静态构建产物）

在本机构建 SPA 静态产物并打包上传（生产容器/宿主机**零 Node.js 运行时依赖**）：

```bash
# 1. 在本机/CI 构建现代 SPA 产物至 TraceMason-Service/web/
npm --prefix ./TraceMason-Service/web-src ci
npm --prefix ./TraceMason-Service/web-src run build

# 2. 打包运行期所需代码与静态构建产物（macOS 务必加 COPYFILE_DISABLE=1 防止生成 ._* 资源分叉文件导致 Alembic 解析失败）
COPYFILE_DISABLE=1 tar -C ./TraceMason-Service \
  --exclude='__pycache__' --exclude='*.pyc' --exclude='.DS_Store' --exclude='._*' \
  -czf /tmp/tracemason-service-deploy.tgz \
  VERSION README.md pyproject.toml uv.lock alembic.ini \
  src migrations contracts web

scp /tmp/tracemason-service-deploy.tgz root@gcp:/tmp/
```

在 GCP 宿主机解压并使用 `uv` 锁定安装依赖：

```bash
for d in src migrations contracts web; do
  rm -rf "/opt/tracemason-service/$d"
done
tar -xzf /tmp/tracemason-service-deploy.tgz -C /opt/tracemason-service
rm -f /tmp/tracemason-service-deploy.tgz

cd /opt/tracemason-service
uv sync --frozen --no-dev
chown -R root:tracemason /opt/tracemason-service
chmod -R a+rX,go-w /opt/tracemason-service
```

### 3.3 写入公有云安全配置 `/etc/tracemason/service.env`

```bash
ADMIN_PW="$(python3 -c 'import secrets; print(secrets.token_urlsafe(24))')"
cat > /etc/tracemason/service.env <<EOF
TRACEMASON_ADMIN_PASSWORD=${ADMIN_PW}
TRACEMASON_TRUST_PROXY_HEADERS=1
TRACEMASON_ENFORCE_REMOTE_HTTPS=1
TRACEMASON_ALLOWED_HOSTS=t.l2do.com,127.0.0.1,localhost
TRACEMASON_PUBLIC_BASE_URL=https://t.l2do.com
TRACEMASON_PUBLIC_ADMIN=1
TRACEMASON_REQUIRE_ADMIN_TOTP=1
TRACEMASON_REQUIRE_E2EE=1
# 全量客户端已切换至支持 HMAC 防重放签名的 TraceMasonOne，生产开启 1 严格拒绝无签名控制面/同步面请求
TRACEMASON_REQUIRE_SIGNED_CONTROL=1
TRACEMASON_LOGIN_MAX_FAILURES=5
TRACEMASON_LOGIN_WINDOW_SEC=300
TRACEMASON_ACTIVATE_MAX_FAILURES=5
TRACEMASON_AUTH_MAX_FAILURES=20
TRACEMASON_AUTH_WINDOW_SEC=300
TRACEMASON_MAX_ADMIN_SESSIONS=16
TRACEMASON_CLIENT_MAX_MB=32
EOF
unset ADMIN_PW
chown root:tracemason /etc/tracemason/service.env
chmod 0640 /etc/tracemason/service.env
```

### 3.4 安装沙箱化 `systemd` 服务

创建 `/etc/systemd/system/tracemason-service.service`：

```ini
[Unit]
Description=TraceMason Service (Hardened Local Loopback Daemon)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=tracemason
Group=tracemason
WorkingDirectory=/opt/tracemason-service
Environment=PYTHONDONTWRITEBYTECODE=1
Environment=PYTHONUNBUFFERED=1
EnvironmentFile=/etc/tracemason/service.env
ExecStart=/opt/tracemason-service/.venv/bin/tracemason-service serve --host 127.0.0.1 --port 8769 --data-dir /var/lib/tracemason --master-key-file /etc/tracemason/keys/master.key
Restart=always
RestartSec=3
UMask=0077
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictSUIDSGID=yes
LockPersonality=yes
ReadWritePaths=/var/lib/tracemason /etc/tracemason/keys
LimitNOFILE=65535

[Install]
WantedBy=multi-user.target
```

启动并验证回环健康探针：

```bash
systemctl daemon-reload
systemctl enable --now tracemason-service
curl -fsS http://127.0.0.1:8769/healthz
# 预期输出: {"status": "ok"}
```

### 3.5 配置防火墙（UFW）与 ACME 证书签发（`acme.sh`）

> [!CAUTION]
> 启用 UFW 前必须先放行 `22/tcp`，避免断开 SSH 导致锁死宿主机。

```bash
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP ACME and HTTPS redirect'
ufw allow 443/tcp comment 'HTTPS TLS'
ufw default deny incoming
ufw default allow outgoing
ufw --force enable
```

先配置 Nginx 80 端口放行 `/.well-known/acme-challenge/`，随后安装 `acme.sh` 并签发 Let's Encrypt **EC-384** 证书：

```bash
curl -fsSL https://get.acme.sh | sh -s email=admin@l2do.com
/root/.acme.sh/acme.sh --upgrade --auto-upgrade
/root/.acme.sh/acme.sh --set-default-ca --server letsencrypt
/root/.acme.sh/acme.sh --issue -d t.l2do.com --webroot /var/www/acme --keylength ec-384
/root/.acme.sh/acme.sh --install-cert -d t.l2do.com --ecc \
  --fullchain-file /etc/tracemason/certs/fullchain.pem \
  --key-file /etc/tracemason/certs/privkey.pem \
  --reloadcmd "systemctl reload nginx"
chmod 0644 /etc/tracemason/certs/fullchain.pem
chmod 0600 /etc/tracemason/certs/privkey.pem
```

> **Cloudflare SSL/TLS 设置提醒**：由于源站已持有合法受信任的 Let's Encrypt EC-384 证书，请在 Cloudflare 控制台将 `l2do.com` 的 **SSL/TLS 加密模式**设置为 **Full (Strict)（完全严格）**，确保客户端 ↔ Cloudflare ↔ GCP 源站全程强加密并校验源站证书。

### 3.6 生产 Nginx 配置与 Cloudflare Real-IP 自动同步

1. `/etc/nginx/nginx.conf` 启用 `server_tokens off;` 隐藏 Nginx 版本号。
2. `/etc/nginx/conf.d/tracemason-security.conf` 配置分场景边缘限流（将高频同步与 `.tmbak` 分片上传独立限流，避免误伤常规管理面）：
   ```nginx
   limit_req_zone $binary_remote_addr zone=tm_activate:10m rate=5r/m;
   limit_req_zone $binary_remote_addr zone=tm_auth:10m rate=60r/m;
   limit_req_zone $binary_remote_addr zone=tm_console:10m rate=10r/s;
   limit_req_zone $binary_remote_addr zone=tm_data:10m rate=120r/m;
   limit_req_zone $binary_remote_addr zone=tm_sync:10m rate=30r/s;
   limit_req_zone $binary_remote_addr zone=tm_backup_upload:10m rate=10r/s;
   limit_conn_zone $binary_remote_addr zone=tm_conn:10m;
   limit_req_status 429;
   limit_conn_status 429;
   ```
3. `/usr/local/sbin/update-cloudflare-realip.sh`（链接至 `/etc/cron.weekly/update-cloudflare-realip`）定期拉取 Cloudflare 官方 `ips-v4` / `ips-v6` 生成 `/etc/nginx/conf.d/cloudflare-realip.conf`（每行严格换行分条，防止首尾 CIDR 粘连导致 `nginx -t` 报错）并安全重载 Nginx。
4. `/etc/nginx/sites-available/t.l2do.com.conf`：
   - `:80 default_server` → `return 444;`
   - `:443 ssl default_server` → `ssl_reject_handshake on;`
   - `:80 t.l2do.com` → 放行 `/.well-known/acme-challenge/`，其余 `return 308 https://t.l2do.com$request_uri;`
   - `:443 t.l2do.com` → `http2 on;`, `TLSv1.2 TLSv1.3`, 反向代理至 `http://127.0.0.1:8769`，登录与激活精确路由锁定 `tm_activate (5r/m, burst=5)`，白名单管理台 SPA 路由（`/`、`/providers`、`/gateway`、`/vault`、`/devices`、`/settings` 及旧书签 `.html` 入口）、指纹静态资源 `/assets/`（`Cache-Control: public, max-age=31536000, immutable`）与 `/api/v1/` 使用 `tm_console (10r/s, burst=60)`（避免快速切换侧栏触发误杀 `429`），未知兜底路径 `location /` 继续保持 `tm_auth (60r/m, burst=20)` 抗公网扫描；`/proxy/` 与 `/api/v1/events/stream` 禁用缓冲支持长流式 SSE（`proxy_buffering off; proxy_read_timeout 300s;`），`/sync/` 绑定 `tm_sync burst=200 nodelay`，`/api/admin/backup/` 与 `/api/v1/backups/` 绑定 `tm_backup_upload burst=80 nodelay` 与 `client_max_body_size 32m`，固定透传 `X-Forwarded-Proto https` 与 `X-Real-IP $remote_addr`。
   - **Cloudflare 代理侧提示**：由于服务管理台强制实施严格 `Content-Security-Policy: script-src 'self'`（禁止 `'unsafe-inline'`），建议在 Cloudflare 控制台对 `t.l2do.com` 关闭 **Bot Fight Mode / JavaScript Detections**，避免 Cloudflare 边缘注入 `__CF$cv$params` 内联脚本在浏览器 Console 产生 CSP 拦截提示。
   - **v0.0.11+ SPA 路由与缓存补充示例（`/etc/nginx/sites-available/t.l2do.com.conf`）**：
     > [!IMPORTANT]
     > **切勿在子 `location` 块中随意添加 `add_header`**：Nginx 规范规定子 `location` 一旦声明 `add_header`，会自动清除 `server` 块继承的 `Strict-Transport-Security` 等安全头。`TraceMason-Service` 后端已对 `/assets/*` 原生下发 `Cache-Control: public, max-age=31536000, immutable`、对 SPA HTML 原生下发 `Cache-Control: no-store`，Nginx 直接透传即可保留全套安全响应头。
     ```nginx
     # 1. Vite 内容哈希静态资源（后端原生下发 immutable 缓存头，此处不写 add_header 以保留 server 级 HSTS 等安全头）
     location ^~ /assets/ {
       limit_req zone=tm_console burst=60 nodelay;
       proxy_pass http://127.0.0.1:8769;
     }

     # 2. SPA 规范路由与旧书签白名单（直接刷新返回 no-store 的 index.html，未知路径交由后端返回 404 RFC 9457）
     location ~ ^/(|providers|gateway|vault|devices|settings|index\.html|hub\.html|privacy\.html|clients\.html|settings\.html)$ {
       limit_req zone=tm_console burst=60 nodelay;
       proxy_pass http://127.0.0.1:8769;
     }

     # 3. 实时事件流 SSE（必须启用 HTTP/1.1 + 空 Connection 头并关闭缓冲，透传长连接）
     location = /api/v1/events/stream {
       limit_req zone=tm_console burst=20 nodelay;
       proxy_http_version 1.1;
       proxy_set_header Connection "";
       proxy_buffering off;
       proxy_cache off;
       proxy_read_timeout 3600s;
       proxy_pass http://127.0.0.1:8769;
     }
     ```

---

## 4. 管理员安全访问与日常运维

### 4.1 域名登录与 Google Authenticator 首次绑定

直接打开 **`https://t.l2do.com/`**：

1. **首次登录**：输入管理员密码（可通过 SSH 读取 `/etc/tracemason/service.env`）→ 系统自动进入 **「首次登录：绑定 Google Authenticator」** 引导页 → 使用 Google Authenticator 扫码（本地生成 SVG 二维码，不经过任何第三方接口）并输入 6 位动态码完成绑定 → 妥善保存页面展示的 **8 个一次性备用恢复码**。
2. **第二次及后续登录**：输入密码后必须通过 **Google Authenticator 6 位动态码**（或备用恢复码）验证方可签发会话 Cookie（同一 30 秒动态码防重放）。
3. **无操作自动登出（默认 15 分钟）**：任意连续 15 分钟无交互（点击/键盘/滚动/操作）自动登出并销毁服务端会话；可在 **「设置 → Google Authenticator 两步验证与自动登出」** 中随时修改为 `1–1440` 分钟（含 `5 / 15 / 30 / 60 分钟` 快捷预设），保存后即时热生效。

查看初始密码或手机丢失时紧急重置 Google Authenticator（仅通过 SSH 操作）：

```bash
# 查看初始管理员密码（仅 root 可读）
ssh root@gcp "grep '^TRACEMASON_ADMIN_PASSWORD=' /etc/tracemason/service.env"

# 若更换手机且恢复码全部用完：通过 SSH 紧急重置 2FA（会同时吊销全部会话，下次登录重新引导扫码绑定）
ssh root@gcp "systemctl stop tracemason-service && /opt/tracemason-service/.venv/bin/tracemason-service reset-admin-totp --data-dir /var/lib/tracemason && systemctl start tracemason-service"
```

> **生产已启用强 HMAC 验签**：当前生产 `/etc/tracemason/service.env` 已启用 `TRACEMASON_REQUIRE_SIGNED_CONTROL=1`，所有未携带有效 `X-TM-Timestamp`/`X-TM-Nonce`/`X-TM-Signature` 的 `/device/*` 与 `/sync/*` 请求将被服务端直接拒收。

### 4.2 日常巡检与验证命令

```bash
# 1. 服务与监听端口检查（8769 必须仅监听 127.0.0.1）
ssh root@gcp "systemctl status tracemason-service nginx --no-pager && ss -tlnp | grep -E ':80|:443|:8769'"

# 2. 查看 ACME 证书有效期与定时续期任务
ssh root@gcp "/root/.acme.sh/acme.sh --list && crontab -l"

# 3. 公网安全回归检查
curl -i https://t.l2do.com/healthz                 # 预期 200 {"status": "ok"} + HSTS + X-Frame-Options: DENY
curl -I http://t.l2do.com/                         # 预期 308 -> https://t.l2do.com/
curl -s https://t.l2do.com/api/v1/auth/status      # 预期 200，require_totp=true, authenticated=false（不泄露 CIDR/用户名）
curl -i https://t.l2do.com/api/v1/clients          # 预期 401 RFC 9457 admin_auth_required
curl -i https://t.l2do.com/wp-admin/probe          # 预期 404 RFC 9457（未知路径不回退 index.html）
curl -m 5 http://<GCP_PUBLIC_IP>/                  # 预期空回复丢弃 (444)
curl -m 5 -k https://<GCP_PUBLIC_IP>/              # 预期 TLS 握手拒绝 (ssl_reject_handshake)
```

### 4.3 关键数据备份与灾难恢复

必须定期加密备份以下两个目录（**两者缺一不可**：丢失 `master.key` 将无法解密服务端托管的上游 API Key）：

```bash
# 示例：使用 SQLite 在线备份 + 密钥目录打包（在宿主机执行后加密传输至离线存储）
sqlite3 /var/lib/tracemason/tracemason.sqlite3 ".backup '/tmp/tracemason.bak.sqlite3'"
tar -czf /tmp/tracemason-backup-$(date +%F).tgz \
  /tmp/tracemason.bak.sqlite3 \
  /var/lib/tracemason/blobs /etc/tracemason/keys/master.key /etc/tracemason/service.env
chmod 0600 /tmp/tracemason-backup-*.tgz
rm -f /tmp/tracemason.bak.sqlite3
```

### 4.4 升级与回滚

1. 本机重新打包 `tracemason-service-deploy.tgz`（`VERSION README.md pyproject.toml uv.lock alembic.ini src migrations contracts web`）并 `scp` 至 `root@gcp:/tmp/`。
2. 宿主机先备份当前 `/opt/tracemason-service`（`cp -a /opt/tracemason-service /opt/tracemason-service.prev`）与 `/var/lib/tracemason/*.sqlite3`（从 `v0.0.8` 升级时服务端首次启动也会自动落盘 `0600` `pre-v009-backup/` 并单事务原子迁入 `tracemason.sqlite3`）。
3. 覆盖解压代码并执行 `cd /opt/tracemason-service && uv sync --frozen --no-dev`，修正属主 `chown -R root:tracemason /opt/tracemason-service && chmod -R a+rX,go-w /opt/tracemason-service`。
4. 确认 `systemd` `ExecStart` 指向 `/opt/tracemason-service/.venv/bin/tracemason-service serve ...`，执行 `systemctl daemon-reload && systemctl restart tracemason-service && curl -fsS http://127.0.0.1:8769/healthz && curl -fsS http://127.0.0.1:8769/readyz`。
5. 若需回滚：将 `/opt/tracemason-service.prev`（及必要时的 `pre-v009-backup/` 旧三库）切回并重启 `tracemason-service`。

---

## 5. 首次实网部署验收记录（2026-12-19）

- **TLS 证书**：Let's Encrypt (`CN=t.l2do.com`, `Issuer=Let's Encrypt YE2`, `EC-384`), 有效期 `2026-12-18` → `2027-03-18`, `acme.sh` 自动续期 cron 已激活（预计 `2027-02-16` 自动续期）。
- **端口暴露**：UFW 仅开放 `22/tcp`、`80/tcp`、`443/tcp`；`TraceMason-Service` 严格绑定 `127.0.0.1:8769`。
- **公网攻击面与 2FA 测试**：
  - `https://t.l2do.com/healthz` → `HTTP/2 200 {"status": "ok"}`（携带 HSTS、CSP、`X-Frame-Options: DENY`、`Permissions-Policy`、`X-Request-Id`）。
  - `http://t.l2do.com/` → `308 Permanent Redirect` 至 HTTPS。
  - `https://t.l2do.com/` → `HTTP/2 200`（未登录页面不注入真实数据）；`https://t.l2do.com/api/admin/status` 返回 `require_totp: true, totp_enabled: false, idle_timeout_minutes: 15, authenticated: false`；`https://t.l2do.com/api/clients` 未登录返回 `401 admin_auth_required`。
  - 直接 IP HTTP → `444` 断开；直接 IP HTTPS → TLS 握手拒绝（`tlsv1 unrecognized name`）。
- **端到端客户端实网联调（`TraceMasonOne v0.0.4` → `https://t.l2do.com` · `v0.0.8` 封板复核）**：
  - 设备激活（附带稳定 `device_fingerprint` 遥测与真实公网 IP 记录）：**PASS**
  - `TRACEMASON_REQUIRE_SIGNED_CONTROL=1` 下 HMAC-SHA256 防重放签名心跳与同步：**PASS**
  - 篡改签名或无签名控制面请求被服务端实网拒绝（`401`）：**PASS**
  - 非 `TME1` 明文同步块被服务端实网拒绝（`400 e2ee_required`）：**PASS**
  - `TME1` AES-256-GCM 端到端加密上传 → 下载 → 解密校验全闭环：**PASS**
  - 便携 `TMBAK1` 1.31 GB 本地 Docker 全量迁入 GCP + 清理 23 条历史 Guardian 评审会话并执行 CAS GC：**PASS**
  - 卸载旧 macOS `.app` 后，经 VS Code Marketplace 官方安装 `TraceMason.tracemason-one@0.0.4` 实测 Codex `/v1/responses` 与 Claude `/v1/messages` 均返回 `HTTP 200` 且隐私审计表自动推断记录 `cli_tool = codex / claude`：**PASS**
