/* TraceMason 0.0.1 — Unified Controller, Split Drawers (Server Provider vs Client Disk Preview) & Keyboard Support */
(function (global) {
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderReviewBar(state) {
    const bar = document.getElementById('review-bar');
    if (!bar) return;
    bar.classList.toggle('hidden', !state.reviewBarOpen);
    const sc = state.scenarios;
    const tool = state.tools[state.selectedTool];
    bar.innerHTML = `
      <span class="review-tag">评审模拟栏</span>
      <label style="display:inline-flex;align-items:center;gap:5px">工具起点(${esc(tool.name)}):
        <select id="rb-tool-env" class="select" style="width:auto;padding:3px 7px;font-size:12px">
          <option value="uninstalled" ${tool.envState==='uninstalled'?'selected':''}>未安装</option>
          <option value="unconfigured" ${tool.envState==='unconfigured'?'selected':''}>已安装未配置</option>
          <option value="configured" ${tool.envState==='configured'?'selected':''}>已有配置</option>
        </select>
      </label>
      <span class="review-sep"></span>
      <label style="display:inline-flex;align-items:center;gap:5px">账号测试场景:
        <select id="rb-prov-mode" class="select" style="width:auto;padding:3px 7px;font-size:12px">
          <option value="ok" ${sc.providerTestMode==='ok'?'selected':''}>正常 (M1→M2)</option>
          <option value="empty-catalog" ${sc.providerTestMode==='empty-catalog'?'selected':''}>空目录 (手输 ID)</option>
          <option value="auth-401" ${sc.providerTestMode==='auth-401'?'selected':''}>鉴权失败 401</option>
          <option value="m2-404" ${sc.providerTestMode==='m2-404'?'selected':''}>目录成功但生成 404</option>
          <option value="stale-a-on-b" ${sc.providerTestMode==='stale-a-on-b'?'selected':''}>A 目录迟到不污染 B</option>
        </select>
      </label>
      <span class="review-sep"></span>
      <label style="display:inline-flex;align-items:center;gap:4px"><input id="rb-busy" type="checkbox" ${sc.rotationCliBusy?'checked':''}/> 轮换时 CLI 忙碌</label>
      <label style="display:inline-flex;align-items:center;gap:4px"><input id="rb-rot-fail" type="checkbox" ${sc.rotationVerifyFail?'checked':''}/> 轮换验证失败</label>
      <label style="display:inline-flex;align-items:center;gap:4px"><input id="rb-skill-mod" type="checkbox" ${sc.skillModifiedAfterCompare?'checked':''}/> 技能比较后本地改动</label>
      <span class="review-sep"></span>
      <button class="btn btn-sm" data-act="toggle-offline">${state.serverOffline ? '恢复 Server 连接' : '断开 Server (离线)'}</button>
      <button class="btn btn-sm" data-surface="${state.surface === 'split' ? 'client' : 'split'}">${state.surface === 'split' ? '退出并排核对' : '并排核对同请求'}</button>
    `;
  }

  function renderDrawer(state) {
    const backdrop = document.getElementById('drawer-backdrop');
    if (!backdrop) return;
    const d = state.drawer;
    if (!d) { backdrop.classList.add('hidden'); backdrop.innerHTML = ''; return; }

    let head = '', body = '', foot = '';

    // 1. Client Local File Preview & Switch Drawer
    if (d.type === 'file-preview') {
      const tool = state.tools[d.toolId];
      const route = tool.routes.find((r) => r.id === d.routeId);
      const files = global.TM.buildToolFilePreview(tool, route);
      head = `${esc(tool.name)} · 实际磁盘文件预览（${esc(route.name)}）`;
      body = files.map((f) => `
        <div class="row-between" style="margin-bottom:6px"><strong><code>${esc(f.path)}</code></strong><button class="btn btn-sm" data-act="copy-text" data-copy="${esc(f.content)}">复制内容</button></div>
        <div class="code-box" style="margin-bottom:14px">${esc(f.content)}</div>
      `).join('');
      foot = `<button class="btn" data-act="close-drawer">取消</button>${d.allowApply ? `<button class="btn btn-primary" data-act="apply-route" data-tool="${tool.id}" data-route="${route.id}">确认写入并回读</button>` : ''}`;
    }

    // 2. CC Switch Read-Only Import Drawer
    else if (d.type === 'import-cc') {
      const list = state.ccSwitchCandidates.filter((c) => c.tool === d.toolId);
      head = `从本机 / CC Switch 只读导入（${esc(state.tools[d.toolId].name)}）`;
      body = `<div class="panel">${list.map((c) => `
        <div class="list-row">
          <div class="row-body">
            <div class="row-title">${esc(c.name)} ${c.duplicate ? '<span class="pill warn">重名（导入时自动区分）</span>' : ''} ${!c.hasCredential ? '<span class="pill danger">缺凭据</span>' : '<span class="pill ok">含凭据</span>'}</div>
            <div class="row-sub"><code>${esc(c.baseUrl)}</code> · 模型 <code>${esc(c.model)}</code></div>
          </div>
          ${c.imported ? '<span class="pill ok">已导入</span>' : `<button class="btn btn-sm btn-primary" data-act="do-import" data-id="${c.id}">导入</button>`}
        </div>`).join('')}</div>`;
      foot = `<button class="btn" data-act="close-drawer">关闭</button>`;
    }

    // 3. Server Upstream Account Editor Drawer (Strictly separated from Client!)
    else if (d.type === 'server-account-editor') {
      const a = d.accountId ? state.serverAccounts.find((x) => x.id === d.accountId) : null;
      head = a ? `编辑 Server 上游账号 · ${esc(a.name)}` : '新增 Server 上游账号';
      body = `
        <div class="field"><label>账号名称</label><input id="sa-name" class="input" value="${esc(a ? a.name : '新 OpenAI 账号')}" /></div>
        <div class="field"><label>协议类型</label><select id="sa-proto" class="select"><option value="responses" ${a?.protocol==='responses'?'selected':''}>OpenAI Responses JSON</option><option value="messages" ${a?.protocol==='messages'?'selected':''}>Anthropic Messages JSON</option><option value="gemini" ${a?.protocol==='gemini'?'selected':''}>Google Gemini JSON</option></select></div>
        <div class="field"><label>上游根地址</label><input id="sa-url" class="input" value="${esc(a ? a.baseUrl : 'https://api.openai.com/v1')}" /></div>
        <div class="field"><label>默认模型 (M1)</label><input id="sa-model" class="input" value="${esc(a ? a.defaultModel : 'gpt-5.2-codex')}" /></div>
        <div class="field"><label>更新上游密钥（留空保留原密钥：<code>${esc(a ? a.apiKeyMasked : '未设置')}</code>；修改将使旧测试失效）</label><input id="sa-key" class="input" placeholder="输入新虚构密钥测试失效逻辑..." /></div>
        <div class="grid grid-2">
          <div class="field"><label>秘密出站策略</label><select id="sa-sec" class="select"><option value="block" ${a?.secretPolicy==='block'?'selected':''}>拦截 (block)</option><option value="redact" ${a?.secretPolicy==='redact'?'selected':''}>脱敏移除 (redact)</option><option value="allow" ${a?.secretPolicy==='allow'?'selected':''}>放行 (allow)</option></select></div>
          <div class="field"><label>身份出站策略</label><select id="sa-id" class="select"><option value="redact" ${a?.identityPolicy==='redact'?'selected':''}>别名化 (redact)</option><option value="block" ${a?.identityPolicy==='block'?'selected':''}>拦截 (block)</option></select></div>
        </div>`;
      foot = `<button class="btn" data-act="close-drawer">取消</button><button class="btn btn-primary" data-act="save-server-account" data-id="${a ? a.id : ''}">保存上游账号</button>`;
    }

    // 4. Server Account Model Test Drawer (M1 -> M2, Gemini path vs body, 404, 401, empty, stale A on B)
    else if (d.type === 'server-account-test') {
      const a = state.serverAccounts.find((x) => x.id === d.accountId);
      head = `单账号模型测试 · ${esc(a.name)} (${esc(a.protocol)})`;
      body = `
        <div class="row-between" style="margin-bottom:10px">
          <span style="font-size:12.5px;color:var(--text-2)">${esc(d.catalogNote)}</span>
          <div class="row">${state.serverAccounts.map((x) => `<button class="btn btn-sm ${x.id===a.id?'btn-primary':''}" data-act="open-server-account-test" data-id="${x.id}">切至 ${esc(x.name.slice(-1))}</button>`).join('')}</div>
        </div>
        ${d.staleGuardLog ? `<div class="tbd-box" style="border-color:var(--green);background:var(--green-soft)">🛡️ ${esc(d.staleGuardLog)}</div>` : ''}
        <div class="grid grid-2">
          <div class="field"><label>从上游目录选择模型（默认 M1: ${esc(a.defaultModel)}）</label>
            <select id="sat-model" class="select">${d.catalog.length ? d.catalog.map((m) => `<option value="${esc(m)}" ${m===d.selectedModel?'selected':''}>${esc(m)}${m!==a.defaultModel?' (非默认 M2)':''}</option>`).join('') : '<option value="">(目录为空)</option>'}</select>
          </div>
          <div class="field"><label>或手输模型 ID（优先于下拉框）</label><input id="sat-manual" class="input" value="${esc(d.manualModel)}" placeholder="例如 gpt-5.1-mini" /></div>
        </div>
        <div class="field"><label>测试提示词</label><input id="sat-prompt" class="input" value="${esc(d.prompt)}" /></div>
        ${d.result ? `
          <div class="panel panel-pad" style="margin-top:12px;border-color:${d.result.ok?'var(--green)':'var(--red)'}">
            <div class="row-between" style="margin-bottom:8px">
              <div class="row"><span class="pill ${d.result.ok?'ok':'danger'}">HTTP ${d.result.http}</span><strong>${esc(d.result.accountName)} · ${esc(d.result.model)}</strong></div>
              <span class="num" style="font-size:12px;color:var(--text-3)">${d.result.ms} ms · <code>${esc(d.result.reqId)}</code></span>
            </div>
            <div style="font-size:12px;color:var(--text-3);margin-bottom:6px">实际请求路径：<code>${esc(d.result.reqPath)}</code></div>
            <div class="code-box" style="margin-bottom:8px">${esc(d.result.reqPayload)}</div>
            <div style="font-size:13px;line-height:1.6"><strong>当次回复 / 错误：</strong>${esc(d.result.text)}</div>
          </div>` : ''}`;
      foot = `<button class="btn" data-act="close-drawer">关闭</button><button class="btn btn-primary" data-act="run-server-account-test" data-id="${a.id}">发送测试</button>`;
    }

    // 5. Create Client Device Drawer
    else if (d.type === 'create-client') {
      head = '创建客户端设备并签发一次性激活码';
      body = `
        <div class="field"><label>设备名称</label><input id="cc-name" class="input" value="MacBook Air（设备 C）" /></div>
        <div class="field"><label>设备 ID</label><input id="cc-id" class="input" value="dev-air-c" /></div>
        <div class="field"><label>分配授权账号</label>
          ${state.serverAccounts.map((a) => `<label style="display:flex;align-items:center;gap:6px;font-weight:500"><input type="checkbox" class="cc-acct" value="${a.id}" checked /> ${esc(a.name)}</label>`).join('')}
        </div>`;
      foot = `<button class="btn" data-act="close-drawer">取消</button><button class="btn btn-primary" data-act="do-create-client">创建并签发激活码</button>`;
    }

    // 6. Add Session Correction Drawer
    else if (d.type === 'add-correction') {
      head = `纠正消息 ${esc(d.msgId)}`;
      body = `<div class="field"><label>纠正意见（将指回原消息并可生成技能修改差异）</label><textarea id="cor-txt" class="input" rows="3">改完代码必须先运行单元测试并贴出结果，不要直接宣称完成。</textarea></div>`;
      foot = `<button class="btn" data-act="close-drawer">取消</button><button class="btn btn-primary" data-act="do-add-correction" data-sess="${d.sessId}" data-msg="${d.msgId}">保存纠正</button>`;
    }

    // 7. Session Proposed Skill Diff Preview Drawer
    else if (d.type === 'session-skill-diff') {
      const s = state.sessions.find((x) => x.id === d.sessId);
      const cor = s.corrections.find((c) => c.id === d.corId);
      const sk = state.skills.find((x) => x.id === d.skillId);
      head = `预览来自会话的技能修改差异（${esc(sk.name)}）`;
      body = `
        <p style="font-size:13px;color:var(--text-2);margin-top:0">目标路径：<code>${esc(sk.dir)}/SKILL.md</code></p>
        <div class="code-box"><span class="del">  ${esc(sk.localContent)}</span><span class="add">+ - [来自会话 ${esc(s.id)}] ${esc(cor.text)}</span></div>`;
      foot = `<button class="btn" data-act="close-drawer">取消</button><button class="btn btn-primary" data-act="do-apply-skill-diff" data-sess="${s.id}" data-cor="${cor.id}" data-skill="${sk.id}">确认应用差异</button>`;
    }

    backdrop.innerHTML = `<div class="drawer"><div class="drawer-head"><h3>${head}</h3><button class="btn btn-sm" data-act="close-drawer">关闭</button></div><div class="drawer-body">${body}</div><div class="drawer-foot">${foot}</div></div>`;
    backdrop.classList.remove('hidden');
  }

  function render() {
    const state = global.TM.getState();
    document.documentElement.classList.toggle('dark', !!state.dark);
    document.querySelectorAll('.stage-btn[data-surface]').forEach((b) => {
      b.classList.toggle('active', b.dataset.surface === state.surface);
    });
    const cDot = document.getElementById('client-dot');
    const sDot = document.getElementById('server-dot');
    if (cDot) cDot.style.display = state.clientNoticeDot ? 'inline-block' : 'none';
    if (sDot) sDot.style.display = state.serverNoticeDot ? 'inline-block' : 'none';

    const darkBtn = document.getElementById('dark-toggle');
    if (darkBtn) darkBtn.textContent = state.dark ? '浅色' : '深色';

    renderReviewBar(state);

    const vp = document.getElementById('viewport');
    const cPane = document.getElementById('pane-client');
    const sPane = document.getElementById('pane-service');
    vp.classList.toggle('split', state.surface === 'split');
    cPane.classList.toggle('hidden', state.surface === 'server');
    sPane.classList.toggle('hidden', state.surface === 'client');

    if (state.surface !== 'server') cPane.innerHTML = global.TMClientViews.render(state);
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
      case 'toggle-review': actions.toggleReviewBar(); break;
      case 'toggle-dark': actions.toggleDark(); break;
      case 'reset': actions.reset(); break;
      case 'toggle-offline': actions.toggleOffline(); break;
      case 'client-nav': actions.setClientNav(el.dataset.nav, el.dataset.sub); break;
      case 'server-nav': actions.setServerNav(el.dataset.nav, el.dataset.sub); break;
      case 'select-tool': actions.selectTool(el.dataset.tool); break;
      case 'install-redetect': actions.installAndRedetect(el.dataset.tool); break;
      case 'open-import': actions.openDrawer({ type: 'import-cc', toolId: el.dataset.tool }); break;
      case 'do-import': actions.importFromCcSwitch(el.dataset.id); break;
      case 'open-file-preview': actions.openDrawer({ type: 'file-preview', toolId: el.dataset.tool, routeId: el.dataset.route, allowApply: !!el.dataset.apply }); break;
      case 'apply-route': actions.applyRouteSwitch(el.dataset.tool, el.dataset.route); break;
      case 'restore-route': actions.restorePreviousRoute(el.dataset.tool); break;
      case 'copy-text': navigator.clipboard?.writeText(el.dataset.copy || ''); break;
      case 'cli-verify': actions.runCliVerify(el.dataset.tool, el.dataset.case); break;
      case 'pick-session': state.selectedSessionId = el.dataset.id; state.highlightMsgId = null; render(); break;
      case 'resume-session': actions.restoreAndResumeSession(el.dataset.id); break;
      case 'backup-session': actions.backupSession(el.dataset.id); break;
      case 'open-correction': actions.openDrawer({ type: 'add-correction', sessId: el.dataset.sess, msgId: el.dataset.msg }); break;
      case 'do-add-correction': actions.addSessionCorrection(el.dataset.sess, el.dataset.msg, document.getElementById('cor-txt')?.value); break;
      case 'locate-msg': actions.highlightMessage(el.dataset.msg); break;
      case 'open-session-skill-diff': actions.openDrawer({ type: 'session-skill-diff', sessId: el.dataset.sess, corId: el.dataset.cor, skillId: el.dataset.skill }); break;
      case 'do-apply-skill-diff': actions.applySessionProposedSkillDiff(el.dataset.sess, el.dataset.cor, el.dataset.skill); break;
      case 'pick-skill': state.selectedSkillId = el.dataset.id; render(); break;
      case 'compare-skill': actions.markSkillCompared(el.dataset.id); break;
      case 'sync-skill': actions.syncSkillDirection(el.dataset.id, el.dataset.dir); break;
      case 'toggle-skill-tool': actions.toggleSkillTool(el.dataset.skill, el.dataset.tool); break;
      case 'mini-activate': actions.activateMiniDevice(document.getElementById('mini-act-code')?.value); break;
      case 'mini-pair-backup': actions.completeBackupPairing(document.getElementById('mini-bkp-token')?.value); break;
      case 'rot-start': actions.startRotation(el.dataset.dev); break;
      case 'rot-idle': actions.rotationApplyAfterIdle(el.dataset.dev); break;
      case 'rot-verify': actions.rotationVerifyAndRetire(el.dataset.dev); break;
      case 'toggle-debug': actions.toggleDebug(); break;
      case 'open-server-account-editor': actions.openDrawer({ type: 'server-account-editor', accountId: el.dataset.id }); break;
      case 'save-server-account':
        actions.saveServerAccount({
          id: el.dataset.id || null,
          name: document.getElementById('sa-name')?.value,
          protocol: document.getElementById('sa-proto')?.value,
          baseUrl: document.getElementById('sa-url')?.value,
          defaultModel: document.getElementById('sa-model')?.value,
          newSecret: document.getElementById('sa-key')?.value,
          secretPolicy: document.getElementById('sa-sec')?.value,
          identityPolicy: document.getElementById('sa-id')?.value,
        });
        break;
      case 'open-server-account-test': actions.openAccountTestDrawer(el.dataset.id); break;
      case 'run-server-account-test':
        actions.runServerAccountTest(el.dataset.id, document.getElementById('sat-model')?.value, document.getElementById('sat-manual')?.value, document.getElementById('sat-prompt')?.value);
        break;
      case 'open-create-client': actions.openDrawer({ type: 'create-client' }); break;
      case 'do-create-client': {
        const accts = [...document.querySelectorAll('.cc-acct:checked')].map((x) => x.value);
        actions.createClientDevice(document.getElementById('cc-name')?.value, document.getElementById('cc-id')?.value, accts);
        break;
      }
      case 'revoke-client': actions.revokeClientDevice(el.dataset.id); break;
      case 'close-drawer': actions.closeDrawer(); break;
    }
  });

  document.addEventListener('change', (e) => {
    const id = e.target && e.target.id;
    const { actions } = global.TM;
    const state = global.TM.getState();
    if (id === 'lang-select') actions.setLang(e.target.value);
    else if (id === 'sf-tool') { state.sessionFilterTool = e.target.value; render(); }
    else if (id === 'sf-src') { state.sessionFilterSource = e.target.value; render(); }
    else if (id === 'sf-rec') { state.sessionFilterRecency = e.target.value; render(); }
    else if (id === 'rb-tool-env') actions.setToolEnvState(state.selectedTool, e.target.value);
    else if (id === 'rb-prov-mode') actions.setScenario('providerTestMode', e.target.value);
    else if (id === 'rb-busy') actions.setScenario('rotationCliBusy', e.target.checked);
    else if (id === 'rb-rot-fail') actions.setScenario('rotationVerifyFail', e.target.checked);
    else if (id === 'rb-skill-mod') actions.setScenario('skillModifiedAfterCompare', e.target.checked);
  });

  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'sess-search') {
      global.TM.getState().sessionQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const next = document.getElementById('sess-search');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && global.TM.getState().drawer) global.TM.actions.closeDrawer();
  });

  global.TM.subscribe(render);
  render();
})(window);
