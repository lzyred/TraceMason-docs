# ADR-012：网关 `Responses ⇄ Chat Completions` 流式协议桥接、4 协议零拷贝 OTel 用量持久化、Subagent 因果图谱与作用域规则契约

- **状态 (Status)**：`Accepted & Active`（`TraceMason-Service v0.0.12` × `TraceMasonOne v0.0.10`）
- **关联产品设计与前置 ADR**：[v0.0.12-foundation-closure-design.md](v0.0.12-foundation-closure-design.md) · [ADR-005](adr-005-direct-gateway-codex-migration-skills.md) · [ADR-008](adr-008-enterprise-api-v1-dual-storage-architecture.md) · [ADR-009](adr-009-web-console-modern-spa-openapi-sdk-sse.md) · [ADR-011](adr-011-tracemason-one-ts-native-sdk-mcp.md)
- **验收契约**：[v0.0.12-acceptance-criteria.md](../acceptance/v0.0.12-acceptance-criteria.md)

---

## 1. 现状实证与背景 (Context)

经对现役生产代码逐行取证，定位 `v0.0.x` 底座尚未闭环的 4 处根因及既往自动化门禁漏检原因（`GATE-4`）：

1. **Codex `/v1/responses` 与 `chat_completions` 上游 `404` 断层**：
   - 现役 `TraceMasonOne/extension/src/services/routeService.ts` 在生成 Codex 托管配置时固定写入 `wire_api = "responses"`（符合 2026 Codex CLI 废弃 `wire_api = "chat"` 的真实约束），且 `TraceMasonOne/extension/src/protocol/toolCompat.ts` 允许 Codex 选择 `protocol === "chat_completions"` 的渠道（如 `TraceMason-Service/src/tracemason_service/domains/providers/profiles.py` 中的 `deepseek`，`base_url: "https://api.deepseek.com"`）。
   - 然而 `TraceMason-Service/src/tracemason_service/gateway/proxy_router.py` 与 `TraceMason-Service/src/tracemason_service/adapters/upstream/httpx_proxy.py` 仅将请求路径 `/v1/responses` 原样拼接至上游 `base_url`，未做协议转换，导致访问 `https://api.deepseek.com/v1/responses` 直接返回 `404`。既往门禁 `audit_provider_and_cli_parity.mjs` 仅静态校验了枚举表字符串一致，未在零 Mock 网关上发起跨协议流式往返断言。
   - 同时，`profiles.py` 与 `TraceMason-Service/web-src/src/features/providers/ProviderStepPicker.tsx` 缺少 DeepSeek 官方 Anthropic 兼容端点（`https://api.deepseek.com/anthropic`）预设；`routeService.ts` 切换 Claude Code 模型时仅写入 `model` / `ANTHROPIC_MODEL`，漏写 `ANTHROPIC_SMALL_FAST_MODEL` 与 `ANTHROPIC_DEFAULT_{HAIKU,SONNET,OPUS}_MODEL`，导致 Claude Code 内部快速子调用仍请求官方 `claude-*` 模型名而失败。
2. **网关 OTel GenAI 流式 Token / Cache / TTFT 计量空转**：
   - `httpx_proxy.py` 在 `open_stream()` 建立连接后、尚未消费 SSE 数据块前即调用 `TraceMason-Service/src/tracemason_service/core/telemetry.py` 的 `record_genai_span_attributes()`，此时流尾的 `usage` 尚未到达，Token 指标恒为空；且 `TraceMason-Service/src/tracemason_service/adapters/db/models.py` 中的 `PrivacyRecordRow` 未定义模型、Token、缓存命中与耗时列。
3. **三端 Subagent 子代理轨迹与单工具原生记忆漏采**：
   - `TraceMasonOne/extension/src/core/codexAdapter.ts`、`TraceMasonOne/extension/src/core/claudeAdapter.ts` 与 `TraceMasonOne/extension/src/core/agyGeminiAdapter.ts` 当前遇到 Subagent 会话均直接跳过（`excluded++`），`TraceMasonOne/extension/src/core/catalogSchema.ts`（`SCHEMA_VERSION = 4`）亦缺少 `parent_thread_id` 与 `agent_role` 字段，导致子代理排障证据无法被 `TraceMasonOne/extension/src/workers/mcpStdio.ts` 召回；同时 `~/.claude/projects/*/memory/*.md` 与 `~/.codex/memories*` 原生记忆文件尚未纳入本地只读检索索引。
