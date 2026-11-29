/* TraceMason 0.0.1 — Server Console Daily Workbench Views (All 4 Server Pages Aligned to #daily-ui) */
(function (global) {
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const ICONS = {
    providers: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a6 6 0 0 1-12 0V8z"/></svg>',
    gateway: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    clients: '<svg class="ico" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    settings: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>',
  };

  function getAccountStatus(tr, a) {
    if (!a.lastTest) {
      return { kind: 'untested', tone: 'muted', badge: tr('', '○ 未测', '○ Untested'), summary: tr('', '尚未执行账号测试', 'Not tested yet'), failed: false };
    }
    const t = a.lastTest;
    const isHistorical = t.configRevision !== a.configRevision;
    const timePart = t.time ? ` · ${t.time}` : '';
    if (t.http === null || t.http === undefined) {
      return {
        kind: 'fail', tone: 'danger', badge: tr('', '✕ 本地失败', '✕ Local Error'),
        summary: `${tr('', '未发往上游 · HTTP — · — ms', 'Not sent · HTTP — · — ms')}${timePart}`,
        reason: t.errorSummary || tr('', '账号未配置凭据，发送前已停止', 'Missing credential; stopped before send'),
        failed: true,
      };
    }
    if (isHistorical) {
      return {
        kind: 'historical', tone: 'warn', badge: tr('', '⚠ 历史测试', '⚠ Historical'),
        summary: `${tr('', '配置已变更 · 原结果', 'Config changed · prior')} HTTP ${t.http} (${t.model})${timePart}`,
        failed: false,
      };
    }
    if (t.status === 'fail') {
      return {
        kind: 'fail', tone: 'danger', badge: tr('', `✕ 失败 HTTP ${t.http}`, `✕ Failed HTTP ${t.http}`),
        summary: `${t.model} · ${t.ms}ms${timePart}`,
        reason: t.errorSummary || `HTTP ${t.http} (${t.model})`,
        failed: true,
      };
    }
    return {
      kind: 'ok', tone: 'ok', badge: tr('', `✓ 正常 HTTP ${t.http}`, `✓ OK HTTP ${t.http}`),
      summary: `${t.model} · ${t.ms}ms${timePart}`,
      failed: false,
    };
  }

  // --- 5. Server Providers (Scan Order: Name -> Switch -> Status + Time; Failed Rows Show Inline Reason + Retry; Normal Rows Tuck Secondary Into Details) ---
  function renderProviders(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);
    const failedCount = state.serverAccounts.filter((a) => a.lastTest && (a.lastTest.status === 'fail' || a.lastTest.status === 'local_error')).length;
    const untestedCount = state.serverAccounts.filter((a) => !a.lastTest).length;

    return `
      <div class="heading">
        <div>
          <h1>${tr('navProviders')} <span class="pill num">${state.serverAccounts.length}</span> ${failedCount ? `<span class="pill danger">✕ ${failedCount} ${tr('', '失败', 'Failed')}</span>` : ''} ${untestedCount ? `<span class="pill muted">○ ${untestedCount} ${tr('', '未测', 'Untested')}</span>` : ''}</h1>
          <p>${tr('', '按账号名、启停、最近测试结果与时间快速巡检；失败账号可原地直接重测', 'Scan by name, enablement, test result & time; retry failed accounts inline')}</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-act="open-server-account-editor">＋ ${tr('', '新增上游账号', 'Add Account')}</button>
      </div>

      <div class="panel">
        ${state.serverAccounts.map((a) => {
          const st = getAccountStatus(tr, a);
          // v0.0.1-r2 Fix: Exclude revoked devices from active reference count!
          const refCount = state.clients.filter((c) => c.status !== 'revoked' && c.authorizedAccounts.includes(a.id)).length;
          return `<div class="list-row ${st.failed ? 'failed-row' : ''}">
            <div class="row-body">
              <div class="row-title">
                <span class="trunc" title="${esc(a.name)}">${esc(a.name)}</span>
                <button type="button" role="switch" aria-checked="${a.enabled}" aria-label="${esc(a.name)} ${tr('enabled')}" class="switch ${a.enabled ? 'on' : ''}" data-act="toggle-server-account" data-id="${a.id}"></button>
                <span class="pill ${st.tone}">${esc(st.badge)}</span>
                <span style="font-size:12px;font-weight:500;color:var(--text-2)">${esc(st.summary)}</span>
                ${!a.hasCredential ? `<span class="pill danger">✕ ${tr('', '缺凭据', 'No Key')}</span>` : ''}
              </div>
              <div class="row-sub">
                ${esc(a.protocol)} · ${tr('', '默认模型', 'Default')}${sep}<code>${esc(a.defaultModel)}</code> ·
                <span class="trunc" style="max-width:250px" title="${esc(a.baseUrl)}"><code>${esc(a.baseUrl)}</code></span> ·
                ${tr('', '引用设备', 'Devices')}${sep}${refCount}
              </div>
              ${st.failed && st.reason ? `<div class="row-error-inline">✕ ${esc(st.reason)}</div>` : ''}
            </div>
            <div class="row">
              <button type="button" class="btn btn-sm btn-ghost" data-act="open-server-account-detail" data-id="${a.id}">${tr('', '详情', 'Details')}</button>
              ${st.failed
                ? `<button type="button" class="btn btn-sm btn-primary" data-act="open-server-account-test" data-id="${a.id}">${tr('', '重测', 'Retry Test')}</button>`
                : st.kind === 'untested'
                  ? `<button type="button" class="btn btn-sm btn-primary" data-act="open-server-account-test" data-id="${a.id}">${tr('', '测试', 'Test')}</button>`
                  : `<button type="button" class="btn btn-sm" data-act="open-server-account-test" data-id="${a.id}">${tr('', '测试', 'Test')}</button>`}
            </div>
          </div>`;
        }).join('')}
      </div>
    `;
  }

  // --- 6. Model Gateway (Emphasizes Time, Account, Disposition, Outbound Result; Rule & Req ID in Detail Drawer) ---
  function renderGateway(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);
    const m = state.metrics;
    const blockedEntries = state.gatewayAudits.filter((a) => a.disposition === 'blocked');
    const blockVerifyLabel = blockedEntries.length === 0
      ? tr('', '暂无拦截样本', 'No block samples')
      : (blockedEntries.every((a) => a.upstreamCalls === 0) ? tr('', '✓ 已核验零外发', '✓ 0 upstream calls verified') : tr('', '✕ 存在异常', '✕ Mismatch'));

    const q = (state.auditQuery || '').trim().toLowerCase();
    const filtered = state.gatewayAudits.filter((g) => {
      if (state.auditFilterAccount !== 'all' && g.accountId !== state.auditFilterAccount) return false;
      if (state.auditFilterDevice !== 'all' && g.deviceId !== state.auditFilterDevice) return false;
      if (state.auditFilterDisposition !== 'all' && g.disposition !== state.auditFilterDisposition) return false;
      return !q || g.reqId.toLowerCase().includes(q) || g.rule.toLowerCase().includes(q) || g.actionSummary.toLowerCase().includes(q);
    });

    const acctNameById = new Map(state.serverAccounts.map((a) => [a.id, a.name]));

    return `
      <div class="heading">
        <div>
          <h1>${tr('navGateway')}</h1>
          <p>${tr('', '仅统计经过网关的托管请求（不含客户端直连），阻断时上游调用为 0 且不留秘密原文', 'Tracks managed gateway requests only (excludes direct calls); 0 upstream calls on block, zero raw secrets')}</p>
        </div>
        ${state.returnToolAfterAudit ? `<button type="button" class="btn btn-sm btn-primary" data-act="return-to-tool">← ${tr('backToTool')}</button>` : ''}
      </div>

      <div class="grid grid-4" style="margin-bottom:10px">
        <div class="kpi"><div class="kpi-label">${tr('', '网关代理受理', 'Proxy Attempts')}</div><div class="kpi-val">${m.gatewayAttempts}</div><div class="kpi-sub">${tr('', '不含客户端直连', 'Excludes direct calls')}</div></div>
        <div class="kpi"><div class="kpi-label">${tr('', '代理转发上游', 'Proxy Forwarded')}</div><div class="kpi-val">${m.gatewayForwarded}</div><div class="kpi-sub">${tr('', '自动转上游鉴权与协议', 'Auto auth & protocol')}</div></div>
        <div class="kpi"><div class="kpi-label">${tr('', '策略阻断', 'Blocked')}</div><div class="kpi-val">${m.gatewayLocalBlocked}</div><div class="kpi-sub">${esc(blockVerifyLabel)}</div></div>
        <div class="kpi"><div class="kpi-label">${tr('', 'Provider 账号测试（独立口径）', 'Provider Tests (Separate)')}</div><div class="kpi-val">${m.providerTestCalls ?? 0}</div><div class="kpi-sub">${tr('', `总上游响应含测试：${m.gatewayUpstreamResponses}`, `Total upstream incl. tests: ${m.gatewayUpstreamResponses}`)}</div></div>
      </div>

      <div class="callout" style="padding:8px 12px;font-size:12px">
        <strong>${tr('', '服务端自动鉴权与协议转换', 'Auto Auth & Protocol Conversion')}${sep}</strong>
        ${tr('', '客户端 CLI 携带 7 天临时网关 Key（tmk_）请求 8769 /proxy/{accountId} → Server 校验设备与授权后自动替换为加密库上游真实 Key，并按 OpenAI Responses / Anthropic Messages / Gemini 协议转换外发。', 'CLIs send 7-day device keys (tmk_) to 8769 /proxy/{accountId} → Server verifies grant, injects real upstream secret, and converts protocol automatically.')}
      </div>

      <div class="sec-title">
        <span>${tr('', '外发处置记录', 'Outbound Disposition Audit')} (${filtered.length})</span>
        <div class="row">
          <select id="af-acct" class="select" aria-label="${tr('', '按账号筛选', 'Filter by account')}" style="width:120px">
            <option value="all">${tr('', '全部账号', 'All accounts')}</option>
            ${state.serverAccounts.map((a) => `<option value="${a.id}" ${state.auditFilterAccount===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}
          </select>
          <select id="af-dev" class="select" aria-label="${tr('', '按设备筛选', 'Filter by device')}" style="width:115px">
            <option value="all">${tr('', '全部设备', 'All devices')}</option>
            ${state.clients.map((c) => `<option value="${c.id}" ${state.auditFilterDevice===c.id?'selected':''}>${esc(c.name)} (${esc(c.id)})</option>`).join('')}
          </select>
          <select id="af-disp" class="select" aria-label="${tr('', '按处置筛选', 'Filter by disposition')}" style="width:105px">
            <option value="all">${tr('', '全部处置', 'All actions')}</option>
            <option value="allowed" ${state.auditFilterDisposition==='allowed'?'selected':''}>${tr('allowed')}</option>
            <option value="redacted" ${state.auditFilterDisposition==='redacted'?'selected':''}>${tr('redacted')}</option>
            <option value="blocked" ${state.auditFilterDisposition==='blocked'?'selected':''}>${tr('blocked')}</option>
          </select>
          <input id="audit-search" class="input" style="width:140px" placeholder="${tr('', '搜请求 ID...', 'Search Req ID...')}" value="${esc(state.auditQuery)}" />
        </div>
      </div>

      <div class="panel scroll-list" data-scroll-key="srv-audit-list">
        ${filtered.length ? filtered.map((g) => {
          const dispIcon = g.disposition === 'blocked' ? '✕ ' : g.disposition === 'redacted' ? '⚠ ' : '✓ ';
          const acctName = acctNameById.get(g.accountId) || g.accountId;
          return `<div class="list-row ${state.highlightReqId === g.reqId ? 'selected' : ''}">
            <div class="row-body">
              <div class="row-title">
                <span class="num" style="font-size:12px;color:var(--text-3)">${esc(g.time)}</span>
                <strong>${esc(acctName)}</strong>
                <span class="pill ${g.disposition === 'blocked' ? 'danger' : g.disposition === 'redacted' ? 'warn' : 'ok'}">${dispIcon}${tr(g.disposition, g.disposition, g.disposition)}</span>
                <span class="pill ${g.upstreamCalls === 0 ? 'ok' : 'muted'} num">${tr('', '上游调用', 'Upstream')}${sep}${g.upstreamCalls}</span>
              </div>
              <div class="row-sub">${esc(g.riskCategory)} · ${esc(g.actionSummary)} · <code>${esc(g.reqId)}</code></div>
            </div>
            <button type="button" class="btn btn-sm btn-ghost" data-act="open-audit-detail" data-req="${esc(g.reqId)}">${tr('', '详情', 'Details')}</button>
          </div>`;
        }).join('') : `<div class="panel-pad" style="color:var(--text-3)">${tr('', '暂无匹配的外发处置记录。', 'No matching audit records.')}</div>`}
      </div>

      <div class="sec-title"><span>${tr('', '账号级隐私策略', 'Per-Account Privacy Policies')}</span></div>
      <div class="panel">
        ${state.serverAccounts.map((a) => `
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">${esc(a.name)} <span class="pill ${a.enabled ? 'ok' : 'muted'}">${a.enabled ? tr('enabled') : tr('disabled')}</span></div>
              <div class="row-sub">${tr('', '秘密策略', 'Secret')}${sep}<strong>${esc(a.secretPolicy)}</strong> · ${tr('', '身份策略', 'Identity')}${sep}<strong>${esc(a.identityPolicy)}</strong></div>
            </div>
            <button type="button" class="btn btn-sm" data-act="open-server-account-editor" data-id="${a.id}">${tr('', '调整策略', 'Policy')}</button>
          </div>`).join('')}
      </div>
    `;
  }

  // --- 7. Client Devices (Scan Order: Name -> Status -> Authorization Scope; Filterable + Active-First + Dual Scope Gateway/Sync) ---
  function renderClients(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);
    const now = global.TM.getSimNowMs();
    const acctNameById = new Map(state.serverAccounts.map((a) => [a.id, a.name]));
    const filter = state.clientFilterStatus || 'all';
    const orderRank = { active: 0, pending: 1, revoked: 2 };
    const counts = {
      all: state.clients.length,
      active: state.clients.filter((c) => c.status === 'active').length,
      pending: state.clients.filter((c) => c.status === 'pending').length,
      revoked: state.clients.filter((c) => c.status === 'revoked').length,
    };
    const visibleClients = state.clients
      .filter((c) => filter === 'all' || c.status === filter)
      .slice()
      .sort((a, b) => (orderRank[a.status] ?? 9) - (orderRank[b.status] ?? 9));

    return `
      <div class="heading">
        <div>
          <h1>${tr('navClients')} <span class="pill num">${visibleClients.length} / ${state.clients.length}</span></h1>
          <p>${tr('', '按设备名称、状态与双作用域（Gateway + Sync）浏览；活跃设备优先置顶，已撤销设备可按筛选归档且不计入账号引用', 'Active devices first; dual Gateway + Sync scopes; revoked devices archived and excluded from provider ref counts')}</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-act="open-create-client">＋ ${tr('', '创建设备并签发激活码', 'Create Device')}</button>
      </div>

      <div class="seg" role="tablist" aria-label="${tr('', '按设备状态筛选', 'Filter devices by status')}">
        <button type="button" role="tab" aria-selected="${filter === 'all'}" class="${filter === 'all' ? 'active' : ''}" data-act="client-filter" data-status="all">${tr('', '全部', 'All')} (${counts.all})</button>
        <button type="button" role="tab" aria-selected="${filter === 'active'}" class="${filter === 'active' ? 'active' : ''}" data-act="client-filter" data-status="active">${tr('active')} (${counts.active})</button>
        <button type="button" role="tab" aria-selected="${filter === 'pending'}" class="${filter === 'pending' ? 'active' : ''}" data-act="client-filter" data-status="pending">${tr('pending')} (${counts.pending})</button>
        <button type="button" role="tab" aria-selected="${filter === 'revoked'}" class="${filter === 'revoked' ? 'active' : ''}" data-act="client-filter" data-status="revoked">${tr('revoked')} (${counts.revoked})</button>
      </div>

      <div class="panel">
        ${visibleClients.length ? visibleClients.map((c) => {
          const pendingToolList = Object.entries(c.toolRotations || {}).filter(([, v]) => !(v.cliVerified && v.auditConfirmed)).map(([k, v]) => `${k}(${v.stage})`);
          const codeExpired = c.codeExpiresAtMs && now >= c.codeExpiresAtMs;
          const activeKey = global.TM.findActiveGeneration(c);
          const sessionExpired = c.status === 'active' && (!c.sessionExpiresAtMs || now >= c.sessionExpiresAtMs);
          const keyExpired = activeKey && now >= activeKey.expiresAtMs;
          const statusIcon = c.status === 'active' ? '✓ ' : c.status === 'revoked' ? '✕ ' : '○ ';
          const scopeLabel = c.authorizedAccounts.length
            ? c.authorizedAccounts.map((id) => acctNameById.get(id) || id).join('、')
            : tr('', '无授权（0 个账号）', 'None (0 accounts)');
          const syncBadge = c.syncStatus === 'active'
            ? `<span class="pill ok">Sync · ${tr('', '已开通', 'Active')}</span>`
            : c.syncStatus === 'revoked'
              ? `<span class="pill danger">Sync · ${tr('', '已吊销', 'Revoked')}</span>`
              : (c.syncEnabled ? `<span class="pill blue">Sync · ${tr('', '激活即开通', 'Auto on Activate')}</span>` : `<span class="pill muted">Sync · ${tr('', '未授权', 'Off')}</span>`);

          let codeNote = '';
          if (c.status === 'revoked' || c.codeInvalidated) codeNote = tr('', '激活码已作废', 'Code invalidated');
          else if (c.codeUsed) codeNote = tr('', '激活码已核销', 'Code redeemed');
          else if (c.activationCode) codeNote = `${tr('', '一次性激活码（仅当次显示）', 'One-time code')}${sep}<code>${esc(c.activationCode)}</code>${codeExpired ? ` (${tr('', '已到期', 'Expired')})` : ''}`;
          else if (c.activationCodeHash) codeNote = `${tr('', '激活码摘要已保存', 'Digest saved')} (<code>${esc(c.activationCodeHash.slice(0, 10))}…</code> · ${codeExpired ? tr('', '已到期', 'Expired') : tr('', '待核销', 'Pending')})`;

          return `<div class="list-row" style="${c.status === 'revoked' ? 'opacity:0.72' : ''}">
            <div class="row-body">
              <div class="row-title">
                <strong>${esc(c.name)}</strong>
                <code>${esc(c.id)}</code>
                <span class="pill ${c.status === 'active' ? 'ok' : c.status === 'revoked' ? 'danger' : 'warn'}">${statusIcon}${tr(c.status, c.status, c.status)}</span>
                <span class="pill ${c.authorizedAccounts.length ? 'blue' : 'muted'}">${tr('', '授权', 'Scope')}${sep}${c.authorizedAccounts.length} ${tr('', '个账号', 'accts')}</span>
                ${c.status === 'active' ? `<span class="pill muted">Gen-${c.currentGen}${c.pendingGen ? ` → Gen-${c.pendingGen}` : ''}</span>` : ''}
                ${syncBadge}
              </div>
              <div class="row-sub">
                ${tr('', '授权范围', 'Accounts')}${sep}<strong>${esc(scopeLabel)}</strong> · ${codeNote}
                ${c.status === 'active' ? ` · ${tr('', '会话', 'Session')}${sep}<span style="color:${sessionExpired ? 'var(--red)' : 'var(--green)'}">${sessionExpired ? tr('', '已到期', 'Expired') : tr('', '有效', 'Valid')}</span> · Key${sep}<span style="color:${keyExpired ? 'var(--red)' : 'var(--green)'}">${activeKey ? (keyExpired ? tr('', '已到期', 'Expired') : tr('', '有效', 'Valid')) : '—'}</span>` : ''}
                ${pendingToolList.length ? ` · <span style="color:var(--amber)">⚠ ${tr('', '轮换待办', 'Rotation pending')}${sep}${esc(pendingToolList.join(', '))}</span>` : ''}
              </div>
            </div>
            <div class="row">
              ${c.activationCode && !c.codeUsed && !c.codeInvalidated ? `<button type="button" class="btn btn-sm" data-act="copy-text" data-copy="${esc(c.activationCode)}">${tr('', '复制码', 'Copy Code')}</button>` : ''}
              <button type="button" class="btn btn-sm btn-primary" data-act="open-client-detail" data-id="${c.id}">${tr('', '管理', 'Manage')}</button>
            </div>
          </div>`;
        }).join('') : `<div class="panel-pad" style="color:var(--text-3)">${tr('', '当前筛选状态下无设备。', 'No devices match this filter.')}</div>`}
      </div>
    `;
  }

  // --- 8. Server Settings (Read-only Info + 5-Way Endpoint/Credential Distinction + Return Path) ---
  function renderSettings(state) {
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);
    const sub = state.serverSettingsSub;

    return `
      <div class="heading">
        <div>
          <h1>${tr('navSettings')}</h1>
          <p>${tr('', '只读服务监听信息、五类入口与凭据边界说明，以及管理员备份配对凭据', 'Read-only listener info, endpoint/credential boundaries, and admin backup pairing token')}</p>
        </div>
        ${state.returnServerNavAfterSettings ? `<button type="button" class="btn btn-sm" data-act="return-server-settings">← ${tr('', '返回原页面', 'Back')}</button>` : ''}
      </div>
      <div class="seg" role="tablist">
        <button type="button" role="tab" aria-selected="${sub === 'info'}" class="${sub === 'info' ? 'active' : ''}" data-act="server-nav" data-nav="settings" data-sub="info">${tr('setSrvInfo')}</button>
        <button type="button" role="tab" aria-selected="${sub === 'backup'}" class="${sub === 'backup' ? 'active' : ''}" data-act="server-nav" data-nav="settings" data-sub="backup">${tr('setSrvBackup')}</button>
      </div>

      ${sub === 'info' ? `
        <div class="panel panel-pad" style="margin-bottom:12px">
          <div style="margin-bottom:6px"><strong>${tr('', '服务版本', 'Version')}${sep}</strong><code>${esc(state.serverInfo.version)}</code></div>
          <div style="margin-bottom:6px"><strong>${tr('', '管理控制台入口（仅本机回环）', 'Admin Console (Loopback)')}${sep}</strong><code>${esc(state.serverInfo.adminListen)}</code></div>
          <div style="margin-bottom:6px"><strong>${tr('', '兼容模型网关（本机回环）', 'Compat Gateway')}${sep}</strong><code>${esc(state.serverInfo.gatewayListen)}</code></div>
          <div><strong>${tr('', '设备接入入口（供 Client Mini 与 CLI 连接）', 'Device Endpoint')}${sep}</strong><code>${esc(state.serverInfo.deviceListen)}</code></div>
        </div>

        <div class="sec-title"><span>${tr('', '入口与凭据边界速查（v0.0.1-r2：一次激活双 Scope 隔离，8769 统一承载异机设备通道）', 'Endpoint & Credential Boundaries (v0.0.1-r2)')}</span></div>
        <div class="panel">
          <table class="kv-table">
            <tr><th>${tr('', '上游账号 API Key', 'Upstream Account Key')}</th><td>${tr('', '仅存于 Server 加密库（AES-GCM）；用于 Provider 测试与服务端自动转换代转发，永不下发给客户端。', 'Stored only on Server vault; injected transparently during proxy forwarding, never sent to Client Mini.')}</td></tr>
            <tr><th>${tr('', '设备 7 天临时网关 Key (gateway)', '7-Day Device Gateway Key')}</th><td>${tr('', '一次性激活码核销后自动下发，自动装配到授权 CLI 托管线路；调用 8769 /proxy/{accountId} 时由 Server 自动转换认证与协议，到期前 24 小时平滑轮换。', 'Issued on activation & auto-provisioned to authorized CLIs; Server converts auth/protocol at 8769 /proxy/{accountId}.')}</td></tr>
            <tr><th>${tr('', '设备同步凭据 (sync)', 'Device Sync Credential')}</th><td>${tr('', '与网关 Key 独立作用域、可独立吊销；统一走 8769 HTTPS /sync/* 支持异机多设备自动增量备份会话与技能，绝不可调用 /proxy/*。', 'Scoped exclusively to 8769 HTTPS /sync/* for multi-device session & skill auto-backup; independently revocable.')}</td></tr>
            <tr><th>${tr('', '管理控制台 (8766 回环)', 'Admin Console (8766 Loopback)')}</th><td>${tr('', '仅限本机管理员运维（/admin/*）；Client Mini 隐私探针与设备诊断统一走 8769 /device/verifications，绝不越界访问 8766。', 'Strictly loopback admin-only; Client Mini privacy probes route through 8769 /device/verifications.')}</td></tr>
          </table>
        </div>` : `
        ${(() => {
          const syncDevices = state.clients.filter((c) => c.syncStatus === 'active' || c.syncStatus === 'revoked');
          return `
            <div class="sec-title" style="margin-top:0"><span>${tr('', '已签发同步凭据的客户端设备（支持逐设备独立吊销）', 'Paired Sync Devices (Independent Revocation)')} (${syncDevices.length})</span></div>
            <div class="panel" style="margin-bottom:12px">
              ${syncDevices.length ? syncDevices.map((c) => `
                <div class="list-row">
                  <div class="row-body">
                    <div class="row-title">
                      <strong>${esc(c.name)}</strong>
                      <code>${esc(c.id)}</code>
                      <span class="pill ${c.syncStatus === 'active' ? 'ok' : 'danger'}">${c.syncStatus === 'active' ? tr('', '✓ 同步有效', '✓ Sync Active') : tr('', '✕ 同步已吊销', '✕ Sync Revoked')}</span>
                      ${c.syncTokenMasked ? `<code>${esc(c.syncTokenMasked)}</code>` : ''}
                    </div>
                    <div class="row-sub">
                      ${tr('', '通道', 'Channel')}${sep}<code>8769 /sync/*</code> ·
                      ${tr('', '签发时间', 'Issued')}${sep}${esc(c.syncIssuedAtMs ? global.TMFormatTime(c.syncIssuedAtMs) : '—')} ·
                      ${tr('', '网关转发状态', 'Gateway Status')}${sep}${tr(c.status, c.status, c.status)}
                    </div>
                  </div>
                  <div class="row">
                    ${c.syncStatus === 'active' && c.status !== 'revoked' ? `<button type="button" class="btn btn-sm btn-danger" data-act="revoke-client-sync" data-id="${c.id}">${tr('', '吊销同步凭据', 'Revoke Sync')}</button>` : ''}
                  </div>
                </div>`).join('') : `<div class="panel-pad" style="color:var(--text-3)">${tr('', '暂无已开通同步凭据的设备；在「客户端管理」激活新设备即可自动签发。', 'No active sync devices yet; activating a device in Clients auto-issues its sync credential.')}</div>`}
            </div>
            <div class="panel panel-pad">
              <div class="row-between" style="margin-bottom:8px">
                <strong>${tr('', '兼容模式：手工备份配对凭据', 'Compatibility: Manual Backup Pairing Token')}</strong>
                <button type="button" class="btn btn-sm btn-primary" data-act="copy-text" data-copy="${esc(state.backupPairing.serverToken)}">${tr('copy')}</button>
              </div>
              <div style="font-size:12.5px;color:var(--text-3);margin-bottom:10px">${tr('', 'v0.0.1-r2 新设备激活已自动开通同步作用域；如需手工补配旧版客户端，可复制下方凭据录入 Client Mini「设置 → 设备与服务器 → 备份服务配对」。此凭据不用于模型转发鉴权。', 'New v0.0.1-r2 activations auto-grant sync scope; copy below only for legacy manual pairing.')}</div>
              <div class="code-box">${esc(state.backupPairing.serverToken)}</div>
            </div>`;
        })()}`}
    `;
  }

  global.TMServiceViews = {
    render(state) {
      const tr = global.TM.tr;
      const nav = state.serverNav;
      const failedCount = state.serverAccounts.filter((a) => a.lastTest && (a.lastTest.status === 'fail' || a.lastTest.status === 'local_error')).length;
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
            <button type="button" class="nav-item ${nav === 'providers' ? 'active' : ''}" data-act="server-nav" data-nav="providers">${ICONS.providers} ${tr('navProviders')} ${failedCount ? `<span class="nav-badge alert num">${failedCount}</span>` : ''}</button>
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
