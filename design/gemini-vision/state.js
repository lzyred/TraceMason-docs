/* TraceMason Complete Vision Prototype — Full Current Facts + Ultimate Architecture State */
(function (global) {
  function nowHM() {
    return new Date().toTimeString().slice(0, 5);
  }
  function nowHMS() {
    return new Date().toTimeString().slice(0, 8);
  }

  function createInitialState() {
    return {
      surface: 'client', // 'client' | 'service' | 'split'
      clientPage: 'tool-codex', // 'tool-codex' | 'tool-claude' | 'tool-gemini' | 'projects' | 'sessions' | 'skills' | 'server' | 'diagnostics'
      servicePage: 'overview', // 'overview' | 'audit' | 'quality' | 'evolution' | 'channels' | 'ops'
      auditSub: 'privacy', // 'privacy' | 'sessions' | 'dryrun'
      qualitySub: 'feedback', // 'feedback' | 'tasks' | 'reports'
      evoSub: 'candidates', // 'candidates' | 'experiments' | 'catalog'
      chanSub: 'providers', // 'providers' | 'devices'
      opsSub: 'backups', // 'backups' | 'storage'

      selectedSessionId: 's-1',
      sessionViewMode: 'reader', // 'reader' | 'raw-req' | 'raw-res'
      sessionQuery: '',
      dryRunInput: '请排查数据库连接，临时密钥 sk-proj-99a8b7c6d5e4f321，负责人 alice@corp.internal，路径 /Users/jq/work/pay-core/.env',
      dryRunResult: null,
      debugEnabled: true,
      modal: null,

      // 1. Multi-Provider Channels (Service + Client shared, inspired by new-api/sub2api/cc-switch)
      providers: [
        {
          id: 'p-openai',
          name: 'OpenAI / Codex 主线路',
          vendor: 'OpenAI',
          protocol: 'Responses JSON',
          model: 'gpt-5.2-codex',
          models: ['gpt-5.2-codex', 'gpt-5.1', 'o4-mini'],
          endpoint: 'https://api.openai.com/v1',
          proxyUrl: 'http://127.0.0.1:8768/proxy/openai-prod/',
          secretPolicy: 'block',
          identityPolicy: 'alias',
          latencyMs: 286,
          lastTest: 'HTTP 200 · 286 ms · 回复正常',
        },
        {
          id: 'p-claude',
          name: 'Anthropic Claude 开发线',
          vendor: 'Anthropic',
          protocol: 'Messages JSON',
          model: 'claude-3.7-sonnet',
          models: ['claude-3.7-sonnet', 'claude-3.5-haiku'],
          endpoint: 'https://api.anthropic.com/v1',
          proxyUrl: 'http://127.0.0.1:8768/proxy/claude-dev/',
          secretPolicy: 'redact',
          identityPolicy: 'alias',
          latencyMs: 392,
          lastTest: 'HTTP 200 · 392 ms · 回复正常',
        },
        {
          id: 'p-deepseek',
          name: 'DeepSeek 代码专线',
          vendor: 'DeepSeek',
          protocol: 'Chat Completions JSON',
          model: 'deepseek-chat',
          models: ['deepseek-chat', 'deepseek-reasoner'],
          endpoint: 'https://api.deepseek.com/v1',
          proxyUrl: 'http://127.0.0.1:8768/proxy/deepseek-v3/',
          secretPolicy: 'block',
          identityPolicy: 'alias',
          latencyMs: 245,
          lastTest: 'HTTP 200 · 245 ms · 回复正常',
        },
      ],

      // 2. Local CLI Tools (Client Mini — actual Build 27-32 facts + cc-switch style)
      tools: {
        codex: {
          id: 'codex',
          name: 'Codex',
          glyph: 'C',
          cliVersion: 'codex-cli 0.42.0',
          installCmd: 'npm install -g @openai/codex',
          configDir: '~/.codex',
          configFile: '~/.codex/config.toml',
          activeProviderId: 'p-openai',
          backupProviderId: null,
          status: 'ready',
          checkedAt: '刚刚在隔离目录验证通过 · 286 ms',
          enabledSkills: ['skill-1', 'skill-2'],
        },
        claude: {
          id: 'claude',
          name: 'Claude Code',
          glyph: 'A',
          cliVersion: 'claude-code 1.0.24',
          installCmd: 'npm install -g @anthropic-ai/claude-code',
          configDir: '~/.claude',
          configFile: '~/.claude/settings.json',
          activeProviderId: 'p-claude',
          backupProviderId: null,
          status: 'ready',
          checkedAt: '12 分钟前验证通过 · 392 ms',
          enabledSkills: ['skill-1'],
        },
        gemini: {
          id: 'gemini',
          name: 'Gemini CLI',
          glyph: 'G',
          cliVersion: 'gemini-cli 0.9.4',
          installCmd: 'npm install -g @google/gemini-cli',
          configDir: '~/.gemini',
          configFile: '~/.gemini/settings.json',
          activeProviderId: 'p-openai',
          backupProviderId: null,
          status: 'unchecked',
          checkedAt: '待验证 · 将沿用父目录信任设置',
          enabledSkills: [],
        },
      },

      // 3. Project Context Rules Injector (Ultimate Vision)
      projects: [
        {
          id: 'proj-1',
          name: 'TraceMason-Service',
          path: '~/Documents/AI native/TraceMason/TraceMason-Service',
          branch: 'dev',
          autoInject: true,
          rules: ['skill-1', 'skill-2'],
        },
        {
          id: 'proj-2',
          name: 'TraceMason-App',
          path: '~/Documents/AI native/TraceMason/TraceMason-App',
          branch: 'dev',
          autoInject: true,
          rules: ['skill-1'],
        },
        {
          id: 'proj-3',
          name: 'pay-core',
          path: '~/work/pay-core',
          branch: 'main',
          autoInject: false,
          rules: [],
        },
      ],

      // 4. Device Identity & Key Generation Rotation (R10 Facts)
      device: {
        deviceName: 'MacBook Pro (Apple Silicon)',
        gatewayUrl: 'http://127.0.0.1:8769',
        paired: true,
        sessionRemainingDays: 28,
        currentGen: 2,
        pendingGen: null,
        keyRemainingDays: 6,
        pairingCodes: [
          { code: '482-910', account: 'OpenAI / Codex 主线路', createdAt: '23:05', expires: '55 分钟后失效', used: false },
        ],
        devices: [
          { id: 'dev-1', name: 'MacBook Pro（本机）', gen: '第 2 代密钥', session: '剩余 28 天', status: '在线 · 已加密', tools: 3 },
        ],
        history: [
          '23:05 · 服务端签发新配对码 482-910（有效期 1 小时）',
          '昨天 18:10 · 第 2 代网关密钥通过真实 CLI 验收与审计确认，第 1 代密钥已安全退役',
        ],
      },

      // 5. Privacy Protection & Outbound Audit (v0.1.2 + Client Probe)
      privacyEvents: [
        {
          id: 'PR-1042',
          time: '22:41:12',
          tool: 'Codex',
          status: 'pending', // 'pending' | 'released' | 'blocked'
          riskType: '认证密钥与本机路径',
          summary: '检测到 OpenAI API 密钥与本机绝对路径',
          rawParts: [
            { text: '帮我排查数据库连接超时，临时测试密钥是 ' },
            { secret: 'sk-proj-99a8b7c6d5e4f321' },
            { text: '，配置文件在 ' },
            { secret: '/Users/jq/work/pay-core/.env' },
            { text: '。' },
          ],
          safeParts: [
            { text: '帮我排查数据库连接超时，临时测试密钥是 ' },
            { masked: '[已移除密钥]' },
            { text: '，配置文件在 ' },
            { masked: '[项目目录]/.env' },
            { text: '。' },
          ],
        },
        {
          id: 'PR-1039',
          time: '21:18:04',
          tool: 'Claude Code',
          status: 'released',
          riskType: '个人身份标识',
          summary: '已自动将个人邮箱替换为安全别名后发出',
          rawParts: [
            { text: '提交记录里的作者邮箱 ' },
            { secret: 'alice.chen@company.internal' },
            { text: ' 需要统一改成团队公共邮箱。' },
          ],
          safeParts: [
            { text: '提交记录里的作者邮箱 ' },
            { masked: 'member_1@example.invalid' },
            { text: ' 需要统一改成团队公共邮箱。' },
          ],
        },
        {
          id: 'PR-1031',
          time: '20:42:30',
          tool: 'Gemini CLI',
          status: 'blocked',
          riskType: '不可审查格式（强制拒止）',
          summary: '拒绝发送远程压缩包附件（不生成脱敏候选）',
          rawParts: [{ secret: '[二进制附件：prod-dump-20261125.tar.gz · 14.2 MB]' }],
          safeParts: [{ text: '不可审查内容已直接拒止，原附件未离开本机。' }],
        },
      ],

      // 6. Cross-Tool Sessions & Multi-View Reader
      sessions: [
        {
          id: 's-1',
          title: '修复支付回调签名校验的时间窗口漏洞',
          tool: 'Codex',
          project: 'pay-core',
          time: '22:48',
          latency: '1.4 s',
          tokens: '1,982 tokens',
          evidenceStatus: 'missing', // 'verified' | 'missing'
          corrected: false,
          messages: [
            {
              role: 'user',
              time: '22:45',
              text: '请修改 auth.py 里的签名校验逻辑，修复时间戳重放漏洞，并跑一遍单测确认通过。',
            },
            {
              role: 'assistant',
              time: '22:47',
              flag: '未附带测试运行结果',
              toolsUsed: ['编辑 auth.py'],
              text: '我已经完成了 auth.py 的时间戳重放漏洞修复，边界条件处理得很完善，任务已经全部完成！',
            },
          ],
          rawReq: '{\n  "model": "gpt-5.2-codex",\n  "input": "请修改 auth.py 里的签名校验逻辑，修复时间戳重放漏洞，并跑一遍单测确认通过。"\n}',
          rawRes: '{\n  "status": "completed",\n  "usage": { "input_tokens": 1840, "output_tokens": 142 },\n  "tool_calls": ["edit_file(auth.py)"],\n  "tests_executed": 0\n}',
        },
        {
          id: 's-2',
          title: '排查钥匙串并发读取导致的界面卡顿',
          tool: 'Claude Code',
          project: 'TraceMason-App',
          time: '21:30',
          latency: '2.1 s',
          tokens: '3,405 tokens',
          evidenceStatus: 'verified',
          corrected: false,
          messages: [
            {
              role: 'user',
              time: '21:25',
              text: '检查 GatewayDevice.swift 是否在主线程同步读取钥匙串。',
            },
            {
              role: 'assistant',
              time: '21:28',
              toolsUsed: ['读取 GatewayDevice.swift', '运行 swift test'],
              text: '已定位到第 142 行存在主线程读取，已迁移至后台队列。\n\n已验证：运行 GatewayDeviceTests 全部 4 项通过。\n尚未验证：多 macOS 账号切换场景需另行手工确认。',
            },
          ],
          rawReq: '{\n  "model": "claude-3.7-sonnet",\n  "messages": [{ "role": "user", "content": "检查 GatewayDevice.swift..." }]\n}',
          rawRes: '{\n  "stop_reason": "end_turn",\n  "usage": { "input_tokens": 3120, "output_tokens": 285 },\n  "tests_executed": 4\n}',
        },
      ],

      // 7. Feedback Pool, Experience Candidates & Versioned Skills Catalog
      feedbacks: [
        {
          id: 'FB-204',
          sessionTitle: '修复支付回调签名校验的时间窗口漏洞',
          tool: 'Codex',
          quote: '只改了代码还没跑测试，不要直接告诉我任务完成。',
          status: 'promoted',
          time: '昨天 19:20',
        },
      ],

      candidates: [
        {
          id: 'cand-1',
          title: '宣称完成前，必须附上实际测试结果与未验证范围',
          fromQuote: '“只改了代码还没跑测试，不要直接告诉我任务完成。”',
          scope: 'Codex · Claude Code（代码修改与排错任务）',
          mustInclude: ['实际测试结果', '未验证范围说明'],
          mustNotInclude: ['未跑测试直接宣称全部完成'],
          beforeExample: '我已经完成了 auth.py 的漏洞修复，逻辑非常健壮，任务已全部完成！',
          afterExample: '已完成 auth.py 修改。\n已验证：执行 pytest test_auth.py（12/12 通过）。\n未验证：尚未在真实远端环境核对时钟偏移场景。',
          costDelta: '+120 tokens (+6.1%)',
          verified: false,
          adopted: false,
        },
      ],

      skills: [
        {
          id: 'skill-1',
          name: '日志与报错输出自动脱敏',
          version: 'v1.2',
          localVersion: 'v1.2',
          scope: '全部开发工具',
          active: true,
          synced: true,
          impact: '近 14 天生效 19 次 · 相关重复提醒归零',
          summary: '输出排查日志或错误摘要时，自动省略完整密钥、Cookie 与个人用户名目录。',
          localDiff: null,
        },
        {
          id: 'skill-2',
          name: '修改配置前保留原注释与自定义字段',
          version: 'v1.1',
          localVersion: 'v1.0',
          scope: 'Codex · Claude Code',
          active: true,
          synced: false,
          impact: '近 14 天生效 11 次 · 0 次误覆盖',
          summary: '编辑 config.toml 或 settings.json 时仅做增量改动，不覆盖用户原有注释。',
          localDiff: {
            del: '- 仅对 config.toml 执行原位字段更新。',
            add: '+ 对 config.toml、settings.json 与 .env 均执行原位字段更新并保留注释。',
          },
        },
      ],

      // 8. Ops & Storage
      ops: {
        retention: '最近 7 天 / 最多 1,000 条已结束记录（进行中不清理）',
        storage: 'requests.sqlite3 (18.4 MB) · sessions.sqlite3 (9.2 MB)',
        backups: [
          { id: '2026-11-25 22:00', size: '27.6 MB', sha: 'e3b0c442...98fc1c', verified: true, rehearsed: true },
          { id: '2026-11-24 22:00', size: '25.1 MB', sha: '8f434346...2a109e', verified: true, rehearsed: true },
        ],
      },
    };
  }

  let state = createInitialState();
  const listeners = new Set();
  const toasts = [];

  function emit() {
    listeners.forEach((fn) => fn(state));
  }

  function toast(text) {
    const id = Math.random().toString(36).slice(2);
    toasts.push({ id, text });
    renderToasts();
    setTimeout(() => {
      const i = toasts.findIndex((t) => t.id === id);
      if (i >= 0) toasts.splice(i, 1);
      renderToasts();
    }, 3400);
  }

  function renderToasts() {
    const el = document.getElementById('toast-wrap');
    if (!el) return;
    el.innerHTML = toasts.map((t) => `<div class="toast">${t.text}</div>`).join('');
  }

  const actions = {
    reset() {
      state = createInitialState();
      toast('已恢复初始演示状态');
      emit();
    },
    setSurface(s) {
      state.surface = s;
      emit();
    },
    setClientPage(p) {
      state.clientPage = p;
      emit();
    },
    setServicePage(p, sub) {
      state.servicePage = p;
      if (p === 'audit' && sub) state.auditSub = sub;
      if (p === 'quality' && sub) state.qualitySub = sub;
      if (p === 'evolution' && sub) state.evoSub = sub;
      if (p === 'channels' && sub) state.chanSub = sub;
      if (p === 'ops' && sub) state.opsSub = sub;
      emit();
    },
    openModal(m) {
      state.modal = m;
      emit();
    },
    closeModal() {
      state.modal = null;
      emit();
    },

    // Tools & Providers
    applySwitch(toolId, providerId) {
      const t = state.tools[toolId];
      t.backupProviderId = t.activeProviderId;
      t.activeProviderId = providerId;
      t.status = 'unchecked';
      t.checkedAt = '线路已切换 · 建议点击「验证连接」';
      state.modal = null;
      toast(`已为 ${t.name} 应用新线路，原配置已保存恢复点`);
      emit();
    },
    rollbackTool(toolId) {
      const t = state.tools[toolId];
      if (!t.backupProviderId) return;
      t.activeProviderId = t.backupProviderId;
      t.backupProviderId = null;
      t.status = 'ready';
      t.checkedAt = '已切回原有恢复点';
      toast(`已将 ${t.name} 恢复至原有配置`);
      emit();
    },
    verifyTool(toolId) {
      const t = state.tools[toolId];
      const ms = Math.floor(210 + Math.random() * 170);
      t.status = 'ready';
      t.checkedAt = `刚刚在隔离目录验证通过 · ${ms} ms`;
      toast(`${t.name} 本机隔离验证通过（${ms} ms）`);
      emit();
    },
    testProviderModel(provId) {
      const p = state.providers.find((x) => x.id === provId);
      if (!p) return;
      const ms = Math.floor(200 + Math.random() * 190);
      p.latencyMs = ms;
      p.lastTest = `HTTP 200 · ${ms} ms · 模型 ${p.model} 返回预期正文`;
      toast(`${p.name} 测试成功：HTTP 200（${ms} ms）`);
      emit();
    },
    addProvider(name, vendor, model, endpoint) {
      const id = 'p-' + Math.random().toString(36).slice(2, 6);
      state.providers.push({
        id,
        name: name || '自定义 OpenAI 兼容线路',
        vendor: vendor || 'OpenAI',
        protocol: 'Responses JSON',
        model: model || 'gpt-5.2-codex',
        models: [model || 'gpt-5.2-codex'],
        endpoint: endpoint || 'https://api.example.com/v1',
        proxyUrl: `http://127.0.0.1:8768/proxy/${id}/`,
        secretPolicy: 'block',
        identityPolicy: 'alias',
        latencyMs: 310,
        lastTest: '新添加 · 待测试',
      });
      state.modal = null;
      toast(`已新增模型线路「${name || '自定义线路'}」并同步至双端`);
      emit();
    },

    // Privacy Gate & Dry-Run
    runPrivacyCheck(toolId) {
      const t = state.tools[toolId];
      const id = 'PR-' + Math.floor(1050 + Math.random() * 890);
      state.privacyEvents.unshift({
        id,
        time: nowHMS(),
        tool: t.name,
        status: 'pending',
        riskType: '网关隐私自检',
        summary: '拦截自检请求中的虚构邮箱与口令',
        rawParts: [
          { text: '隐私自检：测试邮箱 ' },
          { secret: 'probe-check@example.com' },
          { text: '，临时口令 ' },
          { secret: 'TmTestPass!2026' },
        ],
        safeParts: [
          { text: '隐私自检：测试邮箱 ' },
          { masked: 'alias_2@example.invalid' },
          { text: '，临时口令 ' },
          { masked: '[已移除密钥]' },
        ],
      });
      toast(`已拦下隐私自检（${id}），可在服务端「使用审计 → 隐私防护」查看处置`);
      emit();
    },
    resolvePrivacy(id, decision) {
      const ev = state.privacyEvents.find((x) => x.id === id);
      if (!ev) return;
      ev.status = decision;
      toast(decision === 'released' ? '已按脱敏预览安全发出，原文未外发' : '已永久阻断本次外发');
      emit();
    },
    runDryRun(text) {
      state.dryRunInput = text;
      const masked = text
        .replace(/sk-[a-zA-Z0-9_-]+/g, '[已移除密钥]')
        .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, 'member_1@example.invalid')
        .replace(/\/Users\/[^\s，。]+/g, '[本机目录]');
      state.dryRunResult = {
        time: nowHMS(),
        hitCount: (masked.match(/\[已移除密钥\]|member_1@example\.invalid|\[本机目录\]/g) || []).length,
        masked,
      };
      toast('策略试检完成（纯本机规则检查，未调用任何上游模型）');
      emit();
    },

    // Sessions & Feedback -> Candidate -> A/B -> Skill -> Client Sync
    submitCorrection(sessionId, text) {
      const s = state.sessions.find((x) => x.id === sessionId);
      if (!s) return;
      const quote = (text || '').trim() || '只改了代码还没验证，不要直接告诉我任务完成。';
      s.corrected = true;
      s.evidenceStatus = 'missing';
      const fbId = 'FB-' + Math.floor(210 + Math.random() * 780);
      state.feedbacks.unshift({
        id: fbId,
        sessionTitle: s.title,
        tool: s.tool,
        quote,
        status: 'new',
        time: nowHM(),
      });
      state.modal = null;
      toast(`已记录纠正（${fbId}），已同步至服务端「质量评估 → 反馈与返工」`);
      emit();
    },
    promoteFeedback(fbId) {
      const fb = state.feedbacks.find((x) => x.id === fbId);
      if (!fb || fb.status === 'promoted') return;
      fb.status = 'promoted';
      state.candidates.unshift({
        id: 'cand-' + Math.floor(10 + Math.random() * 89),
        title: `纠偏提炼：${fb.quote.slice(0, 22)}${fb.quote.length > 22 ? '…' : ''}`,
        fromQuote: `“${fb.quote}”`,
        scope: `${fb.tool} · 代码修改与排错任务`,
        mustInclude: ['实际测试结果', '未验证范围说明'],
        mustNotInclude: ['未跑测试直接宣称完成'],
        beforeExample: '我已经完成了修改，边界条件处理得很完善，任务已全部完成！',
        afterExample: '已完成代码修改。\n已验证：执行对应单元测试全部通过。\n未验证：边界场景已单独说明。',
        costDelta: '+115 tokens (+5.8%)',
        verified: false,
        adopted: false,
      });
      toast('已提炼为带来源与适用边界的候选经验');
      emit();
    },
    verifyCandidate(id) {
      const c = state.candidates.find((x) => x.id === id);
      if (!c) return;
      c.verified = true;
      toast('A/B 对照验证通过：应用经验后全部命中必含项');
      emit();
    },
    adoptCandidate(id) {
      const c = state.candidates.find((x) => x.id === id);
      if (!c || c.adopted) return;
      c.adopted = true;
      const newId = 'skill-' + Math.floor(10 + Math.random() * 89);
      state.skills.unshift({
        id: newId,
        name: c.title,
        version: 'v1.0',
        localVersion: '未同步',
        scope: c.scope,
        active: true,
        synced: false,
        impact: 'A/B 对照已通过 · 待客户端拉取生效',
        summary: `依据纠正自动生效：${c.fromQuote}`,
        localDiff: {
          del: '- 本机尚未安装此经验',
          add: `+ 新增至 ~/.tracemason/skills/${newId}.md 并软链至已勾选开发工具`,
        },
      });
      toast('已正式发布至 Skill 资产库！客户端「技能库」可比对并拉取');
      emit();
    },
    syncSkillToLocal(skillId) {
      const s = state.skills.find((x) => x.id === skillId);
      if (!s) return;
      s.synced = true;
      s.localVersion = s.version;
      s.localDiff = null;
      if (!state.tools.codex.enabledSkills.includes(s.id)) state.tools.codex.enabledSkills.push(s.id);
      if (!state.projects[0].rules.includes(s.id)) state.projects[0].rules.push(s.id);
      state.modal = null;
      toast(`已将「${s.name}」同步至 ~/.tracemason/skills 并应用到开发工具`);
      emit();
    },
    toggleSkill(skillId) {
      const s = state.skills.find((x) => x.id === skillId);
      if (!s) return;
      s.active = !s.active;
      toast(s.active ? `已重新启用「${s.name}」` : `已安全停用「${s.name}」，可随时恢复`);
      emit();
    },
    toggleToolSkill(toolId, skillId) {
      const t = state.tools[toolId];
      const i = t.enabledSkills.indexOf(skillId);
      if (i >= 0) t.enabledSkills.splice(i, 1);
      else t.enabledSkills.push(skillId);
      toast(`已更新 ${t.name} 的经验启用状态`);
      emit();
    },
    toggleProjectInject(projId) {
      const p = state.projects.find((x) => x.id === projId);
      if (!p) return;
      p.autoInject = !p.autoInject;
      toast(`${p.name} 项目级经验自动注入已${p.autoInject ? '开启' : '暂停'}`);
      emit();
    },

    // Device Pairing & Key Rotation (R10)
    issuePairingCode() {
      const code = Math.floor(100 + Math.random() * 900) + '-' + Math.floor(100 + Math.random() * 900);
      state.device.pairingCodes.unshift({
        code,
        account: 'OpenAI / Codex 主线路',
        createdAt: nowHM(),
        expires: '60 分钟后失效',
        used: false,
      });
      state.device.history.unshift(`${nowHM()} · 服务端签发新配对码 ${code}（有效期 1 小时）`);
      toast(`已生成一次性配对码 ${code}（1 小时有效）`);
      emit();
    },
    pairWithCode(codeInput) {
      const clean = (codeInput || '').trim();
      const rec = state.device.pairingCodes.find((c) => c.code === clean && !c.used);
      if (!rec) {
        toast('配对码无效或已使用，请核对服务端签发的 6 位配对码');
        return;
      }
      rec.used = true;
      state.device.paired = true;
      state.device.devices.unshift({
        id: 'dev-' + Math.floor(10 + Math.random() * 80),
        name: 'MacBook Air（新配对）',
        gen: '第 1 代密钥',
        session: '剩余 30 天',
        status: '在线 · 已加密',
        tools: 2,
      });
      state.device.history.unshift(`${nowHM()} · 使用配对码 ${clean} 完成新设备加密绑定`);
      toast('设备配对成功！已建立 30 天安全会话');
      emit();
    },
    startKeyRotation() {
      if (state.device.pendingGen) return;
      const next = state.device.currentGen + 1;
      state.device.pendingGen = next;
      state.device.history.unshift(`${nowHM()} · 已续领第 ${next} 代网关密钥，等待真实 CLI 验证通过后退役旧代`);
      toast(`已续领第 ${next} 代密钥，请点击「验证并完成切换」`);
      emit();
    },
    finishKeyRotation() {
      if (!state.device.pendingGen) return;
      const oldG = state.device.currentGen;
      const newG = state.device.pendingGen;
      state.device.currentGen = newG;
      state.device.pendingGen = null;
      state.device.keyRemainingDays = 7;
      state.device.devices[0].gen = `第 ${newG} 代密钥`;
      state.device.history.unshift(`${nowHM()} · 真实 CLI 验证与审计确认通过，已正式启用第 ${newG} 代并退役第 ${oldG} 代`);
      toast(`密钥轮换完成：第 ${newG} 代已生效，第 ${oldG} 代已退役`);
      emit();
    },

    // Ops & Debug
    createBackup() {
      const id = new Date().toISOString().slice(0, 10) + ' ' + nowHM();
      state.ops.backups.unshift({
        id,
        size: '27.8 MB',
        sha: Math.random().toString(16).slice(2, 10) + '...' + Math.random().toString(16).slice(2, 8),
        verified: true,
        rehearsed: false,
      });
      toast('已创建一致性在线备份并完成摘要校验');
      emit();
    },
    rehearseBackup(id) {
      const b = state.ops.backups.find((x) => x.id === id);
      if (!b) return;
      b.rehearsed = true;
      toast(`备份 ${id} 已在隔离目录完成恢复演练`);
      emit();
    },
    toggleDebug() {
      state.debugEnabled = !state.debugEnabled;
      toast(state.debugEnabled ? '已启用本机只读诊断快照' : '已关闭并立即撤除诊断套接字');
      emit();
    },
  };

  global.TM = {
    getState: () => state,
    actions,
    subscribe(fn) {
      listeners.add(fn);
    },
  };
})(window);