4. **无路径作用域的常驻规则污染**：
   - `TraceMasonOne/extension/src/services/proposalService.ts` 当前直接将文本拼入 `.agents/rules/tracemason-learned.md`，未强制绑定相对路径 Glob 作用域，易将局部对话摘录变成全局常驻 Prompt 噪音。

---

## 2. 数据模型与幂等迁移 (Data Model & Schema Migration)

### 2.1 服务端 Alembic `0004`（`privacy_records` 网关用量扩展）

新增迁移脚本 `TraceMason-Service/migrations/versions/0004_gateway_usage_v012.py`（`down_revision = '0003_space_id_width_v011'`），通过 `op.batch_alter_table('privacy_records')` 同步兼容 SQLite 与 PostgreSQL 17，在 `TraceMason-Service/src/tracemason_service/adapters/db/models.py` 的 `PrivacyRecordRow` 上幂等新增 9 列：

| 列名 | 类型与约束 | 默认值 | 语义说明 |
| :--- | :--- | :---: | :--- |
| `request_model` | `VARCHAR(128) NOT NULL` | `''` | 客户端请求体声明的模型标识 |
| `resolved_model` | `VARCHAR(128) NOT NULL` | `''` | 上游实际响应返回的模型标识（含协议桥接后模型名） |
| `upstream_status` | `INTEGER NOT NULL` | `0` | 上游真实 HTTP 状态码（未发出请求被本地阻断时为 `0`） |
| `input_tokens` | `INTEGER NOT NULL` | `0` | 归一化总输入 Token（含缓存命中部分，对齐各家计费口径） |
| `output_tokens` | `INTEGER NOT NULL` | `0` | 归一化总输出 Token（含推理输出） |
| `cache_read_tokens` | `INTEGER NOT NULL` | `0` | Prompt Cache 缓存读命中 Token（`cached_tokens` / `prompt_cache_hit_tokens` / `cache_read_input_tokens` / `cachedContentTokenCount`） |
| `reasoning_tokens` | `INTEGER NOT NULL` | `0` | 推理思考 Token（`reasoning_tokens` / `thoughtsTokenCount`） |
| `ttft_ms` | `INTEGER NOT NULL` | `0` | 上游建连至收到首个有效响应字节（或首帧 SSE）的毫秒耗时 |
| `duration_ms` | `INTEGER NOT NULL` | `0` | 网关转发全链路毫秒总耗时 |

### 2.2 客户端 SQLite `Schema v5` 与 `SCANNER_VERSION = 7`

在 `TraceMasonOne/extension/src/core/catalogSchema.ts` 中将 `SCHEMA_VERSION` 升至 `5`（并在 `TraceMasonOne/extension/src/core/agyGeminiAdapter.ts` 中将 `SCANNER_VERSION` 升至 `7`），执行幂等列检查与 `ALTER TABLE`：
- `events` 表新增 `parent_thread_id TEXT NOT NULL DEFAULT ''`、`agent_role TEXT NOT NULL DEFAULT ''`；
- `tool_calls` 表新增 `parent_thread_id TEXT NOT NULL DEFAULT ''`、`agent_role TEXT NOT NULL DEFAULT ''`；
- 新增复合索引 `CREATE INDEX IF NOT EXISTS idx_events_parent_thread ON events(project_id, parent_thread_id)`。

---

## 3. 接口与跨栈协议契约 (API & Protocol Contract)

### 3.1 `Responses ⇄ Chat Completions` 流式协议桥接状态机

当 `proxy_router.py` 接收到目标相对路径为 `/v1/responses` 或 `/responses` 的 `POST` 请求，且目标渠道 `account['protocol'] == 'chat_completions'` 时，交由纯函数请求转换器 `TraceMason-Service/src/tracemason_service/adapters/upstream/responses_chat_bridge.py` 与响应状态机 `TraceMason-Service/src/tracemason_service/adapters/upstream/responses_stream_translator.py` 协同处理：

