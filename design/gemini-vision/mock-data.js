/* TraceMason 0.0.1 — Clean, Sanitized, Deterministic Baseline Data (Fixes i1–i35 data hygiene) */
(function (global) {
  function simpleHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'sha-' + (h >>> 0).toString(16).padStart(8, '0');
  }

  function isoOffsetDays(days) {
    const d = new Date(Date.now() + days * 86400000);
    return d.toISOString().replace('T', ' ').slice(0, 16);
  }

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
        localRevision: 2,
        remoteRevision: 2,
        backupVersions: [
          { rev: 1, time: '2026-11-26 19:07', msgCount: 1, messages: [{ id: 'm1', role: 'user', time: '19:06', text: '修复 auth.py 的时间戳重放漏洞，窗口收紧到 300 秒，并跑单测。' }] },
          { rev: 2, time: '2026-11-26 19:10', msgCount: 2, messages: [{ id: 'm1', role: 'user', time: '19:06', text: '修复 auth.py 的时间戳重放漏洞，窗口收紧到 300 秒，并跑单测。' }, { id: 'm2', role: 'assistant', time: '19:09', text: '已修改 auth.py 的签名校验逻辑（核心关键字：HMAC-300s-window），任务已完成。' }] },
        ],
        messages: [
          { id: 'm1', role: 'user', time: '19:06', text: '修复 auth.py 的时间戳重放漏洞，窗口收紧到 300 秒，并跑单测。' },
          { id: 'm2', role: 'assistant', time: '19:09', text: '已修改 auth.py 的签名校验逻辑（核心关键字：HMAC-300s-window），任务已完成。' },
        ],
        corrections: [
          { id: 'cor-1', targetMsgId: 'm2', text: '改完代码必须先运行 pytest 并贴出结果，不要直接宣称完成。', targetSkillId: 'skill-verify-gate', applied: false, appliedRev: null },
        ],
        resumeStep: null,
      },
      {
        id: 'sess-codex-02',
        title: '修复支付回调签名校验', // 同名会话，正文有独特关键字供正文搜索区分
        tool: 'codex',
        project: 'atlas-api',
        dir: '~/Projects/atlas-api',
        device: 'Mac mini',
        time: '2026-11-25 14:22',
        recency: 'week',
        local: false,
        cloud: true,
        localRevision: 0,
        remoteRevision: 1,
        backupVersions: [
          { rev: 1, time: '2026-11-25 14:23', msgCount: 2, messages: [{ id: 'm21', role: 'user', time: '14:18', text: 'atlas-api 的支付回调验签在测试环境 401，报错 webhook-secret-mismatch，帮忙定位。' }, { id: 'm22', role: 'assistant', time: '14:22', text: '定位到测试环境未读取新轮换的 webhook secret，已补充环境变量读取并验证通过。' }] },
        ],
        messages: [
          { id: 'm21', role: 'user', time: '14:18', text: 'atlas-api 的支付回调验签在测试环境 401，报错 webhook-secret-mismatch，帮忙定位。' },
          { id: 'm22', role: 'assistant', time: '14:22', text: '定位到测试环境未读取新轮换的 webhook secret，已补充环境变量读取并验证通过。' },
        ],
        corrections: [],
        resumeStep: null,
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
        localRevision: 1,
        remoteRevision: 0,
        backupVersions: [],
        messages: [
          { id: 'm31', role: 'user', time: '16:32', text: '修改 Claude Code settings.json 时必须保留用户原有的 hooks 与 permissions。' },
          { id: 'm32', role: 'assistant', time: '16:40', text: '已改为按键路径更新 model 与 env 关键字段，其余用户键完整保留，cargo test 18/18 通过。' },
        ],
        corrections: [],
        resumeStep: null,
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
        localRevision: 1,
        remoteRevision: 1,
        backupVersions: [
          { rev: 1, time: '2026-11-25 11:06', msgCount: 2, messages: [{ id: 'm41', role: 'user', time: '11:00', text: '核对 Gemini 测试接口如何传递非默认模型。' }, { id: 'm42', role: 'assistant', time: '11:05', text: 'Gemini 需将所选模型通过 encodeURIComponent 编码进路径 /v1beta/models/{model}:generateContent。' }] },
        ],
        messages: [
          { id: 'm41', role: 'user', time: '11:00', text: '核对 Gemini 测试接口如何传递非默认模型。' },
          { id: 'm42', role: 'assistant', time: '11:05', text: 'Gemini 需将所选模型通过 encodeURIComponent 编码进路径 /v1beta/models/{model}:generateContent。' },
        ],
        corrections: [],
        resumeStep: null,
      },
    ];

    const tools = ['codex', 'claude', 'gemini'];
    const projects = ['TraceMason-Service', 'TraceMason-App', 'pay-core', 'atlas-api'];
    const titles = ['梳理审计记录字段', '排查连接池冷启动超时', '修复支付回调签名校验', '核对配置回读一致性', '补充离线恢复演练用例'];
    for (let i = 1; i <= 48; i++) {
      const t = tools[i % 3];
      const p = projects[i % 4];
      const msg1 = { id: `hm-${i}-1`, role: 'user', time: '10:01', text: `在 ${p} 中核对历史任务 #${i} 的配置文件与日志输出（索引词：trace-sample-${i}）。` };
      const msg2 = { id: `hm-${i}-2`, role: 'assistant', time: '10:04', text: `已完成 ${p} 任务 #${i} 核对，保留了全部自定义字段。` };
      const isCloud = i % 2 === 0;
      const isLocal = i % 4 !== 0;
      base.push({
        id: `sess-hist-${String(i).padStart(2, '0')}`,
        title: `${titles[i % titles.length]} #${i}`,
        tool: t,
        project: p,
        dir: `~/Projects/${p}`,
        device: i % 3 === 0 ? 'Mac mini' : 'MacBook Pro',
        time: `2026-11-${String(Math.max(1, 24 - Math.floor(i / 3))).padStart(2, '0')} 10:${String(i % 60).padStart(2, '0')}`,
        recency: i < 12 ? 'week' : 'older',
        local: isLocal,
        cloud: isCloud,
        localRevision: isLocal ? 1 : 0,
        remoteRevision: isCloud ? 1 : 0,
        backupVersions: isCloud ? [{ rev: 1, time: '2026-11-24 10:05', msgCount: 2, messages: [msg1, msg2] }] : [],
        messages: [msg1, msg2],
        corrections: [],
        resumeStep: null,
      });
    }
    return base;
  }

  global.TMHash = simpleHash;
  global.TMIsoOffset = isoOffsetDays;

  global.TM001Data = function createInitial001State() {
    const vGateLocal = '# verify-before-claim (v1.0)\n提交代码修改后，必须运行相关单元测试再汇报完成。';
    const vGateRemote = '# verify-before-claim (v1.1)\n提交代码修改后，必须运行相关单元测试并显式列出未验证边界，禁止直接宣称完成。';
    const cfgLocal = '# preserve-user-config (本机版)\n编辑 TOML/JSON 时保留用户注释。';
    const cfgRemote = '# preserve-user-config (远端版)\n编辑 TOML/JSON/.env 时原位替换并创建恢复点。';

    return {
      appVersion: '0.0.1-rc1',
      surface: 'client',
      reviewBarOpen: false,
      dark: false,
      lang: 'zh',
      serverOffline: false,

      // Navigation (Strictly 4 top-level per side)
      clientNav: 'tools',
      clientSettingsSub: 'general',
      selectedTool: 'codex',
      serverNav: 'providers',
      serverSettingsSub: 'info',

      // Deterministic Scenario Controls (Lives strictly inside Review Bar!)
      scenarios: {
        providerTestMode: 'ok', // 'ok' | 'empty-catalog' | 'auth-401' | 'm2-404' | 'stale-a-on-b'
        installFail: false,
        secondFileWriteFail: false,
        cliLaunchFail: false,
        directUpstreamFail: false,
        codeExpired: false,
        rotationBusyTool: '', // '' | 'codex' | 'claude' | 'gemini'
        rotationFailTool: '', // '' | 'codex' | 'claude' | 'gemini'
        sessionFetchFail: false,
        skillDirUnwritable: false,
        skillLocalModAfterCompare: false,
        skillRemoteModAfterCompare: false,
        clipboardDeny: false,
      },

      // Selections & Filters
      selectedSessionId: 'sess-codex-01',
      highlightMsgId: null,
      sessionFilterTool: 'all',
      sessionFilterProject: 'all',
      sessionFilterSource: 'all',
      sessionFilterRecency: 'all',
      sessionQuery: '',
      selectedSkillId: 'skill-verify-gate',
      skillScanState: 'ready', // 'ready' | 'scanning' | 'empty' | 'unreadable'
      skillQuery: '',
      skillFilterSource: 'all',
      skillFilterTool: 'all',

      // Server Audit Filters & Deep-link
      auditFilterAccount: 'all',
      auditFilterDevice: 'all',
      auditFilterDisposition: 'all',
      auditQuery: '',
      highlightReqId: null,
      returnToolAfterAudit: null,
      returnTargetAfterBackupPair: null, // { nav: 'sessions' | 'skills', id: string }

      // Transient runtime-only fields (EXCLUDED from localStorage persistence per i30!)
      drawer: null,
      clientNoticeDot: false,
      serverNoticeDot: false,

      // Separated Metrics (i13: Direct never mixed into Server Gateway!)
      metrics: {
        clientDirectCalls: 4,
        gatewayAttempts: 6,
        gatewayForwarded: 5,
        gatewayUpstreamResponses: 5,
        gatewayLocalBlocked: 1,
      },
      reqSeq: 1043,
      deviceSeq: 3,

      // Server Upstream Accounts (i6/i7: configRevision + hasCredential + enabled)
      serverAccounts: [
        {
          id: 'acct-a',
          name: 'OpenAI 生产账号',
          protocol: 'responses',
          baseUrl: 'https://api.openai.com/v1',
          hasCredential: true,
          apiKeyMasked: 'sk-proj-****9f2a',
          defaultModel: 'gpt-5.2-codex',
          catalogSource: 'upstream',
          catalog: ['gpt-5.2-codex', 'gpt-5.1-mini', 'o4-mini'],
          enabled: true,
          configRevision: 1,
          secretPolicy: 'block',
          identityPolicy: 'redact',
          lastTest: { status: 'pass', model: 'gpt-5.2-codex', baseUrl: 'https://api.openai.com/v1', protocol: 'responses', http: 200, ms: 312, reqId: 'REQ-1038', configRevision: 1 },
        },
        {
          id: 'acct-b',
          name: 'Claude 开发账号',
          protocol: 'messages',
          baseUrl: 'https://api.anthropic.com/v1',
          hasCredential: true,
          apiKeyMasked: 'sk-ant-****4c81',
          defaultModel: 'claude-3-7-sonnet',
          catalogSource: 'upstream',
          catalog: ['claude-3-7-sonnet', 'claude-3-5-haiku'],
          enabled: true,
          configRevision: 1,
          secretPolicy: 'redact',
          identityPolicy: 'redact',
          lastTest: { status: 'pass', model: 'claude-3-7-sonnet', baseUrl: 'https://api.anthropic.com/v1', protocol: 'messages', http: 200, ms: 384, reqId: 'REQ-1039', configRevision: 1 },
        },
        {
          id: 'acct-c',
          name: 'Gemini 官方账号',
          protocol: 'gemini',
          baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
          hasCredential: true,
          apiKeyMasked: 'AIzaSy****7d10',
          defaultModel: 'gemini-2.5-pro',
          catalogSource: 'upstream',
          catalog: ['gemini-2.5-pro', 'gemini-2.5-flash'],
          enabled: true,
          configRevision: 1,
          secretPolicy: 'block',
          identityPolicy: 'redact',
          lastTest: { status: 'pass', model: 'gemini-2.5-pro', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', protocol: 'gemini', http: 200, ms: 295, reqId: 'REQ-1040', configRevision: 1 },
        },
      ],

      // Client Local Tools (i1-i5: independent cliInstalled, configReadState, configRevision, diskFiles, restorePoints)
      tools: {
        codex: {
          id: 'codex',
          name: 'Codex',
          cliInstalled: true,
          binaryPath: '/opt/homebrew/bin/codex',
          cliVersion: 'codex-cli 0.149.2',
          installCmd: 'npm install -g @openai/codex',
          configDir: '~/.codex',
          configReadState: 'matched', // 'empty' | 'matched' | 'external_modified'
          configRevision: 1,
          activeRouteId: 'rt-codex-direct',
          liveConfig: null,
          routes: [
            { id: 'rt-codex-direct', name: 'OpenAI 原生配置 (config.toml + auth.json)', mode: 'direct', authMode: 'auth_json_key', baseUrl: 'https://api.openai.com/v1', model: 'gpt-5.2-codex', token: 'sk-direct-****001', hasCredential: true },
            { id: 'rt-codex-inline', name: 'Codex 内联令牌直连 (0.149+)', mode: 'direct', authMode: 'inline_bearer', baseUrl: 'https://api.openai.com/v1', model: 'gpt-5.2-codex', token: 'sk-inline-****009', hasCredential: true },
            { id: 'rt-codex-oauth', name: 'Codex 官方登录 (auth.json OAuth)', mode: 'direct', authMode: 'official_oauth', baseUrl: 'https://api.openai.com/v1', model: 'gpt-5.2-codex', token: '(auth.json OAuth)', hasCredential: true },
            { id: 'rt-codex-managed', name: 'TraceMason 托管线路', mode: 'managed', authMode: 'auth_json_key', accountId: 'acct-a', baseUrl: 'https://127.0.0.1:8769/proxy/acct-a', model: 'gpt-5.2-codex', token: 'tm-gen1-****88a1', hasCredential: true },
          ],
          customPreserveToml: '# 用户自定义注释\n[projects."/Users/jq/Projects/pay-core"]\ntrust_level = "trusted"',
          customPreserveAuthJson: { last_refresh: '2026-11-20T09:00:00Z' },
          diskFiles: null, // lazily initialized from activeRouteId when matched
          restorePoints: [],
          lastWrite: null,
          lastVerify: null,
        },
        claude: {
          id: 'claude',
          name: 'Claude Code',
          cliInstalled: true,
          binaryPath: '/opt/homebrew/bin/claude',
          cliVersion: 'claude-code 1.0.24',
          installCmd: 'npm install -g @anthropic-ai/claude-code',
          configDir: '~/.claude',
          configReadState: 'matched',
          configRevision: 1,
          activeRouteId: 'rt-claude-direct',
          liveConfig: null,
          routes: [
            { id: 'rt-claude-direct', name: 'Anthropic 官方直连', mode: 'direct', baseUrl: 'https://api.anthropic.com', model: 'claude-3-7-sonnet', token: 'sk-ant-****002', hasCredential: true },
            { id: 'rt-claude-managed', name: 'TraceMason 托管线路', mode: 'managed', accountId: 'acct-b', baseUrl: 'https://127.0.0.1:8769/proxy/acct-b', model: 'claude-3-7-sonnet', token: 'tm-gen1-****88a1', hasCredential: true },
          ],
          customPreserveJson: { env: { HTTP_PROXY: 'http://127.0.0.1:7890' }, hooks: { PostToolUse: 'echo checked' }, permissions: { allow: ['Bash(pytest:*)'] } },
          diskFiles: null,
          restorePoints: [],
          lastWrite: null,
          lastVerify: null,
        },
        gemini: {
          id: 'gemini',
          name: 'Gemini CLI',
          cliInstalled: true,
          binaryPath: '/opt/homebrew/bin/gemini',
          cliVersion: 'gemini-cli 0.9.4',
          installCmd: 'npm install -g @google/gemini-cli',
          configDir: '~/.gemini',
          configReadState: 'empty', // 初始即演示空配置态，不冒认第一条生效!
          configRevision: 0,
          activeRouteId: null,
          routes: [
            { id: 'rt-gemini-direct', name: 'Google Gemini 直连', mode: 'direct', authMode: 'api_key', baseUrl: 'https://generativelanguage.googleapis.com', model: 'gemini-2.5-pro', token: 'AIza-direct-****003', hasCredential: true },
            { id: 'rt-gemini-managed', name: 'TraceMason 托管线路', mode: 'managed', authMode: 'api_key', accountId: 'acct-c', baseUrl: 'https://127.0.0.1:8769/proxy/acct-c', model: 'gemini-2.5-pro', token: 'tm-gen1-****88a1', hasCredential: true },
          ],
          customPreserveEnv: '# 用户自定义环境变量\nHTTP_PROXY=http://127.0.0.1:7890',
          customPreserveJson: { theme: 'Default', ide: { enabled: true } },
          diskFiles: [],
          restorePoints: [],
          lastWrite: null,
          lastVerify: null,
        },
      },

      // CC Switch & Local Read-Only Import Candidates
      importCandidates: [
        { id: 'imp-1', source: 'CC Switch', tool: 'codex', name: 'OpenAI 原生配置 (config.toml + auth.json)', authMode: 'auth_json_key', baseUrl: 'https://api.openai.com/v1', model: 'gpt-5.2-codex', hasCredential: true, duplicate: true, imported: false },
        { id: 'imp-2', source: 'CC Switch', tool: 'codex', name: '公司内网中转', authMode: 'auth_json_key', baseUrl: 'https://llm.corp.internal/v1', model: 'gpt-5.1', hasCredential: false, duplicate: false, imported: false },
        { id: 'imp-3', source: '本机扫描', tool: 'claude', name: 'Claude 备用线', authMode: 'api_key', baseUrl: 'https://api.anthropic.com', model: 'claude-3-5-haiku', hasCredential: true, duplicate: false, imported: false },
        { id: 'imp-4', source: 'CC Switch', tool: 'gemini', name: 'Gemini 团队线', authMode: 'api_key', baseUrl: 'https://generativelanguage.googleapis.com', model: 'gemini-2.5-flash', hasCredential: true, duplicate: false, imported: false },
      ],

      // Server Client Devices (i16-i20)
      clients: [
        {
          id: 'dev-0001',
          name: 'MacBook Pro（本机）',
          authorizedAccounts: ['acct-a', 'acct-b', 'acct-c'],
          activationCode: 'ACT-4829',
          codeExpiresAt: isoOffsetDays(0.04),
          codeUsed: true,
          codeInvalidated: false,
          status: 'active',
          sessionExpiresAt: isoOffsetDays(30),
          keyIssuedAt: isoOffsetDays(-6),
          keyExpiresAt: isoOffsetDays(1),
          currentGen: 1,
          pendingGen: null,
          toolRotations: {}, // per-tool state machine!
        },
        {
          id: 'dev-0002',
          name: 'Mac mini（仅授权 Claude）',
          authorizedAccounts: ['acct-b'],
          activationCode: 'ACT-7315',
          codeExpiresAt: isoOffsetDays(0.04),
          codeUsed: false,
          codeInvalidated: false,
          status: 'pending',
          sessionExpiresAt: '',
          keyIssuedAt: '',
          keyExpiresAt: '',
          currentGen: 0,
          pendingGen: null,
          toolRotations: {},
        },
      ],
      miniClientId: 'dev-0001',
      miniServerUrl: 'https://127.0.0.1:8769',

      // Backup Service Pairing (Separated from Device Activation; NEVER prefilled on Client!)
      backupPairing: {
        serverToken: 'BKP-PAIR-9104-TM',
        miniPaired: false,
        lastSync: '',
      },

      // Gateway Audits (i12: ZERO raw secret/email values stored!)
      gatewayAudits: [
        {
          reqId: 'REQ-1041',
          time: '18:52:14',
          deviceId: 'dev-0001',
          tool: 'codex',
          accountId: 'acct-a',
          disposition: 'blocked',
          rule: 'secret.api_key',
          riskCategory: '认证秘密',
          actionSummary: '命中认证秘密规则，按账号策略拦截（未调用上游）',
          upstreamCalls: 0,
          rawStored: false,
        },
        {
          reqId: 'REQ-1042',
          time: '19:01:08',
          deviceId: 'dev-0001',
          tool: 'claude',
          accountId: 'acct-b',
          disposition: 'redacted',
          rule: 'identity.email',
          riskCategory: '个人身份',
          actionSummary: '命中个人身份规则，已别名化后转发上游',
          upstreamCalls: 1,
          rawStored: false,
        },
      ],

      sessions: generateSessions(),

      // Skills (i25-i28: real content hashes, per-tool intent/write/scan separation)
      skills: [
        {
          id: 'skill-verify-gate',
          name: 'verify-before-claim',
          dir: '~/.tracemason/skills/verify-before-claim',
          source: 'both',
          localVer: 'v1.0',
          remoteVer: 'v1.1',
          localRev: 1,
          localContent: vGateLocal,
          remoteContent: vGateRemote,
          localHash: simpleHash(vGateLocal),
          remoteHash: simpleHash(vGateRemote),
          comparedHashes: null,
          nameConflict: false,
          toolsState: {
            codex: { enabled: true, writeStatus: 'ok', scanStatus: 'discovered', path: '~/.codex/skills/verify-before-claim' },
            claude: { enabled: false, writeStatus: 'none', scanStatus: 'not_enabled', path: '~/.claude/skills/verify-before-claim' },
            gemini: { enabled: false, writeStatus: 'none', scanStatus: 'not_enabled', path: '~/.gemini/skills/verify-before-claim' },
          },
        },
        {
          id: 'skill-config-safe',
          name: 'preserve-user-config',
          dir: '~/.tracemason/skills/preserve-user-config',
          source: 'both',
          localVer: 'v1.0-local',
          remoteVer: 'v1.0-remote',
          localRev: 1,
          localContent: cfgLocal,
          remoteContent: cfgRemote,
          localHash: simpleHash(cfgLocal),
          remoteHash: simpleHash(cfgRemote),
          comparedHashes: null,
          nameConflict: true,
          toolsState: {
            codex: { enabled: false, writeStatus: 'none', scanStatus: 'not_enabled', path: '~/.codex/skills/preserve-user-config' },
            claude: { enabled: true, writeStatus: 'ok', scanStatus: 'discovered', path: '~/.claude/skills/preserve-user-config' },
            gemini: { enabled: false, writeStatus: 'none', scanStatus: 'not_enabled', path: '~/.gemini/skills/preserve-user-config' },
          },
        },
      ],

      debugEnabled: true,
      debugLogs: [
        '19:05:10 [INFO] tool=codex op=read_config path=~/.codex/config.toml state=matched',
        '19:01:08 [AUDIT] req_id=REQ-1042 rule=identity.email disposition=redacted upstream_calls=1',
        '18:52:14 [AUDIT] req_id=REQ-1041 rule=secret.api_key disposition=blocked upstream_calls=0',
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
