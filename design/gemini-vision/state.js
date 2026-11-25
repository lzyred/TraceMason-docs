/* TraceMason Ultimate Prototype — Reactive Unified C/S Store & Actions */
(function (global) {
  function nowHM() { return new Date().toTimeString().slice(0, 5); }
  function nowHMS() { return new Date().toTimeString().slice(0, 8); }

  let state = global.TMMockData();
  const listeners = new Set();
  const toasts = [];

  function emit() { listeners.forEach((fn) => fn(state)); }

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

  function logDebug(tool, op, res) {
    state.debugEvents.unshift(`${nowHMS()}  ${tool.padEnd(9)} ${op} · ${res}`);
    if (state.debugEvents.length > 30) state.debugEvents.pop();
  }

  const actions = {
    reset() {
      state = global.TMMockData();
      toast('已重置全部仿真数据');
      emit();
    },
    setSurface(s) { state.surface = s; emit(); },
    setClientPage(p) { state.clientPage = p; emit(); },
    setServiceRoute(group, sub) {
      state.serviceGroup = group;
      state.serviceSub = sub;
      emit();
    },
    openModal(m) { state.modal = m; emit(); },
    closeModal() { state.modal = null; emit(); },

    // Client Tools & Providers
    installCli(toolId) {
      const t = state.tools[toolId];
      t.cliInstalled = true;
      t.apiConfigured = true;
      t.cliVersion = toolId === 'opencode' ? 'opencode 0.14.2' : t.cliVersion;
      t.status = 'ready';
      t.checkedAt = '刚刚安装并完成隔离验证 · 260 ms';
      logDebug(toolId, 'cli_install', '安装完成并通过检测');
      toast(`${t.name} 已完成安装并就绪`);
      emit();
    },
    applySwitch(toolId, providerId) {
      const t = state.tools[toolId];
      t.backupProviderId = t.activeProviderId;
      t.activeProviderId = providerId;
      t.status = 'unchecked';
      t.checkedAt = '线路已切换 · 建议执行 CLI 验证';
      state.modal = null;
      logDebug(toolId, 'config_write', `已切换至 ${providerId}`);
      toast(`已为 ${t.name} 原位写入新线路，并保存原有恢复点`);
      emit();
    },
    rollbackTool(toolId) {
      const t = state.tools[toolId];
      if (!t.backupProviderId) return;
      t.activeProviderId = t.backupProviderId;
      t.backupProviderId = null;
      t.status = 'ready';
      t.checkedAt = '已切回原有恢复点';
      logDebug(toolId, 'config_rollback', '已恢复原配置');
      toast(`已为 ${t.name} 恢复原有配置`);
      emit();
    },
    verifyTool(toolId) {
      const t = state.tools[toolId];
      const ms = Math.floor(210 + Math.random() * 170);
      t.status = 'ready';
      t.checkedAt = `刚刚在隔离目录验证通过 · ${ms} ms`;
      logDebug(toolId, 'cli_readiness', `隔离目录随机回复核对通过 (${ms}ms)`);
      toast(`${t.name} 隔离冒烟验证通过（${ms} ms）`);
      emit();
    },
    testProvider(provId) {
      const p = state.providers.find((x) => x.id === provId);
      if (!p) return;
      const ms = Math.floor(195 + Math.random() * 185);
      p.latencyMs = ms;
      p.lastTest = `HTTP 200 · ${ms} ms · 模型 ${p.model} 返回预期正文`;
      logDebug('gateway', 'provider_test', `${p.name} HTTP 200 (${ms}ms)`);
      toast(`${p.name} 连通测速通过：HTTP 200（${ms} ms）`);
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
        latencyMs: 295,
        successRate: '100%',
        requestsToday: 0,
        lastTest: '新接入 · 待测速',
      });
      state.modal = null;
      toast(`已新增线路「${name || '自定义线路'}」并同步至双端`);
      emit();
    },
    toggleToolMcp(toolId, mcpId) {
      const t = state.tools[toolId];
      const i = t.enabledMcp.indexOf(mcpId);
      if (i >= 0) t.enabledMcp.splice(i, 1);
      else t.enabledMcp.push(mcpId);
      toast(`已更新 ${t.name} 的 MCP 服务配置`);
      emit();
    },

    // Sessions: Backup, Resume, Correct
    backupSession(id) {
      const s = state.sessions.find((x) => x.id === id);
      if (!s) return;
      s.cloud = true;
      toast(`会话「${s.title}」已加密备份至私有服务`);
      emit();
    },
    resumeSession(id, dir) {
      const s = state.sessions.find((x) => x.id === id);
      if (!s) return;
      s.local = true;
      state.modal = null;
      logDebug(s.tool.toLowerCase(), 'session_resume', `目录 ${dir}`);
      toast(`已在目录 ${dir} 恢复并拉起终端继续「${s.title}」`);
      emit();
    },
    submitCorrection(sessionId, text) {
      const s = state.sessions.find((x) => x.id === sessionId);
      if (!s) return;
      const quote = (text || '').trim() || '只改了代码还没跑测试验证，不要直接宣称任务完成。';
      s.corrected = true;
      const fbId = 'FB-' + Math.floor(210 + Math.random() * 780);
      state.feedbacks.unshift({
        id: fbId,
        sessionTitle: s.title,
        tool: s.tool,
        type: '人工纠偏',
        quote,
        status: 'new',
        time: nowHM(),
      });
      state.modal = null;
      toast(`已记录纠正（${fbId}），服务端「质量评估 → 反馈与返工」已实时同步`);
      emit();
    },

    // Skills: Install, Sync, Toggle, Save Tool Enablement
    installRemoteSkill(id) {
      const s = state.skills.find((x) => x.id === id);
      if (!s) return;
      s.local = true;
      s.synced = true;
      s.localVersion = s.version;
      s.localDiff = null;
      state.skillTab = 'installed';
      toast(`已安装「${s.name}」至 ~/.tracemason/skills`);
      emit();
    },
    syncSkill(id) {
      const s = state.skills.find((x) => x.id === id);
      if (!s) return;
      s.local = true;
      s.synced = true;
      s.localVersion = s.version;
      s.localDiff = null;
      state.modal = null;
      toast(`已更新本机「${s.name}」至 ${s.version}`);
      emit();
    },
    toggleSkill(id) {
      const s = state.skills.find((x) => x.id === id);
      if (!s) return;
      s.active = !s.active;
      toast(s.active ? `已重新启用「${s.name}」` : `已停用「${s.name}」，可随时恢复`);
      emit();
    },
    toggleToolSkill(toolId, skillId) {
      const t = state.tools[toolId];
      const i = t.enabledSkills.indexOf(skillId);
      if (i >= 0) t.enabledSkills.splice(i, 1);
      else t.enabledSkills.push(skillId);
      toast(`已更新 ${t.name} 的经验应用状态`);
      emit();
    },
    toggleProjectInject(projId) {
      const p = state.projects.find((x) => x.id === projId);
      if (!p) return;
      p.autoInject = !p.autoInject;
      toast(`${p.name} 项目级经验自动注入已${p.autoInject ? '开启' : '暂停'}`);
      emit();
    },

    // Privacy Gate & Dry-Run
    runPrivacyCheck(toolId) {
      const t = state.tools[toolId || 'codex'];
      const id = 'PR-' + Math.floor(1050 + Math.random() * 890);
      state.privacyEvents.unshift({
        id,
        time: nowHMS(),
        tool: t.name,
        device: state.device.deviceName,
        status: 'pending',
        riskType: '客户端隐私自检',
        rule: 'secret.password_literal + identity.email',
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
      logDebug(t.id, 'privacy_probe', `请求 ${id} 已被拦截`);
      toast(`隐私自检 ${id} 已被网关拦截，可在服务端「安全与隐私防护」处置`);
      emit();
    },
    resolvePrivacy(id, decision) {
      const ev = state.privacyEvents.find((x) => x.id === id);
      if (!ev) return;
      ev.status = decision;
      toast(decision === 'released' ? '已按脱敏版本安全放行，原文未外发' : '已确认阻断本次外发');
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
      toast('本机策略试检完成（未调用任何上游模型）');
      emit();
    },

    // Evolution & Employees
    promoteFeedback(fbId) {
      const fb = state.feedbacks.find((x) => x.id === fbId);
      if (!fb || fb.status === 'promoted') return;
      fb.status = 'promoted';
      state.candidates.unshift({
        id: 'cand-' + Math.floor(10 + Math.random() * 89),
        title: `纠偏提炼：${fb.quote.slice(0, 22)}${fb.quote.length > 22 ? '…' : ''}`,
        sourceId: fb.id,
        fromQuote: `“${fb.quote}”`,
        scope: `${fb.tool} · 相关开发任务`,
        mustInclude: ['满足纠正约束', '显式说明边界'],
        mustNotInclude: ['重复原错误模式'],
        casesTotal: 3,
        baselinePass: 0,
        treatmentPass: 3,
        beforeExample: '沿用默认习惯直接输出，未遵守用户本次强调的边界约束。',
        afterExample: '严格遵守新规约执行，并在输出中明确核对每项边界条件（3/3 案例通过）。',
        costDelta: '+105 tokens (+5.2%)',
        verified: false,
        adopted: false,
      });
      toast('已提炼为候选经验，可前往「验证实验」运行 A/B 对照');
      emit();
    },
    verifyCandidate(id) {
      const c = state.candidates.find((x) => x.id === id);
      if (!c) return;
      c.verified = true;
      toast(`A/B 对照实验完成：基线 ${c.baselinePass}/${c.casesTotal} → 候选 ${c.treatmentPass}/${c.casesTotal}`);
      emit();
    },
    adoptCandidate(id) {
      const c = state.candidates.find((x) => x.id === id);
      if (!c || c.adopted) return;
      c.adopted = true;
      state.skills.unshift({
        id: 'skill-' + Math.floor(10 + Math.random() * 89),
        name: c.title,
        version: 'v1.0',
        localVersion: '未安装',
        local: false,
        cloud: true,
        scope: c.scope,
        active: true,
        synced: false,
        files: ['SKILL.md'],
        impact: `A/B 对照 ${c.treatmentPass}/${c.casesTotal} 通过 · 已推送至客户端技能库`,
        summary: `依据纠正生效：${c.fromQuote}`,
        localDiff: { del: '- 本机尚未安装', add: '+ 安装 v1.0 至 ~/.tracemason/skills' },
      });
      toast('已正式发布至 Skill 库！客户端「技能库 → 服务器」可一键安装');
      emit();
    },
    reviewAnalysis(id, verdict) {
      const a = state.employeeAnalyses.find((x) => x.id === id);
      if (!a) return;
      a.verdict = verdict;
      toast(`分析记录 ${id} 已标记为「${verdict}」`);
      emit();
    },

    // Device & Ops
    issuePairingCode() {
      const code = Math.floor(100 + Math.random() * 900) + '-' + Math.floor(100 + Math.random() * 900);
      state.device.pairingCodes.unshift({ code, account: 'OpenAI / Codex 主线路', createdAt: nowHM(), expires: '60 分钟后失效', used: false });
      state.device.history.unshift(`${nowHM()} · 服务端签发新配对码 ${code}`);
      toast(`已签发一次性配对码 ${code}`);
      emit();
    },
    pairWithCode(codeInput) {
      const clean = (codeInput || '').trim();
      const rec = state.device.pairingCodes.find((c) => c.code === clean && !c.used);
      if (!rec) { toast('配对码无效或已使用'); return; }
      rec.used = true;
      state.device.devices.unshift({ id: 'dev-' + Math.floor(10 + Math.random() * 80), name: '新配对 Mac 设备', os: 'macOS 15.3 · arm64', gen: '第 1 代密钥', session: '剩余 30 天', status: '在线 · 已加密', tools: 1, lastActive: '刚刚' });
      state.device.history.unshift(`${nowHM()} · 使用配对码 ${clean} 完成新设备绑定`);
      toast('设备配对成功！已建立 30 天安全会话');
      emit();
    },
    startKeyRotation() {
      if (state.device.pendingGen) return;
      const next = state.device.currentGen + 1;
      state.device.pendingGen = next;
      state.device.history.unshift(`${nowHM()} · 已续领第 ${next} 代网关密钥，等待真实 CLI 验收`);
      toast(`已续领第 ${next} 代密钥，请点击「验证 CLI 并退役旧代」`);
      emit();
    },
    finishKeyRotation() {
      if (!state.device.pendingGen) return;
      const oldG = state.device.currentGen, newG = state.device.pendingGen;
      state.device.currentGen = newG;
      state.device.pendingGen = null;
      state.device.keyRemainingDays = 7;
      state.device.devices[0].gen = `第 ${newG} 代密钥`;
      state.device.history.unshift(`${nowHM()} · CLI 验证与审计确认通过，正式启用第 ${newG} 代并退役第 ${oldG} 代`);
      toast(`第 ${newG} 代密钥已正式生效，第 ${oldG} 代已安全退役`);
      emit();
    },
    createBackup() {
      const id = new Date().toISOString().slice(0, 10) + ' ' + nowHM();
      state.ops.backups.unshift({ id, size: '27.8 MB', sha: Math.random().toString(16).slice(2, 10) + '...' + Math.random().toString(16).slice(2, 8), verified: true, rehearsed: false });
      toast('已完成在线一致性备份并校验摘要');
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
      toast(state.debugEnabled ? '已启用本机只读调试套接字' : '已关闭并立即撤除诊断套接字');
      emit();
    },
  };

  global.TM = { getState: () => state, actions, subscribe(fn) { listeners.add(fn); } };
})(window);