1. **有状态历史显式防呆**：若请求 JSON 包含非空 `previous_response_id`，因无状态 `chat_completions` 上游不保存会话树，立即返回 RFC 9457 `400 unsupported_stateful_response_id`（提示客户端发送完整消息上下文），严禁静默丢弃前序上下文。
2. **请求体映射（Responses → Chat Completions）**：
   - 将目标路径改写为渠道配置的 `/chat/completions`（若 `base_url` 不含 `/v1` 且为标准根域名，沿用 `profiles.py` 的 `path` 规则）。
   - `instructions` 映射为首条 `{"role": "system", "content": instructions}`；`input` 字符串或数组按项类型确定性展开：`message` → `user/assistant/system/developer` 消息，`function_call` → `assistant.tool_calls`（`type: "function"`），`function_call_output` → `{"role": "tool", "tool_call_id": call_id, "content": output}`。
   - `tools` 中扁平的 Responses 函数定义 `{"type": "function", "name": ..., "parameters": ...}` 包装为标准 Chat Completions `{"type": "function", "function": {...}}`。
   - 当 `stream: true` 时自动注入 `"stream_options": {"include_usage": true}` 以确保流尾必返 Token 用量。
3. **响应流式状态机（Chat Completions SSE → OpenAI Responses SSE）**：
   - 首帧发出 `event: response.created` 与 `event: response.in_progress`；
   - 收到 DeepSeek `delta.reasoning_content` 时按序合成 `response.output_item.added`（`type: "reasoning"`）与 `response.reasoning_summary_text.delta`；
   - 收到 `delta.content` 时按序合成 `response.output_item.added`（`type: "message"`）与 `response.output_text.delta`；
   - 收到 `delta.tool_calls[idx]` 时按 `index` 维护独立槽位，首次出现发出 `response.output_item.added`（`type: "function_call"`, `call_id`, `name`），后续分片发出 `response.function_call_arguments.delta`，流束闭合时发出 `response.function_call_arguments.done` 与 `response.output_item.done`；
   - 收到终态帧或 `[DONE]` 时发出携带归一化 `usage` 的 `event: response.completed`（非流式 `stream: false` 请求则同步返回等价完整 `response` JSON 对象）。

### 3.2 DeepSeek 双预设与 Claude Code 5 层模型变量原子同步

1. **服务端双预设**：在 `profiles.py`、`ProviderStepPicker.tsx` 与 `TraceMason-Service/web-src/src/features/providers/providerValidation.ts` 中提供 `deepseek`（`base_url: "https://api.deepseek.com"`, 原生 `protocol: "responses"`, `auth_type: "bearer"`, 默认模型 `"deepseek-flash"`, 推荐 `"deepseek-flash"` / `"deepseek-v4-pro"`）与 `deepseek_anthropic`（`base_url: "https://api.deepseek.com/anthropic"`, `protocol: "messages"`, `auth_type: "x_api_key"`, 默认模型 `"deepseek-flash"`）双渠道模板；网关同时暴露 `GET /catalog/{account_id}/codex`（`TraceMason-Service/src/tracemason_service/domains/providers/codex_catalog.py`）向 Codex CLI 下发 `1048576` 上下文与 `deepseek-flash` `["text", "image"]` 视觉多模态元数据，且 `responses_chat_bridge.py` 完整保留 `input_image → image_url` 多模态内容块供第三方 `chat_completions` 渠道桥接使用。
2. **Claude Code 6 项模型环境变量同步**：抽离 `TraceMasonOne/extension/src/core/claudeEnvSync.ts` 由 `routeService.ts` 调用：
   - 切换至托管或自定义模型时，同步写入 `settings.model` 及 `settings.env` 下的 `ANTHROPIC_MODEL`、`ANTHROPIC_SMALL_FAST_MODEL`、`ANTHROPIC_DEFAULT_HAIKU_MODEL`、`ANTHROPIC_DEFAULT_SONNET_MODEL`、`ANTHROPIC_DEFAULT_OPUS_MODEL` 与 `CLAUDE_CODE_SUBAGENT_MODEL`（对 `deepseek-flash` 自动按官方推荐将 `ANTHROPIC_DEFAULT_OPUS_MODEL` 映射至 `deepseek-v4-pro`）；
   - 切回 `subscription` 官方订阅模式时，原子移除上述全部托管键名，恢复纯净官方登录态。

### 3.3 4 协议零拷贝 `sse_usage_tap.py` 与 `/api/v1/privacy/records` 契约扩充

