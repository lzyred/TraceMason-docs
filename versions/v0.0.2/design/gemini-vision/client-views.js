/* TraceMason 0.0.1 — Client Mini Daily Workbench Views (All 4 Client Pages Aligned to #daily-ui) */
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

  function skillToolStatus(tr, ts) {
    if (!ts.enabled) return { tone: 'muted', label: tr('', '○ 未启用', '○ Disabled'), canRetry: false };
    if (ts.writeStatus === 'unwritable') return { tone: 'danger', label: tr('', '✕ 目录不可写 · 未发现', '✕ Unwritable · Not found'), canRetry: true, retryLabel: tr('', '重试写入', 'Retry Write') };
    if (ts.scanStatus === 'cli_missing') return { tone: 'warn', label: tr('', '⚠ 已写入 · 未检测到 CLI', '⚠ Written · CLI Missing'), canRetry: true, retryLabel: tr('', '重新检测', 'Redetect') };
    if (ts.scanStatus === 'discovered') return { tone: 'ok', label: tr('', '✓ 已写入 · CLI 已发现', '✓ Written · Discovered'), canRetry: true, retryLabel: tr('', '重扫', 'Rescan') };
    return { tone: 'warn', label: tr('', '⚠ 已写入 · 待发现', '⚠ Written · Pending scan'), canRetry: true, retryLabel: tr('', '重扫', 'Rescan') };
  }

  // --- 1. Developer Tools (Compact Single-Line Live Strip + 1 Primary Action Per Route Row) ---
  function renderTools(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);
    const tool = state.tools[state.selectedTool];
    // Strictly read from last disk readback (tool.liveConfig), NEVER unapplied draft!
    const live = tool.cliInstalled && tool.configReadState === 'matched' && tool.liveConfig ? tool.liveConfig : null;
    const draftRoute = live && tool.activeRouteId ? tool.routes.find((r) => r.id === tool.activeRouteId) : null;
    const pendingDraft = global.TM.hasPendingDraft(tool);
    const importCount = state.importCandidates.filter((c) => c.tool === tool.id && !c.imported).length;
    const verifyIsStale = tool.lastVerify && tool.lastVerify.configRevision !== tool.configRevision;
    const boundDev = state.miniClientId ? state.clients.find((c) => c.id === state.miniClientId && c.status === 'active') : null;
    const autoManagedCount = boundDev ? boundDev.authorizedAccounts.length : 0;
    const bridgeMode = (state.bridgeConfig && state.bridgeConfig.mode) || 'local_bridge';
    const bridgeListen = (state.bridgeConfig && state.bridgeConfig.localListen) || 'http://127.0.0.1:18769';

    return `
      <div class="heading">
        <div class="seg" role="tablist" aria-label="${tr('navTools')}" style="margin:0">
          ${Object.values(state.tools).map((t) => `
            <button type="button" role="tab" aria-selected="${t.id === tool.id}" class="${t.id === tool.id ? 'active' : ''}" data-act="select-tool" data-tool="${t.id}">
              ${esc(t.name)} · ${esc(toolStatusLabel(state, t))}
            </button>`).join('')}
        </div>
        <div class="row">
          ${boundDev && autoManagedCount > 0 ? `<button type="button" class="btn btn-sm btn-primary" data-act="apply-all-managed">${tr('', '⚡ 一键接管已安装 CLI', '⚡ Apply All Managed')}</button>` : ''}
          <button type="button" class="btn btn-sm" data-act="open-import" data-tool="${tool.id}">${tr('importRoutes')}${importCount ? ` (${importCount})` : ''}</button>
          <button type="button" class="btn btn-sm" data-act="open-route-editor" data-tool="${tool.id}">${tr('addRoute')}</button>
          ${tool.restorePoints.length ? `<button type="button" class="btn btn-sm" data-act="restore-snapshot" data-tool="${tool.id}">${tr('restorePrev')} (${tool.restorePoints.length})</button>` : ''}
        </div>
      </div>

      <div class="sync-strip" style="margin-bottom:10px">
        <div class="row" style="font-size:12px">
          <span class="pill ${bridgeMode === 'local_bridge' ? 'ok' : 'blue'}">${bridgeMode === 'local_bridge' ? tr('', '● 模式 A · Mini 本机回环桥接（推荐）', '● Mode A · Mini Local Bridge') : tr('', '● 模式 B · 正规 TLS 直连 Server', '● Mode B · Direct Trusted-TLS')}</span>
          <span style="color:var(--text-3)">${bridgeMode === 'local_bridge'
            ? tr('', `CLI 连 ${bridgeListen}/bridge/${tool.id} · 零自签证书坑 · 内存热切 7 天凭据`, `CLI connects ${bridgeListen}/bridge/${tool.id} · Zero self-signed cert issues`)
            : tr('', 'CLI 直连远端正规 CA HTTPS 8769 · 退出 Mini 仍可用', 'CLI connects trusted CA HTTPS 8769 directly')}</span>
        </div>
        <div class="seg" style="margin:0" role="tablist" aria-label="${tr('', '切换托管链路模式', 'Switch CLI transport mode')}">
          <button type="button" role="tab" aria-selected="${bridgeMode === 'local_bridge'}" class="${bridgeMode === 'local_bridge' ? 'active' : ''}" data-act="set-bridge-mode" data-mode="local_bridge">${tr('', '本机桥接', 'Bridge')}</button>
          <button type="button" role="tab" aria-selected="${bridgeMode === 'direct_tls'}" class="${bridgeMode === 'direct_tls' ? 'active' : ''}" data-act="set-bridge-mode" data-mode="direct_tls">${tr('', '正规 TLS 直连', 'Direct TLS')}</button>
        </div>
      </div>

      ${!tool.cliInstalled ? `
        <div class="callout warn">
          <div class="row-between">
            <div>
              <strong>⚠ ${esc(tool.name)} ${tr('stUninstalled')}</strong>
              <div style="font-size:12px;margin-top:3px">${tr('', '安装命令', 'Install')}${sep}<code>${esc(tool.installCmd)}</code></div>
              ${tool.lastInstallError ? `<div style="color:var(--red);font-size:12px;margin-top:3px">✕ ${esc(tool.lastInstallError)}</div>` : ''}
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-act="install-redetect" data-tool="${tool.id}">${tr('', '安装并重新检测', 'Install & Re-detect')}</button>
          </div>
        </div>` : ''}

      ${tool.lastWrite && !tool.lastWrite.ok ? `
        <div class="callout danger">
          <div class="row-between">
            <div>
              <strong>✕ ${tr('', '上次写入失败并已自动回滚', 'Last write failed & rolled back')}</strong> (${esc(tool.lastWrite.time)})
              <div style="font-size:12px;margin-top:2px">${esc(tool.lastWrite.error)}</div>
            </div>
            ${tool.restorePoints.length ? `<button type="button" class="btn btn-sm" data-act="restore-snapshot" data-tool="${tool.id}">${tr('restorePrev')}</button>` : ''}
          </div>
        </div>` : ''}

      ${live ? `
        <div class="live-strip">
          <div class="live-strip-main">
            <div class="live-strip-line">
              <span class="pill ${live.mode === 'managed' ? 'ok' : 'blue'}">${live.mode === 'managed' ? `● ${tr('managedBadge')}` : `● ${tr('directBadge')}`}</span>
              <span class="live-strip-name trunc" title="${esc(live.name)}">${esc(live.name)}</span>
              <span class="pill" style="background:rgba(255,255,255,0.12);color:#f4f4f5;border-color:transparent"><code>${esc(live.model)}</code></span>
              ${live.mode === 'managed' ? `<span class="pill purple">Gen-${esc(live.gatewayKeyGen)}</span>` : ''}
              ${pendingDraft ? `<span class="pill warn">⚠ ${tr('', '有草稿待应用', 'Draft Pending')}</span>` : ''}
            </div>
            <div class="live-strip-meta">
              <span class="trunc" title="${esc(live.baseUrl)}">${live.mode === 'managed' ? tr('', '经网关转发', 'Via Gateway') : tr('', '直达', 'Direct')}${sep}<code>${esc(live.baseUrl)}</code></span>
              <span>· ${esc(tool.configDir)} · rev ${tool.configRevision} · ${tool.lastWrite && tool.lastWrite.ok ? tr('', `回读一致 (${tool.lastWrite.readbackHash})`, `Verified (${tool.lastWrite.readbackHash})`) : tr('', '磁盘回读一致', 'Disk matched')}</span>
            </div>
          </div>
          <div class="live-strip-actions">
            <button type="button" class="btn-hero solid" data-act="cli-verify" data-tool="${tool.id}" data-payload="normal">${tr('verifyCli')}</button>
            ${live.mode === 'managed' ? `<button type="button" class="btn-hero" data-act="open-privacy-test" data-tool="${tool.id}">${tr('privacyTest')}</button>` : ''}
            <button type="button" class="btn-hero" data-act="open-disk-files" data-tool="${tool.id}">${tr('', '查看文件', 'Files')}</button>
          </div>
        </div>` : `
        <div class="panel panel-pad" style="margin-bottom:10px">
          <div class="row-between">
            <div>
              <strong>${!tool.cliInstalled ? tr('', '请先安装本机 CLI', 'Install CLI first') : tool.configReadState === 'external_modified' ? tr('', '⚠ 配置文件被外部改写（未匹配已保存线路）', '⚠ Config modified externally') : tr('', '○ 当前工具尚未写入 API 配置', '○ No active API configuration')}</strong>
              <div class="row-sub">${tr('', '可从下方选择已存线路直接切换，或导入/新增线路。', 'Switch to a saved route below, or import / add one.')} · <code>${esc(tool.configDir)}</code></div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-act="open-route-editor" data-tool="${tool.id}">${tr('addRoute')}</button>
          </div>
        </div>`}

      ${pendingDraft && draftRoute ? `
        <div class="callout warn">
          <div class="row-between">
            <div>
              <strong>⚠ ${tr('', '草稿待应用', 'Draft Pending Apply')}</strong>${sep}
              <span style="font-size:12px">${tr('', '磁盘生效', 'Live')} <code>${esc(live.model)}</code> (${esc(live.mode)}) → ${tr('', '草稿', 'Draft')} <code>${esc(draftRoute.model)}</code> (${esc(draftRoute.mode)})</span>
            </div>
            <div class="row">
              <button type="button" class="btn btn-sm" data-act="discard-draft" data-tool="${tool.id}">${tr('', '放弃草稿', 'Discard')}</button>
              <button type="button" class="btn btn-sm btn-primary" data-act="open-file-preview" data-tool="${tool.id}" data-route="${draftRoute.id}" data-apply="1">${tr('', '预览并应用', 'Preview & Apply')}</button>
            </div>
          </div>
        </div>` : ''}

      ${tool.lastVerify ? `
        <div class="panel panel-pad" style="padding:10px 14px;border-color:${verifyIsStale ? 'var(--border-strong)' : tool.lastVerify.ok ? 'var(--green)' : 'var(--red)'}">
          <div class="row-between">
            <div class="row" style="min-width:0;flex:1">
              <span class="pill ${verifyIsStale ? 'warn' : tool.lastVerify.ok ? 'ok' : 'danger'}">${verifyIsStale ? tr('', '⚠ 历史验证', '⚠ Historical') : (tool.lastVerify.ok ? '✓ ' : '✕ ') + esc(tr(tool.lastVerify.disposition, tool.lastVerify.disposition, tool.lastVerify.disposition))}</span>
              <span style="font-size:12.5px;color:var(--text-1)">${esc(tool.lastVerify.message)}</span>
            </div>
            <div class="row">
              <span class="pill num">${tr('', '上游调用', 'Upstream')}${sep}+${tool.lastVerify.upstreamDelta}</span>
              ${tool.lastVerify.recoveryAction === 'open-device-settings' ? `<button type="button" class="btn btn-sm btn-primary" data-act="client-nav" data-nav="settings" data-sub="device">${tr('', '前往续领 / 绑定', 'Renew / Bind')}</button>` : ''}
              ${tool.lastVerify.mode === 'managed' && tool.lastVerify.reqId && tool.lastVerify.kind !== 'admission_rejected' ? `<button type="button" class="btn btn-sm" data-act="inspect-audit" data-req="${esc(tool.lastVerify.reqId)}" data-tool="${tool.id}">${tr('viewAuditLink')}</button>` : ''}
            </div>
          </div>
          ${tool.lastVerify.forwardedPreview ? `<div style="font-size:11.5px;color:var(--text-3);margin-top:4px">${tr('', '外发副本', 'Forwarded')}${sep}<code>${esc(tool.lastVerify.forwardedPreview)}</code></div>` : ''}
        </div>` : ''}

      <div class="sec-title">
        <span>${tr('', '已保存线路', 'Saved Routes')} (${tool.routes.length})</span>
        <span style="font-weight:500;color:var(--text-3)">${tr('', '点击「切换」预览文件差异并确认；编辑、复制与恢复点在「详情」内', 'Click Switch to preview diff; edit, copy & restore points in Details')}</span>
      </div>
      ${tool.routes.length ? `
        <div class="panel">
          ${tool.routes.map((r) => {
            const isCur = live && r.id === tool.activeRouteId;
            const curHasDraft = isCur && pendingDraft;
            const missingCred = !r.hasCredential && r.mode !== 'managed' && r.authMode !== 'official_oauth';
            let primaryBtn = '';
            if (missingCred) {
              primaryBtn = `<button type="button" class="btn btn-sm btn-primary" data-act="open-route-editor" data-tool="${tool.id}" data-route="${r.id}">${tr('', '补填凭据', 'Add Key')}</button>`;
            } else if (curHasDraft) {
              primaryBtn = `<button type="button" class="btn btn-sm btn-primary" data-act="open-file-preview" data-tool="${tool.id}" data-route="${r.id}" data-apply="1">${tr('', '预览并应用', 'Apply Draft')}</button>`;
            } else if (!isCur) {
              primaryBtn = `<button type="button" class="btn btn-sm btn-primary" data-act="open-file-preview" data-tool="${tool.id}" data-route="${r.id}" data-apply="1" ${!tool.cliInstalled ? 'disabled' : ''}>${tr('', '切换', 'Switch')}</button>`;
            } else {
              primaryBtn = `<span class="pill ok">✓ ${tr('activeBadge')}</span>`;
            }
            return `<div class="list-row ${isCur ? 'selected' : ''}">
              <div class="brand-tile lg ${tool.id}">${BRAND[tool.id]}</div>
              <div class="row-body">
                <div class="row-title">
                  <span class="trunc" title="${esc(r.name)}">${esc(r.name)}</span>
                  <span class="pill ${r.mode === 'managed' ? 'purple' : 'muted'}">${r.mode === 'managed' ? tr('managedBadge') : tr('directBadge')}</span>
                  ${r.autoProvisioned ? `<span class="pill blue">${tr('', '配对自动下发', 'Auto-Provisioned')}</span>` : ''}
                  ${r.revokedGrant ? `<span class="pill danger">⚠ ${tr('', '账号授权已收回', 'Grant Revoked')}</span>` : ''}
                  ${curHasDraft ? `<span class="pill warn">⚠ ${tr('', '待应用', 'Draft')}</span>` : ''}
                  ${missingCred ? `<span class="pill danger">✕ ${tr('missingCredBadge')}</span>` : ''}
                </div>
                <div class="row-sub">
                  <code>${esc(r.model)}</code> · <span class="trunc" style="max-width:340px" title="${esc(r.baseUrl)}"><code>${esc(r.mode === 'managed' && bridgeMode === 'local_bridge' ? `${bridgeListen}/bridge/${tool.id} → ${r.accountId}` : r.baseUrl)}</code></span>${authModeBadge(r.authMode) ? ` · ${esc(authModeBadge(r.authMode))}` : ''}${r.mode === 'managed' ? ` · ${tr('', '认证自动转换 · 同协议原生透传', 'Auto auth · Native passthrough')}` : ''}
                </div>
              </div>
              <div class="row">
                <button type="button" class="btn btn-sm btn-ghost" data-act="open-route-detail" data-tool="${tool.id}" data-route="${r.id}">${tr('', '详情', 'Details')}</button>
                ${primaryBtn}
              </div>
            </div>`;
          }).join('')}
        </div>` : `<div class="panel panel-pad" style="color:var(--text-3)">${tr('', '暂无已保存线路，可点击右上角「手工新增」或「导入线路」。', 'No saved routes yet. Add or import a route above.')}</div>`}
    `;
  }

  // --- 2. Sessions (Search & Recent First; Quiet Sync Status; History Expands on Demand or Conflict) ---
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
    const showVersionDrawerArea = active && (state.sessionHistoryOpen || active.lastBackupConflict || active.restoredFromVersion || active.hasUnsavedLocalChanges);
    const latestBackup = active && active.backupVersions.length ? active.backupVersions[active.backupVersions.length - 1] : null;
    const ab = state.autoBackup || { enabled: false, includeSessions: true };
    const abPending = global.TM.getAutoBackupPendingSummary ? global.TM.getAutoBackupPendingSummary() : { pendingSessionsCount: 0, totalEligible: 0 };

    return `
      <div class="heading" style="margin-bottom:8px">
        <div>
          <h1>${tr('navSessions')} <span class="pill num">${list.length} / ${state.sessions.length}</span> <span class="pill blue">FTS5 ${tr('', '本地索引', 'Index')} · &lt;15ms</span></h1>
          <p>${state.serverOffline ? tr('', '离线模式 · 仅展示本机可用会话（仍可继续工作）', 'Offline — local sessions ready to resume') : tr('', '按真实工作区（Git Repo 归一化 + 本机路径映射）归类，支持全文秒级检索与可配自动备份', 'Grouped by canonical Git workspace with local path mapping, FTS5 search & auto-backup')}</p>
        </div>
        <div class="row">
          <span class="pill ${ab.enabled && state.backupPairing.miniPaired ? 'ok' : 'muted'}">${ab.enabled ? tr('', `● 自动备份已开 · 待传 ${abPending.pendingSessionsCount}`, `● Auto-Backup ON · ${abPending.pendingSessionsCount} queued`) : tr('', '○ 仅手动备份', '○ Manual Backup')}</span>
          <button type="button" class="btn btn-sm" data-act="run-auto-backup">${tr('', '立即同步变更', 'Sync Pending')}</button>
          <button type="button" class="btn btn-sm btn-ghost" data-act="client-nav" data-nav="settings" data-sub="device">${tr('', '备份策略', 'Policy')}</button>
        </div>
      </div>

      <div class="filter-bar">
        <input id="sess-search" class="input search-grow" placeholder="${tr('', 'FTS5 全文检索：输入消息正文、标题或 Git 工作区名...', 'FTS5 search: message text, title, or Git workspace...')}" value="${esc(state.sessionQuery)}" />
        <select id="sf-tool" class="select" aria-label="${tr('', '按工具筛选', 'Filter by tool')}" style="width:108px">
          <option value="all">${tr('', '全部工具', 'All tools')}</option>
          <option value="codex" ${state.sessionFilterTool==='codex'?'selected':''}>Codex</option>
          <option value="claude" ${state.sessionFilterTool==='claude'?'selected':''}>Claude Code</option>
          <option value="gemini" ${state.sessionFilterTool==='gemini'?'selected':''}>Antigravity / Gemini</option>
        </select>
        <select id="sf-proj" class="select" aria-label="${tr('', '按工作区筛选', 'Filter by workspace')}" style="width:146px">
          <option value="all">${tr('', '全部工作区 (Git)', 'All workspaces')}</option>
          ${projects.map((p) => `<option value="${esc(p)}" ${state.sessionFilterProject===p?'selected':''}>${esc(p)}</option>`).join('')}
        </select>
        <select id="sf-src" class="select" aria-label="${tr('', '按来源筛选', 'Filter by source')}" style="width:100px">
          <option value="all">${tr('', '全部来源', 'All sources')}</option>
          <option value="local" ${state.sessionFilterSource==='local'?'selected':''}>${tr('localOnly')}</option>
          <option value="cloud" ${state.sessionFilterSource==='cloud'?'selected':''}>${tr('remoteOnly')}</option>
        </select>
        <select id="sf-rec" class="select" aria-label="${tr('', '按时间筛选', 'Filter by recency')}" style="width:94px">
          <option value="all">${tr('', '全部时间', 'Any time')}</option>
          <option value="today" ${state.sessionFilterRecency==='today'?'selected':''}>${tr('', '今天', 'Today')}</option>
          <option value="week" ${state.sessionFilterRecency==='week'?'selected':''}>${tr('', '近 7 天', '7 days')}</option>
        </select>
      </div>

      <div class="master-detail">
        <div class="panel scroll-list" data-scroll-key="client-sess-list" style="margin:0">
          ${list.length ? list.map((s) => {
            const matchedMsg = q ? s.messages.find((m) => m.text.toLowerCase().includes(q)) : null;
            return `<button type="button" class="list-pick ${active && active.id === s.id ? 'selected' : ''}" data-act="pick-session" data-id="${s.id}">
              <div style="font-weight:650;font-size:13px;margin-bottom:2px" class="trunc" title="${esc(s.title)}">${esc(s.title)}</div>
              <div class="row-between" style="font-size:11.5px;color:var(--text-3)">
                <span><strong>${esc(s.project)}</strong> · ${esc(s.tool)}</span>
                <span class="num">${esc(s.time.slice(5))}</span>
              </div>
              ${matchedMsg ? `<div class="snippet">${tr('', '命中', 'Hit')}${sep}${esc(matchedMsg.text)}</div>` : ''}
              <div class="row-between" style="margin-top:4px">
                <span style="font-size:11px;color:var(--text-3)">${esc(s.device)}</span>
                <span class="pill ${s.local && s.cloud ? 'ok' : s.local ? 'muted' : 'purple'}">${s.local && s.cloud ? tr('', '✓ 已同步', '✓ Synced') : s.local ? tr('localOnly') : tr('remoteOnly')}</span>
              </div>
            </button>`;
          }).join('') : `<div class="panel-pad" style="color:var(--text-3)">${tr('', '没有匹配的会话，请调整关键词或筛选条件。', 'No matching sessions.')}</div>`}
        </div>

        <div class="panel panel-pad detail-pane" data-scroll-key="client-sess-detail" style="margin:0">
          ${active ? `
            <div class="row-between" style="padding-bottom:10px;border-bottom:1px solid var(--border);margin-bottom:10px">
              <div style="min-width:0;flex:1">
                <div style="font-size:15.5px;font-weight:700" class="trunc" title="${esc(active.title)}">${esc(active.title)}</div>
                <div style="font-size:11.5px;color:var(--text-3);display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:2px">
                  <span class="pill blue">${esc(active.workspaceName || active.project)}${active.gitBranch ? ` @ ${esc(active.gitBranch)}` : ''}</span>
                  ${active.workspaceRepoKind === 'monorepo' ? `<span class="pill purple">Monorepo · ${esc(active.workspaceSubpath)}</span>` : ''}
                  <span>${esc(active.tool)}</span>
                  ${active.gitRemote ? `<span>· <code>${esc(active.gitRemote)}${active.workspaceSubpath && active.workspaceSubpath !== '.' ? `::${esc(active.workspaceSubpath)}` : ''}</code></span>` : ''}
                  <span>· ${tr('', '本机映射', 'Local')}${sep}<code class="trunc" style="max-width:200px" title="${esc(active.dir)}">${esc(active.dir)}</code></span>
                  <button type="button" class="btn btn-sm btn-ghost" style="padding:1px 6px;font-size:11px" data-act="open-ws-map" data-ws="${esc(active.workspaceId || `ws-${active.project}`)}">${tr('', '路径映射', 'Map Path')}</button>
                </div>
              </div>
              <div class="row">
                ${!active.local
                  ? `<button type="button" class="btn btn-primary btn-sm" data-act="fetch-session" data-id="${active.id}">${tr('', '取回至本机', 'Download Local')}</button>`
                  : `<button type="button" class="btn btn-primary btn-sm" data-act="launch-session" data-id="${active.id}">${tr('', '在原 CLI 继续', 'Resume in CLI')}</button>`}
              </div>
            </div>

            <div class="sync-strip">
              <div class="row">
                ${active.privacyScanBlocked
                  ? `<span style="color:var(--red);font-weight:600">🛡 ${tr('', '本地隐私预检已拦停上传', 'Held by Local Privacy Scan')}</span>`
                  : active.lastBackupConflict
                  ? `<span style="color:var(--red);font-weight:600">✕ HTTP 409 ${tr('', '同步冲突', 'Sync Conflict')}</span>`
                  : active.hasUnsavedLocalChanges
                    ? `<span style="color:var(--amber);font-weight:600">⚠ ${tr('', '本地有未备份修改', 'Unsaved local changes')}</span>`
                    : active.cloud
                      ? `<span style="color:var(--green);font-weight:600">✓ ${tr('', '已同步', 'Synced')}</span><span style="color:var(--text-3)">${latestBackup ? `${esc(latestBackup.time)} · v${active.remoteLatestVersion}` : ''}</span>`
                      : `<span style="color:var(--text-3)">○ ${tr('', '仅本机保存（未备份）', 'Local only')}</span>`}
                ${state.e2ee && state.e2ee.enabled ? `<span class="pill ok">🔒 E2EE ${tr('', '盲存', 'Blind')}</span>` : ''}
                ${active.restoredFromVersion ? `<span class="pill purple">${tr('', `恢复自 v${active.restoredFromVersion}`, `Restored v${active.restoredFromVersion}`)}</span>` : ''}
              </div>
              <div class="row">
                ${active.local ? `<button type="button" class="btn btn-sm btn-ghost" data-act="append-msg" data-id="${active.id}">＋ ${tr('', '补充消息', 'Add Msg')}</button>` : ''}
                ${active.local && active.hasUnsavedLocalChanges ? `<button type="button" class="btn btn-sm btn-primary" data-act="backup-session" data-id="${active.id}">${active.cloud ? tr('', `备份新版 (v${active.lastSeenRemoteVersion}→)`, `Back Up (base v${active.lastSeenRemoteVersion})`) : tr('', '备份此会话', 'Back Up')}</button>` : ''}
                ${active.backupVersions.length > 0 ? `<button type="button" class="btn btn-sm btn-ghost" data-act="toggle-sess-history">${tr('', `历史版本 (${active.backupVersions.length})`, `History (${active.backupVersions.length})`)} ${showVersionDrawerArea ? '▴' : '▾'}</button>` : ''}
              </div>
            </div>

            ${active.privacyScanBlocked ? `
              <div class="callout danger">
                <strong>🛡 ${tr('', '出机前本地隐私扫描已拦截自动备份', 'Pre-Upload Local Privacy Scan Held Backup')}</strong>${sep}
                ${tr('', '检测到会话正文疑似包含明文密钥片段（如 sk-live-*）。为防止“前门网关拦密、后门备份泄密”，已暂停自动上传；请脱敏或排除此工作区后再同步。', 'Potential raw secret detected in local transcript. Auto-backup paused until redacted or excluded.')}
              </div>` : ''}

            ${active.lastBackupConflict ? `
              <div class="callout danger">
                <div class="row-between">
                  <div>
                    <strong>✕ HTTP 409 · ${tr('', '另一设备已抢先提交新版本', 'Concurrent Commit Conflict')}</strong>
                    <div style="font-size:12px;margin-top:2px">${tr('', `本机基准 v${active.lastBackupConflict.expectedBase}，「${active.lastBackupConflict.remoteDevice}」已推进至远端 v${active.lastBackupConflict.actualRemoteLatest}。`, `Expected base v${active.lastBackupConflict.expectedBase}; ${active.lastBackupConflict.remoteDevice} pushed v${active.lastBackupConflict.actualRemoteLatest}.`)}</div>
                  </div>
                  <button type="button" class="btn btn-sm btn-primary" data-act="open-sess-conflict" data-id="${active.id}">${tr('', '比较并解决冲突', 'Compare & Resolve')}</button>
                </div>
              </div>` : ''}

            ${showVersionDrawerArea ? `
              <div class="callout" style="padding:9px 12px">
                <div class="row-between" style="margin-bottom:${active.backupVersions.length ? '7px' : '0'}">
                  <div class="row" style="font-size:11.5px;color:var(--text-3)">
                    <span>${tr('', '远端最新', 'Remote Latest')}${sep}<strong>v${active.remoteLatestVersion || 0}</strong></span>
                    <span>· ${tr('', '上次基准', 'Base')}${sep}<strong>v${active.lastSeenRemoteVersion || 0}</strong></span>
                    ${active.restoredFromVersion ? `<span>· ${tr('', '恢复来源', 'Restored')}${sep}<strong>v${active.restoredFromVersion}</strong></span>` : ''}
                  </div>
                  ${active.local && active.cloud && !active.hasUnsavedLocalChanges ? `<button type="button" class="btn btn-sm" data-act="backup-session" data-id="${active.id}">${tr('', '重发提交 (验幂等)', 'Retry Idempotent')}</button>` : ''}
                </div>
                ${active.backupVersions.length ? `
                  <div class="row" style="font-size:12px">
                    <span style="color:var(--text-3)">${tr('', '选择历史版本恢复', 'Restore version')}${sep}</span>
                    ${active.backupVersions.map((bv) => `<button type="button" class="btn btn-sm" data-act="open-restore-sess" data-id="${active.id}" data-rev="${bv.rev}">v${bv.rev} (${bv.msgCount}${tr('', '条', ' msgs')})</button>`).join('')}
                  </div>` : ''}
              </div>` : ''}

            ${active.lastBackupReceipt ? `
              <div class="callout ok" style="padding:8px 12px;font-size:12px">
                ✓ ${active.lastBackupReceipt.idempotent
                  ? tr('', `同内容幂等返回：服务端保持同一版本 v${active.lastBackupReceipt.rev}（${active.lastBackupReceipt.time}）`, `Idempotent retry returned v${active.lastBackupReceipt.rev}`)
                  : tr('', `备份完成：服务端分配新版本 v${active.lastBackupReceipt.rev}（基准 v${active.lastBackupReceipt.base} · ${active.lastBackupReceipt.time}）`, `Saved as v${active.lastBackupReceipt.rev} (base v${active.lastBackupReceipt.base})`)}
              </div>` : ''}

            ${active.resumeStep && active.resumeStep.error ? `
              <div class="callout danger">
                <div class="row-between">
                  <span>✕ ${esc(active.resumeStep.error)}</span>
                  ${active.resumeStep.stage === 'fetch_failed'
                    ? `<button type="button" class="btn btn-sm btn-primary" data-act="fetch-session" data-id="${active.id}">${tr('retry')}</button>`
                    : `<button type="button" class="btn btn-sm btn-primary" data-act="launch-session" data-id="${active.id}">${tr('', '重试启动 CLI', 'Retry Launch')}</button>`}
                </div>
              </div>` : ''}

            ${active.messages.map((m) => `
              <div class="turn-card ${state.highlightMsgId === m.id ? 'highlight' : ''}">
                <div class="turn-head">
                  <strong style="color:var(--text-1)">${m.role === 'user' ? tr('', '你', 'User') : esc(active.tool)}</strong>
                  <div class="row">
                    <span>${esc(m.time)}</span>
                    ${m.role === 'assistant' ? `<button type="button" class="btn btn-sm btn-ghost" data-act="open-correction" data-sess="${active.id}" data-msg="${m.id}">${tr('', '纠正此消息', 'Correct')}</button>` : ''}
                  </div>
                </div>
                <div class="turn-text">${esc(m.text)}</div>
              </div>`).join('')}

            ${active.corrections.length ? `
              <div class="sec-title"><span>${tr('', '已记录纠正', 'Corrections')}</span></div>
              ${active.corrections.map((c) => {
                const targetSk = c.targetSkillId ? state.skills.find((x) => x.id === c.targetSkillId) : null;
                return `<div class="callout" style="margin-bottom:6px;padding:8px 11px">
                  <div class="row-between">
                    <div style="font-size:12px">
                      <strong>${tr('', '纠正', 'Note')}${sep}</strong>${esc(c.text)}
                      <div style="font-size:11px;color:var(--text-3);margin-top:2px">${targetSk ? `${tr('', '目标技能', 'Target skill')}${sep}${esc(targetSk.name)}` : tr('', '仅保留记录', 'Record only')}</div>
                    </div>
                    <div class="row">
                      <button type="button" class="btn btn-sm btn-ghost" data-act="locate-msg" data-msg="${c.targetMsgId}">${tr('', '定位', 'Locate')} ${esc(c.targetMsgId)}</button>
                      ${targetSk ? (c.applied ? `<span class="pill ok">✓ ${tr('', '已应用', 'Applied')}</span>` : `<button type="button" class="btn btn-sm btn-primary" data-act="open-session-skill-diff" data-sess="${active.id}" data-cor="${c.id}">${tr('', '预览技能差异', 'Preview Diff')}</button>`) : ''}
                    </div>
                  </div>
                </div>`;
              }).join('')}` : ''}
          ` : `<div style="color:var(--text-3)">${tr('', '请从左侧选择一条会话查看消息。', 'Select a session from the left list.')}</div>`}
        </div>
      </div>
    `;
  }

  // --- 3. Skills (Name, Purpose Summary, Applicable Tools & Enablement BEFORE Path & Version; Tool Row Bundles Toggle + Discovery + Retry) ---
  function renderSkills(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);
    const q = (state.skillQuery || '').trim().toLowerCase();

    if (state.skillScanState === 'scanning') {
      return `<div class="heading"><div><h1>${tr('navSkills')}</h1></div></div><div class="panel panel-pad">${tr('', '正在扫描 ~/.tracemason/skills 目录...', 'Scanning ~/.tracemason/skills...')}</div>`;
    }
    if (state.skillScanState === 'unreadable') {
      return `<div class="heading"><div><h1>${tr('navSkills')}</h1></div></div><div class="callout danger"><div class="row-between"><span>✕ ${tr('', '无法读取技能目录 ~/.tracemason/skills（权限不足）', 'Cannot read ~/.tracemason/skills (permission denied)')}</span><button type="button" class="btn btn-sm btn-primary" data-act="skill-rescan-ready">${tr('retry')}</button></div></div>`;
    }
    const visibleSkills = state.skillScanState === 'empty' ? [] : state.skills.filter((s) => {
      if (state.skillFilterSource !== 'all' && s.source !== state.skillFilterSource) return false;
      if (state.skillFilterTool !== 'all' && !s.toolsState[state.skillFilterTool]?.enabled) return false;
      return !q || s.name.toLowerCase().includes(q) || (s.summary || '').toLowerCase().includes(q) || s.localContent.toLowerCase().includes(q);
    });
    const sk = visibleSkills.find((x) => x.id === state.selectedSkillId) || null;
    const localChangedAfterCompare = sk && sk.comparedHashes && sk.localHash !== sk.comparedHashes.localHash;
    const remoteChangedAfterCompare = sk && sk.comparedHashes && sk.remoteHash !== sk.comparedHashes.remoteHash;

    const ab = state.autoBackup || { enabled: false, includeSkills: true };
    const abPending = global.TM.getAutoBackupPendingSummary ? global.TM.getAutoBackupPendingSummary() : { pendingSkillsCount: 0, conflictedSkillsCount: 0 };

    return `
      <div class="heading" style="margin-bottom:8px">
        <div>
          <h1>${tr('navSkills')} <span class="pill num">${visibleSkills.length}</span></h1>
          <p>${tr('', '优先展示技能用途、适用工具与发现状态；支持配置自动备份（同名冲突自动保留待人工比较）', 'Purpose, applicable tools & discovery first; configurable auto-backup with conflict preservation')}</p>
        </div>
        <div class="row">
          <span class="pill ${ab.enabled && ab.includeSkills && state.backupPairing.miniPaired ? 'ok' : 'muted'}">${ab.enabled && ab.includeSkills ? tr('', `● 技能自动备份 · 待传 ${abPending.pendingSkillsCount}`, `● Auto-Backup · ${abPending.pendingSkillsCount} queued`) : tr('', '○ 仅手动同步', '○ Manual Sync')}</span>
          <button type="button" class="btn btn-sm" data-act="run-auto-backup">${tr('', '立即同步变更', 'Sync Pending')}</button>
        </div>
      </div>

      <div class="filter-bar">
        <input id="sk-search" class="input search-grow" placeholder="${tr('', '搜索技能名称、用途摘要或正文...', 'Search skill name, summary, or body...')}" value="${esc(state.skillQuery)}" />
        <select id="sk-tool" class="select" aria-label="${tr('', '按启用工具筛选', 'Filter by tool')}" style="width:115px">
          <option value="all">${tr('', '全部工具', 'All tools')}</option>
          <option value="codex" ${state.skillFilterTool==='codex'?'selected':''}>Codex</option>
          <option value="claude" ${state.skillFilterTool==='claude'?'selected':''}>Claude Code</option>
          <option value="gemini" ${state.skillFilterTool==='gemini'?'selected':''}>Antigravity / Gemini</option>
        </select>
        <select id="sk-src" class="select" aria-label="${tr('', '按来源筛选', 'Filter by source')}" style="width:110px">
          <option value="all">${tr('', '全部来源', 'All sources')}</option>
          <option value="both" ${state.skillFilterSource==='both'?'selected':''}>${tr('syncedBoth')}</option>
          <option value="local" ${state.skillFilterSource==='local'?'selected':''}>${tr('localOnly')}</option>
        </select>
      </div>

      ${visibleSkills.length === 0 ? `
        <div class="panel panel-pad">
          <div class="row-between">
            <div><strong>○ ${tr('', '当前技能库为空或无匹配项', 'Skill library is empty or no matches')}</strong><div class="row-sub"><code>~/.tracemason/skills</code></div></div>
            <button type="button" class="btn btn-primary btn-sm" data-act="skill-rescan-ready">${tr('', '重新扫描目录', 'Rescan Directory')}</button>
          </div>
        </div>` : `
        <div class="master-detail">
          <div class="panel scroll-list" data-scroll-key="client-skill-list" style="margin:0">
            ${visibleSkills.map((s) => {
              const enabledTools = ['codex', 'claude', 'gemini'].filter((tid) => s.toolsState[tid]?.enabled);
              const anyError = ['codex', 'claude', 'gemini'].some((tid) => s.toolsState[tid]?.enabled && s.toolsState[tid]?.scanStatus !== 'discovered');
              return `<button type="button" class="list-pick ${sk && sk.id === s.id ? 'selected' : ''}" data-act="pick-skill" data-id="${s.id}">
                <div class="row-between" style="margin-bottom:3px">
                  <strong class="trunc" style="max-width:165px" title="${esc(s.name)}">${esc(s.name)}</strong>
                  ${s.nameConflict
                    ? `<span class="pill danger">⚠ ${tr('', '同名冲突', 'Conflict')}</span>`
                    : anyError
                      ? `<span class="pill warn">⚠ ${tr('', '待检查', 'Check')}</span>`
                      : `<span class="pill ok">✓ ${enabledTools.length}/3</span>`}
                </div>
                <div style="font-size:12px;color:var(--text-2);line-height:1.45;margin-bottom:5px">${esc(s.summary || s.localContent.split('\n')[1] || s.name)}</div>
                <div class="row" style="gap:4px">
                  ${['codex', 'claude', 'gemini'].map((tid) => {
                    const en = s.toolsState[tid]?.enabled;
                    const disc = s.toolsState[tid]?.scanStatus === 'discovered';
                    return `<span class="pill ${en ? (disc ? 'ok' : 'danger') : 'muted'}" style="font-size:10.5px">${en ? (disc ? '✓ ' : '✕ ') : ''}${tid}</span>`;
                  }).join('')}
                </div>
              </button>`;
            }).join('')}
          </div>

          <div class="panel panel-pad detail-pane" data-scroll-key="client-skill-detail" style="margin:0">
            ${sk ? `
              <div class="row-between" style="margin-bottom:8px">
                <div style="min-width:0;flex:1">
                  <div style="font-size:15.5px;font-weight:700">${esc(sk.name)}</div>
                  <div style="font-size:12.5px;color:var(--text-2);margin-top:2px">${esc(sk.summary || '')}</div>
                  <div style="font-size:11.5px;color:var(--text-3);margin-top:3px">
                    ${tr('', '本机', 'Local')} <strong>${esc(sk.localVer)}</strong> (base r${sk.baseRev ?? sk.localRev ?? 1}) · ${tr('', '远端', 'Remote')} <strong>${esc(sk.remoteVer)}</strong> (r${sk.remoteRev ?? 1}) ·
                    <span class="pill ${(sk.baseRev ?? sk.localRev ?? 1) === (sk.remoteRev ?? 1) && !sk.nameConflict ? 'ok' : 'danger'}" style="font-size:10.5px">${(sk.baseRev ?? sk.localRev ?? 1) === (sk.remoteRev ?? 1) && !sk.nameConflict ? tr('', '✓ 基线一致(可快进)', '✓ Fast-Forward Ready') : tr('', '✕ 409 分叉冲突', '✕ 409 Diverged')}</span> ·
                    <span class="trunc" style="max-width:220px" title="${esc(sk.dir)}"><code>${esc(sk.dir)}</code></span>
                  </div>
                </div>
                <div class="row">
                  <button type="button" class="btn btn-sm btn-primary" data-act="open-skill-compare" data-id="${sk.id}">${tr('', '比较与同步', 'Compare & Sync')}</button>
                </div>
              </div>

              ${sk.nameConflict ? `
                <div class="callout danger">
                  <div class="row-between">
                    <span><strong>⚠ ${tr('', '同名冲突', 'Name Conflict')}</strong>${sep}${tr('', '本机与远端同名但内容不同，两侧均已保留。', 'Local & remote differ; both sides preserved.')}</span>
                    <div class="row">
                      <button type="button" class="btn btn-sm" data-act="open-skill-compare" data-id="${sk.id}">${tr('', '比较决定', 'Compare')}</button>
                      <button type="button" class="btn btn-sm btn-primary" data-act="skill-save-as" data-id="${sk.id}">${tr('', '远端另存为新技能', 'Save Remote Copy')}</button>
                    </div>
                  </div>
                </div>` : ''}
              ${localChangedAfterCompare || remoteChangedAfterCompare ? `
                <div class="callout danger">
                  <div class="row-between">
                    <span>✕ ${localChangedAfterCompare ? tr('', '比较后本机文件已变动，已阻止覆盖。', 'Local changed after compare; sync blocked.') : tr('', '比较后远端版本已变动，已阻止覆盖。', 'Remote changed after compare; sync blocked.')}</span>
                    <button type="button" class="btn btn-sm btn-primary" data-act="open-skill-compare" data-id="${sk.id}">${tr('', '重新比较', 'Re-compare')}</button>
                  </div>
                </div>` : ''}

              <div class="sec-title" style="margin-top:8px"><span>${tr('', '各工具启用、CLI 发现与重试', 'Tool Enablement, Discovery & Retry')}</span></div>
              <div class="panel" style="margin-bottom:12px">
                ${['codex', 'claude', 'gemini'].map((tid) => {
                  const ts = sk.toolsState[tid];
                  const st = skillToolStatus(tr, ts);
                  return `<div class="list-row">
                    <div class="brand-tile ${tid}">${BRAND[tid]}</div>
                    <div class="row-body">
                      <div class="row-title">
                        ${esc(state.tools[tid].name)}
                        <span class="pill ${st.tone}">${esc(st.label)}</span>
                      </div>
                      <div class="row-sub"><span class="trunc" title="${esc(ts.path)}"><code>${esc(ts.path)}</code></span></div>
                    </div>
                    <div class="row">
                      ${st.canRetry ? `<button type="button" class="btn btn-sm ${st.tone === 'danger' ? 'btn-primary' : 'btn-ghost'}" data-act="rescan-skill-tool" data-skill="${sk.id}" data-tool="${tid}">${esc(st.retryLabel)}</button>` : ''}
                      <button type="button" role="switch" aria-checked="${ts.enabled}" aria-label="${esc(state.tools[tid].name)} ${esc(sk.name)}" class="switch ${ts.enabled ? 'on' : ''}" data-act="toggle-skill-tool" data-skill="${sk.id}" data-tool="${tid}"></button>
                    </div>
                  </div>`;
                }).join('')}
              </div>

              <div class="sec-title">
                <span>${tr('', '本机技能正文', 'Local SKILL.md')} (${esc(sk.localVer)})</span>
                <span style="font-weight:500;color:var(--text-3)"><code>${esc(sk.localHash)}</code></span>
              </div>
              <div class="code-box">${esc(sk.localContent)}</div>
            ` : `<div style="color:var(--text-3)">${tr('', '请从左侧选择一个技能查看详情。', 'Select a skill from the list.')}</div>`}
          </div>
        </div>`}
    `;
  }

  // --- 4. Client Settings (General / Devices & Server / Local Diagnostics; Full 86401/86400s Window Preserved) ---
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

      ${state.returnTargetAfterBackupPair && sub === 'device' ? `
        <div class="callout warn">
          <div class="row-between">
            <span>⚠ ${tr('', '完成下方「2. 备份服务配对」后将自动返回原条目。', 'Complete Backup Pairing below to return automatically to your previous item.')}</span>
            <button type="button" class="btn btn-sm" data-act="cancel-backup-return">${tr('', '暂不配对并返回', 'Cancel & Return')}</button>
          </div>
        </div>` : ''}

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
              <strong>${tr('', '1. 统一单端口设备入网与双 Scope 凭据', '1. Unified Single-Port Enrollment & Dual Scopes')}</strong>
              <span class="pill ${dev && dev.status === 'active' ? (sessionExpired ? 'danger' : 'ok') : 'warn'}">${dev ? (sessionExpired ? `✕ ${tr('', '会话已到期', 'Session Expired')}` : `✓ ${tr('', '已配对 · 活跃', 'Paired · Active')}`) : tr('', '○ 未配对', '○ Unpaired')}</span>
            </div>
            ${dev ? `<div style="font-size:12px;color:var(--text-3);margin-bottom:10px;line-height:1.7">
              ${esc(dev.name)} (<code>${esc(dev.id)}</code> · rev ${dev.revision}) · ${tr('', '证书锁定', 'Cert Pinned')}${sep}<code>${esc((state.bridgeConfig && state.bridgeConfig.serverCertFingerprint) || 'sha256:pinned')}</code><br/>
              ${tr('', '最近心跳', 'Last Heartbeat')}${sep}<code>${esc(dev.lastHeartbeatAtMs ? global.TMFormatTime(dev.lastHeartbeatAtMs) : '—')}</code><br/>
              ${tr('', '设备会话 (tms_ · 30天滑动续期)', 'Device Session (30d)')}${sep}<code>${esc(global.TMFormatTime(dev.sessionExpiresAtMs))}</code>
              <span class="pill ${sessionExpired ? 'danger' : 'ok'}">${sessionExpired ? tr('', '✕ 已到期', '✕ Expired') : tr('', '✓ 有效', '✓ Valid')}</span><br/>
              ${tr('', '网关 Key (tmk_ · 7天)', 'Gateway Key (7d)')}${sep}<code>${esc(activeKey ? global.TMFormatTime(activeKey.expiresAtMs) : '—')}</code>
              ${activeKey ? `<span class="pill ${keyExpired ? 'danger' : 'ok'}">Gen-${activeKey.gen} · ${keyExpired ? tr('', '✕ 已到期', '✕ Expired') : tr('', '✓ 有效', '✓ Valid')}</span>` : ''}<br/>
              ${tr('', '同步 Key (tmsync_ · 同享 7天静默轮换)', 'Sync Key (7d)')}${sep}
              <span class="pill ${dev.syncStatus === 'active' ? 'ok' : dev.syncStatus === 'revoked' ? 'danger' : 'warn'}">${dev.syncStatus === 'active' ? `✓ Sync-Gen-${dev.syncGen || 1} (${esc(dev.syncTokenMasked || '已开通')})` : dev.syncStatus === 'revoked' ? tr('', '✕ 已独立吊销', '✕ Revoked') : tr('', '○ 待一键开通', '○ Pending Grant')}</span>
            </div>
            <div class="row" style="margin-bottom:10px">
              ${dev.status === 'active' && !sessionExpired ? `<button type="button" class="btn btn-sm" data-act="send-heartbeat" data-dev="${dev.id}">${tr('', '同步心跳', 'Heartbeat')}</button>` : ''}
              ${dev.status === 'active' && !sessionExpired ? `<button type="button" class="btn btn-sm" data-act="refresh-device-session" data-dev="${dev.id}">${tr('', '平滑续期 30 天', 'Sliding Refresh 30d')}</button>` : ''}
              ${dev.status === 'active' && !sessionExpired && !state.backupPairing.miniPaired ? `<button type="button" class="btn btn-sm btn-primary" data-act="grant-sync-scope" data-dev="${dev.id}">${tr('', '一键开通同步 Scope', 'Grant Sync Scope')}</button>` : ''}
              ${dev.status === 'active' && !sessionExpired && dev.authorizedAccounts.length > 0 ? `<button type="button" class="btn btn-sm btn-primary" data-act="apply-all-managed">${tr('', '⚡ 一键接管已安装 CLI', '⚡ Apply All Managed')}</button>` : ''}
            </div>` : `<div style="font-size:12px;color:var(--text-3);margin-bottom:10px">${tr('', '输入管理员签发的一次性激活码（已废除旧静态全局备份码），一次完成单端口 8769 入网、双 Scope 签发与自动下发受管路由。', 'Enter one-time activation code (legacy static backup token retired) to enroll on single port 8769 with dual scopes.')}</div>`}
            <div class="row">
              <input id="mini-act-code" type="password" autocomplete="off" class="input" style="flex:1" placeholder="${tr('', '输入一次性激活码（单端口 8769 一次开通全部权限）', 'Enter one-time code (single-port 8769)')}" value="" />
              <button type="button" class="btn btn-primary btn-sm" data-act="mini-activate">${tr('', '激活配对', 'Activate & Pair')}</button>
            </div>
          </div>

          <div class="panel panel-pad">
            ${(() => {
              const bc = state.bridgeConfig || { mode: 'local_bridge', localListen: 'http://127.0.0.1:18769', serverCertFingerprint: 'sha256:pinned' };
              return `
                <div class="row-between" style="margin-bottom:8px">
                  <strong>${tr('', '2. CLI 托管链路模式与静默热切', '2. CLI Transport Mode & Silent Hot-Swap')}</strong>
                  <span class="pill ${bc.mode === 'local_bridge' ? 'ok' : 'blue'}">${bc.mode === 'local_bridge' ? tr('', '✓ 本机回环桥接', '✓ Local Bridge') : tr('', '正规 TLS 直连', 'Direct TLS')}</span>
                </div>
                <div class="seg" role="tablist" style="margin-bottom:8px">
                  <button type="button" role="tab" aria-selected="${bc.mode === 'local_bridge'}" class="${bc.mode === 'local_bridge' ? 'active' : ''}" data-act="set-bridge-mode" data-mode="local_bridge">${tr('', '模式 A：Mini 本机桥接（推荐）', 'Mode A: Local Bridge')}</button>
                  <button type="button" role="tab" aria-selected="${bc.mode === 'direct_tls'}" class="${bc.mode === 'direct_tls' ? 'active' : ''}" data-act="set-bridge-mode" data-mode="direct_tls">${tr('', '模式 B：正规 TLS 直连', 'Mode B: Direct TLS')}</button>
                </div>
                <div style="font-size:12px;color:var(--text-3);margin-bottom:10px;line-height:1.65">
                  ${bc.mode === 'local_bridge'
                    ? tr('', `三款 CLI 固定连接 <code>${esc(bc.localListen)}</code>，彻底告别外部 Node/Rust CLI 自签证书报错；7 天 <code>tmk_</code> 与 <code>tmsync_</code> 由 Mini 在内存/Keychain 静默热切，无需反复改写 CLI 文件。`, `CLIs connect ${esc(bc.localListen)} locally with zero self-signed cert issues; Mini hot-swaps 7-day tmk_ & tmsync_ silently in memory.`)
                    : tr('', 'CLI 脱离 Mini 直连远端 8769（退出 Mini 后仍可用），要求远端配置正规 CA / Tailscale 证书，并沿用下方 86400s 安全文件轮换窗口。', 'CLIs connect Server 8769 directly (requires trusted CA cert) and use the 86400s file rotation window below.')}
                </div>
                ${dev && dev.status === 'active' && !sessionExpired && bc.mode === 'local_bridge' ? `
                  <button type="button" class="btn btn-sm btn-primary" data-act="silent-rotate-all" data-dev="${dev.id}">${tr('', '⚡ 立即静默热切双 7 天凭据（0 次写磁盘）', '⚡ Silent Hot-Swap Dual 7d Keys (0 Disk Writes)')}</button>
                ` : ''}
              `;
            })()}
          </div>
        </div>

        ${(() => {
          const ab = state.autoBackup || { enabled: true, includeSessions: true, includeSkills: true, triggerMode: 'idle_15s', conflictPolicy: 'preserve_branch', excludedWorkspaces: [] };
          const e2 = state.e2ee || { enabled: true, cipherSuite: 'XChaCha20-Poly1305', keyFingerprint: 'e2ee-7a4c-91e2', preUploadPrivacyScan: true };
          const pend = global.TM.getAutoBackupPendingSummary ? global.TM.getAutoBackupPendingSummary() : { pendingSessionsCount: 0, pendingSkillsCount: 0, conflictedSkillsCount: 0, excludedSessionsCount: 0 };
          const excludedSet = new Set(ab.excludedWorkspaces || []);
          return `
            <div class="panel panel-pad">
              <div class="row-between" style="margin-bottom:10px">
                <div>
                  <strong>${tr('', '3. 客户端 E2EE 端到端加密与自动备份策略', '3. Client E2EE & Auto-Backup Policy')}</strong>
                  <div style="font-size:12px;color:var(--text-3);margin-top:2px">
                    <span class="pill ${e2.enabled ? 'ok' : 'danger'}">${e2.enabled ? `🔒 E2EE ${esc(e2.cipherSuite)} (${esc(e2.keyFingerprint)})` : tr('', '⚠ E2EE 已关', '⚠ E2EE Off')}</span> ·
                    ${tr('', '待同步会话', 'Queued sessions')}${sep}<strong class="num">${pend.pendingSessionsCount}</strong> ·
                    ${tr('', '待同步技能', 'Queued skills')}${sep}<strong class="num">${pend.pendingSkillsCount}</strong>
                    ${pend.conflictedSkillsCount ? ` · <span style="color:var(--amber)">${tr('', `409/同名冲突跳过 ${pend.conflictedSkillsCount}`, `${pend.conflictedSkillsCount} conflicts skipped`)}</span>` : ''}
                    ${pend.excludedSessionsCount ? ` · ${tr('', `工作区排除 ${pend.excludedSessionsCount}`, `${pend.excludedSessionsCount} excluded`)}` : ''}
                  </div>
                </div>
                <div class="row">
                  <button type="button" class="btn btn-sm btn-primary" data-act="run-auto-backup">${tr('', '立即执行增量同步', 'Run Incremental Sync')}</button>
                  <button type="button" role="switch" aria-checked="${!!ab.enabled}" aria-label="${tr('', '自动备份总开关', 'Toggle auto-backup')}" class="switch ${ab.enabled ? 'on' : ''}" data-act="toggle-ab-enabled"></button>
                </div>
              </div>
              <div class="grid grid-2" style="margin-bottom:10px">
                <div class="row" style="font-size:12.5px">
                  <label class="row" style="cursor:pointer">
                    <button type="button" role="switch" aria-checked="${!!e2.enabled}" aria-label="${tr('', '客户端 E2EE 端到端加密', 'Toggle client E2EE')}" class="switch ${e2.enabled ? 'on' : ''}" data-act="toggle-e2ee"></button>
                    <span><strong>${tr('', '客户端端到端加密（Server 仅盲存密文）', 'Client E2EE (Server stores blind ciphertext)')}</strong></span>
                  </label>
                </div>
                <div class="row" style="font-size:12.5px">
                  <label class="row" style="cursor:pointer">
                    <button type="button" role="switch" aria-checked="${!!e2.preUploadPrivacyScan}" aria-label="${tr('', '上传前本地隐私扫描提醒', 'Toggle pre-upload privacy scan')}" class="switch ${e2.preUploadPrivacyScan ? 'on' : ''}" data-act="toggle-preupload-scan"></button>
                    <span><strong>${tr('', '出机前本地隐私扫描（发现明文密钥拦停提醒）', 'Pre-upload local secret scan warning')}</strong></span>
                  </label>
                </div>
                <div class="row" style="font-size:12.5px">
                  <label class="row" style="cursor:pointer">
                    <button type="button" role="switch" aria-checked="${!!ab.includeSessions}" aria-label="${tr('', '自动备份会话', 'Auto-backup sessions')}" class="switch ${ab.includeSessions ? 'on' : ''}" data-act="toggle-ab-sessions"></button>
                    <span>${tr('', '自动备份本地会话（按 Monorepo 工作区增量）', 'Auto-backup local sessions')}</span>
                  </label>
                </div>
                <div class="row" style="font-size:12.5px">
                  <label class="row" style="cursor:pointer">
                    <button type="button" role="switch" aria-checked="${!!ab.includeSkills}" aria-label="${tr('', '自动备份技能', 'Auto-backup skills')}" class="switch ${ab.includeSkills ? 'on' : ''}" data-act="toggle-ab-skills"></button>
                    <span>${tr('', '自动备份本地技能（baseRev 乐观锁快进）', 'Auto-backup local skills (baseRev lock)')}</span>
                  </label>
                </div>
              </div>
              <div class="row" style="margin-bottom:10px;font-size:12px">
                <label for="ab-trigger" style="color:var(--text-2);font-weight:600">${tr('', '触发策略', 'Trigger')}${sep}</label>
                <select id="ab-trigger" class="select" style="width:auto;min-width:190px">
                  <option value="idle_15s" ${ab.triggerMode==='idle_15s'?'selected':''}>${tr('', '空闲 15 秒自动防抖上传（推荐）', 'Idle 15s debounce (Recommended)')}</option>
                  <option value="on_save" ${ab.triggerMode==='on_save'?'selected':''}>${tr('', '文件落盘立即同步', 'Sync on save')}</option>
                  <option value="interval_5m" ${ab.triggerMode==='interval_5m'?'selected':''}>${tr('', '每 5 分钟后台增量', 'Every 5 minutes')}</option>
                  <option value="manual" ${ab.triggerMode==='manual'?'selected':''}>${tr('', '仅手工触发', 'Manual only')}</option>
                </select>
                <span class="pill blue">${tr('', '冲突策略：HTTP 409 自动保留本地分支并提醒', 'Conflict: Preserve local branch on 409')}</span>
              </div>
              <div class="row" style="font-size:12px;color:var(--text-2)">
                <span style="font-weight:600">${tr('', '工作区排除名单（点击切换排除）', 'Exclude workspaces')}${sep}</span>
                ${(state.workspaces || []).map((w) => {
                  const ex = excludedSet.has(w.id);
                  return `<button type="button" class="btn btn-sm ${ex ? 'btn-danger' : ''}" data-act="toggle-ab-exclude-ws" data-ws="${esc(w.id)}">${ex ? '✕ 已排除 ' : '✓ 同步 '}${esc(w.name)}</button>`;
                }).join('')}
              </div>
              ${ab.lastAutoSummary ? `<div class="callout ok" style="margin-top:10px;margin-bottom:0;padding:7px 11px;font-size:12px">✓ [${esc(ab.lastAutoRunAt)}] ${esc(ab.lastAutoSummary)}</div>` : ''}
            </div>`;
        })()}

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
                ✓ ${state.lastRotationReceipt.idempotent
                  ? tr('', `同一次续领重试幂等返回：保持同一待确认代次 Gen-${state.lastRotationReceipt.generation}（op=${state.lastRotationReceipt.opId} · ${state.lastRotationReceipt.time}）`, `Idempotent retry returned same pending Gen-${state.lastRotationReceipt.generation}`)
                  : tr('', `已签发待确认代次 Gen-${state.lastRotationReceipt.generation}（op=${state.lastRotationReceipt.opId}，旧代 Gen-${dev.currentGen} 保持有效 · ${state.lastRotationReceipt.time}）`, `Issued pending Gen-${state.lastRotationReceipt.generation} (Gen-${dev.currentGen} remains active)`)}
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
                        <span class="pill muted">${esc(rt.accountId)} · rev ${rt.configRevision} · Gen-${rt.targetGen}</span>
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

      const pairing = global.TM.getClientPairingStatus ? global.TM.getClientPairingStatus() : { state: 'unpaired', tone: 'warn', dot: 'off', label: '未配对', shortLabel: '未配对' };
      const bridgeLabel = (state.bridgeConfig && state.bridgeConfig.mode === 'direct_tls') ? tr('', '正规 TLS 直连', 'Direct TLS') : tr('', '本机桥接', 'Local Bridge');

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
              <button type="button" class="nav-item" style="margin-top:4px;padding:6px 8px;background:var(--bg-subtle);border:1px solid var(--border)" data-act="client-nav" data-nav="settings" data-sub="device" title="${esc(pairing.label)}">
                <i class="dot-live ${pairing.dot === 'on' ? '' : 'off'}"></i>
                <span class="trunc" style="font-size:11px;font-weight:600;color:${pairing.tone === 'ok' ? 'var(--green)' : pairing.tone === 'danger' ? 'var(--red)' : 'var(--amber)'}">${esc(pairing.shortLabel)}</span>
              </button>
            </div>
          </aside>
          <section class="work">
            <header class="work-head">
              <div class="row" style="gap:8px">
                <strong>TraceMason Client Mini</strong>
                <button type="button" class="pill ${pairing.tone}" style="border:0" data-act="client-nav" data-nav="settings" data-sub="device">${pairing.dot === 'on' ? '● ' : '○ '}${esc(pairing.label)}</button>
                ${pairing.state === 'paired' ? `<span class="pill blue">${esc(bridgeLabel)}</span>` : ''}
                ${state.e2ee && state.e2ee.enabled ? `<span class="pill ok">🔒 E2EE</span>` : ''}
              </div>
              <span class="trunc" title="${esc(state.miniServerUrl)}">${state.serverOffline ? tr('offline') : esc(state.miniServerUrl)}</span>
            </header>
            <main class="work-main" data-scroll-key="client-main"><div class="work-wrap">${body}</div></main>
          </section>
        </div>
      `;
    },
  };
})(window);
