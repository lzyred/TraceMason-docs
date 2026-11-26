/* TraceMason 0.0.1 — Server Console Views (Full i18n, Separated Metrics, Account Enable Toggle, Deep-Link Filters) */
(function (global) {
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const ICONS = {
    providers: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a6 6 0 0 1-12 0V8z"/></svg>',
    gateway: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    clients: '<svg class="ico" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    settings: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>',
  };

  function renderProviders(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);

    return `
      <div class="heading">
        <div>
          <h1>${tr('navProviders')}</h1>
          <p>${tr('', '管理上游账号凭据、启停状态、默认模型与单账号模型测试（回复正文仅在当次结果窗查看）', 'Manage upstream credentials, enablement, default model, and per-account model tests')}</p>
        </div>
        <button type="button" class="btn btn-primary" data-act="open-server-account-editor">＋ ${tr('', '新增上游账号', 'Add Account')}</button>
      </div>

      <div class="panel">
        ${state.serverAccounts.map((a) => {
          const isHistorical = a.lastTest && a.lastTest.configRevision !== a.configRevision;
          const refCount = state.clients.filter((c) => c.authorizedAccounts.includes(a.id)).length;
          return `<div class="list-row">
            <div class="row-body">
              <div class="row-title">
                ${esc(a.name)}
                <span class="pill blue">${esc(a.protocol)}</span>
                <span class="pill">${tr('', '默认模型', 'Default')}${sep}<code>${esc(a.defaultModel)}</code></span>
                <span class="pill ${a.hasCredential ? 'ok' : 'danger'}">${a.hasCredential ? esc(a.apiKeyMasked) : tr('', '未配置凭据', 'No Credential')}</span>
              </div>
              <div class="row-sub">
                <code>${esc(a.baseUrl)}</code> · ${tr('', '引用设备', 'Devices')}${sep}${refCount} ·
                ${a.lastTest ? (isHistorical
                  ? `<span style="color:var(--amber)">${tr('', '历史测试（配置已变更）', 'Historical test (config changed)')} · HTTP ${a.lastTest.http} (${esc(a.lastTest.model)})</span>`
                  : `${tr('', '最近测试', 'Last test')}${sep}HTTP ${a.lastTest.http} · ${a.lastTest.ms}ms · ${esc(a.lastTest.model)}`) : tr('', '尚未测试', 'Untested')}
              </div>
            </div>
            <div class="row">
              <button type="button" role="switch" aria-checked="${a.enabled}" aria-label="${esc(a.name)} ${tr('enabled')}" class="switch ${a.enabled ? 'on' : ''}" data-act="toggle-server-account" data-id="${a.id}"></button>
              <button type="button" class="btn btn-sm btn-primary" data-act="open-server-account-test" data-id="${a.id}">${tr('', '账号测试', 'Test')}</button>
              <button type="button" class="btn btn-sm" data-act="open-server-account-editor" data-id="${a.id}">${tr('editRoute')}</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    `;
  }

  function renderGateway(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);
    const m = state.metrics;
    const blockedEntries = state.gatewayAudits.filter((a) => a.disposition === 'blocked');
    // i13: Empty blocked set MUST display "暂无拦截样本", NEVER "已核验"!
    const blockVerifyLabel = blockedEntries.length === 0
      ? tr('', '暂无拦截样本', 'No block samples')
      : (blockedEntries.every((a) => a.upstreamCalls === 0) ? tr('', '已核验零外发', '0 upstream calls verified') : tr('', '存在异常', 'Mismatch'));

    const q = (state.auditQuery || '').trim().toLowerCase();
    const filtered = state.gatewayAudits.filter((g) => {
      if (state.auditFilterAccount !== 'all' && g.accountId !== state.auditFilterAccount) return false;
      if (state.auditFilterDevice !== 'all' && g.deviceId !== state.auditFilterDevice) return false;
      if (state.auditFilterDisposition !== 'all' && g.disposition !== state.auditFilterDisposition) return false;
      return !q || g.reqId.toLowerCase().includes(q) || g.rule.toLowerCase().includes(q) || g.actionSummary.toLowerCase().includes(q);
    });

    return `
      <div class="heading">
        <div>
          <h1>${tr('navGateway')}</h1>
          <p>${tr('', '按账号策略在外发前检查；仅统计经过网关的请求（不含客户端直连），审计不留原文', 'Evaluates outbound requests by account policy; excludes direct CLI calls; stores zero raw secrets')}</p>
        </div>
        ${state.returnToolAfterAudit ? `<button type="button" class="btn btn-sm" data-act="return-to-tool">← ${tr('backToTool')}</button>` : ''}
      </div>

      <div class="grid grid-4" style="margin-bottom:14px">
        <div class="kpi"><div class="kpi-label">${tr('', '网关受理尝试', 'Gateway Attempts')}</div><div class="kpi-val">${m.gatewayAttempts}</div></div>
        <div class="kpi"><div class="kpi-label">${tr('', '已转发上游', 'Forwarded')}</div><div class="kpi-val">${m.gatewayForwarded}</div></div>
        <div class="kpi"><div class="kpi-label">${tr('', '上游响应（含测试）', 'Upstream Responses')}</div><div class="kpi-val">${m.gatewayUpstreamResponses}</div></div>
        <div class="kpi"><div class="kpi-label">${tr('', '本地策略拦截', 'Local Blocked')}</div><div class="kpi-val">${m.gatewayLocalBlocked}</div><div class="kpi-sub">${esc(blockVerifyLabel)}</div></div>
      </div>

      <div class="sec-title"><span>${tr('', '账号级隐私策略', 'Per-Account Privacy Policies')}</span></div>
      <div class="panel">
        ${state.serverAccounts.map((a) => `
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">${esc(a.name)} <span class="pill ${a.enabled ? 'ok' : ''}">${a.enabled ? tr('enabled') : tr('disabled')}</span></div>
              <div class="row-sub">${tr('', '秘密策略', 'Secret')}${sep}<strong>${esc(a.secretPolicy)}</strong> · ${tr('', '身份策略', 'Identity')}${sep}<strong>${esc(a.identityPolicy)}</strong></div>
            </div>
            <button type="button" class="btn btn-sm" data-act="open-server-account-editor" data-id="${a.id}">${tr('', '调整策略', 'Policy')}</button>
          </div>`).join('')}
      </div>

      <div class="sec-title">
        <span>${tr('', '外发处置审计', 'Outbound Disposition Audit')} (${filtered.length})</span>
        <div class="row">
          <select id="af-acct" class="select" aria-label="${tr('', '按账号筛选', 'Filter by account')}" style="width:125px">
            <option value="all">${tr('', '全部账号', 'All accounts')}</option>
            ${state.serverAccounts.map((a) => `<option value="${a.id}" ${state.auditFilterAccount===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}
          </select>
          <select id="af-dev" class="select" aria-label="${tr('', '按设备筛选', 'Filter by device')}" style="width:125px">
            <option value="all">${tr('', '全部设备', 'All devices')}</option>
            ${state.clients.map((c) => `<option value="${c.id}" ${state.auditFilterDevice===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}
          </select>
          <select id="af-disp" class="select" aria-label="${tr('', '按处置筛选', 'Filter by disposition')}" style="width:110px">
            <option value="all">${tr('', '全部处置', 'All actions')}</option>
            <option value="allowed" ${state.auditFilterDisposition==='allowed'?'selected':''}>${tr('allowed')}</option>
            <option value="redacted" ${state.auditFilterDisposition==='redacted'?'selected':''}>${tr('redacted')}</option>
            <option value="blocked" ${state.auditFilterDisposition==='blocked'?'selected':''}>${tr('blocked')}</option>
          </select>
          <input id="audit-search" class="input" style="width:155px" placeholder="${tr('', '按请求 ID 搜索...', 'Search Req ID...')}" value="${esc(state.auditQuery)}" />
        </div>
      </div>

      <div class="panel scroll-list" data-scroll-key="srv-audit-list">
        ${filtered.length ? filtered.map((g) => `
          <div class="list-row ${state.highlightReqId === g.reqId ? 'selected' : ''}">
            <div class="row-body">
              <div class="row-title">
                <code>${esc(g.reqId)}</code>
                <span class="pill ${g.disposition === 'blocked' ? 'danger' : g.disposition === 'redacted' ? 'warn' : 'ok'}">${tr(g.disposition, g.disposition, g.disposition)}</span>
                <span>${esc(g.riskCategory)}</span>
                <span class="pill"><code>${esc(g.rule)}</code></span>
              </div>
              <div class="row-sub">${esc(g.time)} · ${esc(g.deviceId)} · ${esc(g.tool)} · ${esc(g.accountId)} · ${esc(g.actionSummary)}</div>
            </div>
            <div class="row">
              <span class="pill num">${tr('', '上游调用', 'Upstream')}${sep}${g.upstreamCalls}</span>
              <span class="pill ok">${tr('', '无原文留存', 'No Raw Stored')}</span>
            </div>
          </div>`).join('') : `<div class="panel-pad" style="color:var(--text-3)">${tr('', '无匹配审计记录。', 'No matching audit records.')}</div>`}
      </div>
    `;
  }

  function renderClients(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);

    return `
      <div class="heading">
        <div>
          <h1>${tr('navClients')}</h1>
          <p>${tr('', '服务端分配唯一设备 ID、精确管理授权账号（允许零授权）、签发/重发激活码与撤销设备', 'Assign unique device IDs, configure authorized accounts, issue/reissue activation codes, and revoke')}</p>
        </div>
        <button type="button" class="btn btn-primary" data-act="open-create-client">＋ ${tr('', '创建设备并签发激活码', 'Create Device')}</button>
      </div>

      <div class="panel">
        ${state.clients.map((c) => {
          const pendingToolList = Object.entries(c.toolRotations || {}).filter(([, v]) => !(v.cliVerified && v.auditConfirmed)).map(([k, v]) => `${k}(${v.stage})`);
          return `<div class="list-row">
            <div class="row-body">
              <div class="row-title">
                ${esc(c.name)} <code>${esc(c.id)}</code>
                <span class="pill ${c.status === 'active' ? 'ok' : c.status === 'revoked' ? 'danger' : 'warn'}">${tr(c.status, c.status, c.status)}</span>
                <span class="pill">${tr('', '激活码', 'Code')}${sep}<code>${esc(c.activationCode)}</code> (${c.codeInvalidated ? tr('', '已作废', 'Invalidated') : c.codeUsed ? tr('', '已使用', 'Used') : tr('', '待激活', 'Unused')})</span>
              </div>
              <div class="row-sub">
                ${tr('', '授权账号', 'Accounts')}${sep}${c.authorizedAccounts.length ? c.authorizedAccounts.map((id) => `<code>${esc(id)}</code>`).join(', ') : tr('', '无授权（0 个账号）', 'None (0 accounts)')} ·
                Gen-${c.currentGen}${c.pendingGen ? ` → Gen-${c.pendingGen}` : ''}
                ${pendingToolList.length ? ` · <span style="color:var(--amber)">${tr('', '轮换待办', 'Rotation pending')}${sep}${esc(pendingToolList.join(', '))}</span>` : ''}
              </div>
            </div>
            <div class="row">
              <button type="button" class="btn btn-sm" data-act="open-edit-client" data-id="${c.id}">${tr('', '编辑授权', 'Edit Access')}</button>
              ${c.status !== 'revoked' ? `<button type="button" class="btn btn-sm" data-act="reissue-code" data-id="${c.id}">${tr('', '重发码', 'Reissue')}</button>` : ''}
              ${c.status !== 'revoked' ? `<button type="button" class="btn btn-sm btn-danger" data-act="revoke-client" data-id="${c.id}">${tr('', '撤销', 'Revoke')}</button>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>
    `;
  }

  function renderSettings(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);
    const sub = state.serverSettingsSub;

    return `
      <div class="heading"><div><h1>${tr('navSettings')}</h1><p>${tr('', '只读服务监听信息与管理员备份服务配对凭据', 'Read-only listener info and admin backup pairing credentials')}</p></div></div>
      <div class="seg" role="tablist">
        <button type="button" role="tab" aria-selected="${sub === 'info'}" class="${sub === 'info' ? 'active' : ''}" data-act="server-nav" data-nav="settings" data-sub="info">${tr('setSrvInfo')}</button>
        <button type="button" role="tab" aria-selected="${sub === 'backup'}" class="${sub === 'backup' ? 'active' : ''}" data-act="server-nav" data-nav="settings" data-sub="backup">${tr('setSrvBackup')}</button>
      </div>

      ${sub === 'info' ? `
        <div class="panel panel-pad">
          <div style="margin-bottom:8px"><strong>${tr('', '服务版本', 'Version')}${sep}</strong><code>${esc(state.serverInfo.version)}</code></div>
          <div style="margin-bottom:8px"><strong>${tr('', '管理控制台', 'Admin Console')}${sep}</strong><code>${esc(state.serverInfo.adminListen)}</code></div>
          <div style="margin-bottom:8px"><strong>${tr('', '兼容网关', 'Compat Gateway')}${sep}</strong><code>${esc(state.serverInfo.gatewayListen)}</code></div>
          <div><strong>${tr('', '设备入口', 'Device Endpoint')}${sep}</strong><code>${esc(state.serverInfo.deviceListen)}</code></div>
        </div>` : `
        <div class="panel panel-pad">
          <div class="row-between" style="margin-bottom:8px">
            <strong>${tr('', '会话与技能共用备份配对凭据', 'Shared Session & Skill Backup Pairing Token')}</strong>
            <button type="button" class="btn btn-sm" data-act="copy-text" data-copy="${esc(state.backupPairing.serverToken)}">${tr('copy')}</button>
          </div>
          <div style="font-size:12.5px;color:var(--text-3);margin-bottom:10px">${tr('', '请由管理员复制后手工录入客户端「设置 → 设备与服务器 → 备份服务配对」。', 'Copy and enter manually on Client Mini under Settings → Devices & Server.')}</div>
          <div class="code-box">${esc(state.backupPairing.serverToken)}</div>
        </div>`}
    `;
  }

  global.TMServiceViews = {
    render(state) {
      const tr = global.TM.tr;
      const nav = state.serverNav;
      let body = '';
      if (nav === 'providers') body = renderProviders(state);
      else if (nav === 'gateway') body = renderGateway(state);
      else if (nav === 'clients') body = renderClients(state);
      else body = renderSettings(state);

      return `
        <div class="shell">
          <aside class="sidebar">
            <div class="app-brand"><div class="app-logo">S</div><div><strong>TraceMason</strong><span>Server · ${esc(state.appVersion)}</span></div></div>
            <div class="nav-sec">${tr('navServerAdmin')}</div>
            <button type="button" class="nav-item ${nav === 'providers' ? 'active' : ''}" data-act="server-nav" data-nav="providers">${ICONS.providers} ${tr('navProviders')}</button>
            <button type="button" class="nav-item ${nav === 'gateway' ? 'active' : ''}" data-act="server-nav" data-nav="gateway">${ICONS.gateway} ${tr('navGateway')} <span class="nav-badge num">${state.gatewayAudits.length}</span></button>
            <button type="button" class="nav-item ${nav === 'clients' ? 'active' : ''}" data-act="server-nav" data-nav="clients">${ICONS.clients} ${tr('navClients')}</button>
            <div class="side-bottom">
              <button type="button" class="nav-item ${nav === 'settings' ? 'active' : ''}" data-act="server-nav" data-nav="settings" data-sub="info">${ICONS.settings} ${tr('navSettings')}</button>
              <div class="device-pill"><i class="dot-live"></i><span>127.0.0.1:8766</span></div>
            </div>
          </aside>
          <section class="work">
            <header class="work-head"><span>TraceMason Server</span><span>${esc(state.appVersion)}</span></header>
            <main class="work-main" data-scroll-key="srv-main"><div class="work-wrap">${body}</div></main>
          </section>
        </div>
      `;
    },
  };
})(window);
