/* TraceMason 0.0.1 — Server Console Views strictly aligned to gemini-handoff.html */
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
    return `
      <div class="heading">
        <div>
          <h1>Provider 接入</h1>
          <p>管理员维护上游账号凭据、默认模型与单账号测试（与 Client 本机配置编辑完全拆分）。</p>
        </div>
        <button class="btn btn-primary" data-act="open-server-account-editor">＋ 新增上游账号</button>
      </div>

      <div class="tbd-box">📌 <strong>待产品确认 #2</strong>：模型测试回复正文是否持久保存涉及隐私，当前仅在「单账号测试」当次结果窗口查看，不落盘。</div>

      <div class="panel">
        ${state.serverAccounts.map((a) => `
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">
                ${esc(a.name)}
                <span class="pill blue">${esc(a.protocol)}</span>
                <span class="pill">默认 M1: <code>${esc(a.defaultModel)}</code></span>
                <span class="pill ${a.enabled ? 'ok' : ''}">${a.enabled ? '已启用' : '已停用'}</span>
              </div>
              <div class="row-sub">
                地址 <code>${esc(a.baseUrl)}</code> · 密钥 <code>${esc(a.apiKeyMasked)}</code> ·
                ${a.lastTest ? `最近测试：${a.lastTest.valid ? (a.lastTest.status === 'pass' ? `HTTP ${a.lastTest.http} (${a.lastTest.ms}ms · ${a.lastTest.model})` : `失败 HTTP ${a.lastTest.http}`) : '⚠️ 凭据已变，旧测试已失效'}` : '尚未测试'}
              </div>
            </div>
            <div class="row">
              <button class="btn btn-sm btn-primary" data-act="open-server-account-test" data-id="${a.id}">单账号模型测试</button>
              <button class="btn btn-sm" data-act="open-server-account-editor" data-id="${a.id}">编辑账号</button>
            </div>
          </div>`).join('')}
      </div>
    `;
  }

  function renderGateway(state) {
    const blockedZero = state.gatewayAudits.filter((a) => a.disposition === 'blocked').every((a) => a.upstreamCalls === 0);
    return `
      <div class="heading">
        <div>
          <h1>模型网关与隐私处置</h1>
          <p>托管请求按设备鉴权与账号策略在外发前检查；拦截时上游调用次数严格为 0，审计不残留敏感原文。</p>
        </div>
        <span class="pill ok num">累计上游调用：${state.upstreamCallCount} · 拦截零外发：${blockedZero ? '已核验' : '异常'}</span>
      </div>

      <div class="sec-title"><span>账号级隐私策略</span></div>
      <div class="panel">
        ${state.serverAccounts.map((a) => `
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">${esc(a.name)}</div>
              <div class="row-sub">秘密策略：<strong>${esc(a.secretPolicy)}</strong> · 身份策略：<strong>${esc(a.identityPolicy)}</strong></div>
            </div>
            <button class="btn btn-sm" data-act="open-server-account-editor" data-id="${a.id}">调整策略</button>
          </div>`).join('')}
      </div>

      <div class="sec-title"><span>外发处置审计（与 Client 显示同一请求 ID · 不留原文）</span></div>
      <div class="panel">
        ${state.gatewayAudits.map((g) => `
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">
                <code>${esc(g.reqId)}</code>
                <span class="pill ${g.disposition === 'blocked' ? 'danger' : g.disposition === 'redacted' ? 'warn' : 'ok'}">${esc(g.disposition)}</span>
                <span>${esc(g.riskCategory)}</span>
              </div>
              <div class="row-sub">${esc(g.time)} · 设备 <code>${esc(g.deviceId)}</code> · 工具 <code>${esc(g.tool)}</code> · 账号 <code>${esc(g.accountId)}</code> · ${esc(g.reason)}</div>
            </div>
            <div class="row">
              <span class="pill num">上游调用：${g.upstreamCalls}</span>
              <span class="pill ok">原文留存：否</span>
            </div>
          </div>`).join('')}
      </div>
    `;
  }

  function renderClients(state) {
    return `
      <div class="heading">
        <div>
          <h1>客户端管理</h1>
          <p>命名设备与 ID、分配授权账号、签发一次性激活码、监控 7 天密钥轮换与一键撤销。</p>
        </div>
        <button class="btn btn-primary" data-act="open-create-client">＋ 创建设备并签发激活码</button>
      </div>

      <div class="panel">
        ${state.clients.map((c) => `
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">
                ${esc(c.name)} <code>${esc(c.id)}</code>
                <span class="pill ${c.status === 'active' ? 'ok' : c.status === 'revoked' ? 'danger' : 'warn'}">${esc(c.status)}</span>
                <span class="pill">激活码：<code>${esc(c.activationCode)}</code> (${c.codeUsed ? '已使用' : '待激活'})</span>
              </div>
              <div class="row-sub">
                授权账号：${c.authorizedAccounts.map((id) => `<code>${esc(id)}</code>`).join('、')} ·
                当前代：Gen-${c.currentGen} ${c.pendingGen ? `→ 待确认 Gen-${c.pendingGen} (${esc(c.rotationStage)})` : ''} ·
                会话到期：${esc(c.sessionExpiresAt)}
              </div>
              ${c.pendingTools.length ? `<div style="font-size:12px;color:var(--amber);margin-top:3px">待处理工具：${c.pendingTools.join('、')}</div>` : ''}
            </div>
            <div class="row">
              ${c.status !== 'revoked' ? `<button class="btn btn-sm btn-danger" data-act="revoke-client" data-id="${c.id}">撤销设备</button>` : ''}
            </div>
          </div>`).join('')}
      </div>
    `;
  }

  function renderSettings(state) {
    const sub = state.serverSettingsSub;
    return `
      <div class="heading"><div><h1>Server 设置</h1><p>服务只读监听信息与会话/技能共用的备份服务配对凭据。</p></div></div>
      <div class="seg">
        <button class="${sub === 'info' ? 'active' : ''}" data-act="server-nav" data-nav="settings" data-sub="info">服务信息（只读）</button>
        <button class="${sub === 'backup' ? 'active' : ''}" data-act="server-nav" data-nav="settings" data-sub="backup">备份服务配对</button>
      </div>

      ${sub === 'info' ? `
        <div class="panel panel-pad">
          <div style="margin-bottom:8px"><strong>服务版本：</strong><code>${esc(state.serverInfo.version)}</code></div>
          <div style="margin-bottom:8px"><strong>管理控制台入口：</strong><code>${esc(state.serverInfo.adminListen)}</code></div>
          <div style="margin-bottom:8px"><strong>兼容网关入口：</strong><code>${esc(state.serverInfo.gatewayListen)}</code></div>
          <div><strong>设备接入入口：</strong><code>${esc(state.serverInfo.deviceListen)}</code></div>
        </div>` : `
        <div class="panel panel-pad">
          <div style="font-weight:700;margin-bottom:6px">会话与技能共用备份配对凭据</div>
          <div style="font-size:13px;color:var(--text-2);margin-bottom:10px">与客户端设备激活码相互独立，由管理员提供给 Client Mini 在「设置 → 设备与服务器」录入。</div>
          <div class="code-box">${esc(state.backupPairing.serverToken)}</div>
        </div>`}
    `;
  }

  global.TMServiceViews = {
    render(state) {
      const nav = state.serverNav;
      let body = '';
      if (nav === 'providers') body = renderProviders(state);
      else if (nav === 'gateway') body = renderGateway(state);
      else if (nav === 'clients') body = renderClients(state);
      else body = renderSettings(state);

      return `
        <div class="shell">
          <aside class="sidebar">
            <div class="app-brand"><div class="app-logo">S</div><div><strong>TraceMason</strong><span>Server · 0.0.1</span></div></div>
            <div class="nav-sec">服务端管理</div>
            <button class="nav-item ${nav === 'providers' ? 'active' : ''}" data-act="server-nav" data-nav="providers">${ICONS.providers} Provider 接入</button>
            <button class="nav-item ${nav === 'gateway' ? 'active' : ''}" data-act="server-nav" data-nav="gateway">${ICONS.gateway} 模型网关 <span class="nav-badge num">${state.gatewayAudits.length}</span></button>
            <button class="nav-item ${nav === 'clients' ? 'active' : ''}" data-act="server-nav" data-nav="clients">${ICONS.clients} 客户端管理</button>
            <div class="side-bottom">
              <button class="nav-item ${nav === 'settings' ? 'active' : ''}" data-act="server-nav" data-nav="settings" data-sub="info">${ICONS.settings} 设置</button>
              <div class="device-pill"><i class="dot-live"></i><span>127.0.0.1:8766</span></div>
            </div>
          </aside>
          <section class="work">
            <header class="work-head"><span>TraceMason Server</span><span>v0.0.1-rc1 · 回环管理</span></header>
            <main class="work-main"><div class="work-wrap">${body}</div></main>
          </section>
        </div>
      `;
    },
  };
})(window);
