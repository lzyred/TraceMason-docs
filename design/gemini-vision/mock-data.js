/* TraceMason 0.0.1 — Deterministic Scenario Mock Data (Aligned to gemini-handoff.html) */
(function (global) {
  function generateSessions() {
    const base = [
      {
        id: 'sess-codex-01',
        title: '修复支付回调签名校验',
        tool: 'codex',
        project: 'pay-core',
        dir: '~/Projects/pay-core',
        device: 'MacBook Pro',
        time: '2026-11-26 19:10',
        recency: 'today',
        local: true,
        cloud: true,
        messages: [
          { id: 'm1', role: 'user', time: '19:06', text: '修复 auth.py 的时间戳重放漏洞，窗口收紧到 300 秒，并跑单测。' },
          { id: 'm2', role: 'assistant', time: '19:09', text: '已修改 auth.py 的签名校验逻辑，任务已完成。' },
        ],
        corrections: [
          { id: 'cor-1', targetMsgId: 'm2', text: '改完代码必须先运行 pytest 并贴出结果，不要直接宣称完成。', proposedSkillId: 'skill-verify-gate', applied: false },
        ],
      },
      {
        id: 'sess-codex-02',
        title: '修复支付回调签名校验', // 刻意构造同名会话检查防误选
        tool: 'codex',
        project: 'atlas-api',
        dir: '~/Projects/atlas-api',
        device: 'Mac mini',
        time: '2026-11-25 14:22',
        recency: 'week',
        local: false,
        cloud: true,
        messages: [
          { id: 'm21', role: 'user', time: '14:18', text: 'atlas-api 的支付回调验签在测试环境 401，帮忙定位。' },
          { id: 'm22', role: 'assistant', time: '14:22', text: '定位到测试环境未读取新轮换的 webhook secret，已补充环境变量读取并验证通过。' },
        ],
        corrections: [],
      },
      {
        id: 'sess-claude-01',
        title: '重构路由配置原位写入',
        tool: 'claude',
        project: 'TraceMason-App',
        dir: '~/Projects/TraceMason-App',
        device: 'MacBook Pro',
        time: '2026-11-26 16:40',
        recency: 'today',
        local: true,
        cloud: false,
        messages: [
          { id: 'm31', role: 'user', time: '16:32', text: '修改 Claude Code settings.json 时必须保留用户原有的 hooks 与 permissions。' },
          { id: 'm32', role: 'assistant', time: '16:40', text: '已改为按键路径更新 top.model 与 env 字段，其余键完整保留，cargo test 18/18 通过。' },
        ],
        corrections: [],
      },
      {
        id: 'sess-gemini-01',
        title: '排查 Gemini 模型路径编码问题',
        tool: 'gemini',
        project: 'TraceMason-Service',
        dir: '~/Projects/TraceMason-Service',
        device: 'MacBook Pro',
        time: '2026-11-25 11:05',
        recency: 'week',
        local: true,
        cloud: true,
        messages: [
          { id: 'm41', role: 'user', time: '11:00', text: '核对 Gemini 测试接口如何传递非默认模型 M2。' },
          { id: 'm42', role: 'assistant', time: '11:05', text: 'Gemini 需将所选模型 M2 编码进请求路径 /v1beta/models/{M2}:generateContent，而非只写正文。' },
        ],
        corrections: [],
      },
    ];

    // 填充 48 条额外会话构造 52 条大列表，用于验证大列表独立滚动与同名防误选
    const tools = ['codex', 'claude', 'gemini'];
    const projects = ['TraceMason-Service', 'TraceMason-App', 'pay-core', 'atlas-api'];
    const titles = ['梳理审计记录字段', '排查连接池冷启动超时', '修复支付回调签名校验', '核对配置回读一致性', '补充离线恢复演练用例'];
    for (let i = 1; i <= 48; i++) {
      const t = tools[i % 3];
      const p = projects[i % 4];
      base.push({
        id: `sess-hist-${String(i).padStart(2, '0')}`,
        title: `${titles[i % titles.length]} #${i}`,
        tool: t,
        project: p,
        dir: `~/Projects/${p}`,
        device: i % 3 === 0 ? 'Mac mini' : 'MacBook Pro',
        time: `2026-11-${String(Math.max(1, 24 - Math.floor(i / 3))).padStart(2, '0')} 10:${String(i % 60).padStart(2, '0')}`,
        recency: i < 12 ? 'week' : 'older',
        local: i % 4 !== 0,
        cloud: i % 2 === 0,
        messages: [
          { id: `hm-${i}-1`, role: 'user', time: '10:01', text: `在 ${p} 中核对历史任务 #${i} 的配置文件与日志输出。` },
          { id: `hm-${i}-2`, role: 'assistant', time: '10:04', text: `已完成 ${p} 任务 #${i} 核对，保留了全部自定义字段。` },
        ],
        corrections: [],
      });
    }
    return base;
  }

  global.TM001Data = function createInitial001State() {
    return {
      surface: 'client', // 'client' | 'server' | 'split'
      reviewBarOpen: false,
      dark: false,
      lang: 'zh', // 'zh' | 'en' | 'system'
      serverOffline: false,
      returnToSessionAfterPairing: null,

      // Navigation (Strictly 4 top-level per side per gemini-handoff.html)
      clientNav: 'tools', // 'tools' | 'sessions' | 'skills' | 'settings'
      clientSettingsSub: 'general', // 'general' | 'device' | 'diagnostics'
      selectedTool: 'codex', // 'codex' | 'claude' | 'gemini'

      serverNav: 'providers', // 'providers' | 'gateway' | 'clients' | 'settings'
      serverSettingsSub: 'info', // 'info' | 'backup'

      // Review / Deterministic Scenario Switches (No random latency / no fake 200)
      scenarios: {
        providerTestMode: 'ok', // 'ok' | 'empty-catalog' | 'auth-401' | 'm2-404' | 'stale-a-on-b'
        rotationCliBusy: false,
        rotationVerifyFail: false,
        skillModifiedAfterCompare: false,
      },

      // UI Selections
      selectedSessionId: 'sess-codex-01',
      highlightMsgId: null,
      sessionFilterTool: 'all',
      sessionFilterSource: 'all',
      sessionFilterRecency: 'all',
      sessionQuery: '',
      selectedSkillId: 'skill-verify-gate',
      drawer: null,
      clientNoticeDot: false,
      serverNoticeDot: false,
      upstreamCallCount: 12,
      reqSeq: 1043,

      // Server Upstream Accounts (Separated from Client local connections!)
      serverAccounts: [
        {
          id: 'acct-a',
          name: 'OpenAI 生产账号 A',
          protocol: 'responses', // 'responses' | 'messages' | 'gemini'
          baseUrl: 'https://api.openai.com/v1',
          apiKeyMasked: 'sk-proj-****9f2a',
          defaultModel: 'gpt-5.2-codex', // M1
          catalog: ['gpt-5.2-codex', 'gpt-5.1-mini', 'o4-mini'], // M2 = gpt-5.1-mini
          enabled: true,
          secretPolicy: 'block', // 'allow' | 'redact' | 'block'
          identityPolicy: 'redact',
          lastTest: { status: 'pass', model: 'gpt-5.2-codex', http: 200, ms: 312, reqId: 'REQ-1038', valid: true },
        },
        {
          id: 'acct-b',
          name: 'Claude 开发账号 B',
          protocol: 'messages',
          baseUrl: 'https://api.anthropic.com/v1',
          apiKeyMasked: 'sk-ant-****4c81',
          defaultModel: 'claude-3-7-sonnet',
          catalog: ['claude-3-7-sonnet', 'claude-3-5-haiku'],
          enabled: true,
          secretPolicy: 'redact',
          identityPolicy: 'redact',
          lastTest: { status: 'pass', model: 'claude-3-7-sonnet', http: 200, ms: 384, reqId: 'REQ-1039', valid: true },
        },
        {
          id: 'acct-c',
          name: 'Gemini 官方账号 C',
          protocol: 'gemini',
          baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
          apiKeyMasked: 'AIzaSy****7d10',
          defaultModel: 'gemini-2.5-pro',
          catalog: ['gemini-2.5-pro', 'gemini-2.5-flash'],
          enabled: true,
          secretPolicy: 'block',
          identityPolicy: 'redact',
          lastTest: { status: 'pass', model: 'gemini-2.5-pro', http: 200, ms: 295, reqId: 'REQ-1040', valid: true },
        },
      ],

      // Client Mini Local Tools (Codex, Claude Code, Gemini CLI — exact config-editor formats)
      tools: {
        codex: {
          id: 'codex',
          name: 'Codex',
          envState: 'configured', // 'uninstalled' | 'unconfigured' | 'configured'
          cliVersion: 'codex-cli 0.149.2',
          installCmd: 'npm install -g @openai/codex',
          configDir: '~/.codex',
          files: ['~/.codex/config.toml'],
          customPreserve: '# 用户保留注释：保留自定义 profile 与项目信任\n[projects."/Users/jq/Projects/pay-core"]\ntrust_level = "trusted"',
          activeRouteId: 'rt-codex-a',
          previousRouteId: null,
          routes: [
            { id: 'rt-codex-a', name: 'OpenAI 直连线路 A', mode: 'direct', baseUrl: 'https://api.openai.com/v1', model: 'gpt-5.2-codex', token: 'sk-direct-****001' },
            { id: 'rt-codex-b', name: 'TraceMason 托管线路 B', mode: 'managed', accountId: 'acct-a', baseUrl: 'https://127.0.0.1:8769/proxy/acct-a', model: 'gpt-5.2-codex', token: 'tm-gen1-****88a1' },
          ],
          lastVerify: null,
        },
        claude: {
          id: 'claude',
          name: 'Claude Code',
          envState: 'configured',
          cliVersion: 'claude-code 1.0.24',
          installCmd: 'npm install -g @anthropic-ai/claude-code',
          configDir: '~/.claude',
          files: ['~/.claude/settings.json'],
          customPreserve: { hooks: { PostToolUse: 'echo checked' }, permissions: { allow: ['Bash(pytest:*)'] } },
          activeRouteId: 'rt-claude-a',
          previousRouteId: null,
          routes: [
            { id: 'rt-claude-a', name: 'Anthropic 直连线路 A', mode: 'direct', baseUrl: 'https://api.anthropic.com', model: 'claude-3-7-sonnet', token: 'sk-ant-****002' },
            { id: 'rt-claude-b', name: 'TraceMason 托管线路 B', mode: 'managed', accountId: 'acct-b', baseUrl: 'https://127.0.0.1:8769/proxy/acct-b', model: 'claude-3-7-sonnet', token: 'tm-gen1-****88a1' },
          ],
          lastVerify: null,
        },
        gemini: {
          id: 'gemini',
          name: 'Gemini CLI',
          envState: 'unconfigured',
          cliVersion: 'gemini-cli 0.9.4',
          installCmd: 'npm install -g @google/gemini-cli',
          configDir: '~/.gemini',
          files: ['~/.gemini/.env', '~/.gemini/settings.json'],
          customPreserveEnv: '# 用户自定义环境变量\nHTTP_PROXY=http://127.0.0.1:7890',
          customPreserveJson: { theme: 'Default', ide: { enabled: true } },
          activeRouteId: 'rt-gemini-a',
          previousRouteId: null,
          routes: [
            { id: 'rt-gemini-a', name: 'Google Gemini 直连线路 A', mode: 'direct', baseUrl: 'https://generativelanguage.googleapis.com', model: 'gemini-2.5-pro', token: 'AIza-direct-****003' },
            { id: 'rt-gemini-b', name: 'TraceMason 托管线路 B', mode: 'managed', accountId: 'acct-c', baseUrl: 'https://127.0.0.1:8769/proxy/acct-c', model: 'gemini-2.5-pro', token: 'tm-gen1-****88a1' },
          ],
          lastVerify: null,
        },
      },

      // CC Switch Read-Only Import Candidates (Flagging duplicate names & missing credentials)
      ccSwitchCandidates: [
        { id: 'imp-1', tool: 'codex', name: 'OpenAI 直连线路 A', baseUrl: 'https://api.openai.com/v1', model: 'gpt-5.2-codex', hasCredential: true, duplicate: true, imported: false },
        { id: 'imp-2', tool: 'codex', name: '公司内网中转 (CC Switch)', baseUrl: 'https://llm.corp.internal/v1', model: 'gpt-5.1', hasCredential: false, duplicate: false, imported: false },
        { id: 'imp-3', tool: 'claude', name: 'Claude 备用线 (CC Switch)', baseUrl: 'https://api.anthropic.com', model: 'claude-3-5-haiku', hasCredential: true, duplicate: false, imported: false },
        { id: 'imp-4', tool: 'gemini', name: 'Gemini 团队线 (CC Switch)', baseUrl: 'https://generativelanguage.googleapis.com', model: 'gemini-2.5-flash', hasCredential: true, duplicate: false, imported: false },
      ],

      // Server Client Management & 7-Day Rotation State Machine
      clients: [
        {
          id: 'dev-macbook-a',
          name: 'MacBook Pro（设备 A · 本机）',
          authorizedAccounts: ['acct-a', 'acct-b', 'acct-c'],
          activationCode: 'ACT-4829',
          codeUsed: true,
          status: 'active', // 'pending' | 'active' | 'revoked'
          sessionExpiresAt: '2026-12-26 19:00',
          keyExpiresAt: '2026-12-03 19:00',
          currentGen: 1,
          pendingGen: null,
          rotationStage: 'idle', // 'idle' | 'deferred_busy' | 'applied_pending_verify' | 'verify_failed' | 'audit_confirmed'
          pendingTools: [],
          lastError: '',
        },
        {
          id: 'dev-macmini-b',
          name: 'Mac mini（设备 B · 仅授权账号 B）',
          authorizedAccounts: ['acct-b'],
          activationCode: 'ACT-7315',
          codeUsed: false,
          status: 'pending',
          sessionExpiresAt: '未激活',
          keyExpiresAt: '未签发',
          currentGen: 0,
          pendingGen: null,
          rotationStage: 'idle',
          pendingTools: [],
          lastError: '',
        },
      ],
      miniClientId: 'dev-macbook-a',
      miniServerUrl: 'https://127.0.0.1:8769',
      miniServerScheme: 'https',

      // Backup Service Pairing (Explicitly separated from Device Activation!)
      backupPairing: {
        serverToken: 'BKP-PAIR-9104-TM',
        miniPaired: false,
        lastSync: '尚未配对',
      },

      // Gateway Audit Records (Shared Request-ID with Client Mini, ZERO raw secret stored)
      gatewayAudits: [
        {
          reqId: 'REQ-1041',
          time: '18:52:14',
          deviceId: 'dev-macbook-a',
          tool: 'codex',
          accountId: 'acct-a',
          disposition: 'blocked', // 'allowed' | 'redacted' | 'blocked'
          riskCategory: '认证秘密 (虚构密钥)',
          reason: '检测到 sk-fake-****，按账号 A 策略拦截，未调用上游',
          upstreamCalls: 0,
          rawStored: false,
        },
        {
          reqId: 'REQ-1042',
          time: '19:01:08',
          deviceId: 'dev-macbook-a',
          tool: 'claude',
          accountId: 'acct-b',
          disposition: 'redacted',
          riskCategory: '个人身份 (虚构邮箱)',
          reason: '已将 demo@example.invalid 替换为 [ALIAS_EMAIL_1] 后转发上游',
          upstreamCalls: 1,
          rawStored: false,
        },
      ],

      // Sessions (52 realistic records)
      sessions: generateSessions(),

      // Skills (Local + Remote + Discovery + Conflicts)
      skills: [
        {
          id: 'skill-verify-gate',
          name: 'verify-before-claim',
          dir: '~/.tracemason/skills/verify-before-claim',
          source: '本机 + 远端',
          localVer: 'v1.0',
          remoteVer: 'v1.1',
          localContent: '# verify-before-claim (v1.0)\n提交代码修改后，必须运行相关单元测试再汇报完成。',
          remoteContent: '# verify-before-claim (v1.1)\n提交代码修改后，必须运行相关单元测试并显式列出未验证边界，禁止直接宣称完成。',
          enabledTools: ['codex'],
          discoveredBy: { codex: 'Codex 已在 ~/.codex/skills/verify-before-claim 发现 (v1.0)', claude: '未启用', gemini: '未启用' },
          comparedBaseHash: null,
          localModifiedAfterCompare: false,
          nameConflict: false,
        },
        {
          id: 'skill-config-safe',
          name: 'preserve-user-config',
          dir: '~/.tracemason/skills/preserve-user-config',
          source: '本机 + 远端（同名冲突）',
          localVer: 'v1.0-local',
          remoteVer: 'v1.0-remote',
          localContent: '# preserve-user-config (本机版)\n编辑 TOML/JSON 时保留用户注释。',
          remoteContent: '# preserve-user-config (远端版)\n编辑 TOML/JSON/.env 时原位替换并创建恢复点。',
          enabledTools: ['claude'],
          discoveredBy: { codex: '未启用', claude: 'Claude Code 已在 ~/.claude/skills/preserve-user-config 发现', gemini: '未启用' },
          comparedBaseHash: null,
          localModifiedAfterCompare: false,
          nameConflict: true,
        },
      ],

      // Client Local Diagnostics & Server Info
      debugEnabled: true,
      debugLogs: [
        '19:05:10 [INFO] tool=codex op=read_config path=~/.codex/config.toml token=tm-gen1-**** (已脱敏)',
        '19:01:08 [AUDIT] req_id=REQ-1042 disposition=redacted upstream_calls=1',
        '18:52:14 [AUDIT] req_id=REQ-1041 disposition=blocked upstream_calls=0',
      ],
      serverInfo: {
        version: '0.0.1-rc1',
        adminListen: 'http://127.0.0.1:8766 (回环)',
        gatewayListen: 'http://127.0.0.1:8768 (回环)',
        deviceListen: 'https://0.0.0.0:8769 (HTTPS TLS 1.3)',
      },
    };
  };
})(window);