新增 `TraceMason-Service/src/tracemason_service/adapters/upstream/sse_usage_tap.py`：
- 在 `proxy_router.py` 的 `_body_iter()` 中对每个原始 `bytes` 分片做行级滑动观察（行缓冲上限 `64 KiB`，绝不拼接整包响应），同时支持非流式 JSON 响应解析，统一归一化 4 类协议字段：
  1. **OpenAI Responses**：`response.completed` 事件内 `response.usage.{input_tokens, output_tokens, input_tokens_details.cached_tokens, output_tokens_details.reasoning_tokens}`。
  2. **OpenAI / DeepSeek Chat Completions**：终态 chunk `usage.{prompt_tokens, completion_tokens}`；缓存读优先取 `prompt_cache_hit_tokens`（DeepSeek 原生字段），回退 `prompt_tokens_details.cached_tokens`；推理取 `completion_tokens_details.reasoning_tokens`。
  3. **Anthropic Messages**：合并 `message_start.message.usage.{input_tokens, cache_read_input_tokens, cache_creation_input_tokens}` 与 `message_delta.usage.output_tokens`（总输入归一化为非缓存输入 + 缓存读命中，确保 `cache_read_tokens <= input_tokens` 比例恒在 `[0, 100%]`）。
  4. **Gemini GenerateContent**：`usageMetadata.{promptTokenCount, candidatesTokenCount, cachedContentTokenCount, thoughtsTokenCount}`。
- 流结束 `finally` 块调用 `TraceMason-Service/src/tracemason_service/domains/privacy/usage_metrics.py` 一次性更新 `PrivacyRecordRow` 的终态与 9 项指标，并发射带真实 Token 的 OTel GenAI Span；`/api/v1/privacy/records` 与详情响应向后兼容新增上述只读字段（路径总数保持 `80` 条不变，同步刷新 `contracts/openapi.v1.json` 与 `web-src/src/sdk/schema.gen.ts`）。

### 3.4 Subagent 父子图谱、原生 Memory 索引与作用域规则契约

1. **三端 Subagent 因果提取**（`TraceMasonOne/extension/src/core/subagentGraph.ts`）：
   - **Claude Code**：识别 `~/.claude/projects/<proj>/<parentSessionId>/subagents/agent-<subId>.jsonl`，赋值 `parent_thread_id = <parentSessionId>`、`thread_id = <parentSessionId>:sub:<subId>`、`agent_role = "subagent"`。
   - **Codex**：解析 `session_meta` 中 `payload.parent_id` 或 `payload.source.subagent`，保留子会话入库并绑定 `parent_thread_id`（若仅标记 `subagent` 无显式父 ID 则标 `agent_role = "subagent"` 并置于折叠子代理标记下）。
   - **Antigravity**：移除 `nesting_depth > 0` 的跳过逻辑，从 `conversation_summaries.db` 或轨迹元数据提取父关联与 `agent_role = "subagent"`。
   - **列表与检索语义**：`TraceMasonOne/extension/src/core/catalogEventRepo.ts` 的 `listThreadsPaged()` 默认过滤 `parent_thread_id = '' AND agent_role = ''` 并附带 `subagentCount` 聚合计数；`searchRecall()`、`inspectEvent()` 与 `tool_calls` 错误指纹查询跨主/子会话全量检索。
2. **单工具原生 Memory 只读入库**（`TraceMasonOne/extension/src/core/nativeMemoryScanner.ts`）：增量扫描 `~/.claude/projects/*/memory/*.md` 与 `~/.codex/memories*` 文本资产（经 `prescan.ts` 脱敏），以 `role = "memory"`、`agent_role = "native_memory"` 写入 `events` / `events_fts`，使单工具历史记忆立即可被 `tm_recall` 全文召回。
3. **作用域规则写入契约**（`proposalService.ts`）：`appendOrReplaceRuleBlock` 新增必填 `pathScope` 参数（校验为合法相对 Glob、拒绝空值/`..`/绝对路径与多行注入）及祈使句长度下限校验，生成的受管规则块统一携带静态 `paths:` 头部（`0` 时间戳），同时移除 `codexAdapter.ts` 中基于粗糙对话抱怨正则自动拼接无作用域规则草稿的路径。

---

## 4. 安全与威胁模型 (Security & Threat Model)

