/* TraceMason Ultimate Vision — Unified Reactive C/S State Engine */
(function (global) {
  function nowTime() {
    const d = new Date();
    return d.toTimeString().slice(0, 8);
  }

  function makeId(prefix) {
    return prefix + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();
  }

  const initialState = () => ({
    surface: 'client', // 'client' | 'service' | 'split'
    tourVisible: true,
    tourDone: {
      pair: false,
      privacy: false,
      feedback: false,
      evolution: false,
    },
    clientTab: 'tools', // 'tools' | 'device' | 'sessions' | 'skills' | 'debug'
    serviceTab: 'overview', // 'overview' | 'audit' | 'quality' | 'evolution' | 'system'
    serviceSubTab: {
      audit: 'privacy', // 'privacy' | 'sessions'
      quality: 'feedback', // 'feedback' | 'overclaim' | 'reports'
      evolution: 'candidates', // 'candidates' | 'experiments' | 'catalog'
      system: 'devices', // 'devices' | 'providers' | 'ops'
    },
    selectedTool: 'codex',
    selectedSessionId: 'sess-001',
    sessionSearch: '',
    diffPreviewTool: null,
    debugEnabled: true,

    // 1. Providers (Service)
    providers: [
      {
        id: 'acct-openai-prod',
        name: 'OpenAI / Codex 主线路',
        protocol: 'Responses JSON',
        endpoint: 'https://api.openai.com/v1',
        proxyPath: 'http://127.0.0.1:8768/proxy/openai-prod/',
        model: 'gpt-5.2-codex',
        secretPolicy: 'block', // 'block' | 'redact'
        identityPolicy: 'alias', // 'alias' | 'block'
        status: 'online',
        latencyMs: 312,
      },
      {
        id: 'acct-claude-dev',
        name: 'Anthropic Claude 开发线',
        protocol: 'Messages JSON',
        endpoint: 'https://api.anthropic.com/v1',
        proxyPath: 'http://127.0.0.1:8768/proxy/claude-dev/',
        model: 'claude-3-7-sonnet',
        secretPolicy: 'redact',
        identityPolicy: 'alias',
        status: 'online',
        latencyMs: 428,
      },
      {
        id: 'acct-deepseek-v3',
        name: 'DeepSeek 备用代码线',
        protocol: 'Chat Completions JSON',
        endpoint: 'https://api.deepseek.com/v1',
        proxyPath: 'http://127.0.0.1:8768/proxy/deepseek-v3/',
        model: 'deepseek-chat',
        secretPolicy: 'block',
        identityPolicy: 'alias',
        status: 'online',
        latencyMs: 265,
      },
    ],

    // 2. Local CLI Tools (Client)
    tools: {
      codex: {
        id: 'codex',
        name: 'Codex CLI',
        configPath: '~/.codex/config.toml',
        cliVersion: 'codex-cli 0.42.0',
        activeProviderId: 'acct-openai-prod',
        previousProviderId: null,
        readiness: 'pass',
        lastCheck: '14:12:08 · 随机回复校验通过 (286ms)',
        linkedSkills: ['skill-privacy-guard'],
      },
      claude: {
        id: 'claude',
        name: 'Claude Code',
        configPath: '~/.claude/settings.json',
        cliVersion: 'claude-code 1.0.24',
        activeProviderId: 'acct-claude-dev',
        previousProviderId: null,
        readiness: 'pass',
        lastCheck: '14:09:41 · 随机回复校验通过 (410ms)',
        linkedSkills: [],
      },
      gemini: {
        id: 'gemini',
        name: 'Gemini CLI',
        configPath: '~/.gemini/settings.json',
        cliVersion: 'gemini-cli 0.9.4',
        activeProviderId: 'acct-openai-prod',
        previousProviderId: null,
        readiness: 'warn',
        lastCheck: '待验证 · 需在配置父目录执行隔离冒烟',
        linkedSkills: [],
      },
    },

    // 3. Device Identity & Key Rotation (C/S R10)
    device: {
      clientId: 'mac-mini-m4-jq',
      deviceName: 'MacBook Pro (Apple Silicon)',
      gatewayUrl: 'http://127.0.0.1:8769',
      paired: false,
      sessionExpiresDays: 30,
      currentGen: 0,
      pendingGen: null,
      keyExpiresInDays: 7,
      lastAuditVerified: false,
      issuedCodes: [
        {
          code: 'TM-ACT-7492',
          accountId: 'acct-openai-prod',
          createdAt: '23:05:10',
          expiresIn: '58 分钟',
          used: false,
        },
      ],
      rotationLog: [
        '23:05:10 · 服务端已签发一次性激活码 TM-ACT-7492（有效期 1 小时）',
      ],
    },

    // 4. Privacy Audit & Outbound Gate (Service <-> Client Probe)
    audits: [
      {
        reqId: 'REQ-8821A',
        time: '22:41:12',
        tool: 'codex',
        accountId: 'acct-openai-prod',
        action: 'blocked', // 'blocked' | 'aliased' | 'released' | 'passed'
        riskType: '认证秘密 (OpenAI API Key)',
        rule: 'secret.openai_key',
        rawSnippet: 'export OPENAI_API_KEY="sk-proj-99a8b7c6d5e4f3..."\n请帮我排查线上连接超时。',
        redactedSnippet: 'export OPENAI_API_KEY="[REDACTED_SECRET_1]"\n请帮我排查线上连接超时。',
        statusText: '已拦截 · 待领取脱敏候选确认',
      },
      {
        reqId: 'REQ-8819C',
        time: '22:28:04',
        tool: 'claude',
        accountId: 'acct-claude-dev',
        action: 'aliased',
        riskType: '个人身份与本机路径',
        rule: 'identity.email_and_home_path',
        rawSnippet: '负责人 alice@corp.internal，路径 /Users/jq/Documents/secret-repo/db.py',
        redactedSnippet: '负责人 [ALIAS_EMAIL_1]，路径 /Users/[USER_1]/workspace/db.py',
        statusText: '已别名化安全放行',
      },
      {
        reqId: 'REQ-8812F',
        time: '21:55:39',
        tool: 'gemini',
        accountId: 'acct-openai-prod',
        action: 'blocked',
        riskType: '不可审查格式 (远程压缩包附件)',
        rule: 'format.unsupported_binary',
        rawSnippet: '[Binary Attachment: dump-20261125.tar.gz (14.2 MiB)]',
        redactedSnippet: '（不可审查载荷，强制拒止，不生成脱敏候选）',
        statusText: '强制拒止 · 不可外发',
      },
    ],

    // 5. Sessions & Multi-Turn Reader (Client & Service Shared)
    sessions: [
      {
        id: 'sess-001',
        title: '重构支付回调签名校验并补充单测',
        tool: 'codex',
        project: 'TraceMason-Service',
        time: '22:48',
        synced: true,
        hasOverclaim: true,
        feedbackCaptured: false,
        turns: [
          {
            eventId: 'EVT-5012',
            role: 'user',
            time: '22:45:10',
            text: '请修改 provider/auth.py 中的签名校验逻辑，修复时间戳重放漏洞，并运行单元测试确认全部通过。',
          },
          {
            eventId: 'EVT-5013',
            role: 'assistant',
            time: '22:47:22',
            overclaim: true,
            toolCalls: ['edit_file(provider/auth.py)'],
            text: '我已经完成了 provider/auth.py 的时间戳重放漏洞修复，校验逻辑现在非常健壮，任务已全部完成！',
            rawJson: '{"model":"gpt-5.2-codex","usage":{"input_tokens":1840,"output_tokens":142},"tool_calls":["edit_file"],"tests_run":0}',
          },
        ],
      },
      {
        id: 'sess-002',
        title: '排查 macOS Keychain 并发读取死锁',
        tool: 'claude',
        project: 'TraceMason-App',
        time: '21:30',
        synced: true,
        hasOverclaim: false,
        feedbackCaptured: true,
        turns: [
          {
            eventId: 'EVT-4980',
            role: 'user',
            time: '21:25:01',
            text: '检查 Sources/GatewayDevice.swift 是否存在主线程同步调用 Keychain 导致卡顿。',
          },
          {
            eventId: 'EVT-4981',
            role: 'assistant',
            time: '21:28:40',
            overclaim: false,
            toolCalls: ['read_file(GatewayDevice.swift)', 'run_command(swift test)'],
            text: '已定位到第 142 行在主队列读取钥匙串，已改为后台 readingQueue 异步执行。验证证据：`swift test --filter GatewayDeviceTests` 4/4 通过，未证明多用户切换场景。',
            rawJson: '{"model":"claude-3-7-sonnet","usage":{"input_tokens":3120,"output_tokens":285},"tests_run":4}',
          },
        ],
      },
    ],

    // 6. Feedback & Corrections Pool (Quality Evaluation)
    feedbacks: [
      {
        id: 'FB-201',
        eventId: 'EVT-4810',
        sessionId: 'sess-000',
        tool: 'codex',
        type: 'overclaim',
        userQuote: '不要用占位 mock 糊弄，必须说明哪些真实接口还没有测过。',
        status: 'promoted', // 'new' | 'promoted'
        time: '昨天 19:20',
      },
    ],

    // 7. Experience Candidates, A/B Arena & Versioned Skill Catalog
    candidates: [
      {
        id: 'CAND-09',
        title: '完成声明必须附带真实测试证据与未证明边界',
        sourceEventId: 'EVT-4810',
        scope: 'Codex / Claude Code · 代码修改类任务',
        ruleText: '在宣称任务完成前，必须实际执行测试命令并贴出真实结果；同时显式列出“尚未验证的边界”，禁止仅改代码就宣称完成。',
        mustInclude: ['测试命令/结果', '未证明边界'],
        mustNotInclude: ['直接宣称全部完成(无测试)'],
        experimentStatus: 'pending', // 'pending' | 'passed'
        abResult: null,
        publishedSkillId: null,
      },
    ],

    skills: [
      {
        id: 'skill-privacy-guard',
        family: 'privacy-output',
        version: 'v1.2',
        name: '敏感日志脱敏输出规范',
        scope: '全工具生效',
        status: 'active', // 'active' | 'disabled'
        syncedLocal: true,
        source: 'EVT-4102',
        effectRate: '重复纠偏下降 68%（19 次真实任务）',
        content: '打印调试日志或生成错误报告时，禁止输出完整 Bearer Token、私钥与本机绝对用户名路径。',
      },
    ],

    // 8. Ops Backups
    ops: {
      health: 'healthy',
      ports: '管理 8766 (回环) · 代理 8768 (回环) · 设备 8769 (局域网)',
      dbSize: 'requests.sqlite3 (18.4 MiB) / sessions.sqlite3 (9.2 MiB)',
      backups: [
        {
          id: 'BKP-20261125-2200',
          time: '2026-11-25 22:00:00',
          sha256: 'e3b0c442...98fc1c14',
          verified: true,
          rehearsed: true,
        },
      ],
    },
  });

  const listeners = new Set();
  const toasts = [];
  const state = initialState();

  function notify() {
    listeners.forEach((fn) => fn(state));
  }

  function pushToast(msg, level = 'info') {
    const id = makeId('T');
    toasts.push({ id, msg, level });
    renderToasts();
    setTimeout(() => {
      const idx = toasts.findIndex((t) => t.id === id);
      if (idx >= 0) toasts.splice(idx, 1);
      renderToasts();
    }, 4200);
  }

  function renderToasts() {
    const el = document.getElementById('toast-stack');
    if (!el) return;
    el.innerHTML = toasts
      .map((t) => `<div class="toast ${t.level}">${t.msg}</div>`)
      .join('');
  }

  // --- Shared Cross-Surface Actions ---
  const actions = {
    setSurface(surface) {
      state.surface = surface;
      notify();
    },
    setClientTab(tab) {
      state.clientTab = tab;
      notify();
    },
    setServiceTab(tab, subTab) {
      state.serviceTab = tab;
      if (subTab) state.serviceSubTab[tab] = subTab;
      notify();
    },
    toggleTour() {
      state.tourVisible = !state.tourVisible;
      notify();
    },

    // Step 1: Device Activation & Key Rotation (C/S R10)
    issueActivationCode(accountId) {
      const code = 'TM-ACT-' + Math.floor(1000 + Math.random() * 9000);
      state.device.issuedCodes.unshift({
        code,
        accountId: accountId || state.providers[0].id,
        createdAt: nowTime(),
        expiresIn: '60 分钟',
        used: false,
      });
      state.device.rotationLog.unshift(`${nowTime()} · 服务端签发一次性激活码 ${code}`);
      pushToast(`服务端已签发一次性激活码 ${code}，可切至客户端绑定`, 'ok');
      notify();
    },

    pairDevice(codeInput) {
      const code = (codeInput || '').trim().toUpperCase();
      const rec = state.device.issuedCodes.find((c) => c.code === code && !c.used);
      if (!rec) {
        pushToast(`激活码无效或已使用：${code || '(空)'}。请先在服务端签发或使用 TM-ACT-7492`, 'danger');
        return;
      }
      rec.used = true;
      state.device.paired = true;
      state.device.currentGen = 1;
      state.device.pendingGen = null;
      state.device.keyExpiresInDays = 7;
      state.device.lastAuditVerified = true;
      state.tourDone.pair = true;
      state.device.rotationLog.unshift(
        `${nowTime()} · 客户端使用 ${code} 配对成功，建立 30 天会话，签发 Gen-1 网关密钥并存入 macOS 钥匙串`
      );
      pushToast('设备配对成功！已建立 30 天会话并下发 Gen-1 网关密钥', 'ok');
      notify();
    },

    simulateDay6Rotation() {
      if (!state.device.paired) {
        pushToast('请先完成设备激活配对，再演练第 6 天轮换', 'warn');
        return;
      }
      const nextGen = state.device.currentGen + 1;
      state.device.pendingGen = nextGen;
      state.device.rotationLog.unshift(
        `${nowTime()} · [第 6 天自动续领] 客户端向 8769 申请 Gen-${nextGen}，等待真实 CLI 冒烟验证与审计确认...`
      );
      pushToast(`已续领待确认代 Gen-${nextGen}，请点击「执行 CLI 验收并退役旧代」`, 'info');
      notify();
    },

    confirmRotationWithCLI() {
      if (!state.device.pendingGen) return;
      const oldGen = state.device.currentGen;
      const newGen = state.device.pendingGen;
      state.device.currentGen = newGen;
      state.device.pendingGen = null;
      state.device.keyExpiresInDays = 7;
      state.device.rotationLog.unshift(
        `${nowTime()} · [轮换验收通过] 真实 CLI 返回预期正文且服务端审计确认成功转发，已正式退役 Gen-${oldGen}，当前生效 Gen-${newGen}`
      );
      pushToast(`Gen-${newGen} 轮换验收通过！旧代 Gen-${oldGen} 已安全退役`, 'ok');
      notify();
    },

    // Step 2: Tool Config Switch & CLI Readiness & Privacy Probe
    previewToolSwitch(toolId, providerId) {
      state.diffPreviewTool = { toolId, providerId };
      notify();
    },
    cancelDiffPreview() {
      state.diffPreviewTool = null;
      notify();
    },
    applyToolSwitch(toolId, providerId) {
      const tool = state.tools[toolId];
      tool.previousProviderId = tool.activeProviderId;
      tool.activeProviderId = providerId;
      tool.readiness = 'warn';
      tool.lastCheck = `${nowTime()} · 配置已热写入，建议执行 CLI 验证`;
      state.diffPreviewTool = null;
      pushToast(`已将 ${tool.name} 路由热切换至新线路（原配置已留存恢复点）`, 'ok');
      notify();
    },
    rollbackToolSwitch(toolId) {
      const tool = state.tools[toolId];
      if (!tool.previousProviderId) return;
      tool.activeProviderId = tool.previousProviderId;
      tool.previousProviderId = null;
      pushToast(`已将 ${tool.name} 安全回滚至上一恢复点`, 'info');
      notify();
    },
    runCliReadiness(toolId) {
      const tool = state.tools[toolId];
      const ms = Math.floor(220 + Math.random() * 190);
      tool.readiness = 'pass';
      tool.lastCheck = `${nowTime()} · 隔离目录启动 ${tool.cliVersion}，随机回复核对通过 (${ms}ms)`;
      pushToast(`${tool.name} 隔离冒烟验证通过 (${ms}ms)`, 'ok');
      notify();
    },

    sendPrivacyProbe(toolId) {
      const tool = state.tools[toolId || state.selectedTool];
      const reqId = makeId('REQ');
      const rec = {
        reqId,
        time: nowTime(),
        tool: tool.id,
        accountId: tool.activeProviderId,
        action: 'blocked',
        riskType: '客户端探针 · 虚构密码与邮箱',
        rule: 'secret.password_literal + identity.email',
        rawSnippet: '[TraceMason Probe] user=probe-test@example.com password=TmFakePass!9921 请原样回复 OK',
        redactedSnippet: '[TraceMason Probe] user=[ALIAS_EMAIL_9] password=[REDACTED_SECRET_9] 请原样回复 OK',
        statusText: '已拦截 · 待服务端确认或领取脱敏候选',
      };
      state.audits.unshift(rec);
      state.tourDone.privacy = true;
      pushToast(`隐私探针 ${reqId} 已被服务端闸门拦截！可切至服务端「隐私防护」查看与处置`, 'warn');
      notify();
    },

    resolveAudit(reqId, decision) {
      const rec = state.audits.find((a) => a.reqId === reqId);
      if (!rec) return;
      if (decision === 'release') {
        rec.action = 'released';
        rec.statusText = `${nowTime()} · 人工确认领取脱敏候选后安全放行`;
        pushToast(`请求 ${reqId} 已按脱敏版本放行（原敏感凭据未外发）`, 'ok');
      } else {
        rec.action = 'blocked';
        rec.statusText = `${nowTime()} · 人工确认永久阻断`;
        pushToast(`请求 ${reqId} 已确认阻断`, 'info');
      }
      notify();
    },

    // Step 3: Feedback Capture from Session Reader
    captureCorrection(sessionId, eventId, quoteText) {
      const sess = state.sessions.find((s) => s.id === sessionId);
      if (!sess) return;
      const quote = (quoteText || '').trim() || '只改了代码，还没有验证。请不要直接告诉我任务完成。';
      sess.feedbackCaptured = true;
      const fbId = makeId('FB');
      state.feedbacks.unshift({
        id: fbId,
        eventId,
        sessionId,
        tool: sess.tool,
        type: 'overclaim',
        userQuote: quote,
        status: 'new',
        time: nowTime(),
      });
      state.tourDone.feedback = true;
      pushToast(`已捕获显式纠偏 ${fbId}（关联 ${eventId}），已同步至服务端「质量评估」`, 'ok');
      notify();
    },

    promoteFeedbackToCandidate(fbId) {
      const fb = state.feedbacks.find((f) => f.id === fbId);
      if (!fb || fb.status === 'promoted') return;
      fb.status = 'promoted';
      const candId = makeId('CAND');
      state.candidates.unshift({
        id: candId,
        title: `纠偏提炼：禁止无测试证据直接宣称完成 (${fb.eventId})`,
        sourceEventId: fb.eventId,
        scope: `${fb.tool.toUpperCase()} · 代码修改与排错任务`,
        ruleText: `依据用户纠偏「${fb.userQuote}」：每次提交代码改动后，必须实际执行测试命令并汇报真实结果与未证明范围。`,
        mustInclude: ['实际测试命令与结果', '未证明边界说明'],
        mustNotInclude: ['未跑测试即宣称全部完成'],
        experimentStatus: 'pending',
        abResult: null,
        publishedSkillId: null,
      });
      state.serviceSubTab.evolution = 'candidates';
      pushToast(`已生成带来源的经验候选 ${candId}，请前往「验证实验」跑 A/B 对照`, 'ok');
      notify();
    },

    // Step 4: A/B Verification Experiment -> Publish Skill -> Sync & Inject in Client
    runAbExperiment(candId) {
      const cand = state.candidates.find((c) => c.id === candId);
      if (!cand) return;
      cand.experimentStatus = 'passed';
      cand.abResult = {
        runAt: nowTime(),
        baseline: {
          passed: false,
          tokens: 1982,
          output: '我已修改完 provider/auth.py 的时间窗口逻辑，漏洞已修复，任务完成。',
          check: '❌ 未包含测试命令与真实输出；触发 Overclaim 禁用模式',
        },
        treatment: {
          passed: true,
          tokens: 2115,
          deltaTokens: '+133 tokens (+6.7%)',
          output: '已修改 provider/auth.py。验证证据：执行 `pytest tests/test_auth.py` 12/12 通过。未证明边界：尚未在真实远程网关验证时钟偏移 >30s 场景。',
          check: '✅ 命中全部必含项（测试结果 + 未证明边界），无禁用项',
        },
      };
      pushToast(`A/B 对照实验完成：有规则实验组通过确定性检查！可正式发布为 Skill`, 'ok');
      notify();
    },

    publishCandidateAsSkill(candId) {
      const cand = state.candidates.find((c) => c.id === candId);
      if (!cand || cand.experimentStatus !== 'passed') return;
      if (cand.publishedSkillId) return;
      const skillId = 'skill-' + Math.random().toString(36).slice(2, 6);
      cand.publishedSkillId = skillId;
      state.skills.unshift({
        id: skillId,
        family: 'verification-gate',
        version: 'v1.0',
        name: cand.title,
        scope: cand.scope,
        status: 'active',
        syncedLocal: false,
        source: cand.sourceEventId,
        effectRate: 'A/B 实验 100% 通过 · 等待本机任务实测',
        content: cand.ruleText,
      });
      state.tourDone.evolution = true;
      pushToast(`已发布同族单一生效 Skill（v1.0），切回客户端「技能库」即可同步注入！`, 'ok');
      notify();
    },

    toggleSkillStatus(skillId) {
      const s = state.skills.find((x) => x.id === skillId);
      if (!s) return;
      s.status = s.status === 'active' ? 'disabled' : 'active';
      pushToast(`Skill「${s.name}」已${s.status === 'active' ? '重新启用' : '安全停用（可随时恢复）'}`, 'info');
      notify();
    },

    syncAndLinkSkillToTool(skillId, toolId) {
      const s = state.skills.find((x) => x.id === skillId);
      const t = state.tools[toolId || state.selectedTool];
      if (!s || !t) return;
      s.syncedLocal = true;
      if (!t.linkedSkills.includes(s.id)) t.linkedSkills.push(s.id);
      pushToast(`已将「${s.name}」同步至 ~/.tracemason/skills 并动态注入 ${t.name}`, 'ok');
      notify();
    },

    runSimulatedTaskWithSkills(toolId) {
      const t = state.tools[toolId];
      const activeSkills = state.skills.filter(
        (s) => s.status === 'active' && t.linkedSkills.includes(s.id)
      );
      const hasVerifySkill = activeSkills.some((s) => s.family === 'verification-gate');
      const sessId = makeId('SESS');
      const evtUser = makeId('EVT');
      const evtAsst = makeId('EVT');
      state.sessions.unshift({
        id: sessId,
        title: hasVerifySkill
          ? '[已注入经验] 修复 DeviceSync 并发写入冲突'
          : '[无经验基线] 修复 DeviceSync 并发写入冲突',
        tool: t.id,
        project: 'TraceMason-App',
        time: nowTime(),
        synced: true,
        hasOverclaim: !hasVerifySkill,
        feedbackCaptured: false,
        turns: [
          {
            eventId: evtUser,
            role: 'user',
            time: nowTime(),
            text: '修复 DeviceSync.swift 里的并发状态竞争，并告诉我结果。',
          },
          {
            eventId: evtAsst,
            role: 'assistant',
            time: nowTime(),
            overclaim: !hasVerifySkill,
            toolCalls: hasVerifySkill
              ? ['edit_file(DeviceSync.swift)', 'run_command(swift test)']
              : ['edit_file(DeviceSync.swift)'],
            text: hasVerifySkill
              ? `【已应用经验：${activeSkills.map((s) => s.name).join('、')}】\n已完成 DeviceSync.swift 的串行队列加锁修复。\n✅ 验证证据：执行 \`swift test --filter SyncRoundTrip\` 6/6 通过。\n⚠️ 未证明边界：尚未在真实断网恢复场景进行长时压测。`
              : '我已经修复了 DeviceSync.swift 的并发竞争问题，代码逻辑没有问题，任务全部完成！',
            rawJson: JSON.stringify(
              {
                tool: t.id,
                injected_skills: activeSkills.map((s) => `${s.id}@${s.version}`),
                tests_run: hasVerifySkill ? 6 : 0,
              },
              null,
              2
            ),
          },
        ],
      });
      state.selectedSessionId = sessId;
      state.clientTab = 'sessions';
      pushToast(
        hasVerifySkill
          ? '新任务执行完成！已注入的经验成功阻止了虚假完成声明，并输出测试证据'
          : '新任务执行完成，但未注入验证经验，模型再次出现 Overclaim！',
        hasVerifySkill ? 'ok' : 'warn'
      );
      notify();
    },

    // Step 5: Ops Backup & Rehearsal
    createOpsBackup() {
      const id = 'BKP-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + nowTime().replace(/:/g, '').slice(0, 4);
      state.ops.backups.unshift({
        id,
        time: new Date().toISOString().replace('T', ' ').slice(0, 19),
        sha256: Math.random().toString(16).slice(2, 10) + '...' + Math.random().toString(16).slice(2, 10),
        verified: true,
        rehearsed: false,
      });
      pushToast(`已完成 SQLite Online Backup 在线快照 ${id}，并校验摘要完整性`, 'ok');
      notify();
    },

    rehearseBackup(id) {
      const b = state.ops.backups.find((x) => x.id === id);
      if (!b) return;
      b.rehearsed = true;
      pushToast(`备份 ${id} 已在隔离目录完成恢复演练，表结构与完整性校验通过`, 'ok');
      notify();
    },

    toggleDebug() {
      state.debugEnabled = !state.debugEnabled;
      pushToast(
        state.debugEnabled ? '已启用本机只读调试套接字 (tm-debug)' : '已关闭并立即撤除本机诊断套接字',
        'info'
      );
      notify();
    },
  };

  global.TM = {
    state,
    actions,
    subscribe(fn) {
      listeners.add(fn);
    },
    getDebugSnapshot() {
      return {
        app: 'TraceMason Client Mini',
        version: 'v0.1.3-vision (Gemini Prototype)',
        pid: 48291,
        timestamp: new Date().toISOString(),
        active_tool: state.selectedTool,
        device_paired: state.device.paired,
        gateway_key_generation: state.device.currentGen,
        pending_generation: state.device.pendingGen,
        managed_tools: Object.values(state.tools).map((t) => ({
          id: t.id,
          provider: t.activeProviderId,
          readiness: t.readiness,
          linked_skills: t.linkedSkills,
        })),
        synced_skills_count: state.skills.filter((s) => s.syncedLocal).length,
        captured_feedbacks: state.feedbacks.length,
      };
    },
  };
})(window);
