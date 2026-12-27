/* TraceMason 0.0.1 — Deterministic Baseline Data, SHA-256 Digest & Unified Simulated Clock Helpers */
(function (global) {
  // Pure synchronous SHA-256 hex (64 chars) matching TraceMason-Service hashlib.sha256
  function sha256Hex(str) {
    const utf8 = unescape(encodeURIComponent(String(str ?? '')));
    const bytes = new Uint8Array(utf8.length);
    for (let i = 0; i < utf8.length; i++) bytes[i] = utf8.charCodeAt(i);
    const bitLen = bytes.length * 8;
    const paddedLen = (((bytes.length + 9 + 63) >> 6) << 6);
    const padded = new Uint8Array(paddedLen);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);

    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const W = new Int32Array(64);

    for (let off = 0; off < paddedLen; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = view.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = ((W[i - 15] >>> 7) | (W[i - 15] << 25)) ^ ((W[i - 15] >>> 18) | (W[i - 15] << 14)) ^ (W[i - 15] >>> 3);
        const s1 = ((W[i - 2] >>> 17) | (W[i - 2] << 15)) ^ ((W[i - 2] >>> 19) | (W[i - 2] << 13)) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + K[i] + W[i]) | 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
      h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }

  function shortHash(str) {
    return 'sha-' + sha256Hex(str).slice(0, 10);
  }

  function randomToken(prefix, byteCount) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-_';
    const len = byteCount || 24;
    const arr = new Uint8Array(len);
    if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
      global.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    let out = prefix || '';
    for (let i = 0; i < len; i++) out += alphabet[arr[i] % alphabet.length];
    return out;
  }

  function formatUtcTime(ms) {
    if (!ms && ms !== 0) return '—';
    return new Date(ms).toISOString().replace('T', ' ').slice(0, 19) + 'Z';
  }

  function formatShortTime(ms) {
    if (!ms && ms !== 0) return '—';
    return new Date(ms).toISOString().replace('T', ' ').slice(0, 16);
  }

  function msgHash(messages) {
    return sha256Hex(JSON.stringify(messages || []));
  }

  const WORKSPACE_META = {
    'pay-core': { id: 'ws-pay-core', name: 'pay-core', gitRemote: 'github.com/acme/commerce-mono', subpath: 'packages/pay-core', repoKind: 'monorepo', branch: 'main', localPath: '~/Projects/commerce-mono/packages/pay-core', mapped: true },
    'atlas-api': { id: 'ws-atlas-api', name: 'atlas-api', gitRemote: 'github.com/acme/commerce-mono', subpath: 'packages/atlas-api', repoKind: 'monorepo', branch: 'release/2.4', localPath: '~/Projects/commerce-mono/packages/atlas-api', mapped: true },
    'TraceMason-App': { id: 'ws-tm-app', name: 'TraceMason-App', gitRemote: 'github.com/tracemason/TraceMason-App', subpath: '.', repoKind: 'git', branch: 'v0.0.1', localPath: '~/Projects/TraceMason-App', mapped: true },
    'TraceMason-Service': { id: 'ws-tm-service', name: 'TraceMason-Service', gitRemote: 'github.com/tracemason/TraceMason-Service', subpath: '.', repoKind: 'git', branch: 'v0.0.1', localPath: '~/Projects/TraceMason-Service', mapped: true },
  };

  function wsFields(project) {
    const ws = WORKSPACE_META[project] || { id: 'ws-' + project, name: project, gitRemote: `local/${project}`, subpath: '.', repoKind: 'local', branch: 'main', localPath: `~/Projects/${project}`, mapped: true };
    return {
      workspaceId: ws.id,
      workspaceName: ws.name,
      gitRemote: ws.gitRemote,
      workspaceSubpath: ws.subpath || '.',
      workspaceRepoKind: ws.repoKind || 'git',
      gitBranch: ws.branch,
    };
  }

  function generateSessions() {
    const s1m1 = { id: 'm1', role: 'user', time: '19:06', text: '修复 auth.py 的时间戳重放漏洞，窗口收紧到 300 秒，并跑单测。' };
    const s1m2 = { id: 'm2', role: 'assistant', time: '19:09', text: '已修改 auth.py 的签名校验逻辑（核心关键字：HMAC-300s-window），任务已完成。' };
    const s1m3 = { id: 'm3', role: 'assistant', time: '19:14', text: '已补充 pytest tests/test_auth.py 12/12 通过并确认边界条件 now >= expires。' };

    const s2m1 = { id: 'm21', role: 'user', time: '14:18', text: 'atlas-api 的支付回调验签在测试环境 401，报错 webhook-secret-mismatch，帮忙定位。' };
    const s2m2 = { id: 'm22', role: 'assistant', time: '14:22', text: '定位到测试环境未读取新轮换的 webhook secret，已补充环境变量读取并验证通过。' };

    const s3m1 = { id: 'm31', role: 'user', time: '16:32', text: '修改 Claude Code settings.json 时必须保留用户原有的 hooks 与 permissions。' };
    const s3m2 = { id: 'm32', role: 'assistant', time: '16:40', text: '已改为按键路径更新 model 与 env 关键字段，其余用户键完整保留，cargo test 18/18 通过。' };

    const s4m1 = { id: 'm41', role: 'user', time: '11:00', text: '核对 Gemini 测试接口如何传递非默认模型。' };
    const s4m2 = { id: 'm42', role: 'assistant', time: '11:05', text: 'Gemini 需将所选模型通过 encodeURIComponent 编码进路径 /v1beta/models/{model}:generateContent。' };

    const base = [
      {
        id: 'sess-codex-01',
        title: '修复支付回调签名校验',
        tool: 'codex',
        project: 'pay-core',
        ...wsFields('pay-core'),
        dir: '~/Projects/pay-core',
        device: 'MacBook Pro',
        time: '2026-11-26 19:15',
        recency: 'today',
        local: true,
        cloud: true,
        remoteLatestVersion: 3,
        lastSeenRemoteVersion: 3,
        restoredFromVersion: null,
        hasUnsavedLocalChanges: false,
        lastBackupConflict: null,
        lastBackupReceipt: null,
        backupVersions: [
          { rev: 1, time: '2026-11-26 19:07', device: 'MacBook Pro', msgCount: 1, contentHash: msgHash([s1m1]), messages: [s1m1] },
          { rev: 2, time: '2026-11-26 19:10', device: 'MacBook Pro', msgCount: 2, contentHash: msgHash([s1m1, s1m2]), messages: [s1m1, s1m2] },
          { rev: 3, time: '2026-11-26 19:15', device: 'MacBook Pro', msgCount: 3, contentHash: msgHash([s1m1, s1m2, s1m3]), messages: [s1m1, s1m2, s1m3] },
        ],
        messages: [s1m1, s1m2, s1m3],
        corrections: [
          { id: 'cor-1', targetMsgId: 'm2', text: '改完代码必须先运行 pytest 并贴出结果，不要直接宣称完成。', targetSkillId: 'skill-verify-gate', applied: false, appliedRev: null },
        ],
        resumeStep: null,
      },
      {
        id: 'sess-codex-02',
        title: '修复支付回调签名校验',
        tool: 'codex',
        project: 'atlas-api',
        ...wsFields('atlas-api'),
        dir: '~/Projects/atlas-api',
        device: 'Mac mini',
        time: '2026-11-25 14:22',
        recency: 'week',
        local: false,
        cloud: true,
        remoteLatestVersion: 1,
        lastSeenRemoteVersion: 1,
        restoredFromVersion: null,
        hasUnsavedLocalChanges: false,
        lastBackupConflict: null,
        lastBackupReceipt: null,
        backupVersions: [
          { rev: 1, time: '2026-11-25 14:23', device: 'Mac mini', msgCount: 2, contentHash: msgHash([s2m1, s2m2]), messages: [s2m1, s2m2] },
        ],
        messages: [s2m1, s2m2],
        corrections: [],
        resumeStep: null,
      },
      {
        id: 'sess-claude-01',
        title: '重构路由配置原位写入',
        tool: 'claude',
        project: 'TraceMason-App',
        ...wsFields('TraceMason-App'),
        dir: '~/Projects/TraceMason-App',
        device: 'MacBook Pro',
        time: '2026-11-26 16:40',
        recency: 'today',
        local: true,
        cloud: false,
        remoteLatestVersion: 0,
        lastSeenRemoteVersion: 0,
        restoredFromVersion: null,
        hasUnsavedLocalChanges: true,
        lastBackupConflict: null,
        lastBackupReceipt: null,
        backupVersions: [],
        messages: [s3m1, s3m2],
        corrections: [],
        resumeStep: null,
      },
      {
        id: 'sess-gemini-01',
        title: '排查 Gemini 模型路径编码问题',
        tool: 'gemini',
        project: 'TraceMason-Service',
        ...wsFields('TraceMason-Service'),
        dir: '~/Projects/TraceMason-Service',
        device: 'MacBook Pro',
        time: '2026-11-25 11:05',
        recency: 'week',
        local: true,
        cloud: true,
        remoteLatestVersion: 1,
        lastSeenRemoteVersion: 1,
        restoredFromVersion: null,
        hasUnsavedLocalChanges: false,
        lastBackupConflict: null,
        lastBackupReceipt: null,
        backupVersions: [
          { rev: 1, time: '2026-11-25 11:06', device: 'MacBook Pro', msgCount: 2, contentHash: msgHash([s4m1, s4m2]), messages: [s4m1, s4m2] },
        ],
        messages: [s4m1, s4m2],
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
        ...wsFields(p),
        dir: `~/Projects/${p}`,
        device: i % 3 === 0 ? 'Mac mini' : 'MacBook Pro',
        time: `2026-11-${String(Math.max(1, 24 - Math.floor(i / 3))).padStart(2, '0')} 10:${String(i % 60).padStart(2, '0')}`,
        recency: i < 12 ? 'week' : 'older',
        local: isLocal,
        cloud: isCloud,
        remoteLatestVersion: isCloud ? 1 : 0,
        lastSeenRemoteVersion: isCloud ? 1 : 0,
        restoredFromVersion: null,
        hasUnsavedLocalChanges: isLocal && !isCloud,
        lastBackupConflict: null,
        lastBackupReceipt: null,
        backupVersions: isCloud ? [{ rev: 1, time: '2026-11-24 10:05', device: i % 3 === 0 ? 'Mac mini' : 'MacBook Pro', msgCount: 2, contentHash: msgHash([msg1, msg2]), messages: [msg1, msg2] }] : [],
        messages: [msg1, msg2],
        corrections: [],
        resumeStep: null,
      });
    }
    return base;
  }

  global.TMSha256 = sha256Hex;
  global.TMHash = shortHash;
  global.TMMessageHash = msgHash;
  global.TMRandomToken = randomToken;
  global.TMFormatTime = formatUtcTime;
  global.TMFormatShortTime = formatShortTime;

  global.TM001Data = function createInitial001State() {
    // Unified simulated server clock anchor (exact epoch ms, deterministic across reload)
    const simBaseMs = Math.floor(Date.now() / 1000) * 1000;
    const HOUR = 3600 * 1000;
    const DAY = 86400 * 1000;

    // Seeded active device Gen-1 gateway key (only hash & masked representation stored!)
    const dev1Gen1KeyHash = sha256Hex('tmk_seed_dev0001_gen1_demo_only');
    // Seeded pending devices activation codes (only hashes persisted; runtime plaintext cleared on reload)
    const dev2SeedCode = 'tma_seed7315K9mQx2vR4nL8wZ3j';
    const dev2CodeHash = sha256Hex(dev2SeedCode);
    const dev3SeedCode = 'tma_seed9108P4wZt7mK2cV6xB9q';
    const dev3CodeHash = sha256Hex(dev3SeedCode);

    const vGateLocal = '# verify-before-claim (v1.0)\n提交代码修改后，必须运行相关单元测试再汇报完成。';
    const vGateRemote = '# verify-before-claim (v1.1)\n提交代码修改后，必须运行相关单元测试并显式列出未验证边界，禁止直接宣称完成。';
    const cfgLocal = '# preserve-user-config (本机版)\n编辑 TOML/JSON 时保留用户注释。';
    const cfgRemote = '# preserve-user-config (远端版)\n编辑 TOML/JSON/.env 时原位替换并创建恢复点。';

    return {
      appVersion: '0.0.2',
      docRevision: 'v0.0.2',
      surface: 'client',
      reviewBarOpen: false,
      dark: false,
      lang: 'zh',
      serverOffline: false,

      // Unified Simulated Server Clock (Repair #1)
      simBaseMs,
      simOffsetMs: 0,

      // Navigation (Strictly 4 top-level per side; layout unchanged)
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
      sessionHistoryOpen: false,
      highlightMsgId: null,
      sessionFilterTool: 'all',
      sessionFilterProject: 'all',
      sessionFilterSource: 'all',
      sessionFilterRecency: 'all',
      sessionQuery: '',
      selectedSkillId: 'skill-verify-gate',
      skillScanState: 'ready',
      skillQuery: '',
      skillFilterSource: 'all',
      skillFilterTool: 'all',

      // Server Audit Filters & Deep-link
      clientFilterStatus: 'all',
      auditFilterAccount: 'all',
      auditFilterDevice: 'all',
      auditFilterDisposition: 'all',
      auditQuery: '',
      highlightReqId: null,
      returnToolAfterAudit: null,
      returnTargetAfterBackupPair: null,
      returnServerNavAfterSettings: null,

      // Canonical Git/Monorepo Workspaces & Local Path Mapping (v0.0.1-r3)
      workspaces: Object.values(WORKSPACE_META).map((w) => ({ ...w })),

      // v0.0.1-r3 CLI Transport Mode: Local Loopback Bridge (Primary) + Direct Trusted-TLS (Optional)
      bridgeConfig: {
        mode: 'local_bridge', // 'local_bridge' | 'direct_tls'
        localListen: 'http://127.0.0.1:18769',
        serverCertFingerprint: 'sha256:9f84:b210:44a1:c31e',
        certPinned: true,
        autoSilentRotate: true,
      },

      // v0.0.2 Client-Side E2EE + Pre-Upload Local Privacy Pre-Scan (Zero-Knowledge Sync)
      e2ee: {
        enabled: true,
        cipherSuite: 'ChaCha20-Poly1305',
        keyFingerprint: 'e2ee-7a4c-91e2',
        recoveryKitBackedUp: true,
        preUploadPrivacyScan: true,
        lastBlockedSecrets: 0,
      },

      // v0.0.2 Single-Port Mandatory Admin Auth & CIDR Allowlist
      serverAuth: {
        initialized: true,
        adminUser: 'admin',
        authMethod: 'Password + Cookie + CSRF',
        adminCidrMode: 'loopback_only', // 'loopback_only' | 'lan_vpn'
        allowedCidrs: ['127.0.0.1/32', '::1/128'],
        sessionLocked: false,
      },

      // Configurable Auto-Backup Policy for Local Sessions & Skills (v0.0.1-r3)
      autoBackup: {
        enabled: true,
        includeSessions: true,
        includeSkills: true,
        triggerMode: 'idle_15s', // 'idle_15s' | 'on_save' | 'interval_5m' | 'manual'
        conflictPolicy: 'preserve_branch', // 'preserve_branch' | 'pause_notify'
        excludedWorkspaces: [],
        lastAutoRunAt: '',
        lastAutoSummary: '',
      },

      // Transient runtime-only fields (EXCLUDED from localStorage persistence!)
      drawer: null,
      clientNoticeDot: false,
      serverNoticeDot: false,
      lastDeviceIdentityCheck: null,
      lastRotationError: null,
      lastRotationReceipt: null,

      // Separated Metrics (Direct never mixed into Server Gateway; Proxy vs Provider Test cleanly split!)
      metrics: {
        clientDirectCalls: 4,
        gatewayAttempts: 6,
        gatewayForwarded: 5,
        gatewayUpstreamResponses: 5,
        gatewayLocalBlocked: 1,
        providerTestCalls: 4,
      },
      reqSeq: 1043,
      deviceSeq: 4,

      // Server Upstream Accounts — Mixed healthy, failed, and untested default accounts (#daily-ui)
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
          lastTest: { status: 'pass', model: 'gpt-5.2-codex', baseUrl: 'https://api.openai.com/v1', protocol: 'responses', http: 200, ms: 312, reqId: 'REQ-1038', upstreamCalls: 1, time: '19:08', errorSummary: '', configRevision: 1 },
        },
        {
          id: 'acct-d',
          name: 'Anthropic 预发账号',
          protocol: 'messages',
          baseUrl: 'https://api.anthropic.com/v1',
          hasCredential: true,
          apiKeyMasked: 'sk-ant-****8e19',
          defaultModel: 'claude-3-9-preview',
          catalogSource: 'upstream',
          catalog: ['claude-3-7-sonnet', 'claude-3-5-haiku', 'claude-3-5-sonnet'],
          enabled: true,
          configRevision: 1,
          secretPolicy: 'redact',
          identityPolicy: 'redact',
          lastTest: { status: 'fail', model: 'claude-3-9-preview', baseUrl: 'https://api.anthropic.com/v1', protocol: 'messages', http: 404, ms: 214, reqId: 'REQ-1037', upstreamCalls: 1, time: '18:45', errorSummary: '上次使用默认模型 claude-3-9-preview 返回 HTTP 404（上游未找到该模型），建议改选目录模型或手输有效模型重测', configRevision: 1 },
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
          lastTest: { status: 'pass', model: 'claude-3-7-sonnet', baseUrl: 'https://api.anthropic.com/v1', protocol: 'messages', http: 200, ms: 384, reqId: 'REQ-1039', upstreamCalls: 1, time: '19:05', errorSummary: '', configRevision: 1 },
        },
        {
          id: 'acct-e',
          name: 'OpenAI 备用账号',
          protocol: 'responses',
          baseUrl: 'https://api.openai.com/v1',
          hasCredential: true,
          apiKeyMasked: 'sk-proj-****2b7c',
          defaultModel: 'gpt-5.1-mini',
          catalogSource: 'upstream',
          catalog: ['gpt-5.1-mini', 'gpt-5.2-codex', 'o4-mini'],
          enabled: true,
          configRevision: 1,
          secretPolicy: 'block',
          identityPolicy: 'redact',
          lastTest: null,
        },
        {
          id: 'acct-c',
          name: 'Antigravity / Gemini 中转账号',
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
          lastTest: { status: 'pass', model: 'gemini-2.5-pro', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', protocol: 'gemini', http: 200, ms: 295, reqId: 'REQ-1040', upstreamCalls: 1, time: '19:02', errorSummary: '', configRevision: 1 },
        },
      ],

      // Client Local Tools
      tools: {
        codex: {
          id: 'codex',
          name: 'Codex',
          cliInstalled: true,
          binaryPath: '/opt/homebrew/bin/codex',
          cliVersion: 'codex-cli 0.149.2',
          installCmd: 'npm install -g @openai/codex',
          configDir: '~/.codex',
          configReadState: 'matched',
          configRevision: 1,
          activeRouteId: 'rt-codex-direct',
          liveConfig: null,
          routes: [
            { id: 'rt-codex-direct', name: 'OpenAI 原生配置 (config.toml + auth.json)', mode: 'direct', authMode: 'auth_json_key', baseUrl: 'https://api.openai.com/v1', model: 'gpt-5.2-codex', token: 'sk-direct-****001', hasCredential: true },
            { id: 'rt-codex-inline', name: 'Codex 内联令牌直连 (0.149+)', mode: 'direct', authMode: 'inline_bearer', baseUrl: 'https://api.openai.com/v1', model: 'gpt-5.2-codex', token: 'sk-inline-****009', hasCredential: true },
            { id: 'rt-codex-oauth', name: 'Codex 官方登录 (auth.json OAuth)', mode: 'direct', authMode: 'official_oauth', baseUrl: 'https://api.openai.com/v1', model: 'gpt-5.2-codex', token: '(auth.json OAuth)', hasCredential: true },
            { id: 'rt-codex-managed', name: 'TraceMason 托管线路', mode: 'managed', authMode: 'auth_json_key', accountId: 'acct-a', baseUrl: 'https://127.0.0.1:8769/proxy/acct-a', model: 'gpt-5.2-codex', token: 'tmk_gen1_****88a1', hasCredential: true, deviceId: 'dev-0001', gatewayKeyGen: 1, gatewayKeyHash: dev1Gen1KeyHash },
          ],
          customPreserveToml: '# 用户自定义注释\n[projects."/Users/jq/Projects/pay-core"]\ntrust_level = "trusted"',
          customPreserveAuthJson: { last_refresh: '2026-11-20T09:00:00Z' },
          diskFiles: null,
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
            { id: 'rt-claude-managed', name: 'TraceMason 托管线路', mode: 'managed', accountId: 'acct-b', baseUrl: 'https://127.0.0.1:8769/proxy/acct-b', model: 'claude-3-7-sonnet', token: 'tmk_gen1_****88a1', hasCredential: true, deviceId: 'dev-0001', gatewayKeyGen: 1, gatewayKeyHash: dev1Gen1KeyHash },
          ],
          customPreserveJson: { env: { HTTP_PROXY: 'http://127.0.0.1:7890' }, hooks: { PostToolUse: 'echo checked' }, permissions: { allow: ['Bash(pytest:*)'] } },
          diskFiles: null,
          restorePoints: [],
          lastWrite: null,
          lastVerify: null,
        },
        gemini: {
          id: 'gemini',
          name: 'Antigravity / Gemini',
          cliInstalled: true,
          binaryPath: '/opt/homebrew/bin/gemini',
          cliVersion: 'Antigravity 2.0 (Relay)',
          installCmd: '# Antigravity 桌面客户端本地无侵入，服务端通过 Provider 预设接入',
          configDir: '~/.gemini',
          configReadState: 'empty',
          configRevision: 0,
          activeRouteId: null,
          liveConfig: null,
          routes: [
            { id: 'rt-gemini-direct', name: 'Google Gemini 直连', mode: 'direct', authMode: 'api_key', baseUrl: 'https://generativelanguage.googleapis.com', model: 'gemini-2.5-pro', token: 'AIza-direct-****003', hasCredential: true },
            { id: 'rt-gemini-managed', name: 'TraceMason 托管线路', mode: 'managed', authMode: 'api_key', accountId: 'acct-c', baseUrl: 'https://127.0.0.1:8769/proxy/acct-c', model: 'gemini-2.5-pro', token: 'tmk_gen1_****88a1', hasCredential: true, deviceId: 'dev-0001', gatewayKeyGen: 1, gatewayKeyHash: dev1Gen1KeyHash },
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

      // Server Client Devices — Mirrors TraceMason-Service/accounts/clients.py (Repair #1, #2, #3)
      clients: [
        {
          id: 'dev-0001',
          name: 'MacBook Pro（本机）',
          revision: 2,
          authorizedAccounts: ['acct-a', 'acct-b', 'acct-c'],
          activationCode: '', // Runtime-only plaintext; already redeemed
          activationCodeHash: null,
          usedCodeHashes: [sha256Hex('tma_seed_dev0001_already_redeemed')],
          invalidatedCodeHashes: [],
          codeExpiresAtMs: null,
          codeUsed: true,
          codeInvalidated: false,
          status: 'active',
          pairedAtMs: simBaseMs - 6 * DAY - 2 * HOUR,
          lastHeartbeatAtMs: simBaseMs - 30 * 1000,
          syncEnabled: true,
          syncStatus: 'pending_pair', // Seeded pre-pair so Test 4 & legacy flow work; unified activation/grant sets active + 7d syncExpiresAtMs!
          syncGen: 0,
          syncExpiresAtMs: null,
          syncTokenHash: null,
          syncTokenMasked: '',
          syncIssuedAtMs: null,
          sessionExpiresAtMs: simBaseMs + 30 * DAY,
          currentGen: 1,
          pendingGen: null,
          pendingOpId: null,
          rotationExpectedRevision: null,
          generations: [
            {
              gen: 1,
              keyHash: dev1Gen1KeyHash,
              tokenMasked: 'tmk_gen1_****88a1',
              issuedAtMs: simBaseMs - 6 * DAY - 2 * HOUR,
              expiresAtMs: simBaseMs + 22 * HOUR, // Within 24h renewal window (<86400s), still valid!
              status: 'active',
              op: null,
            },
          ],
          toolRotations: {},
        },
        {
          id: 'dev-0002',
          name: 'Mac mini',
          revision: 1,
          authorizedAccounts: ['acct-b'],
          activationCode: dev2SeedCode,
          activationCodeHash: dev2CodeHash,
          usedCodeHashes: [],
          invalidatedCodeHashes: [],
          codeExpiresAtMs: simBaseMs + HOUR,
          codeUsed: false,
          codeInvalidated: false,
          status: 'pending',
          syncEnabled: true,
          syncStatus: 'none',
          syncTokenHash: null,
          syncTokenMasked: '',
          syncIssuedAtMs: null,
          sessionExpiresAtMs: null,
          currentGen: 0,
          pendingGen: null,
          pendingOpId: null,
          rotationExpectedRevision: null,
          generations: [],
          toolRotations: {},
        },
        {
          id: 'dev-0003',
          name: 'Mac mini', // Same name as dev-0002 with different authorization scope (0 accounts) for #daily-ui verification!
          revision: 1,
          authorizedAccounts: [],
          activationCode: dev3SeedCode,
          activationCodeHash: dev3CodeHash,
          usedCodeHashes: [],
          invalidatedCodeHashes: [],
          codeExpiresAtMs: simBaseMs + HOUR,
          codeUsed: false,
          codeInvalidated: false,
          status: 'pending',
          syncEnabled: false,
          syncStatus: 'none',
          syncTokenHash: null,
          syncTokenMasked: '',
          syncIssuedAtMs: null,
          sessionExpiresAtMs: null,
          currentGen: 0,
          pendingGen: null,
          pendingOpId: null,
          rotationExpectedRevision: null,
          generations: [],
          toolRotations: {},
        },
        {
          id: 'dev-0004',
          name: 'MacBook Air（已退役旧机）',
          revision: 3,
          authorizedAccounts: ['acct-a', 'acct-b'],
          activationCode: '',
          activationCodeHash: null,
          usedCodeHashes: [sha256Hex('tma_seed_dev0004_redeemed')],
          invalidatedCodeHashes: [],
          codeExpiresAtMs: null,
          codeUsed: true,
          codeInvalidated: true,
          status: 'revoked',
          syncEnabled: true,
          syncStatus: 'revoked',
          syncTokenHash: null,
          syncTokenMasked: 'tmsync_****9c4d',
          syncIssuedAtMs: simBaseMs - 14 * DAY,
          sessionExpiresAtMs: null,
          currentGen: 1,
          pendingGen: null,
          pendingOpId: null,
          rotationExpectedRevision: null,
          generations: [
            {
              gen: 1,
              keyHash: sha256Hex('tmk_seed_dev0004_revoked'),
              tokenMasked: 'tmk_gen1_****44f0',
              issuedAtMs: simBaseMs - 14 * DAY,
              expiresAtMs: simBaseMs - 7 * DAY,
              status: 'retired',
              op: null,
            },
          ],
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

      // Gateway Audits (ZERO raw secret/email values stored!)
      gatewayAudits: [
        {
          reqId: 'REQ-1041',
          time: '18:52:14',
          deviceId: 'dev-0001',
          tool: 'codex',
          accountId: 'acct-a',
          keyGen: 1,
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
          keyGen: 1,
          disposition: 'redacted',
          rule: 'identity.email',
          riskCategory: '个人身份',
          actionSummary: '命中个人身份规则，已别名化后转发上游',
          upstreamCalls: 1,
          rawStored: false,
        },
      ],

      sessions: generateSessions(),

      skills: [
        {
          id: 'skill-verify-gate',
          name: 'verify-before-claim',
          summary: '代码修改后先运行相关单元测试并核对结果，再向用户汇报完成。',
          applicableTools: ['codex', 'claude', 'gemini'],
          dir: '~/.tracemason/skills/verify-before-claim',
          source: 'both',
          localVer: 'v1.0',
          remoteVer: 'v1.1',
          localRev: 1,
          baseRev: 1,
          remoteRev: 1,
          lastSyncConflict: null,
          localContent: vGateLocal,
          remoteContent: vGateRemote,
          localHash: shortHash(vGateLocal),
          remoteHash: shortHash(vGateRemote),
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
          summary: '改写 TOML / JSON / .env 时原位替换目标字段，保留用户自定义键与注释。',
          applicableTools: ['codex', 'claude', 'gemini'],
          dir: '~/.tracemason/skills/preserve-user-config',
          source: 'both',
          localVer: 'v1.0-local',
          remoteVer: 'v1.0-remote',
          localRev: 2,
          baseRev: 1,
          remoteRev: 2,
          lastSyncConflict: { status: 409, baseRev: 1, remoteRev: 2 },
          localContent: cfgLocal,
          remoteContent: cfgRemote,
          localHash: shortHash(cfgLocal),
          remoteHash: shortHash(cfgRemote),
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
        version: '0.0.1 (r3)',
        serverName: 'TraceMason Home-Server',
        singleListen: 'https://0.0.0.0:8769 (唯一监听端口 · TLS 1.3 · 生产可反代 443)',
        retiredPorts: '已废除旧 8766 / 8768 冗余端口，所有控制面与设备面收敛至单一端口',
        certFingerprint: 'sha256:9f84:b210:44a1:c31e',
      },
    };
  };
})(window);
