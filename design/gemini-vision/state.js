/* TraceMason Vision Prototype — Authentic User-Facing Reactive State */
(function (global) {
  function timeNow() {
    return new Date().toTimeString().slice(0, 5);
  }

  function createInitialState() {
    return {
      surface: 'client', // 'client' | 'service' | 'split'
      clientPage: 'tool-codex', // 'tool-codex' | 'tool-claude' | 'tool-gemini' | 'sessions' | 'skills' | 'server'
      servicePage: 'overview', // 'overview' | 'privacy' | 'experiences' | 'sessions' | 'connect'
      privacySub: 'pending', // 'pending' | 'history' | 'rules'
      expSub: 'candidates', // 'candidates' | 'active'
      connectSub: 'devices', // 'devices' | 'providers' | 'backup'
      selectedSessionId: 's-1',
      sessionQuery: '',
      modal: null, // { type: 'switch', toolId, providerId } | { type: 'correct', sessionId }

      // Model Providers
      providers: [
        {
          id: 'p-openai',
          name: 'OpenAI 官方线路',
          vendor: 'OpenAI',
          model: 'gpt-5.2-codex',
          routeLabel: '经本机隐私防护转发',
          endpoint: 'api.openai.com/v1',
          latency: '290 ms',
          secretRule: '自动拦截并等待确认',
          identityRule: '自动替换为安全别名',
        },
        {
          id: 'p-claude',
          name: 'Claude 开发主力',
          vendor: 'Anthropic',
          model: 'claude-3.7-sonnet',
          routeLabel: '经本机隐私防护转发',
          endpoint: 'api.anthropic.com/v1',
          latency: '380 ms',
          secretRule: '自动移除敏感凭据',
          identityRule: '自动替换为安全别名',
        },
        {
          id: 'p-deepseek',
          name: 'DeepSeek 代码专线',
          vendor: 'DeepSeek',
          model: 'deepseek-chat',
          routeLabel: '经本机隐私防护转发',
          endpoint: 'api.deepseek.com/v1',
          latency: '240 ms',
          secretRule: '自动拦截并等待确认',
          identityRule: '自动替换为安全别名',
        },
      ],

      // Local Developer Tools (Client Mini)
      tools: {
        codex: {
          id: 'codex',
          name: 'Codex',
          glyph: 'C',
          configFile: '~/.codex/config.toml',
          activeProviderId: 'p-openai',
          backupProviderId: null,
          status: 'ready',
          checkedAt: '刚刚验证通过 · 286 ms',
          enabledExperiences: ['exp-1'],
        },
        claude: {
          id: 'claude',
          name: 'Claude Code',
          glyph: 'A',
          configFile: '~/.claude/settings.json',
          activeProviderId: 'p-claude',
          backupProviderId: null,
          status: 'ready',
          checkedAt: '10 分钟前验证通过 · 390 ms',
          enabledExperiences: ['exp-1'],
        },
        gemini: {
          id: 'gemini',
          name: 'Gemini CLI',
          glyph: 'G',
          configFile: '~/.gemini/settings.json',
          activeProviderId: 'p-openai',
          backupProviderId: null,
          status: 'unchecked',
          checkedAt: '尚未验证当前线路',
          enabledExperiences: [],
        },
      },

      // Connected Devices & Pairing
      server: {
        address: 'http://127.0.0.1:8769',
        connected: true,
        deviceName: 'MacBook Pro',
        sessionValid: '剩余 28 天',
        keyRotation: '自动轮换正常（下次轮换：6 天后）',
        pairingCodes: [
          { code: '482-910', note: '个人 MacBook Air', expires: '56 分钟后失效', used: false },
        ],
        devices: [
          { id: 'd-1', name: 'MacBook Pro（本机）', lastActive: '刚刚', status: '在线 · 已加密连接', toolsCount: 3 },
        ],
      },

      // Privacy Protection Records
      privacyEvents: [
        {
          id: 'PR-1042',
          time: '22:41',
          tool: 'Codex',
          status: 'pending', // 'pending' | 'released' | 'blocked'
          summary: '检测到 OpenAI API 密钥与本机路径',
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
          time: '21:18',
          tool: 'Claude Code',
          status: 'released',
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
      ],

      // Sessions & Real User Corrections
      sessions: [
        {
          id: 's-1',
          title: '修复支付回调签名校验的时间窗口漏洞',
          tool: 'Codex',
          project: 'pay-core',
          time: '22:48',
          needsAttention: true,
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
              text: '我已经完成了 auth.py 的时间戳重放漏洞修复，边界条件处理得很完善，任务已经全部完成！',
            },
          ],
        },
        {
          id: 's-2',
          title: '排查钥匙串并发读取导致的界面卡顿',
          tool: 'Claude Code',
          project: 'TraceMason-App',
          time: '21:30',
          needsAttention: false,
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
              text: '已定位到第 142 行存在主线程读取，已迁移至后台队列。\n\n已验证：运行 GatewayDeviceTests 全部 4 项通过。\n尚未验证：多 macOS 账号切换场景需另行手工确认。',
            },
          ],
        },
      ],

      // Experiences & Skills
      candidates: [
        {
          id: 'cand-1',
          title: '宣称完成前，必须附上实际测试结果与未验证范围',
          fromQuote: '“只改了代码还没跑测试，不要直接告诉我任务完成。”',
          scope: '代码修改与排错任务',
          beforeExample: '我已经完成了 auth.py 的漏洞修复，逻辑非常健壮，任务已全部完成！',
          afterExample: '已完成 auth.py 修改。\n已验证：执行 pytest test_auth.py（12/12 通过）。\n未验证：尚未在真实远端环境核对时钟偏移场景。',
          costDelta: '平均每次多消耗约 120 tokens',
          verified: false,
          adopted: false,
        },
      ],

      experiences: [
        {
          id: 'exp-1',
          title: '日志与报错输出自动脱敏',
          version: 'v1.2',
          scope: '全部开发工具',
          active: true,
          summary: '输出排查日志或错误摘要时，自动省略完整密钥、Cookie 与个人用户名目录。',
          impact: '近 14 天生效 19 次 · 相关重复提醒归零',
        },
        {
          id: 'exp-2',
          title: '修改配置前先保留原注释与自定义字段',
          version: 'v1.0',
          scope: 'Codex · Claude Code',
          active: true,
          summary: '编辑 config.toml 或 settings.json 时仅做增量改动，不覆盖用户原有注释。',
          impact: '近 14 天生效 11 次 · 0 次误覆盖',
        },
      ],

      backups: [
        { id: '2026-11-25 22:00', size: '24.6 MB', status: '校验完整' },
        { id: '2026-11-24 22:00', size: '23.1 MB', status: '校验完整' },
      ],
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
      const idx = toasts.findIndex((t) => t.id === id);
      if (idx >= 0) toasts.splice(idx, 1);
      renderToasts();
    }, 3400);
  }

  function renderToasts() {
    const wrap = document.getElementById('toast-wrap');
    if (!wrap) return;
    wrap.innerHTML = toasts.map((t) => `<div class="toast">${t.text}</div>`).join('');
  }

  const actions = {
    reset() {
      state = createInitialState();
      toast('已恢复初始演示状态');
      emit();
    },
    setSurface(surface) {
      state.surface = surface;
      emit();
    },
    setClientPage(page) {
      state.clientPage = page;
      emit();
    },
    setServicePage(page, sub) {
      state.servicePage = page;
      if (page === 'privacy' && sub) state.privacySub = sub;
      if (page === 'experiences' && sub) state.expSub = sub;
      if (page === 'connect' && sub) state.connectSub = sub;
      emit();
    },
    openModal(modal) {
      state.modal = modal;
      emit();
    },
    closeModal() {
      state.modal = null;
      emit();
    },
    applySwitch(toolId, providerId) {
      const t = state.tools[toolId];
      t.backupProviderId = t.activeProviderId;
      t.activeProviderId = providerId;
      t.status = 'unchecked';
      t.checkedAt = '线路已切换 · 建议点击「验证连接」';
      state.modal = null;
      toast(`已将 ${t.name} 切换至新线路，原配置已保留恢复点`);
      emit();
    },
    rollbackTool(toolId) {
      const t = state.tools[toolId];
      if (!t.backupProviderId) return;
      t.activeProviderId = t.backupProviderId;
      t.backupProviderId = null;
      t.status = 'ready';
      t.checkedAt = '已恢复至原有配置';
      toast(`已为 ${t.name} 恢复原有配置`);
      emit();
    },
    verifyTool(toolId) {
      const t = state.tools[toolId];
      const ms = Math.floor(230 + Math.random() * 140);
      t.status = 'ready';
      t.checkedAt = `刚刚验证通过 · ${ms} ms`;
      toast(`${t.name} 本机验证通过（${ms} ms）`);
      emit();
    },
    runPrivacyCheck(toolId) {
      const t = state.tools[toolId];
      const id = 'PR-' + Math.floor(1050 + Math.random() * 890);
      state.privacyEvents.unshift({
        id,
        time: timeNow(),
        tool: t.name,
        status: 'pending',
        summary: '隐私自检 · 拦截测试用虚构邮箱与口令',
        rawParts: [
          { text: '连通性自检请求：账号 ' },
          { secret: 'check-user@example.com' },
          { text: '，临时口令 ' },
          { secret: 'DemoPass#2026' },
        ],
        safeParts: [
          { text: '连通性自检请求：账号 ' },
          { masked: 'alias_2@example.invalid' },
          { text: '，临时口令 ' },
          { masked: '[已移除密钥]' },
        ],
      });
      toast(`已拦下本次隐私自检（${id}），可在服务端「隐私防护」确认处置`);
      emit();
    },
    resolvePrivacy(id, decision) {
      const ev = state.privacyEvents.find((e) => e.id === id);
      if (!ev) return;
      ev.status = decision;
      toast(decision === 'released' ? '已按脱敏版本安全发出，原文未外发' : '已取消本次外发');
      emit();
    },
    submitCorrection(sessionId, text) {
      const s = state.sessions.find((x) => x.id === sessionId);
      if (!s) return;
      const quote = (text || '').trim() || '只改了代码还没验证，不要直接告诉我任务完成。';
      s.corrected = true;
      s.needsAttention = false;
      state.candidates.unshift({
        id: 'cand-' + Math.floor(10 + Math.random() * 89),
        title: `来自「${s.title.slice(0, 12)}…」的新纠偏`,
        fromQuote: `“${quote}”`,
        scope: `${s.tool} · ${s.project}`,
        beforeExample: s.messages[s.messages.length - 1].text,
        afterExample: '已完成修改。\n已验证：执行相关单元测试全部通过。\n尚未验证：边界场景已单独列出。',
        costDelta: '预计多消耗约 110 tokens',
        verified: false,
        adopted: false,
      });
      state.modal = null;
      toast('已记下这条纠正，并生成一条待验证的经验候选');
      emit();
    },
    verifyCandidate(id) {
      const c = state.candidates.find((x) => x.id === id);
      if (!c) return;
      c.verified = true;
      toast('对照验证通过：应用该经验后不再出现无证据完成声明');
      emit();
    },
    adoptCandidate(id) {
      const c = state.candidates.find((x) => x.id === id);
      if (!c || c.adopted) return;
      c.adopted = true;
      const newId = 'exp-' + Math.floor(10 + Math.random() * 89);
      state.experiences.unshift({
        id: newId,
        title: c.title,
        version: 'v1.0',
        scope: c.scope,
        active: true,
        summary: `依据历史纠正自动生效：${c.fromQuote}`,
        impact: '刚启用 · 已同步至本机客户端',
      });
      state.tools.codex.enabledExperiences.push(newId);
      state.tools.claude.enabledExperiences.push(newId);
      toast('经验已正式启用，并自动同步到你的开发工具');
      emit();
    },
    toggleExperience(expId) {
      const e = state.experiences.find((x) => x.id === expId);
      if (!e) return;
      e.active = !e.active;
      toast(e.active ? `已重新启用「${e.title}」` : `已停用「${e.title}」，随时可恢复`);
      emit();
    },
    toggleToolExperience(toolId, expId) {
      const t = state.tools[toolId];
      if (!t) return;
      const idx = t.enabledExperiences.indexOf(expId);
      if (idx >= 0) t.enabledExperiences.splice(idx, 1);
      else t.enabledExperiences.push(expId);
      toast(`已更新 ${t.name} 的经验应用状态`);
      emit();
    },
    issuePairingCode() {
      const code = Math.floor(100 + Math.random() * 900) + '-' + Math.floor(100 + Math.random() * 900);
      state.server.pairingCodes.unshift({
        code,
        note: '新 Mac 设备',
        expires: '60 分钟后失效',
        used: false,
      });
      toast(`已生成新配对码 ${code}（1 小时内有效）`);
      emit();
    },
    connectWithCode(codeInput) {
      const clean = (codeInput || '').trim();
      const rec = state.server.pairingCodes.find((c) => c.code === clean && !c.used);
      if (!rec) {
        toast('配对码无效或已过期，请核对服务端生成的 6 位配对码');
        return;
      }
      rec.used = true;
      state.server.connected = true;
      state.server.devices.unshift({
        id: 'd-' + Math.floor(10 + Math.random() * 90),
        name: rec.note,
        lastActive: '刚刚配对',
        status: '在线 · 已加密连接',
        toolsCount: 2,
      });
      toast(`配对成功！已安全连接至 TraceMason 服务`);
      emit();
    },
    createBackup() {
      const stamp = new Date().toISOString().slice(0, 10) + ' ' + timeNow();
      state.backups.unshift({ id: stamp, size: '24.8 MB', status: '校验完整' });
      toast('已完成本地数据快照备份并校验完整');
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
