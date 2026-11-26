/* TraceMason Ultimate Prototype — Reactive C/S Store & Granular Actions */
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
    const el = document.getElementById('toast-wrap');
    if (el) el.innerHTML = toasts.map((t) => `<div class="toast">${t.text}</div>`).join('');
    setTimeout(() => {
      const i = toasts.findIndex((t) => t.id === id);
      if (i >= 0) toasts.splice(i, 1);
      const e2 = document.getElementById('toast-wrap');
      if (e2) e2.innerHTML = toasts.map((t) => `<div class="toast">${t.text}</div>`).join('');
    }, 3200);
  }
  function logDebug(tool, op, res) {
    state.debugEvents.unshift(`${nowHMS()}  ${tool.padEnd(9)} ${op} · ${res}`);
    if (state.debugEvents.length > 30) state.debugEvents.pop();
  }

  const actions = {
    reset() {
      const dark = state.dark;
      state = global.TMMockData();
      state.dark = dark;
      toast('已恢复初始仿真状态');
      emit();
    },
    toggleDark() {
      state.dark = !state.dark;
      document.documentElement.classList.toggle('dark', state.dark);
      emit();
    },
    setSurface(s) { state.surface = s; emit(); },
    setClientPage(p) { state.clientPage = p; emit(); },
    setServiceRoute(group, sub) { state.serviceGroup = group; state.serviceSub = sub; emit(); },
    openDrawer(d) { state.drawer = d; emit(); },
    closeDrawer() { state.drawer = null; emit(); },

    installCli(toolId) {
      const t = state.tools[toolId];
      t.cliInstalled = true;
      t.binaryPath = `/opt/homebrew/bin/${toolId}`;
      t.cliVersion = toolId === 'opencode' ? 'opencode 0.14.2' : t.cliVersion;
      t.status = 'ready';
      t.checkedAt = '刚刚安装并完成隔离验证 · 260 ms';
      logDebug(toolId, 'cli_install', '安装完成并通过验证');
      toast(`${t.name} 安装完成并通过隔离检测`);
      emit();
    },
    applySwitch(toolId, providerId) {
      const t = state.tools[toolId];
      t.restorePoints.unshift({
        id: 'rp-' + Date.now(),
        time: new Date().toISOString().slice(0, 10) + ' ' + nowHM(),
        label: `切换至 ${state.providers.find((p) => p.id === providerId)?.name || '新线路'} 前`,
        providerId: t.activeProviderId,
        summary: '自动保存的原子写入前恢复点',
      });
      t.activeProviderId = providerId;
      t.status = 'unchecked';
      t.checkedAt = '配置已热写入 · 建议执行 CLI 验证';
      state.drawer = null;
      logDebug(toolId, 'config_write', `已切换至 ${providerId}`);
      toast(`已为 ${t.name} 原位写入新线路并留存恢复点`);
      emit();
    },
    restoreFromPoint(toolId, rpId) {
      const t = state.tools[toolId];
      const rp = t.restorePoints.find((r) => r.id === rpId);
      if (!rp) return;
      t.activeProviderId = rp.providerId;
      t.status = 'ready';
      t.checkedAt = `已回滚至 ${rp.time} 快照`;
      state.drawer = null;
      logDebug(toolId, 'config_rollback', `回滚至 ${rp.id}`);
      toast(`已将 ${t.name} 恢复至 ${rp.time} 快照`);
      emit();
    },
    verifyTool(toolId) {
      const t = state.tools[toolId];
      const ms = Math.floor(210 + Math.random() * 170);
      t.status = 'ready';
      t.checkedAt = `刚刚在隔离目录验证通过 · ${ms} ms`;
      logDebug(toolId, 'cli_readiness', `隔离目录随机回复通过 (${ms}ms)`);
      toast(`${t.name} 隔离冒烟验证通过（${ms} ms）`);
      emit();
    },
    saveProvider(draft) {
      const existing = draft.id ? state.providers.find((p) => p.id === draft.id) : null;
      if (existing) {
        Object.assign(existing, {
          name: draft.name || existing.name,
          vendor: draft.vendor || existing.vendor,
          model: draft.model || existing.model,
          endpoint: draft.endpoint || existing.endpoint,
          secretPolicy: draft.secretPolicy || existing.secretPolicy,
          identityPolicy: draft.identityPolicy || existing.identityPolicy,
        });
        toast(`已保存线路「${existing.name}」配置`);
      } else {
        const id = 'p-' + Math.random().toString(36).slice(2, 6);
        state.providers.push({
          id,
          name: draft.name || '自定义线路',
          vendor: draft.vendor || 'OpenAI',
          protocol: draft.vendor === 'Anthropic' ? 'Messages JSON' : 'Responses JSON',
          model: draft.model || 'gpt-5.2-codex',
          models: [draft.model || 'gpt-5.2-codex'],
          endpoint: draft.endpoint || 'https://api.openai.com/v1',
          proxyUrl: `http://127.0.0.1:8768/proxy/${id}/`,
          envKey: draft.envKey || 'CUSTOM_API_KEY',
          secretPolicy: draft.secretPolicy || 'block',
          identityPolicy: draft.identityPolicy || 'alias',
          maxBodyMiB: 8,
          latencyMs: 280,
          ttfbMs: 135,
          successRate: '100%',
          requestsToday: 0,
          tokensToday: '0',
          lastTest: '新接入 · 待测速',
        });
        toast(`已新增线路「${draft.name || '自定义线路'}」`);
      }
      state.drawer = null;
      emit();
    },
    runModelPromptTest(provId, model, prompt) {
      const p = state.providers.find((x) => x.id === provId);
      if (!p) return;
      const ms = Math.floor(210 + Math.random() * 190);
      const ttfb = Math.floor(ms * 0.48);
      p.latencyMs = ms;
      p.ttfbMs = ttfb;
      p.lastTest = `HTTP 200 · ${ms} ms · 首文本 ${ttfb} ms`;
      state.drawer = {
        type: 'model-test',
        providerId: provId,
        model: model || p.model,
        prompt: prompt || '请回复 OK 并说明当前模型名称。',
        result: {
          http: 200,
          ttfb,
          total: ms,
          tokens: 'in 24 / out 18',
          reply: `OK — 当前通过 TraceMason 隐私网关（${p.proxyUrl}）路由至 ${model || p.model}，请求已安全转发并完成响应。`,
        },
      };
      logDebug('gateway', 'model_test', `${model || p.model} HTTP 200 (${ms}ms)`);
      emit();
    },

    toggleToolSkill(toolId, skillId) {
      const t = state.tools[toolId];
      const i = t.enabledSkills.indexOf(skillId);
      if (i >= 0) t.enabledSkills.splice(i, 1);
      else t.enabledSkills.push(skillId);
      emit();
    },
    toggleToolMcp(toolId, mcpId) {
      const t = state.tools[toolId];
      const i = t.enabledMcp.indexOf(mcpId);
      if (i >= 0) t.enabledMcp.splice(i, 1);
      else t.enabledMcp.push(mcpId);
      toast(`已更新 ${t.name} 的 MCP 挂载配置`);
      emit();
    },
    toggleProjectInject(projId) {
      const p = state.projects.find((x) => x.id === projId);
      if (!p) return;
      p.autoInject = !p.autoInject;
      toast(`${p.name} 项目级经验注入已${p.autoInject ? '开启' : '暂停'}`);
      emit();
    },

    // Sessions
    backupSession(id) {
      const s = state.sessions.find((x) => x.id === id);
      if (!s) return;
      s.cloud = true;
      toast(`会话已加密备份至私有服务`);
      emit();
    },
    resumeSession(id, dir) {
      const s = state.sessions.find((x) => x.id === id);
      if (!s) return;
      s.local = true;
      state.drawer = null;
      logDebug(s.tool.toLowerCase(), 'session_resume', dir);
      toast(`已在 ${dir} 恢复并打开终端继续会话`);
      emit();
    },
    submitCorrection(sessionId, category, text) {
      const s = state.sessions.find((x) => x.id === sessionId);
      if (!s) return;
      const quote = (text || '').trim() || '只改了代码还没跑测试验证，不要直接宣称任务完成。';
      s.corrected = true;
      const fbId = 'FB-' + Math.floor(210 + Math.random() * 780);
      state.feedbacks.unshift({
        id: fbId,
        sessionTitle: s.title,
        tool: s.tool,
        type: category || '缺测试证据',
        quote,
        status: 'new',
        time: nowHM(),
      });
      state.drawer = null;
      toast(`已保存纠正（${fbId}）并同步至服务端质量评估池`);
      emit();
    },

    // Skills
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
      toast(`已同步「${s.name}」至最新版本 ${s.version}`);
      emit();
    },
    toggleSkill(id) {
      const s = state.skills.find((x) => x.id === id);
      if (!s) return;
      s.active = !s.active;
      toast(s.active ? `已重新启用「${s.name}」` : `已停用「${s.name}」`);
      emit();
    },

    // Privacy
    runPrivacyCheck(toolId) {
      const t = state.tools[toolId || 'codex'];
      const id = 'PR-' + Math.floor(1050 + Math.random() * 890);
      state.privacyEvents.unshift({
        id,
        time: nowHMS(),
        tool: t.name,
        device: state.device.deviceName,
        account: state.providers.find((p) => p.id === t.activeProviderId)?.name || '默认线路',
        status: 'pending',
        riskType: '客户端隐私自检',
        hits: [
          { rule: 'identity.email', severity: '中危', match: 'probe-check@example.com', action: '别名化' },
          { rule: 'secret.password_literal', severity: '高危', match: 'TmTestPass!2026', action: '移除凭据' },
        ],
        summary: '拦截自检请求中的虚构邮箱与口令',
        rawParts: [{ text: '隐私自检：测试邮箱 ' }, { secret: 'probe-check@example.com' }, { text: '，临时口令 ' }, { secret: 'TmTestPass!2026' }],
        safeParts: [{ text: '隐私自检：测试邮箱 ' }, { masked: 'alias_2@example.invalid' }, { text: '，临时口令 ' }, { masked: '[已移除密钥]' }],
      });
      state.selectedPrivacyId = id;
      logDebug(t.id, 'privacy_probe', `请求 ${id} 已被拦截`);
      toast(`隐私自检 ${id} 已被网关拦截，可在服务端「安全与隐私防护」处置`);
      emit();
    },
    resolvePrivacy(id, decision) {
      const ev = state.privacyEvents.find((x) => x.id === id);
      if (!ev) return;
      ev.status = decision;
      toast(decision === 'released' ? '已按脱敏版本安全放行' : '已确认阻断本次外发');
      emit();
    },
    runDryRun(text) {
      state.dryRunInput = text;
      const masked = text
        .replace(/sk-[a-zA-Z0-9_-]+/g, '[已移除密钥]')
        .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, 'member_1@example.invalid')
        .replace(/\/Users\/[^\s，。]+/g, '[本机目录]');
      state.dryRunResult = { time: nowHMS(), hitCount: (masked.match(/\[已移除密钥\]|member_1@example\.invalid|\[本机目录\]/g) || []).length, masked };
      toast('策略试检完成（未调用任何上游模型）');
      emit();
    },

    // Evolution & Employees
    promoteFeedback(fbId) {
      const fb = state.feedbacks.find((x) => x.id === fbId);
      if (!fb || fb.status === 'promoted') return;
      fb.status = 'promoted';
      const cid = 'cand-' + Math.floor(10 + Math.random() * 89);
      state.candidates.unshift({
        id: cid,
        title: `纠偏提炼：${fb.quote.slice(0, 22)}${fb.quote.length > 22 ? '…' : ''}`,
        sourceId: fb.id,
        fromQuote: `“${fb.quote}”`,
        scope: `${fb.tool} · 相关开发任务`,
        mustInclude: ['严格遵守纠正约束', '显式说明边界'],
        mustNotInclude: ['重复原错误行为'],
        verified: false,
        adopted: false,
        cases: [
          {
            name: '案例 1 · 回归验证场景',
            prompt: `复现「${fb.sessionTitle}」同类任务`,
            baseline: { pass: false, tokens: 1850, text: '按默认方式直接输出，未遵守用户强调的新约束。', checks: ['❌ 触发原错误模式'] },
            treatment: { pass: true, tokens: 1960, text: `已严格按规约「${fb.quote}」执行，并核对全部边界条件。`, checks: ['✅ 命中全部必含项', '✅ 无禁用模式'] },
          },
        ],
      });
      state.selectedCandidateId = cid;
      state.selectedAbCaseIdx = 0;
      toast('已提炼为候选经验，可前往「验证实验」运行 A/B 对照');
      emit();
    },
    verifyCandidate(id) {
      const c = state.candidates.find((x) => x.id === id);
      if (!c) return;
      c.verified = true;
      toast(`A/B 对照套件全部 ${c.cases.length}/${c.cases.length} 案例通过！`);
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
        versions: ['v1.0 (最新)'],
        local: false,
        cloud: true,
        scope: c.scope,
        active: true,
        synced: false,
        files: ['SKILL.md'],
        markdown: `# ${c.title} (v1.0)\n\n## 来源\n${c.fromQuote}\n\n## 适用范围\n${c.scope}`,
        impact: `A/B 验证 ${c.cases.length}/${c.cases.length} 通过 · 待客户端安装`,
        summary: `依据纠正生效：${c.fromQuote}`,
        localDiff: { del: '- 本机尚未安装', add: '+ 安装 v1.0 至 ~/.tracemason/skills' },
      });
      toast('已发布至 Skill 库！客户端「技能库 → 服务器」可一键安装');
      emit();
    },
    reviewAnalysis(id, verdict) {
      const a = state.employeeAnalyses.find((x) => x.id === id);
      if (!a) return;
      a.verdict = verdict;
      toast(`分析记录 ${id} 已标记为「${verdict}」`);
      emit();
    },

    // Devices & Ops
    issuePairingCode() {
      const code = Math.floor(100 + Math.random() * 900) + '-' + Math.floor(100 + Math.random() * 900);
      state.device.pairingCodes.unshift({ code, account: 'OpenAI / Codex 主线路', createdAt: nowHM(), expires: '60 分钟后失效', used: false });
      state.device.history.unshift(`${nowHM()} · 服务端签发一次性配对码 ${code}`);
      toast(`已签发一次性配对码 ${code}`);
      emit();
    },
    pairWithCode(codeInput) {
      const clean = (codeInput || '').trim();
      const rec = state.device.pairingCodes.find((c) => c.code === clean && !c.used);
      if (!rec) { toast('配对码无效或已使用'); return; }
      rec.used = true;
      state.device.devices.unshift({ id: 'dev-' + Date.now(), clientId: 'tm-cli-' + Math.random().toString(16).slice(2, 6), name: '新配对 Mac 设备', os: 'macOS 15.3 · arm64', gen: '第 1 代', session: '剩余 30 天', status: '在线', tools: 1, lastActive: '刚刚' });
      state.device.history.unshift(`${nowHM()} · 使用配对码 ${clean} 完成新设备绑定`);
      toast('新设备配对成功！');
      emit();
    },
    revokeDevice(id) {
      const d = state.device.devices.find((x) => x.id === id);
      if (!d) return;
      d.status = '已吊销';
      d.session = '已失效';
      toast(`已吊销设备「${d.name}」的会话与访问密钥`);
      emit();
    },
    startKeyRotation() {
      if (state.device.pendingGen) return;
      const next = state.device.currentGen + 1;
      state.device.pendingGen = next;
      state.device.history.unshift(`${nowHM()} · 已续领第 ${next} 代网关密钥，等待真实 CLI 验证`);
      toast(`已续领第 ${next} 代密钥，请点击「验证 CLI 并退役旧代」`);
      emit();
    },
    finishKeyRotation() {
      if (!state.device.pendingGen) return;
      const oldG = state.device.currentGen, newG = state.device.pendingGen;
      state.device.currentGen = newG;
      state.device.pendingGen = null;
      state.device.devices[0].gen = `第 ${newG} 代`;
      state.device.history.unshift(`${nowHM()} · 真实 CLI 验证与审计确认通过，正式启用第 ${newG} 代并退役第 ${oldG} 代`);
      toast(`第 ${newG} 代已生效，第 ${oldG} 代已退役`);
      emit();
    },
    createBackup() {
      const id = new Date().toISOString().slice(0, 10) + ' ' + nowHM();
      state.ops.backups.unshift({ id, size: '27.8 MB', sha: Math.random().toString(16).slice(2, 10) + '...' + Math.random().toString(16).slice(2, 8), verified: true, rehearsed: false });
      toast('已完成在线一致性快照并校验摘要');
      emit();
    },
    rehearseBackup(id) {
      const b = state.ops.backups.find((x) => x.id === id);
      if (!b) return;
      b.rehearsed = true;
      toast(`备份 ${id} 隔离恢复演练通过`);
      emit();
    },
    toggleDebug() {
      state.debugEnabled = !state.debugEnabled;
      toast(state.debugEnabled ? '已启用本机只读调试套接字' : '已关闭并立即撤除套接字');
      emit();
    },
  };

  global.TM = { getState: () => state, actions, subscribe(fn) { listeners.add(fn); } };
})(window);
