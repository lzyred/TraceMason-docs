/* TraceMason 0.0.1 — Client Mini Views (Aligned to Unified Clock, LiveConfig Rotation & Monotonic Session Versioning) */
(function (global) {
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const BRAND = {
    codex: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
    claude: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M4.93 4.93l14.14 14.14M2 12h20M4.93 19.07L19.07 4.93"/></svg>',
    gemini: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2z"/></svg>',
  };

  const ICONS = {
    tools: '<svg class="ico" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
    chat: '<svg class="ico" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    spark: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/></svg>',
    settings: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>',
  };

  function toolStatusLabel(state, t) {
    const tr = global.TM.tr;
    if (!t.cliInstalled) return tr('stUninstalled');
    if (t.configReadState === 'empty') return tr('stEmpty');
    if (t.configReadState === 'external_modified') return tr('stExternal');
    return tr('stMatched');
  }

  function authModeBadge(mode) {
    if (mode === 'auth_json_key') return 'config.toml + auth.json';
    if (mode === 'inline_bearer') return 'config.toml 内联令牌';
    if (mode === 'official_oauth') return 'auth.json OAuth';
    return '';
  }

  function renderTools(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);
    const tool = state.tools[state.selectedTool];
    // Hero ALWAYS reads from last disk readback (tool.liveConfig), NEVER from unapplied draft edits!
    const live = tool.cliInstalled && tool.configReadState === 'matched' && tool.liveConfig ? tool.liveConfig : null;
    const draftRoute = live && tool.activeRouteId ? tool.routes.find((r) => r.id === tool.activeRouteId) : null;
    const pendingDraft = global.TM.hasPendingDraft(tool);
    const importCount = state.importCandidates.filter((c) => c.tool === tool.id && !c.imported).length;
    const verifyIsStale = tool.lastVerify && tool.lastVerify.configRevision !== tool.configRevision;

    return `
      <div class="heading">
        <div>
          <h1>${tr('navTools')} · ${esc(tool.name)}</h1>
          <p>${tr('', '配置目录', 'Config dir')}${sep}<code>${esc(tool.configDir)}</code> · ${tr('', '检测路径', 'Binary')}${sep}<code>${esc(tool.binaryPath)}</code></p>
        </div>
        <div class="row">
          <button type="button" class="btn" data-act="open-import" data-tool="${tool.id}">${tr('importRoutes')}${importCount ? ` (${importCount})` : ''}</button>
          <button type="button" class="btn" data-act="open-route-editor" data-tool="${tool.id}">${tr('addRoute')}</button>
          ${tool.restorePoints.length ? `<button type="button" class="btn" data-act="restore-snapshot" data-tool="${tool.id}">${tr('restorePrev')} (${tool.restorePoints.length})</button>` : ''}
        </div>
      </div>

      <div class="seg" role="tablist" aria-label="${tr('navTools')}">
        ${Object.values(state.tools).map((t) => `
          <button type="button" role="tab" aria-selected="${t.id === tool.id}" class="${t.id === tool.id ? 'active' : ''}" data-act="select-tool" data-tool="${t.id}">
            ${esc(t.name)} · ${esc(toolStatusLabel(state, t))}
          </button>`).join('')}
      </div>

      ${!tool.cliInstalled ? `
        <div class="callout warn">
          <div class="row-between">
            <div>
              <strong>${esc(tool.name)} ${tr('stUninstalled')}</strong>
              <div style="margin-top:4px">${tr('', '安装命令', 'Install command')}${sep}<code>${esc(tool.installCmd)}</code></div>
              ${tool.lastInstallError ? `<div style="color:var(--red);margin-top:4px">${esc(tool.lastInstallError)}</div>` : ''}
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-act="install-redetect" data-tool="${tool.id}">${tr('', '安装并重新检测', 'Install & Re-detect')}</button>
          </div>
        </div>` : ''}

      ${tool.lastWrite && !tool.lastWrite.ok ? `
        <div class="callout danger">
          <strong>${tr('', '上次写入失败并已回滚', 'Last write failed and rolled back')}</strong> (${esc(tool.lastWrite.time)})<br/>
          <span>${esc(tool.lastWrite.error)}</span>
        </div>` : ''}

      ${pendingDraft && draftRoute ? `
        <div class="callout warn">
          <div class="row-between">
            <div>
              <strong>${tr('', '当前线路有未应用草稿（待应用）', 'Pending unapplied draft on active route')}</strong>
              <div style="font-size:12px;margin-top:3px">
                ${tr('', '磁盘实际生效', 'Live on disk')}${sep}<code>${esc(live.model)}</code> (${esc(live.mode)}) →
                ${tr('', '草稿待写入', 'Draft')}${sep}<code>${esc(draftRoute.model)}</code> (${esc(draftRoute.mode)})
              </div>
            </div>
            <div class="row">
              <button type="button" class="btn btn-sm" data-act="discard-draft" data-tool="${tool.id}">${tr('', '放弃草稿', 'Discard')}</button>
              <button type="button" class="btn btn-sm btn-primary" data-act="open-file-preview" data-tool="${tool.id}" data-route="${draftRoute.id}" data-apply="1">${tr('', '预览并应用', 'Preview & Apply')}</button>
            </div>
          </div>
        </div>` : ''}

      ${live ? `
        <div class="hero">
          <div class="hero-top">
            <div class="row">
              <span class="pill ${live.mode === 'managed' ? 'ok' : 'blue'}">${live.mode === 'managed' ? tr('managedBadge') : tr('directBadge')}</span>
              ${live.mode === 'managed' ? `<span class="pill purple">Gen-${esc(live.gatewayKeyGen)}</span>` : ''}
              ${authModeBadge(live.authMode) ? `<span class="pill">${esc(authModeBadge(live.authMode))}</span>` : ''}
              ${pendingDraft ? `<span class="pill warn">${tr('', '有草稿待应用', 'Draft Pending')}</span>` : ''}
            </div>
            <span style="font-size:12px;color:#a1a1aa">${esc(tool.cliVersion)} · rev ${tool.configRevision} · ${tool.lastWrite && tool.lastWrite.ok ? tr('', `磁盘回读 (${tool.lastWrite.readbackHash})`, `Disk readback (${tool.lastWrite.readbackHash})`) : tr('', '磁盘回读一致', 'Disk matched')}</span>
          </div>
          <h2>${esc(live.name)}</h2>
          <div class="hero-meta">
            <span>${tr('', '磁盘生效模型', 'Live Model')}${sep}<strong>${esc(live.model)}</strong></span>
            <span>${tr('', '地址', 'Endpoint')}${sep}<code>${esc(live.baseUrl)}</code></span>
            ${live.mode === 'managed' ? `<span>${tr('', '绑定设备 / 代次', 'Device / Gen')}${sep}<code>${esc(live.deviceId || '—')}</code> · <strong>Gen-${esc(live.gatewayKeyGen)}</strong></span>` : ''}
          </div>
          <div class="route-bar">
            <span class="route-node">${esc(tool.name)} CLI</span>
            <i class="route-line"></i>
            ${live.mode === 'managed' ? `<span class="route-node"><i class="route-dot"></i>${tr('', 'TraceMason 网关', 'TraceMason Gateway')}</span><i class="route-line"></i>` : ''}
            <span class="route-node">${live.mode === 'managed' ? tr('', '上游模型', 'Upstream Model') : tr('', '直连上游', 'Direct Upstream')}</span>
          </div>
          <div class="hero-actions">
            <button type="button" class="btn-hero solid" data-act="cli-verify" data-tool="${tool.id}" data-payload="normal">${tr('verifyCli')}</button>
            ${live.mode === 'managed' ? `<button type="button" class="btn-hero" data-act="open-privacy-test" data-tool="${tool.id}">${tr('privacyTest')}</button>` : ''}
            <button type="button" class="btn-hero" data-act="open-disk-files" data-tool="${tool.id}">${tr('', '查看当前磁盘文件', 'Inspect Disk Files')}</button>
          </div>
        </div>` : `
        <div class="panel panel-pad">
          <div class="row-between">
            <div>
              <strong>${!tool.cliInstalled ? tr('', '请先安装本机 CLI', 'Install CLI first') : tool.configReadState === 'external_modified' ? tr('', '检测到配置文件被外部改写（未匹配任何已保存线路）', 'Config modified externally (unmatched)') : tr('', '当前工具尚未写入 API 配置', 'No active API configuration')}</strong>
              <div class="row-sub">${tr('', '你可以从本机/CC Switch 导入、手工新增线路，或在下方选择一条线路预览并应用。', 'Import from CC Switch, add a route manually, or apply a route below.')}</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-act="open-route-editor" data-tool="${tool.id}">${tr('addRoute')}</button>
          </div>
        </div>`}

      ${tool.lastVerify ? `
        <div class="panel panel-pad" style="border-color:${verifyIsStale ? 'var(--border-strong)' : tool.lastVerify.ok ? 'var(--green)' : 'var(--red)'}">
          <div class="row-between" style="margin-bottom:6px">
            <div class="row">
              <span class="pill ${verifyIsStale ? 'warn' : tool.lastVerify.ok ? 'ok' : 'danger'}">${verifyIsStale ? tr('', '历史验证（线路已变更）', 'Historical (Route Changed)') : esc(tr(tool.lastVerify.disposition, tool.lastVerify.disposition, tool.lastVerify.disposition))}</span>
              <strong>${esc(tool.lastVerify.routeName)}</strong>
              ${tool.lastVerify.keyGen !== undefined && tool.lastVerify.mode === 'managed' ? `<span class="pill">Gen-${esc(tool.lastVerify.keyGen)}</span>` : ''}
              ${tool.lastVerify.reqId ? `<code>${esc(tool.lastVerify.reqId)}</code>` : ''}
            </div>
            <div class="row">
              <span class="pill num">${tr('', '上游调用', 'Upstream')}${sep}+${tool.lastVerify.upstreamDelta}</span>
              ${tool.lastVerify.recoveryAction === 'open-device-settings' ? `<button type="button" class="btn btn-sm btn-primary" data-act="client-nav" data-nav="settings" data-sub="device">${tr('', '前往续领 / 重新绑定', 'Renew / Re-bind')}</button>` : ''}
              ${tool.lastVerify.mode === 'managed' && tool.lastVerify.reqId && tool.lastVerify.kind !== 'admission_rejected' ? `<button type="button" class="btn btn-sm" data-act="inspect-audit" data-req="${esc(tool.lastVerify.reqId)}" data-tool="${tool.id}">${tr('viewAuditLink')}</button>` : ''}
            </div>
          </div>
          <div style="font-size:13px;color:var(--text-2)">${esc(tool.lastVerify.message)}</div>
          ${tool.lastVerify.forwardedPreview ? `<div style="font-size:12px;color:var(--text-3);margin-top:4px">${tr('', '实际外发副本', 'Forwarded payload')}${sep}<code>${esc(tool.lastVerify.forwardedPreview)}</code></div>` : ''}
        </div>` : ''}

      <div class="sec-title"><span>${tr('', '已保存线路', 'Saved Routes')} (${tool.routes.length})</span><span style="font-weight:500;color:var(--text-3)">${tr('', '编辑先存草稿；切换或应用草稿前均展示逐文件 Diff 并保留用户自定义字段', 'Edits save as draft; preview per-file diff before applying')}</span></div>
      ${tool.routes.length ? `
        <div class="panel">
          ${tool.routes.map((r) => {
            const isCur = live && r.id === tool.activeRouteId;
            const curHasDraft = isCur && pendingDraft;
            return `<div class="list-row ${isCur ? 'selected' : ''}">
              <div class="brand-tile lg ${tool.id}">${BRAND[tool.id]}</div>
              <div class="row-body">
                <div class="row-title">
                  ${esc(r.name)}
                  ${isCur ? `<span class="pill ok">${tr('activeBadge')}</span>` : ''}
                  ${curHasDraft ? `<span class="pill warn">${tr('', '待应用', 'Pending Apply')}</span>` : ''}
                  <span class="pill ${r.mode === 'managed' ? 'purple' : 'blue'}">${r.mode === 'managed' ? tr('managedBadge') : tr('directBadge')}</span>
                  ${authModeBadge(r.authMode) ? `<span class="pill">${esc(authModeBadge(r.authMode))}</span>` : ''}
                  ${!r.hasCredential && r.mode !== 'managed' && r.authMode !== 'official_oauth' ? `<span class="pill danger">${tr('missingCredBadge')}</span>` : ''}
                </div>
                <div class="row-sub"><code>${esc(r.baseUrl)}</code> · <code>${esc(r.model)}</code></div>
              </div>
              <div class="row">
                <button type="button" class="btn btn-sm" data-act="open-route-editor" data-tool="${tool.id}" data-route="${r.id}">${!r.hasCredential && r.mode !== 'managed' && r.authMode !== 'official_oauth' ? tr('', '补填凭据', 'Add Key') : tr('editRoute')}</button>
                <button type="button" class="btn btn-sm" data-act="open-file-preview" data-tool="${tool.id}" data-route="${r.id}">${tr('previewFiles')}</button>
                ${curHasDraft
                  ? `<button type="button" class="btn btn-sm" data-act="discard-draft" data-tool="${tool.id}">${tr('', '放弃', 'Discard')}</button>
                     <button type="button" class="btn btn-sm btn-primary" data-act="open-file-preview" data-tool="${tool.id}" data-route="${r.id}" data-apply="1">${tr('', '预览并应用', 'Apply Draft')}</button>`
                  : (!isCur ? `<button type="button" class="btn btn-sm btn-primary" data-act="open-file-preview" data-tool="${tool.id}" data-route="${r.id}" data-apply="1" ${!tool.cliInstalled ? 'disabled' : ''}>${tr('switchRoute')}</button>` : '')}
              </div>
            </div>`;
          }).join('')}
        </div>` : `<div class="panel panel-pad" style="color:var(--text-3)">${tr('', '暂无已保存线路，可点击右上角「手工新增」或「导入线路」。', 'No saved routes yet. Add or import a route above.')}</div>`}
    `;
  }

  function renderSessions(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);
    const q = (state.sessionQuery || '').trim().toLowerCase();
    const projects = [...new Set(state.sessions.map((s) => s.project))];

    const list = state.sessions.filter((s) => {
      if (state.serverOffline && !s.local) return false;
      if (state.sessionFilterTool !== 'all' && s.tool !== state.sessionFilterTool) return false;
      if (state.sessionFilterProject !== 'all' && s.project !== state.sessionFilterProject) return false;
      if (state.sessionFilterSource === 'local' && !s.local) return false;
      if (state.sessionFilterSource === 'cloud' && !s.cloud) return false;
      if (state.sessionFilterRecency !== 'all' && s.recency !== state.sessionFilterRecency) return false;
      if (!q) return true;
      return s.title.toLowerCase().includes(q)
        || s.project.toLowerCase().includes(q)
        || s.id.toLowerCase().includes(q)
        || s.messages.some((m) => m.text.toLowerCase().includes(q));
    });
    const active = list.find((s) => s.id === state.selectedSessionId) || null;

    return `
      <div class="heading">
        <div>
          <h1>${tr('navSessions')} <span class="pill num">${list.length} / ${state.sessions.length}</span></h1>
          <p>${state.serverOffline ? tr('', '当前已断开 Server，仅展示本机可用会话', 'Server offline — showing local sessions only') : tr('', '支持按工具、项目、来源、时间与消息正文全文检索', 'Filter by tool, project, source, recency, and full message body')}</p>
        </div>
        <div class="row">
          <select id="sf-tool" class="select" aria-label="${tr('', '按工具筛选', 'Filter by tool')}" style="width:110px">
            <option value="all">${tr('', '全部工具', 'All tools')}</option>
            <option value="codex" ${state.sessionFilterTool==='codex'?'selected':''}>Codex</option>
            <option value="claude" ${state.sessionFilterTool==='claude'?'selected':''}>Claude Code</option>
            <option value="gemini" ${state.sessionFilterTool==='gemini'?'selected':''}>Gemini CLI</option>
          </select>
          <select id="sf-proj" class="select" aria-label="${tr('', '按项目筛选', 'Filter by project')}" style="width:130px">
            <option value="all">${tr('', '全部项目', 'All projects')}</option>
            ${projects.map((p) => `<option value="${esc(p)}" ${state.sessionFilterProject===p?'selected':''}>${esc(p)}</option>`).join('')}
          </select>
          <select id="sf-src" class="select" aria-label="${tr('', '按来源筛选', 'Filter by source')}" style="width:105px">
            <option value="all">${tr('', '全部来源', 'All sources')}</option>
            <option value="local" ${state.sessionFilterSource==='local'?'selected':''}>${tr('localOnly')}</option>
            <option value="cloud" ${state.sessionFilterSource==='cloud'?'selected':''}>${tr('remoteOnly')}</option>
          </select>
          <select id="sf-rec" class="select" aria-label="${tr('', '按时间筛选', 'Filter by recency')}" style="width:98px">
            <option value="all">${tr('', '全部时间', 'Any time')}</option>
            <option value="today" ${state.sessionFilterRecency==='today'?'selected':''}>${tr('', '今天', 'Today')}</option>
            <option value="week" ${state.sessionFilterRecency==='week'?'selected':''}>${tr('', '近 7 天', '7 days')}</option>
          </select>
          <input id="sess-search" class="input" style="width:190px" placeholder="${tr('', '搜索标题或消息正文...', 'Search title or message...')}" value="${esc(state.sessionQuery)}" />
        </div>
      </div>

      <div class="master-detail">
        <div class="panel scroll-list" data-scroll-key="client-sess-list" style="margin:0">
          ${list.length ? list.map((s) => {
            const matchedMsg = q ? s.messages.find((m) => m.text.toLowerCase().includes(q)) : null;
            return `<button type="button" class="list-pick ${active && active.id === s.id ? 'selected' : ''}" data-act="pick-session" data-id="${s.id}">
              <div style="font-weight:650;font-size:13px;margin-bottom:3px">${esc(s.title)}</div>
              <div class="row-between" style="font-size:11.5px;color:var(--text-3)">
                <span>${esc(s.project)} · ${esc(s.tool)}</span>
                <span class="num">${esc(s.time.slice(5))}</span>
              </div>
              <div class="row-between" style="margin-top:4px">
                <span style="font-size:11px;color:var(--text-3)">${esc(s.device)}${s.remoteLatestVersion ? ` · 远端 v${s.remoteLatestVersion}` : ''}</span>
                <span class="pill ${s.local && s.cloud ? 'ok' : s.local ? 'blue' : 'purple'}">${s.local && s.cloud ? tr('syncedBoth') : s.local ? tr('localOnly') : tr('remoteOnly')}</span>
              </div>
              ${matchedMsg ? `<div class="snippet">${tr('', '正文命中', 'Match')}${sep}${esc(matchedMsg.text)}</div>` : ''}
            </button>`;
          }).join('') : `<div class="panel-pad" style="color:var(--text-3)">${tr('', '没有匹配的会话。', 'No matching sessions.')}</div>`}
        </div>

        <div class="panel panel-pad detail-pane" data-scroll-key="client-sess-detail" style="margin:0">
          ${active ? `
            <div class="row-between" style="padding-bottom:12px;border-bottom:1px solid var(--border);margin-bottom:12px">
              <div>
                <div style="font-size:16px;font-weight:700">${esc(active.title)}</div>
                <div style="font-size:12px;color:var(--text-3)">${esc(active.project)} · ${esc(active.tool)} · <code>${esc(active.dir)}</code> · <code>${esc(active.id)}</code></div>
              </div>
              <div class="row">
                ${!active.local
                  ? `<button type="button" class="btn btn-primary btn-sm" data-act="fetch-session" data-id="${active.id}">${tr('', '1. 取回至本机', '1. Download Local')}</button>`
                  : `<button type="button" class="btn btn-primary btn-sm" data-act="launch-session" data-id="${active.id}">${tr('', '在原 CLI 继续', 'Resume in CLI')}</button>`}
                ${active.local ? `<button type="button" class="btn btn-sm" data-act="append-msg" data-id="${active.id}">${tr('', '补充消息', 'Add Message')}</button>` : ''}
                ${active.local && active.hasUnsavedLocalChanges
                  ? `<button type="button" class="btn btn-sm btn-primary" data-act="backup-session" data-id="${active.id}">${active.cloud ? tr('', `备份新版 (base v${active.lastSeenRemoteVersion})`, `Back Up (base v${active.lastSeenRemoteVersion})`) : tr('', '备份此会话', 'Back Up')}</button>`
                  : (active.local && active.cloud ? `<button type="button" class="btn btn-sm" data-act="backup-session" data-id="${active.id}">${tr('', '重发提交 (验幂等)', 'Retry Submit')}</button>` : '')}
              </div>
            </div>

            <div class="row" style="margin-bottom:10px;gap:6px">
              <span class="pill blue">${tr('', '远端最新', 'Remote Latest')}${sep}${active.remoteLatestVersion ? `v${active.remoteLatestVersion}` : tr('', '无', 'None')}</span>
              <span class="pill">${tr('', '上次所见基准', 'Last Seen Base')}${sep}v${active.lastSeenRemoteVersion || 0}</span>
              <span class="pill ${active.restoredFromVersion ? 'purple' : ''}">${tr('', '本次恢复来源', 'Restored From')}${sep}${active.restoredFromVersion ? `v${active.restoredFromVersion}` : '—'}</span>
              <span class="pill ${active.hasUnsavedLocalChanges ? 'warn' : 'ok'}">${active.hasUnsavedLocalChanges ? tr('', '本地有未备份修改', 'Unsaved Local Changes') : tr('', '本地已同步', 'Synced')}</span>
            </div>

            ${active.lastBackupConflict ? `
              <div class="callout danger">
                <div class="row-between">
                  <div>
                    <strong>HTTP 409 · ${tr('', '远端版本冲突（另一设备已抢先提交）', 'Backup Conflict (Concurrent Commit)')}</strong>
                    <div style="font-size:12px;margin-top:2px">${tr('', `本机提交基准为 v${active.lastBackupConflict.expectedBase}，但「${active.lastBackupConflict.remoteDevice}」已推进至远端 v${active.lastBackupConflict.actualRemoteLatest}。`, `Expected base v${active.lastBackupConflict.expectedBase}, but ${active.lastBackupConflict.remoteDevice} committed v${active.lastBackupConflict.actualRemoteLatest}.`)}</div>
                  </div>
                  <button type="button" class="btn btn-sm btn-primary" data-act="open-sess-conflict" data-id="${active.id}">${tr('', '重新比较差异', 'Compare & Resolve')}</button>
                </div>
              </div>` : ''}

            ${active.lastBackupReceipt ? `
              <div class="callout ok">
                ${active.lastBackupReceipt.idempotent
                  ? tr('', `同内容提交幂等返回：服务端保持同一版本 v${active.lastBackupReceipt.rev}（未重复递增，${active.lastBackupReceipt.time}）`, `Idempotent retry returned same version v${active.lastBackupReceipt.rev} (${active.lastBackupReceipt.time})`)
                  : tr('', `备份已提交：服务端分配新版本 v${active.lastBackupReceipt.rev}（提交基准 v${active.lastBackupReceipt.base} · ${active.lastBackupReceipt.time}）`, `Backup stored as v${active.lastBackupReceipt.rev} (base v${active.lastBackupReceipt.base} · ${active.lastBackupReceipt.time})`)}
              </div>` : ''}

            ${active.resumeStep && active.resumeStep.error ? `
              <div class="callout danger">
                <div class="row-between">
                  <span>${esc(active.resumeStep.error)}</span>
                  ${active.resumeStep.stage === 'fetch_failed'
                    ? `<button type="button" class="btn btn-sm" data-act="fetch-session" data-id="${active.id}">${tr('retry')}</button>`
                    : `<button type="button" class="btn btn-sm" data-act="launch-session" data-id="${active.id}">${tr('', '重试启动 CLI', 'Retry Launch')}</button>`}
                </div>
              </div>` : ''}

            ${active.backupVersions.length > 0 ? `
              <div class="row" style="margin-bottom:10px;font-size:12px;color:var(--text-3)">
                <span>${tr('', '远端历史版本（均可随时取回）', 'Remote History')}${sep}</span>
                ${active.backupVersions.map((bv) => `<button type="button" class="btn btn-sm" data-act="open-restore-sess" data-id="${active.id}" data-rev="${bv.rev}">v${bv.rev} (${bv.msgCount}${tr('', '条', ' msgs')})</button>`).join('')}
              </div>` : ''}

            ${active.messages.map((m) => `
              <div class="turn-card ${state.highlightMsgId === m.id ? 'highlight' : ''}">
                <div class="turn-head">
                  <strong style="color:var(--text-1)">${m.role === 'user' ? tr('', '你', 'User') : esc(active.tool)} · <code>${esc(m.id)}</code></strong>
                  <div class="row">
                    <span>${esc(m.time)}</span>
                    ${m.role === 'assistant' ? `<button type="button" class="btn btn-sm" data-act="open-correction" data-sess="${active.id}" data-msg="${m.id}">${tr('', '纠正此消息', 'Correct')}</button>` : ''}
                  </div>
                </div>
                <div class="turn-text">${esc(m.text)}</div>
              </div>`).join('')}

            ${active.corrections.length ? `
              <div class="sec-title"><span>${tr('', '已记录纠正（点击指回原消息）', 'Corrections')}</span></div>
              ${active.corrections.map((c) => {
                const targetSk = c.targetSkillId ? state.skills.find((x) => x.id === c.targetSkillId) : null;
                return `<div class="callout" style="margin-bottom:8px">
                  <div class="row-between">
                    <div style="font-size:12.5px">
                      <strong>${tr('', '纠正', 'Note')}${sep}</strong>${esc(c.text)}
                      <div style="font-size:11.5px;color:var(--text-3);margin-top:2px">${targetSk ? `${tr('', '目标技能', 'Target skill')}${sep}${esc(targetSk.name)}` : tr('', '仅保留纠正记录', 'Record only')}</div>
                    </div>
                    <div class="row">
                      <button type="button" class="btn btn-sm" data-act="locate-msg" data-msg="${c.targetMsgId}">${tr('', '定位', 'Locate')} ${esc(c.targetMsgId)}</button>
                      ${targetSk ? (c.applied ? `<span class="pill ok">${tr('', '已应用', 'Applied')}</span>` : `<button type="button" class="btn btn-sm btn-primary" data-act="open-session-skill-diff" data-sess="${active.id}" data-cor="${c.id}">${tr('', '预览技能差异', 'Preview Diff')}</button>`) : ''}
                    </div>
                  </div>
                </div>`;
              }).join('')}` : ''}
          ` : `<div style="color:var(--text-3)">${tr('', '请从左侧选择一条会话查看消息。', 'Select a session from the left list.')}</div>`}
        </div>
      </div>
    `;
  }

  function renderSkills(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);
    const q = (state.skillQuery || '').trim().toLowerCase();

    if (state.skillScanState === 'scanning') {
      return `<div class="heading"><div><h1>${tr('navSkills')}</h1></div></div><div class="panel panel-pad">${tr('', '正在扫描 ~/.tracemason/skills 目录...', 'Scanning ~/.tracemason/skills...')}</div>`;
    }
    if (state.skillScanState === 'unreadable') {
      return `<div class="heading"><div><h1>${tr('navSkills')}</h1></div></div><div class="callout danger"><div class="row-between"><span>${tr('', '无法读取技能目录 ~/.tracemason/skills（权限不足）', 'Cannot read ~/.tracemason/skills (permission denied)')}</span><button type="button" class="btn btn-sm" data-act="skill-rescan-ready">${tr('retry')}</button></div></div>`;
    }
    const visibleSkills = state.skillScanState === 'empty' ? [] : state.skills.filter((s) => {
      if (state.skillFilterSource !== 'all' && s.source !== state.skillFilterSource) return false;
      if (state.skillFilterTool !== 'all' && !s.toolsState[state.skillFilterTool]?.enabled) return false;
      return !q || s.name.toLowerCase().includes(q) || s.localContent.toLowerCase().includes(q);
    });
    const sk = visibleSkills.find((x) => x.id === state.selectedSkillId) || null;
    const localChangedAfterCompare = sk && sk.comparedHashes && sk.localHash !== sk.comparedHashes.localHash;
    const remoteChangedAfterCompare = sk && sk.comparedHashes && sk.remoteHash !== sk.comparedHashes.remoteHash;

    return `
      <div class="heading">
        <div>
          <h1>${tr('navSkills')} <span class="pill num">${visibleSkills.length}</span></h1>
          <p>${tr('', '查看读写目录、比较双方摘要、解决冲突，并分别确认写入与 CLI 实际发现结果', 'Inspect paths, compare hashes before sync, and verify write vs CLI discovery')}</p>
        </div>
        <div class="row">
          <select id="sk-src" class="select" aria-label="${tr('', '按来源筛选', 'Filter by source')}" style="width:110px">
            <option value="all">${tr('', '全部来源', 'All sources')}</option>
            <option value="both" ${state.skillFilterSource==='both'?'selected':''}>${tr('syncedBoth')}</option>
            <option value="local" ${state.skillFilterSource==='local'?'selected':''}>${tr('localOnly')}</option>
          </select>
          <select id="sk-tool" class="select" aria-label="${tr('', '按启用工具筛选', 'Filter by tool')}" style="width:115px">
            <option value="all">${tr('', '全部工具', 'All tools')}</option>
            <option value="codex" ${state.skillFilterTool==='codex'?'selected':''}>Codex</option>
            <option value="claude" ${state.skillFilterTool==='claude'?'selected':''}>Claude Code</option>
            <option value="gemini" ${state.skillFilterTool==='gemini'?'selected':''}>Gemini CLI</option>
          </select>
          <input id="sk-search" class="input" style="width:180px" placeholder="${tr('', '搜索技能名或正文...', 'Search skill or body...')}" value="${esc(state.skillQuery)}" />
        </div>
      </div>

      ${visibleSkills.length === 0 ? `
        <div class="panel panel-pad">
          <div class="row-between">
            <div><strong>${tr('', '当前技能库为空或无匹配项', 'Skill library is empty or no matches')}</strong><div class="row-sub"><code>~/.tracemason/skills</code></div></div>
            <button type="button" class="btn btn-primary btn-sm" data-act="skill-rescan-ready">${tr('', '重新扫描目录', 'Rescan Directory')}</button>
          </div>
        </div>` : `
        <div class="master-detail">
          <div class="panel scroll-list" data-scroll-key="client-skill-list" style="margin:0">
            ${visibleSkills.map((s) => `
              <button type="button" class="list-pick ${sk && sk.id === s.id ? 'selected' : ''}" data-act="pick-skill" data-id="${s.id}">
                <div class="row-between" style="margin-bottom:3px">
                  <strong>${esc(s.name)}</strong>
                  <span class="pill ${s.nameConflict ? 'danger' : 'purple'}">${s.nameConflict ? tr('', '同名冲突', 'Conflict') : esc(s.localVer)}</span>
                </div>
                <div style="font-size:11.5px;color:var(--text-3)"><code>${esc(s.dir)}</code></div>
              </button>`).join('')}
          </div>

          <div class="panel panel-pad detail-pane" data-scroll-key="client-skill-detail" style="margin:0">
            ${sk ? `
              <div class="row-between" style="margin-bottom:10px">
                <div>
                  <div style="font-size:16px;font-weight:700">${esc(sk.name)}</div>
                  <div style="font-size:12px;color:var(--text-3)">${tr('', '读写目录', 'Path')}${sep}<code>${esc(sk.dir)}</code></div>
                </div>
                <div class="row">
                  <button type="button" class="btn btn-sm" data-act="compare-skill" data-id="${sk.id}">${tr('', '比较版本', 'Compare')}</button>
                  <button type="button" class="btn btn-sm" data-act="sync-skill" data-id="${sk.id}" data-dir="push" ${!sk.comparedHashes ? 'disabled' : ''}>${tr('', '备份到远端', 'Upload')}</button>
                  <button type="button" class="btn btn-sm btn-primary" data-act="sync-skill" data-id="${sk.id}" data-dir="pull" ${!sk.comparedHashes ? 'disabled' : ''}>${tr('', '从远端恢复', 'Restore')}</button>
                </div>
              </div>

              ${sk.nameConflict ? `
                <div class="callout danger">
                  <div class="row-between">
                    <span><strong>${tr('', '同名冲突', 'Name Conflict')}</strong>${sep}${tr('', '本机与远端存在同名不同内容，请选择处理方式：', 'Local and remote differ under the same name:')}</span>
                    <div class="row">
                      <button type="button" class="btn btn-sm" data-act="compare-skill" data-id="${sk.id}">${tr('', '重新比较', 'Re-compare')}</button>
                      <button type="button" class="btn btn-sm" data-act="skill-save-as" data-id="${sk.id}">${tr('', '远端另存为新技能', 'Save Remote Copy')}</button>
                    </div>
                  </div>
                </div>` : ''}
              ${localChangedAfterCompare ? `<div class="callout danger">${tr('', '比较后本机文件已变动（摘要不一致），已阻止覆盖，请重新比较。', 'Local changed after compare; sync blocked. Re-compare first.')}</div>` : ''}
              ${remoteChangedAfterCompare ? `<div class="callout danger">${tr('', '比较后远端版本已变动（摘要不一致），已阻止覆盖，请重新比较。', 'Remote changed after compare; sync blocked. Re-compare first.')}</div>` : ''}

              <div class="grid grid-2" style="margin-bottom:14px">
                <div><div style="font-size:12px;font-weight:700;margin-bottom:4px">${tr('', '本机正文', 'Local')} (${esc(sk.localVer)} · <code>${esc(sk.localHash)}</code>)</div><div class="code-box">${esc(sk.localContent)}</div></div>
                <div><div style="font-size:12px;font-weight:700;margin-bottom:4px">${tr('', '远端正文', 'Remote')} (${esc(sk.remoteVer)} · <code>${esc(sk.remoteHash)}</code>)</div><div class="code-box">${esc(sk.remoteContent)}</div></div>
              </div>

              <div class="sec-title"><span>${tr('', '各工具启用、写入与 CLI 实际发现状态', 'Tool Enablement, Disk Write & CLI Scan')}</span></div>
              <div class="panel" style="margin:0">
                ${['codex', 'claude', 'gemini'].map((tid) => {
                  const ts = sk.toolsState[tid];
                  return `<div class="list-row">
                    <div class="brand-tile ${tid}">${BRAND[tid]}</div>
                    <div class="row-body">
                      <div class="row-title">
                        ${esc(state.tools[tid].name)}
                        <span class="pill ${ts.writeStatus === 'ok' ? 'ok' : ts.writeStatus === 'unwritable' ? 'danger' : ''}">${tr('', '写入', 'Write')}${sep}${esc(ts.writeStatus)}</span>
                        <span class="pill ${ts.scanStatus === 'discovered' ? 'ok' : ts.scanStatus === 'cli_missing' || ts.scanStatus === 'not_found' ? 'danger' : ''}">${tr('', 'CLI 发现', 'Scan')}${sep}${esc(ts.scanStatus)}</span>
                      </div>
                      <div class="row-sub"><code>${esc(ts.path)}</code></div>
                    </div>
                    <div class="row">
                      ${ts.enabled ? `<button type="button" class="btn btn-sm" data-act="rescan-skill-tool" data-skill="${sk.id}" data-tool="${tid}">${tr('', '重扫', 'Rescan')}</button>` : ''}
                      <button type="button" role="switch" aria-checked="${ts.enabled}" aria-label="${esc(state.tools[tid].name)} ${esc(sk.name)}" class="switch ${ts.enabled ? 'on' : ''}" data-act="toggle-skill-tool" data-skill="${sk.id}" data-tool="${tid}"></button>
                    </div>
                  </div>`;
                }).join('')}
              </div>
            ` : `<div style="color:var(--text-3)">${tr('', '请从左侧选择一个技能查看详情。', 'Select a skill from the list.')}</div>`}
          </div>
        </div>`}
    `;
  }

  function renderSettings(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);
    const sub = state.clientSettingsSub;
    const dev = state.miniClientId ? state.clients.find((c) => c.id === state.miniClientId) || null : null;
    const now = global.TM.getSimNowMs();
    const activeKey = dev ? global.TM.findActiveGeneration(dev) : null;
    const sessionExpired = dev && dev.status === 'active' && (!dev.sessionExpiresAtMs || now >= dev.sessionExpiresAtMs);
    const keyExpired = activeKey && now >= activeKey.expiresAtMs;
    const liveTargets = dev ? global.TM.getManagedLiveTargets(dev.id) : [];
    const rotElig = dev && dev.status === 'active' ? global.TM.getRotationEligibility(dev, { expectedGen: dev.currentGen }) : null;
    const pendingGensCount = dev ? (dev.generations || []).filter((g) => g.status === 'pending' && Math.floor(g.expiresAtMs / 1000) > Math.floor(now / 1000)).length : 0;
    const startBtnDisabled = !rotElig || rotElig.code === 'rotation_unavailable' || rotElig.code === 'rotation_pending' || rotElig.code === 'offline';

    return `
      <div class="heading"><div><h1>${tr('navSettings')}</h1><p>${tr('', '通用设置、设备与服务器连接、本机只读诊断', 'General, Devices & Server, Local Diagnostics')}</p></div></div>
      <div class="seg" role="tablist">
        <button type="button" role="tab" aria-selected="${sub === 'general'}" class="${sub === 'general' ? 'active' : ''}" data-act="client-nav" data-nav="settings" data-sub="general">${tr('setGeneral')}</button>
        <button type="button" role="tab" aria-selected="${sub === 'device'}" class="${sub === 'device' ? 'active' : ''}" data-act="client-nav" data-nav="settings" data-sub="device">${tr('setDevice')}</button>
        <button type="button" role="tab" aria-selected="${sub === 'diagnostics'}" class="${sub === 'diagnostics' ? 'active' : ''}" data-act="client-nav" data-nav="settings" data-sub="diagnostics">${tr('setDiag')}</button>
      </div>

      ${sub === 'general' ? `
        <div class="panel panel-pad">
          <div class="field"><label for="lang-select">${tr('', '显示语言（简体中文 / English / 跟随系统）', 'Display Language')}</label>
            <select id="lang-select" class="select" style="max-width:260px">
              <option value="zh" ${state.lang === 'zh' ? 'selected' : ''}>简体中文</option>
              <option value="en" ${state.lang === 'en' ? 'selected' : ''}>English</option>
              <option value="system" ${state.lang === 'system' ? 'selected' : ''}>System / 跟随系统</option>
            </select>
          </div>
          <div style="font-size:13px;color:var(--text-2);margin-top:12px">${tr('', '客户端版本', 'Client Version')}${sep}<strong>TraceMason Client Mini ${esc(state.appVersion)}</strong></div>
        </div>` : ''}

      ${sub === 'device' ? `
        <div class="panel panel-pad">
          <div class="field" style="margin-bottom:0">
            <label for="mini-srv-url">${tr('', 'Server 设备入口地址（支持 HTTP / HTTPS）', 'Server Device Endpoint (HTTP / HTTPS)')}</label>
            <div class="row">
              <input id="mini-srv-url" class="input" style="flex:1" value="${esc(state.miniServerUrl)}" placeholder="https://127.0.0.1:8769" />
              <button type="button" class="btn btn-sm" data-act="save-srv-url">${tr('save')}</button>
              ${dev ? `<button type="button" class="btn btn-sm" data-act="query-device-identity">${tr('', '查询设备身份', 'Check Session')}</button>` : ''}
              ${dev ? `<button type="button" class="btn btn-sm btn-danger" data-act="unbind-mini">${tr('', '解除绑定', 'Unbind')}</button>` : ''}
            </div>
          </div>
        </div>

        ${state.lastDeviceIdentityCheck ? `
          <div class="callout ${state.lastDeviceIdentityCheck.ok ? 'ok' : 'danger'}">
            <strong>[${esc(state.lastDeviceIdentityCheck.code)}]</strong> ${esc(state.lastDeviceIdentityCheck.message)}
          </div>` : ''}

        <div class="grid grid-2">
          <div class="panel panel-pad">
            <div class="row-between" style="margin-bottom:8px">
              <strong>${tr('', '1. 网关设备激活与会话', '1. Device Activation & Session')}</strong>
              <span class="pill ${dev && dev.status === 'active' ? (sessionExpired ? 'danger' : 'ok') : 'warn'}">${dev ? (sessionExpired ? tr('', '会话已到期', 'Session Expired') : tr(dev.status, dev.status, dev.status)) : tr('', '未绑定', 'Unbound')}</span>
            </div>
            ${dev ? `<div style="font-size:12px;color:var(--text-3);margin-bottom:10px;line-height:1.7">
              ${esc(dev.name)} (<code>${esc(dev.id)}</code> · rev ${dev.revision})<br/>
              ${tr('', '设备会话到期（管身份/续领/确认）', 'Device Session (identity/renew/ack)')}${sep}<code>${esc(global.TMFormatTime(dev.sessionExpiresAtMs))}</code>
              <span class="pill ${sessionExpired ? 'danger' : 'ok'}">${sessionExpired ? tr('', '已到期', 'Expired') : tr('', '有效', 'Valid')}</span><br/>
              ${tr('', '7 天网关 Key 到期（管模型转发）', '7-Day Gateway Key (forwarding)')}${sep}<code>${esc(activeKey ? global.TMFormatTime(activeKey.expiresAtMs) : '—')}</code>
              ${activeKey ? `<span class="pill ${keyExpired ? 'danger' : 'ok'}">Gen-${activeKey.gen} · ${keyExpired ? tr('', '已到期', 'Expired') : tr('', '有效', 'Valid')}</span>` : ''}
            </div>` : `<div style="font-size:12px;color:var(--text-3);margin-bottom:10px">${tr('', '请输入管理员签发的一次性激活码完成设备绑定。', 'Enter the one-time activation code issued by Server admin.')}</div>`}
            <div class="row">
              <input id="mini-act-code" type="password" autocomplete="off" class="input" style="flex:1" placeholder="${tr('', '手工输入一次性激活码', 'Enter one-time code')}" value="" />
              <button type="button" class="btn btn-primary btn-sm" data-act="mini-activate">${tr('', '激活绑定', 'Activate')}</button>
            </div>
          </div>

          <div class="panel panel-pad">
            <div class="row-between" style="margin-bottom:8px">
              <strong>${tr('', '2. 备份服务配对', '2. Backup Service Pairing')}</strong>
              <span class="pill ${state.backupPairing.miniPaired ? 'ok' : 'warn'}">${state.backupPairing.miniPaired ? tr('', '已配对', 'Paired') : tr('', '未配对', 'Unpaired')}</span>
            </div>
            <div style="font-size:12px;color:var(--text-3);margin-bottom:10px">${tr('', '独立于设备激活，供会话与技能同步使用。', 'Separate from device activation; used for session & skill backups.')}${state.backupPairing.lastSync ? ` · ${esc(state.backupPairing.lastSync)}` : ''}</div>
            <div class="row">
              <input id="mini-bkp-token" type="password" autocomplete="off" class="input" style="flex:1" placeholder="${tr('', '手工输入备份配对凭据', 'Enter backup pairing token')}" value="" />
              <button type="button" class="btn btn-primary btn-sm" data-act="mini-pair-backup">${tr('', '配对', 'Pair')}</button>
            </div>
          </div>
        </div>

        ${dev && dev.status === 'active' ? `
          <div class="panel panel-pad">
            <div class="row-between" style="margin-bottom:10px">
              <div>
                <strong>${tr('', '七天网关凭据轮换', '7-Day Gateway Key Rotation')}</strong>
                <div style="font-size:12px;color:var(--text-3);line-height:1.7">
                  ${tr('', '当前活动代次', 'Active Gen')}${sep}<strong>Gen-${dev.currentGen}</strong> ·
                  ${tr('', '待确认代次数', 'Pending Gens')}${sep}<strong class="num">${pendingGensCount}</strong>${dev.pendingGen ? ` (Gen-${dev.pendingGen})` : ''} ·
                  ${tr('', '本机 liveConfig 受管 CLI', 'Live Managed CLIs')}${sep}${liveTargets.length ? liveTargets.map((t) => `${t.toolId}(${t.accountId}, rev ${t.configRevision}, Gen-${t.gatewayKeyGen})`).join('、') : tr('', '0 个', '0')}<br/>
                  ${tr('', '模拟服务端时钟', 'Sim Clock')}${sep}<code>${esc(global.TMFormatTime(now))}</code> ·
                  ${tr('', '当前 Key 剩余', 'Key Remaining')}${sep}<strong class="num">${rotElig && rotElig.remainingSec !== null ? `${rotElig.remainingSec} s` : '—'}</strong> ·
                  ${tr('', '最早可续领时间（到期前 86400s）', 'Earliest Renewal (-86400s)')}${sep}<code>${esc(rotElig && rotElig.earliestRenewAtMs !== null ? global.TMFormatTime(rotElig.earliestRenewAtMs) : '—')}</code>
                </div>
              </div>
              <div class="row">
                <button type="button" class="btn btn-sm" data-act="rot-start" data-dev="${dev.id}" ${startBtnDisabled ? 'disabled' : ''}>${tr('', '发起续领', 'Start Renewal')}</button>
                ${dev.pendingGen ? `<button type="button" class="btn btn-sm" data-act="rot-retry" data-dev="${dev.id}" data-op="${esc(dev.pendingOpId || '')}">${tr('', '重试本次续领', 'Retry Same Renewal')}</button>` : ''}
                ${dev.pendingGen ? `<button type="button" class="btn btn-sm btn-primary" data-act="rot-retire" data-dev="${dev.id}">${tr('', '确认并退役旧代', 'Confirm & Retire Old Gen')}</button>` : ''}
              </div>
            </div>

            ${rotElig && rotElig.code === 'rotation_unavailable' ? `
              <div class="callout warn">
                <strong>409 rotation_unavailable</strong> · ${esc(rotElig.reason)}
              </div>` : ''}

            ${state.lastRotationReceipt ? `
              <div class="callout ok">
                ${state.lastRotationReceipt.idempotent
                  ? tr('', `同一次续领重试幂等返回：保持同一待确认代次 Gen-${state.lastRotationReceipt.generation}（op=${state.lastRotationReceipt.opId} · ${state.lastRotationReceipt.time}）`, `Idempotent retry returned same pending Gen-${state.lastRotationReceipt.generation} (op=${state.lastRotationReceipt.opId})`)
                  : tr('', `已签发待确认代次 Gen-${state.lastRotationReceipt.generation}（op=${state.lastRotationReceipt.opId}，旧代 Gen-${dev.currentGen} 保持有效 · ${state.lastRotationReceipt.time}）`, `Issued pending Gen-${state.lastRotationReceipt.generation} (op=${state.lastRotationReceipt.opId}; Gen-${dev.currentGen} remains active)`)}
              </div>` : ''}

            ${state.lastRotationError ? `
              <div class="callout danger">
                <strong>[${esc(state.lastRotationError.status ? `${state.lastRotationError.status} ${state.lastRotationError.code}` : state.lastRotationError.code)}]</strong> ${esc(state.lastRotationError.message)}
              </div>` : ''}

            ${dev.pendingGen ? (Object.keys(dev.toolRotations).length ? `
              <div class="panel" style="margin:0">
                ${Object.entries(dev.toolRotations).map(([tid, rt]) => `
                  <div class="list-row">
                    <div class="row-body">
                      <div class="row-title">
                        <code>${esc(tid)}</code>
                        <span class="pill">${esc(rt.accountId)} · rev ${rt.configRevision} · Gen-${rt.targetGen}</span>
                        <span class="pill ${rt.stage === 'audit_confirmed' ? 'ok' : (rt.stage === 'verify_failed' || rt.stage === 'needs_rewrite') ? 'danger' : 'warn'}">${esc(rt.stage)}</span>
                        ${rt.verifyReqId ? `<code>${esc(rt.verifyReqId)}</code>` : ''}
                      </div>
                      ${rt.lastError ? `<div class="row-sub" style="color:var(--red)">${esc(rt.lastError)}</div>` : ''}
                    </div>
                    <div class="row">
                      ${rt.stage === 'deferred_busy' ? `<button type="button" class="btn btn-sm" data-act="rot-idle" data-dev="${dev.id}" data-tool="${tid}">${tr('', '空闲后写入', 'Apply When Idle')}</button>` : ''}
                      ${rt.stage === 'needs_rewrite' || rt.needsRewrite ? `<button type="button" class="btn btn-sm" data-act="rot-idle" data-dev="${dev.id}" data-tool="${tid}">${tr('', `重新写入 Gen-${rt.targetGen}`, `Rewrite Gen-${rt.targetGen}`)}</button>` : ''}
                      ${rt.stage === 'written' || (rt.stage === 'verify_failed' && !rt.needsRewrite) ? `<button type="button" class="btn btn-sm btn-primary" data-act="rot-verify-cli" data-dev="${dev.id}" data-tool="${tid}">${tr('', '验证 CLI 回复', 'Verify CLI Reply')}</button>` : ''}
                      ${rt.stage === 'cli_verified' ? `<button type="button" class="btn btn-sm btn-primary" data-act="rot-confirm-audit" data-dev="${dev.id}" data-tool="${tid}">${tr('', '确认服务端审计', 'Confirm Audit')}</button>` : ''}
                    </div>
                  </div>`).join('')}
              </div>` : `<div class="callout warn">${tr('', '当前 liveConfig 中零个受管 CLI；零受管 CLI 轮换确认规则仍为待定产品决策，暂不自动退役旧代。', '0 live managed CLIs; 0-CLI rotation confirmation rule is TBD (old gen not auto-retired).')}</div>`) : ''}
          </div>` : ''}` : ''}

      ${sub === 'diagnostics' ? `
        <div class="panel panel-pad">
          <div class="row-between" style="margin-bottom:10px">
            <div><strong>${tr('', '本机只读调试', 'Local Read-Only Debug')}</strong><div class="row-sub">${tr('', '日志已脱敏，关闭开关立即撤除本机诊断入口。', 'Redacted logs; disabling removes local diagnostic socket immediately.')}</div></div>
            <button type="button" role="switch" aria-checked="${state.debugEnabled}" aria-label="${tr('', '本机只读调试开关', 'Toggle local debug')}" class="switch ${state.debugEnabled ? 'on' : ''}" data-act="toggle-debug"></button>
          </div>
          ${state.debugEnabled ? `<div class="code-box">${state.debugLogs.map(esc).join('\n')}</div>` : `<div style="color:var(--text-3)">${tr('', '诊断入口已关闭。', 'Diagnostics disabled.')}</div>`}
        </div>` : ''}
    `;
  }

  global.TMClientViews = {
    render(state) {
      const tr = global.TM.tr;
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
            <div class="app-brand"><div class="app-logo">Tm</div><div><strong>TraceMason</strong><span>Client Mini · ${esc(state.appVersion)}</span></div></div>
            <div class="nav-sec">${tr('navWorkspace')}</div>
            <button type="button" class="nav-item ${nav === 'tools' ? 'active' : ''}" data-act="client-nav" data-nav="tools">${ICONS.tools} ${tr('navTools')}</button>
            <button type="button" class="nav-item ${nav === 'sessions' ? 'active' : ''}" data-act="client-nav" data-nav="sessions">${ICONS.chat} ${tr('navSessions')} <span class="nav-badge num">${state.sessions.length}</span></button>
            <button type="button" class="nav-item ${nav === 'skills' ? 'active' : ''}" data-act="client-nav" data-nav="skills">${ICONS.spark} ${tr('navSkills')}</button>
            <div class="side-bottom">
              <button type="button" class="nav-item ${nav === 'settings' ? 'active' : ''}" data-act="client-nav" data-nav="settings" data-sub="general">${ICONS.settings} ${tr('navSettings')}</button>
              <div class="device-pill"><i class="dot-live ${state.serverOffline ? 'off' : ''}"></i><span>${state.serverOffline ? tr('offline') : 'MacBook Pro'}</span></div>
            </div>
          </aside>
          <section class="work">
            <header class="work-head"><span>TraceMason Client Mini</span><span>${state.serverOffline ? tr('offline') : esc(state.miniServerUrl)}</span></header>
            <main class="work-main" data-scroll-key="client-main"><div class="work-wrap">${body}</div></main>
          </section>
        </div>
      `;
    },
  };
})(window);
