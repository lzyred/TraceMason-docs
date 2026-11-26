/* TraceMason 0.0.1 — Client Mini (macOS Native) Views strictly aligned to gemini-handoff.html */
(function (global) {
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Custom crisp SVG Brand Marks (Codex, Claude, Gemini)
  const BRAND = {
    codex: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
    claude: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M4.93 4.93l14.14 14.14M2 12h20M4.93 19.07L19.07 4.93"/></svg>',
    gemini: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2z"/></svg>',
  };

  const ICONS = {
    tools: '<svg class="ico" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
    chat: '<svg class="ico" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    spark: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/></svg>',
    settings: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>',
  };

  function renderTools(state) {
    const T = global.TM.t;
    const tool = state.tools[state.selectedTool];
    const activeRoute = tool.routes.find((r) => r.id === tool.activeRouteId) || tool.routes[0];
    const importCount = state.ccSwitchCandidates.filter((c) => c.tool === tool.id && !c.imported).length;

    return `
      <div class="heading">
        <div>
          <h1>${T('开发工具', 'Developer Tools')} · ${esc(tool.name)}</h1>
          <p>${T('写入路径', 'Config files')}：${tool.files.map((f) => `<code>${esc(f)}</code>`).join(' · ')} · ${T('凭据存入钥匙串，自定义字段原位保留', 'Custom fields preserved in place')}</p>
        </div>
        <div class="row">
          <button class="btn" data-act="open-import" data-tool="${tool.id}">${T('从 CC Switch / 本机导入', 'Import from CC Switch')} ${importCount ? `(${importCount})` : ''}</button>
          ${tool.previousRouteId ? `<button class="btn" data-act="restore-route" data-tool="${tool.id}">${T('恢复原线路 A', 'Restore Route A')}</button>` : ''}
        </div>
      </div>

      <div class="seg">
        ${Object.values(state.tools).map((t) => `
          <button class="${t.id === tool.id ? 'active' : ''}" data-act="select-tool" data-tool="${t.id}">
            ${esc(t.name)} · ${t.envState === 'uninstalled' ? T('未安装', 'Not installed') : t.envState === 'unconfigured' ? T('未配置', 'Unconfigured') : T('已配置', 'Configured')}
          </button>`).join('')}
      </div>

      ${tool.envState === 'uninstalled' ? `
        <div class="panel panel-pad" style="border-color:var(--amber);background:var(--amber-soft)">
          <div class="row-between">
            <div>
              <strong>${esc(tool.name)} ${T('未检测到本机 CLI', 'CLI not detected')}</strong>
              <div style="font-size:12.5px;margin-top:4px">${T('安装命令', 'Install command')}：<code>${esc(tool.installCmd)}</code></div>
            </div>
            <button class="btn btn-primary btn-sm" data-act="install-redetect" data-tool="${tool.id}">${T('安装并重新检测', 'Install & Re-detect')}</button>
          </div>
        </div>` : ''}

      <div class="hero">
        <div class="hero-top">
          <span class="pill ${activeRoute.mode === 'managed' ? 'ok' : 'blue'}">
            ${activeRoute.mode === 'managed' ? T('托管线路 · 经网关鉴权与隐私处置', 'Managed · Via TraceMason Gateway') : T('本地直连 · 直达上游不经网关', 'Direct · Straight to Upstream')}
          </span>
          <span style="font-size:12px;color:#a1a1aa">${esc(tool.cliVersion)} · ${tool.envState === 'unconfigured' ? T('尚未写入 API 配置', 'No API config yet') : T('已回读一致', 'Readback verified')}</span>
        </div>
        <h2>${esc(activeRoute.name)}</h2>
        <div class="hero-meta">
          <span>${T('模型', 'Model')} <strong>${esc(activeRoute.model)}</strong></span>
          <span>${T('上游 / 网关', 'Endpoint')} <code>${esc(activeRoute.baseUrl)}</code></span>
          <span>${T('累计上游调用', 'Upstream calls')} <strong class="num">${state.upstreamCallCount}</strong></span>
        </div>
        <div class="route-bar">
          <span>${esc(tool.name)} CLI</span>
          <i class="route-line"></i>
          ${activeRoute.mode === 'managed' ? '<i class="route-dot"></i><span>TraceMason 隐私网关</span><i class="route-line"></i>' : ''}
          <span>${activeRoute.mode === 'managed' ? T('上游模型', 'Upstream Model') : T('直连上游', 'Direct Upstream')}</span>
        </div>
        <div class="hero-actions">
          <button class="btn-hero solid" data-act="cli-verify" data-tool="${tool.id}" data-case="allow" ${tool.envState === 'uninstalled' ? 'disabled' : ''}>${T('验证 CLI（放行）', 'Verify CLI (Allow)')}</button>
          ${activeRoute.mode === 'managed' ? `
            <button class="btn-hero" data-act="cli-verify" data-tool="${tool.id}" data-case="redact">${T('虚构邮箱（脱敏）', 'Fake Email (Redact)')}</button>
            <button class="btn-hero" data-act="cli-verify" data-tool="${tool.id}" data-case="block">${T('虚构密钥（拦截）', 'Fake Key (Block)')}</button>
          ` : ''}
          <button class="btn-hero" data-act="open-file-preview" data-tool="${tool.id}" data-route="${activeRoute.id}">${T('查看实际写入文件', 'Preview Disk Files')}</button>
        </div>
      </div>

      ${tool.lastVerify ? `
        <div class="panel panel-pad" style="border-color:${tool.lastVerify.disposition === 'blocked' ? 'var(--red)' : 'var(--green)'}">
          <div class="row-between" style="margin-bottom:6px">
            <div class="row">
              <span class="pill ${tool.lastVerify.disposition === 'blocked' ? 'danger' : tool.lastVerify.disposition === 'redacted' ? 'warn' : 'ok'}">${esc(tool.lastVerify.disposition.toUpperCase())}</span>
              <strong>${T('最近一次 CLI 验证结果', 'Latest CLI Verification')}</strong>
              <code>${esc(tool.lastVerify.reqId)}</code>
            </div>
            <span class="pill num">${T('本次上游调用增量', 'Upstream delta')}：+${tool.lastVerify.upstreamDelta}</span>
          </div>
          <div style="font-size:13px;color:var(--text-2)">${esc(tool.lastVerify.reply)}</div>
        </div>` : ''}

      <div class="sec-title"><span>${T('本机线路列表（A → B → 恢复 A）', 'Local Routes (A → B → Restore A)')}</span><span style="font-weight:500;color:var(--text-3)">${T('预览实际磁盘文件与保留字段后再应用', 'Preview exact disk files before applying')}</span></div>
      <div class="panel">
        ${tool.routes.map((r) => {
          const isCur = r.id === tool.activeRouteId;
          return `<div class="list-row ${isCur ? 'selected' : ''}">
            <div class="brand-tile lg ${tool.id}">${BRAND[tool.id]}</div>
            <div class="row-body">
              <div class="row-title">
                ${esc(r.name)}
                ${isCur ? `<span class="pill ok">${T('当前生效', 'Active')}</span>` : ''}
                <span class="pill ${r.mode === 'managed' ? 'purple' : 'blue'}">${r.mode === 'managed' ? T('托管', 'Managed') : T('直连', 'Direct')}</span>
                ${r.missingCredential ? `<span class="pill danger">${T('缺凭据', 'Missing Credential')}</span>` : ''}
              </div>
              <div class="row-sub"><code>${esc(r.baseUrl)}</code> · ${T('模型', 'Model')} <code>${esc(r.model)}</code></div>
            </div>
            <div class="row">
              <button class="btn btn-sm" data-act="open-file-preview" data-tool="${tool.id}" data-route="${r.id}">${T('预览文件', 'Preview')}</button>
              ${isCur ? '' : `<button class="btn btn-sm btn-primary" data-act="open-file-preview" data-tool="${tool.id}" data-route="${r.id}" data-apply="1">${T('预览并切换', 'Switch')}</button>`}
            </div>
          </div>`;
        }).join('')}
      </div>
    `;
  }

  function renderSessions(state) {
    const T = global.TM.t;
    const q = (state.sessionQuery || '').trim().toLowerCase();
    const list = state.sessions.filter((s) => {
      if (state.serverOffline && !s.local) return false;
      if (state.sessionFilterTool !== 'all' && s.tool !== state.sessionFilterTool) return false;
      if (state.sessionFilterSource === 'local' && !s.local) return false;
      if (state.sessionFilterSource === 'cloud' && !s.cloud) return false;
      if (state.sessionFilterRecency !== 'all' && s.recency !== state.sessionFilterRecency) return false;
      return !q || s.title.toLowerCase().includes(q) || s.project.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
    });
    const active = list.find((s) => s.id === state.selectedSessionId) || list[0];

    return `
      <div class="heading">
        <div>
          <h1>${T('会话', 'Sessions')} <span class="pill num">${list.length} / ${state.sessions.length}</span></h1>
          <p>${state.serverOffline ? T('当前已断开 Server（离线浏览本机会话中）', 'Server offline — browsing local sessions only') : T('按工具、项目、时间、来源检索；支持同名区分、大列表独立滚动与纠正回指', 'Filter by tool, project, recency & source; safe against duplicate titles')}</p>
        </div>
        <div class="row">
          <select id="sf-tool" class="select" style="width:115px"><option value="all">${T('全部工具', 'All tools')}</option><option value="codex" ${state.sessionFilterTool==='codex'?'selected':''}>Codex</option><option value="claude" ${state.sessionFilterTool==='claude'?'selected':''}>Claude Code</option><option value="gemini" ${state.sessionFilterTool==='gemini'?'selected':''}>Gemini CLI</option></select>
          <select id="sf-src" class="select" style="width:110px"><option value="all">${T('全部来源', 'All sources')}</option><option value="local" ${state.sessionFilterSource==='local'?'selected':''}>${T('本机可用', 'Local')}</option><option value="cloud" ${state.sessionFilterSource==='cloud'?'selected':''}>${T('远端备份', 'Remote')}</option></select>
          <select id="sf-rec" class="select" style="width:105px"><option value="all">${T('全部时间', 'Any time')}</option><option value="today" ${state.sessionFilterRecency==='today'?'selected':''}>${T('今天', 'Today')}</option><option value="week" ${state.sessionFilterRecency==='week'?'selected':''}>${T('近 7 天', '7 days')}</option></select>
          <input id="sess-search" class="input" style="width:190px" placeholder="${T('搜索标题 / 项目 / ID...', 'Search title / project / ID...')}" value="${esc(state.sessionQuery)}" />
        </div>
      </div>

      <div class="master-detail">
        <div class="panel scroll-list" style="margin:0">
          ${list.map((s) => `
            <div class="list-row ${active && active.id === s.id ? 'selected' : ''}" style="cursor:pointer;display:block" data-act="pick-session" data-id="${s.id}">
              <div class="row-between" style="margin-bottom:3px"><span class="pill">${esc(s.tool)}</span><code style="font-size:11px;color:var(--text-3)">${esc(s.id)}</code></div>
              <div style="font-weight:600;font-size:13px;margin-bottom:3px">${esc(s.title)}</div>
              <div class="row-between"><span style="font-size:11.5px;color:var(--text-3)">${esc(s.project)} · ${esc(s.device)}</span><span class="pill ${s.local && s.cloud ? 'ok' : s.local ? 'blue' : 'purple'}">${s.local && s.cloud ? '本机+远端' : s.local ? '仅本机' : '仅远端'}</span></div>
            </div>`).join('')}
        </div>

        <div class="panel panel-pad" style="margin:0">
          ${active ? `
            <div class="row-between" style="padding-bottom:12px;border-bottom:1px solid var(--border);margin-bottom:12px">
              <div>
                <div style="font-size:16px;font-weight:700">${esc(active.title)}</div>
                <div style="font-size:12px;color:var(--text-3)">ID: <code>${esc(active.id)}</code> · ${esc(active.tool)} · <code>${esc(active.dir)}</code> · ${esc(active.time)}</div>
              </div>
              <div class="row">
                <button class="btn btn-primary btn-sm" data-act="resume-session" data-id="${active.id}">${active.local ? T('继续此会话', 'Resume') : T('取回并继续', 'Restore & Resume')}</button>
                ${active.local && !active.cloud ? `<button class="btn btn-sm" data-act="backup-session" data-id="${active.id}">${T('备份此会话', 'Back Up')}</button>` : ''}
              </div>
            </div>
            ${active.messages.map((m) => `
              <div class="turn-card ${state.highlightMsgId === m.id ? 'highlight' : ''}">
                <div class="turn-head">
                  <strong style="color:var(--text-1)">${m.role === 'user' ? T('你', 'User') : esc(active.tool)} · <code>${esc(m.id)}</code></strong>
                  <div class="row">
                    <span>${esc(m.time)}</span>
                    ${m.role === 'assistant' ? `<button class="btn btn-sm" data-act="open-correction" data-sess="${active.id}" data-msg="${m.id}">${T('纠正此消息', 'Correct')}</button>` : ''}
                  </div>
                </div>
                <div class="turn-text">${esc(m.text)}</div>
              </div>`).join('')}
            ${active.corrections.length ? `
              <div class="sec-title"><span>${T('关联纠正意见（点击指回原消息）', 'Corrections (Click to locate message)')}</span></div>
              ${active.corrections.map((c) => `
                <div class="panel panel-pad" style="margin-bottom:8px;background:var(--bg-subtle)">
                  <div class="row-between">
                    <div style="font-size:13px"><strong>${T('纠正', 'Correction')}：</strong>${esc(c.text)}</div>
                    <div class="row">
                      <button class="btn btn-sm" data-act="locate-msg" data-msg="${c.targetMsgId}">${T('指回原消息', 'Locate')} ${esc(c.targetMsgId)}</button>
                      ${c.applied ? `<span class="pill ok">${T('已应用至技能', 'Applied to Skill')}</span>` : `<button class="btn btn-sm btn-primary" data-act="open-session-skill-diff" data-sess="${active.id}" data-cor="${c.id}" data-skill="${c.proposedSkillId}">${T('预览技能差异', 'Preview Skill Diff')}</button>`}
                    </div>
                  </div>
                </div>`).join('')}
            ` : ''}
          ` : '<div style="color:var(--text-3)">无匹配会话</div>'}
        </div>
      </div>
    `;
  }

  function renderSkills(state) {
    const T = global.TM.t;
    const sk = state.skills.find((x) => x.id === state.selectedSkillId) || state.skills[0];
    return `
      <div class="heading">
        <div>
          <h1>${T('技能', 'Skills')}</h1>
          <p>${T('查看实际读写目录、来源、各工具发现结果，以及同名冲突与比较后本地改动保护', 'Inspect actual paths, per-tool discovery, and conflict protection')}</p>
        </div>
      </div>

      <div class="master-detail">
        <div class="panel" style="margin:0">
          ${state.skills.map((s) => `
            <div class="list-row ${sk.id === s.id ? 'selected' : ''}" style="cursor:pointer;display:block" data-act="pick-skill" data-id="${s.id}">
              <div class="row-between" style="margin-bottom:3px"><strong>${esc(s.name)}</strong><span class="pill ${s.nameConflict ? 'danger' : 'purple'}">${s.nameConflict ? T('同名冲突', 'Name Conflict') : esc(s.localVer)}</span></div>
              <div style="font-size:11.5px;color:var(--text-3)"><code>${esc(s.dir)}</code></div>
            </div>`).join('')}
        </div>

        <div class="panel panel-pad" style="margin:0">
          <div class="row-between" style="margin-bottom:10px">
            <div>
              <div style="font-size:16px;font-weight:700">${esc(sk.name)}</div>
              <div style="font-size:12px;color:var(--text-3)">${T('实际目录', 'Directory')}：<code>${esc(sk.dir)}</code> · ${T('来源', 'Source')}：${esc(sk.source)}</div>
            </div>
            <div class="row">
              <button class="btn btn-sm" data-act="compare-skill" data-id="${sk.id}">${T('比较本地与远端', 'Compare Versions')}</button>
              <button class="btn btn-sm" data-act="sync-skill" data-id="${sk.id}" data-dir="push">${T('备份到远端', 'Back Up')}</button>
              <button class="btn btn-sm btn-primary" data-act="sync-skill" data-id="${sk.id}" data-dir="pull">${T('从远端恢复', 'Restore Remote')}</button>
            </div>
          </div>

          ${sk.nameConflict ? `<div class="tbd-box" style="border-color:var(--red);background:var(--red-soft)">⚠️ <strong>${T('检测到同名冲突', 'Duplicate Name Conflict')}</strong>：本机 (${esc(sk.localVer)}) 与远端 (${esc(sk.remoteVer)}) 存在不同内容，请先比较差异再选择方向。</div>` : ''}
          ${sk.localModifiedAfterCompare ? `<div class="tbd-box" style="border-color:var(--red);background:var(--red-soft)">🛑 <strong>${T('比较后本地又有改动', 'Local File Modified After Compare')}</strong>：已自动中止远端覆盖，请重新点击「比较本地与远端」确认。</div>` : ''}

          <div class="grid grid-2" style="margin-bottom:14px">
            <div><div style="font-size:12px;font-weight:700;margin-bottom:4px">本机正文 (${esc(sk.localVer)})</div><div class="code-box">${esc(sk.localContent)}</div></div>
            <div><div style="font-size:12px;font-weight:700;margin-bottom:4px">远端正文 (${esc(sk.remoteVer)})</div><div class="code-box">${esc(sk.remoteContent)}</div></div>
          </div>

          <div class="sec-title"><span>${T('各工具启用与实际发现结果', 'Tool Enablement & Discovery Results')}</span></div>
          <div class="panel" style="margin:0">
            ${['codex', 'claude', 'gemini'].map((tid) => {
              const on = sk.enabledTools.includes(tid);
              return `<div class="list-row">
                <div class="brand-tile ${tid}">${BRAND[tid]}</div>
                <div class="row-body">
                  <div class="row-title">${esc(state.tools[tid].name)}</div>
                  <div class="row-sub">${esc(sk.discoveredBy[tid])}</div>
                </div>
                <button class="switch ${on ? 'on' : ''}" data-act="toggle-skill-tool" data-skill="${sk.id}" data-tool="${tid}"></button>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderSettings(state) {
    const T = global.TM.t;
    const sub = state.clientSettingsSub;
    const dev = state.clients.find((c) => c.id === state.miniClientId) || state.clients[0];

    return `
      <div class="heading"><div><h1>${T('设置', 'Settings')}</h1><p>${T('通用、设备与服务器、本机诊断三级独立归属', 'General, Devices & Server, Local Diagnostics')}</p></div></div>
      <div class="seg">
        <button class="${sub === 'general' ? 'active' : ''}" data-act="client-nav" data-nav="settings" data-sub="general">${T('通用', 'General')}</button>
        <button class="${sub === 'device' ? 'active' : ''}" data-act="client-nav" data-nav="settings" data-sub="device">${T('设备与服务器', 'Devices & Server')}</button>
        <button class="${sub === 'diagnostics' ? 'active' : ''}" data-act="client-nav" data-nav="settings" data-sub="diagnostics">${T('本机诊断', 'Local Diagnostics')}</button>
      </div>

      ${sub === 'general' ? `
        <div class="panel panel-pad">
          <div class="field"><label>${T('显示语言（中 / 英 / 跟随系统）', 'Display Language')}</label>
            <select id="lang-select" class="select" style="max-width:240px">
              <option value="zh" ${state.lang === 'zh' ? 'selected' : ''}>简体中文</option>
              <option value="en" ${state.lang === 'en' ? 'selected' : ''}>English</option>
              <option value="system" ${state.lang === 'system' ? 'selected' : ''}>跟随系统 (System)</option>
            </select>
          </div>
          <div style="font-size:13px;color:var(--text-2);margin-top:12px">版本：<strong>TraceMason Client Mini 0.0.1</strong> · 构建号 <code>Build 32 (macOS Universal)</code></div>
        </div>` : ''}

      ${sub === 'device' ? `
        <div class="tbd-box">📌 <strong>待产品确认 #1</strong>：当本机「零个受管 CLI」时，第 6 天轮换应自动确认还是等待用户手工确认？（当前按待定展示）</div>

        <div class="grid grid-2">
          <div class="panel panel-pad">
            <div class="row-between" style="margin-bottom:8px"><strong>1. 网关设备激活（7 天凭据）</strong><span class="pill ${dev.status === 'active' ? 'ok' : 'danger'}">${esc(dev.status)}</span></div>
            <div style="font-size:12.5px;color:var(--text-3);margin-bottom:10px">入口：<code>${esc(state.miniServerUrl)}</code>（支持 HTTP / HTTPS）<br>会话到期：${esc(dev.sessionExpiresAt)} · 凭据到期：${esc(dev.keyExpiresAt)}</div>
            <div class="row">
              <input id="mini-act-code" class="input" style="flex:1" placeholder="输入 Server 激活码（如 ACT-7315）" value="${esc(state.clients.find((c) => !c.codeUsed)?.activationCode || '')}" />
              <button class="btn btn-primary btn-sm" data-act="mini-activate">激活绑定</button>
            </div>
          </div>

          <div class="panel panel-pad">
            <div class="row-between" style="margin-bottom:8px"><strong>2. 备份服务配对（会话与技能独立凭据）</strong><span class="pill ${state.backupPairing.miniPaired ? 'ok' : 'warn'}">${state.backupPairing.miniPaired ? '已配对' : '未配对'}</span></div>
            <div style="font-size:12.5px;color:var(--text-3);margin-bottom:10px">与设备激活状态分开呈现。最近同步：${esc(state.backupPairing.lastSync)}</div>
            <div class="row">
              <input id="mini-bkp-token" class="input" style="flex:1" value="${esc(state.backupPairing.serverToken)}" />
              <button class="btn btn-primary btn-sm" data-act="mini-pair-backup">确认配对</button>
            </div>
          </div>
        </div>

        <div class="panel panel-pad">
          <div class="row-between" style="margin-bottom:8px">
            <div><strong>7 天凭据轮换状态机（支持刷新重开保留状态）</strong><div style="font-size:12px;color:var(--text-3)">设备：${esc(dev.name)} · 当前代：Gen-${dev.currentGen} · 待确认代：${dev.pendingGen ? 'Gen-' + dev.pendingGen : '无'} · 阶段：<code>${esc(dev.rotationStage)}</code></div></div>
            <div class="row">
              <button class="btn btn-sm" data-act="rot-start" data-dev="${dev.id}" ${dev.pendingGen ? 'disabled' : ''}>1. 发起第 6 天续领</button>
              <button class="btn btn-sm" data-act="rot-idle" data-dev="${dev.id}" ${dev.rotationStage !== 'deferred_busy' ? 'disabled' : ''}>2. CLI 空闲后应用</button>
              <button class="btn btn-sm btn-primary" data-act="rot-verify" data-dev="${dev.id}" ${dev.rotationStage !== 'applied_pending_verify' && dev.rotationStage !== 'verify_failed' ? 'disabled' : ''}>3. CLI 验证并审计退役旧代</button>
            </div>
          </div>
          ${dev.pendingTools.length ? `<div style="font-size:12.5px;color:var(--amber);margin-bottom:6px">待处理工具：${dev.pendingTools.map((x) => `<code>${x}</code>`).join('、')} ${dev.rotationStage === 'deferred_busy' ? '（因活动 CLI 忙碌已延后应用）' : ''}</div>` : ''}
          ${dev.lastError ? `<div style="font-size:12.5px;color:var(--red)">❌ ${esc(dev.lastError)}</div>` : ''}
        </div>` : ''}

      ${sub === 'diagnostics' ? `
        <div class="panel panel-pad">
          <div class="row-between" style="margin-bottom:10px">
            <div><strong>本机只读调试（tm-debug）</strong><div style="font-size:12px;color:var(--text-3)">凭据始终脱敏，关闭后诊断入口立即撤除。</div></div>
            <button class="switch ${state.debugEnabled ? 'on' : ''}" data-act="toggle-debug"></button>
          </div>
          ${state.debugEnabled ? `<div class="code-box">${state.debugLogs.map(esc).join('\n')}</div>` : '<div style="color:var(--text-3)">诊断入口已关闭。</div>'}
        </div>` : ''}
    `;
  }

  global.TMClientViews = {
    render(state) {
      const T = global.TM.t;
      const nav = state.clientNav;
      let body = '';
      if (nav === 'tools') body = renderTools(state);
      else if (nav === 'sessions') body = renderSessions(state);
      else if (nav === 'skills') body = renderSkills(state);
      else body = renderSettings(state);

      return `
        <div class="shell">
          <aside class="sidebar">
            <div class="lights"><i></i><i></i><i></i></div>
            <div class="app-brand"><div class="app-logo">Tm</div><div><strong>TraceMason</strong><span>Client Mini · 0.0.1</span></div></div>
            <div class="nav-sec">${T('主导航', 'Workspace')}</div>
            <button class="nav-item ${nav === 'tools' ? 'active' : ''}" data-act="client-nav" data-nav="tools">${ICONS.tools} ${T('开发工具', 'Developer Tools')}</button>
            <button class="nav-item ${nav === 'sessions' ? 'active' : ''}" data-act="client-nav" data-nav="sessions">${ICONS.chat} ${T('会话', 'Sessions')} <span class="nav-badge num">${state.sessions.length}</span></button>
            <button class="nav-item ${nav === 'skills' ? 'active' : ''}" data-act="client-nav" data-nav="skills">${ICONS.spark} ${T('技能', 'Skills')}</button>
            <div class="side-bottom">
              <button class="nav-item ${nav === 'settings' ? 'active' : ''}" data-act="client-nav" data-nav="settings" data-sub="general">${ICONS.settings} ${T('设置', 'Settings')}</button>
              <div class="device-pill"><i class="dot-live ${state.serverOffline ? 'off' : ''}"></i><span>${state.serverOffline ? T('Server 已断开', 'Server Offline') : 'MacBook Pro · 0.0.1'}</span></div>
            </div>
          </aside>
          <section class="work">
            <header class="work-head"><span>TraceMason Client Mini</span><span>${state.serverOffline ? '离线模式' : esc(state.miniServerUrl)}</span></header>
            <main class="work-main"><div class="work-wrap">${body}</div></main>
          </section>
        </div>
      `;
    },
  };
})(window);
