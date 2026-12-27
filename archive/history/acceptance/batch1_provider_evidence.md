# 第 1 批验收回执 · Server Provider 接入与非默认模型测试

- **验收日期**：2026-11-27
- **TraceMason-Service 提交**：`524ce9c`（分支 `v0.0.1`）
- **运行版本与环境**：`TraceMason-Service v0.0.1`，macOS，Python 3.9.6（`.venv`），Node v24.19.0，Headless Google Chrome（真实管理台 UI + 真实 `server.py` / `create_app` + 受控本地 HTTP 上游，无前端 mock）
- **自动化回归**：
  - `./scripts/test.sh`：**56/56 PASS**（0 失败，0 错误）
  - `node scripts/browser-check.mjs`：**PASS**（原有三 Provider 浏览器回归全通过）
  - 受控上游八场景管理台浏览器验收：**8/8 PASS**，0 条 JS 运行期异常，DOM 与 `/api/providers` 响应均零凭据明文泄漏

---

## 一、本批对齐的契约缺口（Service `524ce9c`）

1. **实发模型快照回传与持久化**：`ops/service.py` 新增 `extract_probe_model()`，从本次真实请求正文（OpenAI Responses / Claude Messages / Chat Completions）或路径段（Gemini）提取实发 `model` 并写入测试返回与 `accounts.probe`；`web/app.js` 在测试结果窗与详情「最近测试」页均展示 `测试模型`，不再只展示模板路径 `{model}`；缺失请求 ID 统一展示为 `未取得`。
2. **版本化 Gemini `base_url` 前缀拼接**：当账号 `base_url` 已含 `/v1beta`、`/v1` 或 `/v1alpha` 时，`web/app.js` 自动去掉重复 `/v1beta` 前缀，`ops/service.py` 与 `privacy/detector.py` 同步支持 `/models/{model}:generateContent`，避免拼出双 `/v1beta/v1beta`。
3. **严格绑定账号 ID + 请求序号**：`web/app.js` 的 `modelChoices` 同时校验 `seq` 与当前 `probeId` / `edit.id`，换账号后彻底丢弃迟到目录；清晰区分 `source === 'account'` 且 0 模型（「上游目录为空（0 个模型），请手动输入模型 ID」）与 `source === 'unavailable'`（「上游目录暂时不可用，可刷新或填写模型 ID」）；缺凭据账号不发上游目录请求；手填输入立即标记 `dataset.manual = '1'` 防覆盖。
4. **停用账号管理台目录访问**：`http_api/providers.py` 在管理 API `/api/providers/{id}/models` 允许读取已停用账号目录以配合测试排查，网关 `/catalog/{id}` 仍严格拒绝已停用账号。

---

## 二、受控上游管理台浏览器实测证据（8/8 通过）

| 场景 | 账号 ID | 协议 | 实发模型 | HTTP / error_code | 耗时 | 请求 ID (`request_id`) | 上游实收核对（脱敏） |
|---|---|---|---|---|---:|---|---|
| **1. OpenAI 非默认模型 M** | `acct-openai-b` | `responses` | `gpt-nondefault-m` | `200` / `—` | `9 ms` | `53d8638ce2e34306b27ae1a564b6e9fd` | `POST /openai-b/v1/responses`，鉴权归属 B（`Authorization: Bearer` 脱敏），未串用 A 凭据 |
| **2. Claude 非默认模型 M** | `acct-claude-b` | `messages` | `claude-nondefault-m` | `200` / `—` | `13 ms` | `9f6837d413f44fd0a47d27750361c169` | `POST /claude-b/v1/messages`，鉴权归属 B（`x-api-key` 脱敏） |
| **3. Gemini 非默认模型 M + 版本前缀** | `acct-gemini-b` | `generate_content` | `gemini-nondefault-m` | `200` / `—` | `15 ms` | `399ffdccfab1428f81865634d6e24293` | `POST /gemini-b/v1beta/models/gemini-nondefault-m:generateContent`（无双 `/v1beta`），鉴权归属 B（`x-goog-api-key` 脱敏）；详情页「最近测试」显示 `测试模型 gemini-nondefault-m` |
| **4. 旧目录迟到隔离** | `acct-openai-a` → `acct-openai-b` | `responses` | — | 目录 `200` | — | — | A 目录人为延迟 900ms 返回 `['stale-a-1','stale-a-2']`，等待 1100ms 后 B 下拉仍为 `['gpt-default-a','gpt-nondefault-m','']`，零污染 |
| **5. 目录为空 + 手填目录外模型** | `acct-empty-cat` | `responses` | `manual-outside-model-99` | `200` / `—` | `27 ms` | `008e60bbcb4b4dbdb5bc72c0c120fbf4` | 目录 200 返回 `[]`，界面提示「上游目录为空（0 个模型），请手动输入模型 ID」并自动展开输入框；上游实收 `model=manual-outside-model-99` |
| **6. 目录不可用区分** | `acct-unavail-cat` | `responses` | — | 目录 `500` → `source=unavailable` | — | — | 界面提示「上游目录暂时不可用，可刷新或填写模型 ID」，与空目录清晰区分 |
| **7. 缺凭据零外发** | `acct-missing-cred` | `responses` | — | `/models`: `409`<br>`/test`: `409` | — | — | 列表显示「配置凭据」；API 均返回 `409 provider_not_configured`，受控上游调用次数 **0** |
| **8a. 目录 200 但生成 404** | `acct-gen-404` | `responses` | `model-broken-404` | `404` / `upstream_not_found` | `31 ms` | `a9f772153ac6471db3a1cbf29ec14076` | 目录 200 保留，当前弹窗内展示 404 错误与实发模型，账号保持启用且未串账号 |
| **8b. 修正模型后重试成功** | `acct-gen-404` | `responses` | `model-fixed-ok` | `200` / `—` | `11 ms` | `923f9c6b57754a9089091a95a15da7da` | 同窗切换至 `model-fixed-ok` 重试通过，持久化 `probe` 更新为成功与新模型快照 |

---

## 三、真实外部上游单列状态（尚未外发）

| 协议 / 上游 | 状态 | 说明 |
|---|---|---|
| OpenAI Responses 真实上游 | **待外部凭据** | 本机环境未配置 `OPENAI_API_KEY` |
| Claude Messages 真实上游 | **待外部凭据** | 本机环境未配置 `ANTHROPIC_API_KEY` / `ANTHROPIC_AUTH_TOKEN` |
| Google Gemini 真实上游 | **未自动触发（待确认）** | 检测到本机存在 `GEMINI_API_KEY` 环境变量；为避免未经授权消耗个人外部配额，本批未向真实外部接口发起请求。如需执行单次真实 `env` 模式实测并登记外部响应，请确认后补测。 |
