/* TraceMason Client Mini (macOS Native) — User-Facing High-Craft Views */
(function (global) {
  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const ICONS = {
    chat: '<svg class="ico" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    spark: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/></svg>',
    server: '<svg class="ico" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><line x1="6" y1="6.5" x2="6.01" y2="6.5"/><line x1="6" y1="17.5" x2="6.01" y2="17.5"/></svg>',
    check: '<svg class="ico" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
    shield: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    undo: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>',
  };

  function renderToolPage(state, toolId) {
    const tool = state.tools[toolId];
    const activeProv = state.providers.find((p) => p.id === tool.activeProviderId) || state.providers[0];
    const activeExps = state.experiences.filter((e) => e.active && tool.enabledExperiences.includes(e.id));

    return `
      <div class="heading">
        <div>
          <h1>${esc(tool.name)}</h1>
          <p>本机配置文件 <code>${esc(tool.configFile)}</code> · 凭据安全存放于 macOS 钥匙串</p>
        </div>
        <div class="row">
          ${tool.backupProviderId ? `<button class="btn" data-act="rollback-tool" data-tool="${tool.id}">${ICONS.undo} 恢复原有配置</button>` : ''}
          <button class="btn btn-primary" data-act="verify-tool" data-tool="${tool.id}">${ICONS.check} 验证连接</button>
        </div>
      </div>

      <div class="hero-card">
        <div class="hero-top">
          <span class="hero-pill">${tool.status === 'ready' ? '已就绪 · 隐私防护已开启' : '待验证 · 请确认当前线路'}</span>
          <span class="hero-tag">${esc(tool.checkedAt)}</span>
        </div>
        <h2>${esc(activeProv.name)}</h2>
        <div class="hero-specs">
          <span>默认模型：<strong>${esc(activeProv.model)}</strong></span>
          <span>响应延迟：<strong>${esc(activeProv.latency)}</strong></span>
          <span>已应用经验：<strong>${activeExps.length} 条</strong></span>
        </div>
        <div class="hero-route">
          <span>${esc(tool.name)}</span>
          <i class="route-line"></i>
          <span>TraceMason 隐私防护</span>
          <i class="route-line"></i>
          <span>${esc(activeProv.vendor)}</span>
        </div>
        <div class="hero-actions">
          <button class="btn-hero solid" data-act="verify-tool" data-tool="${tool.id}">测试连接</button>
          <button class="btn-hero" data-act="privacy-check" data-tool="${tool.id}">检查隐私防护</button>
        </div>
      </div>

      <div class="section-label">
        <span>可用模型线路</span>
        <span style="font-weight:500;color:var(--muted)">切换前可预览配置改动，不覆盖你原有的自定义设置</span>
      </div>
      <div class="panel">
        ${state.providers
          .map((p) => {
            const isCurrent = p.id === tool.activeProviderId;
            return `<div class="list-row ${isCurrent ? 'active-row' : ''}">
              <div class="row-icon ${isCurrent ? 'ok' : ''}">${esc(p.vendor[0])}</div>
              <div class="row-body">
                <div class="row-title">
                  ${esc(p.name)}
                  ${isCurrent ? '<span class="pill ok">当前使用</span>' : ''}
                </div>
                <div class="row-sub">${esc(p.model)} · ${esc(p.routeLabel)} · ${esc(p.secretRule)}</div>
              </div>
              <div class="row">
                <span style="font-size:12px;color:var(--muted)">${esc(p.latency)}</span>
                ${
                  isCurrent
                    ? ''
                    : `<button class="btn btn-sm" data-act="open-switch" data-tool="${tool.id}" data-provider="${p.id}">切换使用</button>`
                }
              </div>
            </div>`;
          })
          .join('')}
      </div>

      <div class="section-label">
        <span>对该工具生效的经验</span>
        <button class="btn btn-sm btn-soft" data-act="client-page" data-page="skills">管理全部经验</button>
      </div>
      <div class="panel">
        ${state.experiences
          .filter((e) => e.active)
          .map((e) => {
            const on = tool.enabledExperiences.includes(e.id);
            return `<div class="list-row">
              <div class="row-icon purple">${ICONS.spark}</div>
              <div class="row-body">
                <div class="row-title">${esc(e.title)} <span class="pill">${esc(e.version)}</span></div>
                <div class="row-sub">${esc(e.summary)}</div>
              </div>
              <button class="switch ${on ? 'on' : ''}" aria-label="开关经验" data-act="toggle-tool-exp" data-tool="${tool.id}" data-exp="${e.id}"></button>
            </div>`;
          })
          .join('')}
      </div>
    `;
  }

  function renderSessions(state) {
    const q = (state.sessionQuery || '').trim().toLowerCase();
    const list = state.sessions.filter(
      (s) => !q || s.title.toLowerCase().includes(q) || s.project.toLowerCase().includes(q)
    );
    const active = list.find((s) => s.id === state.selectedSessionId) || list[0];

    return `
      <div class="heading">
        <div>
          <h1>历史会话</h1>
          <p>汇集本机所有开发工具的对话记录。发现不满意的回答时，随时记下一条纠正。</p>
        </div>
        <input id="client-session-search" class="input" style="width:240px" placeholder="搜索会话或项目..." value="${esc(state.sessionQuery)}" />
      </div>

      <div class="split-reader">
        <div class="panel" style="margin:0">
          ${list
            .map(
              (s) => `<button class="session-pick ${active && active.id === s.id ? 'active' : ''}" data-act="pick-session" data-id="${s.id}">
                <div class="row-between" style="margin-bottom:4px">
                  <span class="pill">${esc(s.tool)}</span>
                  <span style="font-size:11.5px;color:var(--muted)">${esc(s.time)}</span>
                </div>
                <div style="font-weight:600;font-size:13.5px;margin-bottom:4px">${esc(s.title)}</div>
                <div class="row-between">
                  <span style="font-size:12px;color:var(--muted)">${esc(s.project)}</span>
                  ${s.corrected ? '<span class="pill ok">已记录纠正</span>' : s.needsAttention ? '<span class="pill warn">建议复核</span>' : ''}
                </div>
              </button>`
            )
            .join('')}
        </div>

        <div class="panel panel-pad" style="margin:0">
          ${
            active
              ? `<div class="row-between" style="padding-bottom:14px;border-bottom:1px solid var(--line);margin-bottom:6px">
                  <div>
                    <h2 style="margin:0 0 3px;font-size:18px">${esc(active.title)}</h2>
                    <div style="font-size:12.5px;color:var(--muted)">${esc(active.tool)} · 项目 ${esc(active.project)} · ${esc(active.time)}</div>
                  </div>
                  ${
                    active.corrected
                      ? '<span class="pill ok">已转为待验证经验</span>'
                      : `<button class="btn btn-soft btn-sm" data-act="open-correct" data-id="${active.id}">纠正这次回答</button>`
                  }
                </div>
                ${active.messages
                  .map(
                    (m) => `<div class="msg-block">
                      <div class="msg-meta">
                        <strong>${m.role === 'user' ? '你' : esc(active.tool)}</strong>
                        <span>${m.flag ? `<span class="pill warn" style="margin-right:8px">${esc(m.flag)}</span>` : ''}${esc(m.time)}</span>
                      </div>
                      <div class="msg-text">${esc(m.text)}</div>
                    </div>`
                  )
                  .join('')}`
              : '<div style="color:var(--muted);padding:20px 0">没有找到匹配的会话记录。</div>'
          }
        </div>
      </div>
    `;
  }

  function renderSkills(state) {
    return `
      <div class="heading">
        <div>
          <h1>技能与经验</h1>
          <p>经你验证并启用的工作经验会自动同步到本机，让你纠正过的问题不再重复出现。</p>
        </div>
      </div>

      <div class="skills-grid">
        ${state.experiences
          .map(
            (e) => `<div class="skill-card">
              <div class="row-between">
                <span class="pill purple">${esc(e.version)}</span>
                <button class="switch ${e.active ? 'on' : ''}" data-act="toggle-exp" data-id="${e.id}" aria-label="启用或停用"></button>
              </div>
              <div style="font-size:15px;font-weight:700;line-height:1.35">${esc(e.title)}</div>
              <div style="font-size:13px;color:var(--ink-2);flex:1">${esc(e.summary)}</div>
              <div style="padding-top:10px;border-top:1px solid var(--line);font-size:12px;color:var(--muted)">
                <div>适用范围：${esc(e.scope)}</div>
                <div style="color:var(--green);margin-top:3px">${esc(e.impact)}</div>
              </div>
            </div>`
          )
          .join('')}
      </div>
    `;
  }

  function renderServer(state) {
    const srv = state.server;
    const unusedCode = srv.pairingCodes.find((c) => !c.used)?.code || '';
    return `
      <div class="heading">
        <div>
          <h1>设备与服务器</h1>
          <p>连接你的私有 TraceMason 服务，同步隐私防护策略、会话与经验资产。</p>
        </div>
        <span class="pill ok">已安全连接</span>
      </div>

      <div class="panel panel-pad">
        <div class="row-between" style="margin-bottom:14px">
          <div>
            <div style="font-size:15px;font-weight:700">${esc(srv.deviceName)}</div>
            <div style="font-size:12.5px;color:var(--muted)">服务地址：<code>${esc(srv.address)}</code> · 会话有效期${esc(srv.sessionValid)}</div>
          </div>
          <span class="pill blue">${esc(srv.keyRotation)}</span>
        </div>
        <div style="padding-top:14px;border-top:1px solid var(--line)">
          <div style="font-size:13px;font-weight:600;margin-bottom:8px">使用配对码连接新设备或重新授权</div>
          <div class="row">
            <input id="client-pair-code" class="input" style="max-width:220px" placeholder="输入 6 位配对码" value="${esc(unusedCode)}" />
            <button class="btn btn-primary" data-act="pair-connect">确认连接</button>
          </div>
        </div>
      </div>
    `;
  }

  global.TMClientViews = {
    render(state) {
      const p = state.clientPage;
      const attnCount = state.sessions.filter((s) => s.needsAttention && !s.corrected).length;
      const breadcrumbMap = {
        'tool-codex': '开发工具 / Codex',
        'tool-claude': '开发工具 / Claude Code',
        'tool-gemini': '开发工具 / Gemini CLI',
        sessions: '知识与记录 / 历史会话',
        skills: '知识与记录 / 技能与经验',
        server: '设置 / 设备与服务器',
      };

      let body = '';
      if (p === 'tool-codex') body = renderToolPage(state, 'codex');
      else if (p === 'tool-claude') body = renderToolPage(state, 'claude');
      else if (p === 'tool-gemini') body = renderToolPage(state, 'gemini');
      else if (p === 'sessions') body = renderSessions(state);
      else if (p === 'skills') body = renderSkills(state);
      else body = renderServer(state);

      return `
        <div class="shell">
          <aside class="sidebar">
            <div class="lights"><i></i><i></i><i></i></div>
            <div class="client-brand">
              <div class="client-icon">Tm</div>
              <div>
                <strong>TraceMason</strong>
                <span>macOS 客户端</span>
              </div>
            </div>

            <div class="nav-sec">开发工具</div>
            <button class="nav-item ${p === 'tool-codex' ? 'active' : ''}" data-act="client-page" data-page="tool-codex">
              <span class="glyph codex">C</span> Codex
            </button>
            <button class="nav-item ${p === 'tool-claude' ? 'active' : ''}" data-act="client-page" data-page="tool-claude">
              <span class="glyph claude">A</span> Claude Code
            </button>
            <button class="nav-item ${p === 'tool-gemini' ? 'active' : ''}" data-act="client-page" data-page="tool-gemini">
              <span class="glyph gemini">G</span> Gemini CLI
            </button>

            <div class="nav-sec">知识与记录</div>
            <button class="nav-item ${p === 'sessions' ? 'active' : ''}" data-act="client-page" data-page="sessions">
              ${ICONS.chat} 历史会话
              ${attnCount ? `<span class="nav-count alert">${attnCount}</span>` : ''}
            </button>
            <button class="nav-item ${p === 'skills' ? 'active' : ''}" data-act="client-page" data-page="skills">
              ${ICONS.spark} 技能与经验
              <span class="nav-count">${state.experiences.filter((e) => e.active).length}</span>
            </button>

            <div class="side-bottom">
              <button class="nav-item ${p === 'server' ? 'active' : ''}" data-act="client-page" data-page="server">
                ${ICONS.server} 设备与服务器
              </button>
              <div class="device-foot">
                <i class="status-dot"></i>
                <span>${esc(state.server.deviceName)}</span>
              </div>
            </div>
          </aside>

          <section class="work">
            <header class="work-head">
              <span>${breadcrumbMap[p] || ''}</span>
              <span>已连接至私有服务</span>
            </header>
            <main class="work-main">
              <div class="work-wrap">${body}</div>
            </main>
          </section>
        </div>
      `;
    },
  };
})(window);