| 威胁向量 | 防御机制与边界约束 | 预期结果 |
| :--- | :--- | :--- |
| **恶意超大无换行 SSE 流导致网关内存耗尽（OOM DoS）** | `sse_usage_tap.py` 与 `responses_chat_bridge.py` 强制单行缓冲区上限 `64 KiB`（超限丢弃该行用量嗅探但保持原始字节流透传或安全报错），绝不在内存中累积整段响应正文 | 长流式输出网关内存占用恒定 $O(1)$ |
| **协议桥接绕过网关鉴权、速率限制或出网 DLP** | 桥接转换严格位于 `_authorize_proxy_caller()`（`tmk_` + 限流）与 `c.privacy.prepare()`（出网敏感扫描 + SSRF 校验）**之后**，且对转换后 JSON 二次确保零额外上游 Header 注入 | `401/429/403` 安全边界与直通路径 `100%` 一致 |
| **用量观测误记录用户 Prompt 或模型回复原文** | `sse_usage_tap.py` 仅提取数值型 `int` Token 计数与模型 ID 字符串（长度截断 `<= 128` 并过滤控制字符），任何 `content` / `delta` / `arguments` 文本阅后即弃不落盘 | `privacy_records` 与 OTel Span `0` 提示词或代码明文 |
| **原生 Memory 软链接逃逸或密钥入库** | `nativeMemoryScanner.ts` 校验文件位于受管工具目录内（拒绝指向 `~/.ssh` / `/etc` 等外部目录的符号链接）、限制单文件 `<= 256 KiB`，入库前强制经 `scrubInlineSecrets()` 脱敏 | 外部敏感文件 `0` 读取，本地 SQLite `0` 明文密钥 |
| **规则 `pathScope` YAML/Markdown 注入与缓存击穿** | `proposalService.ts` 使用白名单字符集 `^[A-Za-z0-9_./*?,{}-]{1,160}$` 校验 `pathScope`，拒绝 `..` 与控制字符，且受管块内严禁写入时间戳 | 零路径穿越，且受管规则前缀 SHA-256 跨轮次静态稳定 |

---

## 5. 模块拆分与代码卫生 (Module Decomposition <= 600 LOC)

现役临近 `600` LOC 红线的模块（服务端 `domains/privacy/repository.py` 现 `586` LOC；客户端 `core/agyGeminiAdapter.ts` 现 `596` LOC、`services/toolInspectService.ts` 现 `577` LOC、`core/codexAdapter.ts` 现 `549` LOC、`services/routeService.ts` 现 `542` LOC）严禁直接堆叠新逻辑，按职责高内聚拆分为以下模块（全部严格 `<= 580` LOC）：

| 仓库与模块路径 | 状态 | 职责边界 | 实测 LOC |
| :--- | :---: | :--- | :---: |
| `TraceMason-Service/src/tracemason_service/adapters/upstream/responses_chat_bridge.py` | 现役 | OpenAI `Responses ⇄ Chat Completions` 请求映射、工具模式包装与有状态 `previous_response_id` `400` 防呆 | `263` LOC |
| `TraceMason-Service/src/tracemason_service/adapters/upstream/responses_stream_translator.py` | 现役 | `Chat Completions → OpenAI Responses` 流式 SSE / 非流式 JSON 转换状态机（含 `reasoning_content` 与分片 `tool_calls`） | `445` LOC |
| `TraceMason-Service/src/tracemason_service/adapters/upstream/sse_usage_tap.py` | 现役 | 4 协议有界行缓冲（`<= 64 KiB`）零拷贝 Token / Cache / Reasoning 提取器 | `275` LOC |
| `TraceMason-Service/src/tracemason_service/domains/privacy/usage_metrics.py` | 现役 | `PrivacyRecordRow` 网关终态用量持久化与 OTel GenAI Span 回写（保持 `domains/privacy/repository.py` `594` LOC `<= 600`） | `103` LOC |
| `TraceMason-Service/migrations/versions/0004_gateway_usage_v012.py` | 现役 | `privacy_records` 9 列双方言幂等升降级迁移 | `67` LOC |
| `TraceMasonOne/extension/src/core/subagentGraph.ts` | 现役 | 三端（Claude / Codex / Antigravity）Subagent 父子标识解析与 `subagentCount` 归并辅助（`agyGeminiAdapter.ts` `566` LOC `<= 600`） | `209` LOC |
| `TraceMasonOne/extension/src/core/nativeMemoryScanner.ts` | 现役 | Claude / Codex 单工具原生 Memory 安全符号链接校验、脱敏与增量入库（`codexAdapter.ts` `523` LOC `<= 600`） | `209` LOC |
| `TraceMasonOne/extension/src/core/claudeEnvSync.ts` | 现役 | Claude Code 5 层模型环境变量原子写入与官方订阅干净回退（`routeService.ts` `550` LOC `<= 600`） | `75` LOC |

