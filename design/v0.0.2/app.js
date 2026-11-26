/* TraceMason Ultimate Prototype — Controller & Slide-Over Inspector Drawers */
(function (global) {
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function liveTomlPreview(name, vendor, model, endpoint, envKey) {
    return `<span class="key"># TraceMason 原位写入预览 (~/.codex/config.toml)</span>
<span class="key">model_provider</span> = <span class="str">"tracemason"</span>
<span class="key">model</span> = <span class="str">"${esc(model)}"</span>

<span class="key">[model_providers.tracemason]</span>
<span class="key">name</span> = <span class="str">"${esc(name || 'TraceMason Proxy')}"</span>
<span class="key">base_url</span> = <span class="str">"http://127.0.0.1:8768/proxy/${esc((vendor || 'openai').toLowerCase())}/"</span>
<span class="key">upstream</span> = <span class="str">"${esc(endpoint)}"</span>
<span class="key">env_key</span> = <span class="str">"${esc(envKey || 'OPENAI_API_KEY')}"</span>
<span class="key">supports_websockets</span> = false`;
  }

  function renderDrawer(state) {
    const backdrop = document.getElementById('drawer-backdrop');
    if (!backdrop) return;
    const d = state.drawer;
    if (!d) {
      backdrop.classList.add('hidden');
      backdrop.innerHTML = '';
      return;
    }

    let head = '', body = '', foot = '';

    if (d.type === 'provider-editor') {
      const p = d.providerId ? state.providers.find((x) => x.id === d.providerId) : null;
      const name = p ? p.name : 'OpenAI 备用线路';
      const vendor = p ? p.vendor : 'OpenAI';
      const model = p ? p.model : 'gpt-5.2-codex';
      const endpoint = p ? p.endpoint : 'https://api.openai.com/v1';
      const envKey = p ? p.envKey : 'OPENAI_API_KEY';
      const secretPolicy = p ? p.secretPolicy : 'block';
      head = p ? `编辑模型线路 · ${esc(p.name)}` : '新增模型供应商线路';
      body = `
        <div class="editor-split">
          <div>
            <div class="field"><label>线路名称</label><input id="pe-name" class="input" value="${esc(name)}" /></div>
            <div class="field"><label>模型厂商</label><select id="pe-vendor" class="select">${['OpenAI', 'Anthropic', 'Google', 'DeepSeek'].map((v) => `<option ${v === vendor ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
            <div class="field"><label>默认模型</label><input id="pe-model" class="input" value="${esc(model)}" /></div>
            <div class="field"><label>上游 API 根地址</label><input id="pe-endpoint" class="input" value="${esc(endpoint)}" /></div>
            <div class="field"><label>凭据环境变量 / 钥匙串名</label><input id="pe-env" class="input" value="${esc(envKey)}" /></div>
            <div class="field"><label>敏感密钥出站策略</label><select id="pe-secret" class="select"><option value="block" ${secretPolicy === 'block' ? 'selected' : ''}>自动拦截并等待确认</option><option value="redact" ${secretPolicy === 'redact' ? 'selected' : ''}>自动移除密钥后放行</option></select></div>
          </div>
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--text-2);margin-bottom:6px">实时生成的原生配置预览</div>
            <div id="pe-live-code" class="code-box">${liveTomlPreview(name, vendor, model, endpoint, envKey)}</div>
            <p style="font-size:12px;color:var(--text-3);margin-top:8px">写入时仅原位更新选路字段，保留你的原有注释与自定义 profile，并自动创建恢复点。</p>
          </div>
        </div>`;
      foot = `<button class="btn" data-act="close-drawer">取消</button><button class="btn btn-primary" data-act="save-provider" data-id="${p ? p.id : ''}">保存线路配置</button>`;
    } else if (d.type === 'model-test') {
      const p = state.providers.find((x) => x.id === d.providerId) || state.providers[0];
      head = `单模型连通与回复测试 · ${esc(p.name)}`;
      body = `
        <div class="field"><label>目标模型</label><select id="mt-model" class="select">${p.models.map((m) => `<option ${m === (d.model || p.model) ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></div>
        <div class="field"><label>测试提示词</label><textarea id="mt-prompt" class="input" rows="2">${esc(d.prompt || '请回复 OK 并说明当前模型名称。')}</textarea></div>
        ${d.result ? `
          <div class="panel panel-pad" style="margin-top:12px">
            <div class="row-between" style="margin-bottom:8px">
              <span class="pill ok">HTTP ${d.result.http}</span>
              <span style="font-size:12px;color:var(--text-3)">首字节 ${d.result.ttfb} ms · 总耗时 ${d.result.total} ms · ${esc(d.result.tokens)}</span>
            </div>
            <div style="font-size:13px;line-height:1.65">${esc(d.result.reply)}</div>
          </div>` : ''}`;
      foot = `<button class="btn" data-act="close-drawer">关闭</button><button class="btn btn-primary" data-act="run-model-test" data-id="${p.id}">发送真实测试请求</button>`;
    } else if (d.type === 'skill-inspector') {
      const s = state.skills.find((x) => x.id === d.skillId);
      head = `技能详情 · ${esc(s.name)}`;
      body = `
        <div class="row" style="margin-bottom:12px">
          <span class="pill purple">服务端 ${esc(s.version)}</span>
          <span class="pill">本机 ${esc(s.localVersion)}</span>
          <span class="pill ok">${esc(s.impact)}</span>
        </div>
        <div style="font-size:12px;font-weight:700;margin-bottom:6px">包含文件</div>
        <div class="row" style="margin-bottom:14px">${s.files.map((f) => `<span class="pill"><code>${esc(f)}</code></span>`).join('')}</div>
        ${s.localDiff ? `<div style="font-size:12px;font-weight:700;margin-bottom:6px">本机与服务器版本差异（Diff）</div><div class="code-box" style="margin-bottom:14px"><span class="del">${esc(s.localDiff.del)}</span><span class="add">${esc(s.localDiff.add)}</span></div>` : ''}
        <div style="font-size:12px;font-weight:700;margin-bottom:6px">SKILL.md 正文预览</div>
        <div class="code-box" style="margin-bottom:14px">${esc(s.markdown)}</div>
        <div style="font-size:12px;font-weight:700;margin-bottom:6px">版本历史</div>
        <div class="row">${s.versions.map((v) => `<span class="pill">${esc(v)}</span>`).join('')}</div>`;
      foot = `<button class="btn" data-act="close-drawer">关闭</button>${!s.synced ? `<button class="btn btn-primary" data-act="sync-skill" data-id="${s.id}">拉取最新 ${esc(s.version)} 到本机</button>` : ''}`;
    } else if (d.type === 'restore-points') {
      const t = state.tools[d.toolId];
      head = `${esc(t.name)} · 历史配置恢复点`;
      body = t.restorePoints.length
        ? `<div class="panel">${t.restorePoints.map((rp) => `<div class="list-row"><div class="row-body"><div class="row-title">${esc(rp.label)}</div><div class="row-sub">${esc(rp.time)} · ${esc(rp.summary)}</div></div><button class="btn btn-sm btn-primary" data-act="restore-point" data-tool="${t.id}" data-rp="${rp.id}">回滚至此</button></div>`).join('')}</div>`
        : '<div style="color:var(--text-3)">暂无历史恢复点，切换线路时会自动创建。</div>';
      foot = `<button class="btn" data-act="close-drawer">关闭</button>`;
    } else if (d.type === 'correct') {
      const sess = state.sessions.find((s) => s.id === d.sessionId);
      head = `纠正回答 · ${esc(sess.tool)}`;
      body = `
        <div class="field"><label>问题分类</label><select id="corr-cat" class="select"><option>缺测试证据</option><option>擅自改范围</option><option>安全边界违背</option><option>臆造接口或参数</option></select></div>
        <div class="field"><label>你希望 Agent 下次遵守的明确要求</label><textarea id="corr-text" class="input" rows="4">只改了代码还没跑测试验证。以后宣称任务完成前，必须附上实际测试结果与尚未验证的范围。</textarea></div>`;
      foot = `<button class="btn" data-act="close-drawer">取消</button><button class="btn btn-primary" data-act="submit-correct" data-id="${sess.id}">保存纠正并送入质量评估</button>`;
    } else if (d.type === 'resume') {
      const sess = state.sessions.find((s) => s.id === d.sessionId);
      head = sess.local ? '在本机终端继续会话' : '取回并恢复到本机项目';
      body = `
        <p style="font-size:13px;color:var(--text-2);margin-top:0">${esc(sess.title)} · ${esc(sess.tool)}</p>
        <div class="field"><label>目标项目目录</label><input id="resume-dir" class="input" value="~/Projects/${esc(sess.project)}" /></div>
        <div class="code-box">${esc(sess.tool.toLowerCase())} --resume ${esc(sess.id)}</div>`;
      foot = `<button class="btn" data-act="close-drawer">取消</button><button class="btn btn-primary" data-act="confirm-resume" data-id="${sess.id}">确认打开终端</button>`;
    }

    backdrop.innerHTML = `<div class="drawer"><div class="drawer-head"><h3>${head}</h3><button class="btn btn-sm" data-act="close-drawer">关闭</button></div><div class="drawer-body">${body}</div><div class="drawer-foot">${foot}</div></div>`;
    backdrop.classList.remove('hidden');
  }

  function render() {
    const state = global.TM.getState();
    document.querySelectorAll('[data-surface]').forEach((b) => b.classList.toggle('active', b.dataset.surface === state.surface));
    const darkBtn = document.getElementById('dark-toggle');
    if (darkBtn) darkBtn.textContent = state.dark ? '浅色外观' : '深色外观';

    const vp = document.getElementById('viewport');
    const cPane = document.getElementById('pane-client');
    const sPane = document.getElementById('pane-service');
    vp.classList.toggle('split', state.surface === 'split');
    cPane.classList.toggle('hidden', state.surface === 'service');
    sPane.classList.toggle('hidden', state.surface === 'client');

    if (state.surface !== 'service') cPane.innerHTML = global.TMClientViews.render(state);
    if (state.surface !== 'client') sPane.innerHTML = global.TMServiceViews.render(state);
    renderDrawer(state);
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act], [data-surface]');
    if (!el) {
      if (e.target && e.target.id === 'drawer-backdrop') global.TM.actions.closeDrawer();
      return;
    }
    const { actions } = global.TM;
    const state = global.TM.getState();
    if (el.dataset.surface) { actions.setSurface(el.dataset.surface); return; }

    switch (el.dataset.act) {
      case 'toggle-dark': actions.toggleDark(); break;
      case 'reset': actions.reset(); break;
      case 'client-page': actions.setClientPage(el.dataset.page); break;
      case 'service-route': actions.setServiceRoute(el.dataset.group, el.dataset.sub); break;
      case 'install-cli': actions.installCli(el.dataset.tool); break;
      case 'apply-switch': actions.applySwitch(el.dataset.tool, el.dataset.provider); break;
      case 'open-restore': actions.openDrawer({ type: 'restore-points', toolId: el.dataset.tool }); break;
      case 'restore-point': actions.restoreFromPoint(el.dataset.tool, el.dataset.rp); break;
      case 'verify-tool': actions.verifyTool(el.dataset.tool); break;
      case 'open-provider-editor': actions.openDrawer({ type: 'provider-editor', toolId: el.dataset.tool, providerId: el.dataset.id }); break;
      case 'save-provider':
        actions.saveProvider({
          id: el.dataset.id || null,
          name: document.getElementById('pe-name')?.value,
          vendor: document.getElementById('pe-vendor')?.value,
          model: document.getElementById('pe-model')?.value,
          endpoint: document.getElementById('pe-endpoint')?.value,
          envKey: document.getElementById('pe-env')?.value,
          secretPolicy: document.getElementById('pe-secret')?.value,
        });
        break;
      case 'open-model-test': actions.openDrawer({ type: 'model-test', providerId: el.dataset.id }); break;
      case 'run-model-test':
        actions.runModelPromptTest(el.dataset.id, document.getElementById('mt-model')?.value, document.getElementById('mt-prompt')?.value);
        break;
      case 'open-skill-inspector': actions.openDrawer({ type: 'skill-inspector', skillId: el.dataset.id }); break;
      case 'toggle-tool-skill': actions.toggleToolSkill(el.dataset.tool, el.dataset.skill); break;
      case 'toggle-tool-mcp': actions.toggleToolMcp(el.dataset.tool, el.dataset.mcp); break;
      case 'toggle-proj': actions.toggleProjectInject(el.dataset.id); break;
      case 'privacy-check': actions.runPrivacyCheck(el.dataset.tool); break;
      case 'pick-privacy': state.selectedPrivacyId = el.dataset.id; render(); break;
      case 'jump-privacy': state.selectedPrivacyId = el.dataset.id; actions.setServiceRoute('audit', 'security'); break;
      case 'resolve-privacy': actions.resolvePrivacy(el.dataset.id, el.dataset.decision); break;
      case 'run-dryrun': actions.runDryRun(document.getElementById('dryrun-input')?.value || ''); break;
      case 'sess-filter': state.sessionFilter = el.dataset.filter; render(); break;
      case 'pick-session': state.selectedSessionId = el.dataset.id; render(); break;
      case 'sess-mode': state.sessionViewMode = el.dataset.mode; render(); break;
      case 'jump-session':
        state.selectedSessionId = el.dataset.id;
        actions.setClientPage('sessions');
        if (state.surface === 'service') actions.setSurface('client');
        break;
      case 'open-resume': actions.openDrawer({ type: 'resume', sessionId: el.dataset.id }); break;
      case 'confirm-resume': actions.resumeSession(el.dataset.id, document.getElementById('resume-dir')?.value || '~/Projects'); break;
      case 'backup-session': actions.backupSession(el.dataset.id); break;
      case 'open-correct': actions.openDrawer({ type: 'correct', sessionId: el.dataset.id }); break;
      case 'submit-correct': actions.submitCorrection(el.dataset.id, document.getElementById('corr-cat')?.value, document.getElementById('corr-text')?.value); break;
      case 'skill-tab': state.skillTab = el.dataset.tab; render(); break;
      case 'install-skill': actions.installRemoteSkill(el.dataset.id); break;
      case 'sync-skill': actions.syncSkill(el.dataset.id); break;
      case 'toggle-skill': actions.toggleSkill(el.dataset.id); break;
      case 'promote-fb': actions.promoteFeedback(el.dataset.id); break;
      case 'pick-ab-case': state.selectedAbCaseIdx = Number(el.dataset.idx); render(); break;
      case 'verify-cand': actions.verifyCandidate(el.dataset.id); break;
      case 'adopt-cand': actions.adoptCandidate(el.dataset.id); break;
      case 'report-period': state.reportPeriod = el.dataset.period; render(); break;
      case 'review-analysis': actions.reviewAnalysis(el.dataset.id, el.dataset.verdict); break;
      case 'issue-code': actions.issuePairingCode(); break;
      case 'pair-connect': actions.pairWithCode(document.getElementById('client-pair-code')?.value); break;
      case 'revoke-device': actions.revokeDevice(el.dataset.id); break;
      case 'start-rotate': actions.startKeyRotation(); break;
      case 'finish-rotate': actions.finishKeyRotation(); break;
      case 'create-backup': actions.createBackup(); break;
      case 'rehearse-backup': actions.rehearseBackup(el.dataset.id); break;
      case 'toggle-debug': actions.toggleDebug(); break;
      case 'close-drawer': actions.closeDrawer(); break;
    }
  });

  // Live reactive preview inside Provider Editor drawer & Search inputs
  document.addEventListener('input', (e) => {
    const id = e.target && e.target.id;
    if (id === 'client-session-search') {
      global.TM.getState().sessionQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const next = document.getElementById('client-session-search');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    } else if (id === 'channel-search') {
      global.TM.getState().channelSearch = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const next = document.getElementById('channel-search');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    } else if (id && id.startsWith('pe-')) {
      const box = document.getElementById('pe-live-code');
      if (box) {
        box.innerHTML = liveTomlPreview(
          document.getElementById('pe-name')?.value,
          document.getElementById('pe-vendor')?.value,
          document.getElementById('pe-model')?.value,
          document.getElementById('pe-endpoint')?.value,
          document.getElementById('pe-env')?.value
        );
      }
    }
  });

  global.TM.subscribe(render);
  render();
})(window);