---

## 6. 升级兼容与回滚矩阵 (Compatibility & Rollback)

| 组合场景 | 行为与无损回滚保证 |
| :--- | :--- |
| **`Service v0.0.12` + 存量 `TraceMasonOne v0.0.8`** | 完全向后兼容：`/api/v1/privacy/records` 仅增量追加可选数值字段；旧客户端已配对的 Codex → DeepSeek 渠道无需升级插件即可立即享受服务端 `Responses ⇄ Chat Completions` 桥接修复 |
| **存量 `Service v0.0.11` + 新版 `TraceMasonOne v0.0.10`** | 客户端本地 `Schema v5` Subagent 采集、原生 Memory 索引、Claude 6 项双档变量同步与作用域规则 100% 本地独立生效；`TME1` 同步包络保持 `7` 类资产格式不变，与 `v0.0.11` 服务端零冲突同步 |
| **服务端回滚（`v0.0.12` → `v0.0.11`）** | 执行 `alembic downgrade 0003_space_id_width_v011` 通过 `batch_alter_table` 干净移除 `privacy_records` 新增 9 列，同步空间、设备凭据与加密资产零损 |

---

## 7. 永久不变量与门禁 (Permanent Invariants)

1. **`INV-PROTO-BRIDGE-01`（4×4 协议矩阵确定性连通与无状态防呆）**：凡客户端选择器标记为兼容的 `工具 × 渠道协议` 组合必须在真实网关流式与工具调用往返中 `100%` 跑通；针对无状态 `chat_completions` 上游的 `previous_response_id` 请求必须显式返回 RFC 9457 `400`，严禁静默丢上下文。
2. **`INV-CLAUDE-TIER-ENV-01`（Claude 5 层模型变量原子同步与零残留回退）**：托管/自定义切换必须同步全部 5 个 Claude 模型层级变量，切回 `subscription` 时必须 `100%` 清除托管模型与端点变量。
3. **`INV-GENAI-USAGE-01`（4 协议零拷贝真实 Token 落库与零明文留存）**：流式与非流式生成请求必须在流闭合时准确落库 4 协议归一化 `input / output / cache_read / reasoning` Token 与 `ttft_ms / duration_ms`，且单行嗅探缓冲 `<= 64 KiB`、`0` Prompt/Response 明文写入数据库或遥测日志。
4. **`INV-SUBAGENT-GRAPH-01`（Subagent 零刷屏穿透召回）**：三端 Subagent 与单工具原生 Memory 必须无损入库并可被 `tm_recall` / `tm_inspect` 按工作区隔离召回，同时主会话列表默认折叠子代理（`0` 主列表刷屏）。
5. **`INV-SCOPED-RULE-01`（受管规则强制路径作用域与静态前缀）**：写入 `.agents/rules/*.md` 的受管规则块必须携带经白名单校验的相对路径 Glob `paths:` 作用域且 `0` 动态时间戳，严禁将无作用域的原始对话抱怨直接写入全局常驻规则。

---

## 8. 严禁反模式清单 (Anti-Pattern Reject List)

- 严禁为提取 SSE 末尾 `usage` 而在网关内存中 `b"".join(chunks)` 缓冲整包上游响应（破坏流式 TTFT 并引发高并发 OOM）。
- 严禁在 `domains/privacy/repository.py`（`586` LOC）或 `core/agyGeminiAdapter.ts`（`596` LOC）内直接硬塞新函数突破 `600` LOC 硬红线。
- 严禁将 Subagent 子会话平铺混入工作台「会话」主列表顶层，导致一次复杂任务刷出数十条碎片会话。
- 严禁在协议桥接器中忽略 `delta.tool_calls` 的分片 `index` 拼接或丢弃 DeepSeek `reasoning_content`。
