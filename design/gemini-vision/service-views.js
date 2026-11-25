/* TraceMason Core Service (Web Console) — User-Facing High-Craft Views */
(function (global) {
  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const ICONS = {
    home: '<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
    shield: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    spark: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/></svg>',
    chat: '<svg class="ico" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    plug: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a6 6 0 0 1-12 0V8z"/></svg>',
  };

  function renderParts(parts) {
    return parts
      .map((p) => {
        if (p.secret) return `<mark class="secret">${esc(p.secret)}</mark>`;
        if (p.masked) return `<mark class="masked">${esc(p.masked)}</mark>`;
        return esc(p.text);
      })
      .join('');
  }

  function renderOverview(state) {
    const pendingPrivacy = state.privacyEvents.filter((e) => e.status === 'pending').length;
    const pendingCand = state.candidates.filter((c) => !c.adopted).length;
    const activeExp = state.experiences.filter((e) => e.active).length;

    return `
      <div class="heading">
        <div>
          <h1>概览</h1>
          <p>集中查看隐私外发防护、近期重复纠正趋势与待你确认的事项。</p>
        </div>
        <span class="pill ok">本机服务运行正常</span>
      </div>

      <div class="grid grid-4" style="margin-bottom:18px">
        <div class="kpi">
          <div class="kpi-head"><span>待确认隐私拦截</span></div>
          <div class="kpi-val" style="color:${pendingPrivacy ? 'var(--red)' : 'var(--green)'}">${pendingPrivacy}</div>
          <div class="kpi-foot">原文仅保留在本机，未外发</div>
        </div>
        <div class="kpi">
          <div class="kpi-head"><span>待验证新经验</span></div>
          <div class="kpi-val" style="color:var(--blue)">${pendingCand}</div>
          <div class="kpi-foot">来自你的近期会话纠正</div>
        </div>
        <div class="kpi">
          <div class="kpi-head"><span>生效中的经验</span></div>
          <div class="kpi-val" style="color:var(--green)">${activeExp}</div>
          <div class="kpi-foot">已自动同步至已连接设备</div>
        </div>
        <div class="kpi">
          <div class="kpi-head"><span>近 14 天重复纠正率</span></div>
          <div class="kpi-val">11%</div>
          <div class="kpi-foot" style="color:var(--green)">较启用经验前下降 23%</div>
        </div>
      </div>

      <div class="panel panel-pad">
        <div class="row-between" style="margin-bottom:14px">
          <div>
            <div style="font-size:15px;font-weight:700">重复纠正下降趋势（近 7 天）</div>
            <div style="font-size:12.5px;color:var(--muted)">随着经过验证的经验逐步生效，同类问题需要你再次提醒的次数持续减少</div>
          </div>
          <span class="pill ok">有效改善</span>
        </div>
        <svg viewBox="0 0 640 120" style="width:100%;height:110px;display:block">
          <defs>
            <linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#215ad1" stop-opacity="0.22"/>
              <stop offset="100%" stop-color="#215ad1" stop-opacity="0.01"/>
            </linearGradient>
          </defs>
          <line x1="0" y1="25" x2="640" y2="25" stroke="#e2e8f0" stroke-dasharray="3 4"/>
          <line x1="0" y1="65" x2="640" y2="65" stroke="#e2e8f0" stroke-dasharray="3 4"/>
          <line x1="0" y1="105" x2="640" y2="105" stroke="#e2e8f0"/>
          <path d="M20,30 L120,38 L220,52 L320,60 L420,76 L520,86 L620,94 L620,105 L20,105 Z" fill="url(#gArea)"/>
          <path d="M20,30 L120,38 L220,52 L320,60 L420,76 L520,86 L620,94" fill="none" stroke="#215ad1" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="20" cy="30" r="4" fill="#215ad1"/>
          <circle cx="320" cy="60" r="4" fill="#215ad1"/>
          <circle cx="620" cy="94" r="4.5" fill="#16794c"/>
          <text x="16" y="18" font-size="11" fill="#64748b">34%</text>
          <text x="594" y="82" font-size="11" font-weight="700" fill="#16794c">11%</text>
        </svg>
      </div>

      <div class="section-label"><span>需要你确认的事项</span></div>
      <div class="panel">
        ${state.privacyEvents
          .filter((e) => e.status === 'pending')
          .map(
            (e) => `<div class="list-row">
              <div class="row-icon danger">${ICONS.shield}</div>
              <div class="row-body">
                <div class="row-title">${esc(e.summary)} <span class="pill danger">待处理</span></div>
                <div class="row-sub">${esc(e.tool)} · ${esc(e.time)}</div>
              </div>
              <button class="btn btn-sm btn-primary" data-act="service-page" data-page="privacy" data-sub="pending">去处理</button>
            </div>`
          )
          .join('')}
        ${state.candidates
          .filter((c) => !c.adopted)
          .map(
            (c) => `<div class="list-row">
              <div class="row-icon purple">${ICONS.spark}</div>
              <div class="row-body">
                <div class="row-title">${esc(c.title)} <span class="pill blue">候选经验</span></div>
                <div class="row-sub">来源：${esc(c.fromQuote)}</div>
              </div>
              <button class="btn btn-sm btn-soft" data-act="service-page" data-page="experiences" data-sub="candidates">查看效果对比</button>
            </div>`
          )
          .join('')}
      </div>
    `;
  }

  function renderPrivacy(state) {
    const sub = state.privacySub;
    const list =
      sub === 'pending'
        ? state.privacyEvents.filter((e) => e.status === 'pending')
        : state.privacyEvents;

    return `
      <div class="heading">
        <div>
          <h1>隐私外发防护</h1>
          <p>在请求离开本机前自动识别密钥、口令与个人路径。被拦下的内容可查看脱敏预览后再决定是否发出。</p>
        </div>
      </div>

      <div class="seg">
        <button class="${sub === 'pending' ? 'active' : ''}" data-act="service-page" data-page="privacy" data-sub="pending">待确认（${state.privacyEvents.filter((e) => e.status === 'pending').length}）</button>
        <button class="${sub === 'history' ? 'active' : ''}" data-act="service-page" data-page="privacy" data-sub="history">全部记录（${state.privacyEvents.length}）</button>
      </div>

      ${
        list.length === 0
          ? '<div class="panel panel-pad" style="color:var(--muted)">当前没有待确认的敏感外发拦截，所有合规请求均正常放行。</div>'
          : list
              .map(
                (ev) => `<div class="panel panel-pad">
                  <div class="row-between">
                    <div class="row">
                      <span class="pill ${ev.status === 'pending' ? 'danger' : ev.status === 'released' ? 'ok' : ''}">
                        ${ev.status === 'pending' ? '已拦截 · 待确认' : ev.status === 'released' ? '已脱敏放行' : '已取消发送'}
                      </span>
                      <strong style="font-size:15px">${esc(ev.summary)}</strong>
                    </div>
                    <span style="font-size:12px;color:var(--muted)">${esc(ev.tool)} · ${esc(ev.time)}</span>
                  </div>

                  <div class="privacy-compare">
                    <div class="privacy-pane">
                      <div style="font-size:11.5px;font-weight:700;color:var(--red);margin-bottom:6px">原始内容（保留在本机）</div>
                      <div>${renderParts(ev.rawParts)}</div>
                    </div>
                    <div class="privacy-pane safe">
                      <div style="font-size:11.5px;font-weight:700;color:var(--green);margin-bottom:6px">脱敏后安全预览</div>
                      <div>${renderParts(ev.safeParts)}</div>
                    </div>
                  </div>

                  ${
                    ev.status === 'pending'
                      ? `<div class="row" style="margin-top:14px;justify-content:flex-end">
                          <button class="btn btn-sm" data-act="resolve-privacy" data-id="${ev.id}" data-decision="blocked">取消发送</button>
                          <button class="btn btn-sm btn-primary" data-act="resolve-privacy" data-id="${ev.id}" data-decision="released">确认按脱敏版本继续</button>
                        </div>`
                      : ''
                  }
                </div>`
              )
              .join('')
      }
    `;
  }

  function renderExperiences(state) {
    const sub = state.expSub;
    return `
      <div class="heading">
        <div>
          <h1>经验与技能</h1>
          <p>将你在日常会话中的纠正提炼为有边界的工作经验，对比实际效果后再决定启用或随时停用。</p>
        </div>
      </div>

      <div class="seg">
        <button class="${sub === 'candidates' ? 'active' : ''}" data-act="service-page" data-page="experiences" data-sub="candidates">待验证候选（${state.candidates.filter((c) => !c.adopted).length}）</button>
        <button class="${sub === 'active' ? 'active' : ''}" data-act="service-page" data-page="experiences" data-sub="active">已启用资产（${state.experiences.length}）</button>
      </div>

      ${
        sub === 'candidates'
          ? state.candidates
              .map(
                (c) => `<div class="panel panel-pad">
                  <div class="row-between" style="margin-bottom:8px">
                    <div>
                      <div style="font-size:16px;font-weight:700">${esc(c.title)}</div>
                      <div style="font-size:12.5px;color:var(--muted);margin-top:2px">来自你的纠正：${esc(c.fromQuote)} · 适用范围：${esc(c.scope)}</div>
                    </div>
                    <div class="row">
                      ${
                        c.adopted
                          ? '<span class="pill ok">已启用并同步</span>'
                          : c.verified
                          ? `<button class="btn btn-sm btn-primary" data-act="adopt-cand" data-id="${c.id}">启用并同步至客户端</button>`
                          : `<button class="btn btn-sm btn-soft" data-act="verify-cand" data-id="${c.id}">运行效果对比</button>`
                      }
                    </div>
                  </div>

                  <div class="compare-grid">
                    <div class="compare-card">
                      <div style="font-size:12px;font-weight:700;color:var(--muted);margin-bottom:6px">使用前（原回答）</div>
                      <div style="font-size:13px;line-height:1.65;white-space:pre-wrap">${esc(c.beforeExample)}</div>
                    </div>
                    <div class="compare-card after">
                      <div class="row-between" style="margin-bottom:6px">
                        <span style="font-size:12px;font-weight:700;color:var(--green)">应用经验后</span>
                        <span class="pill ok">${c.verified ? '已验证有效' : esc(c.costDelta)}</span>
                      </div>
                      <div style="font-size:13px;line-height:1.65;white-space:pre-wrap">${esc(c.afterExample)}</div>
                    </div>
                  </div>
                </div>`
              )
              .join('')
          : `<div class="panel">
              ${state.experiences
                .map(
                  (e) => `<div class="list-row">
                    <div class="row-icon purple">${ICONS.spark}</div>
                    <div class="row-body">
                      <div class="row-title">${esc(e.title)} <span class="pill">${esc(e.version)}</span></div>
                      <div class="row-sub">${esc(e.summary)} · <span style="color:var(--green)">${esc(e.impact)}</span></div>
                    </div>
                    <button class="switch ${e.active ? 'on' : ''}" data-act="toggle-exp" data-id="${e.id}" aria-label="启用或停用"></button>
                  </div>`
                )
                .join('')}
            </div>`
      }
    `;
  }

  function renderConnect(state) {
    const sub = state.connectSub;
    return `
      <div class="heading">
        <div>
          <h1>接入与设备</h1>
          <p>管理你的模型线路、已配对的 Mac 客户端设备与本机数据备份。</p>
        </div>
      </div>

      <div class="seg">
        <button class="${sub === 'devices' ? 'active' : ''}" data-act="service-page" data-page="connect" data-sub="devices">已连接设备</button>
        <button class="${sub === 'providers' ? 'active' : ''}" data-act="service-page" data-page="connect" data-sub="providers">模型线路</button>
        <button class="${sub === 'backup' ? 'active' : ''}" data-act="service-page" data-page="connect" data-sub="backup">数据备份</button>
      </div>

      ${
        sub === 'devices'
          ? `<div class="panel panel-pad">
              <div class="row-between" style="margin-bottom:14px">
                <div>
                  <div style="font-size:15px;font-weight:700">添加新设备</div>
                  <div style="font-size:12.5px;color:var(--muted)">生成一次性 6 位配对码，在另一台 Mac 的客户端输入即可完成加密配对。</div>
                </div>
                <button class="btn btn-primary btn-sm" data-act="issue-code">生成新配对码</button>
              </div>
              ${state.server.pairingCodes
                .map(
                  (c) => `<div class="list-row" style="padding-inline:0">
                    <div class="row-body">
                      <div class="row-title"><code style="font-size:16px;letter-spacing:2px">${esc(c.code)}</code> <span class="pill ${c.used ? 'ok' : 'blue'}">${c.used ? '已使用' : esc(c.expires)}</span></div>
                      <div class="row-sub">${esc(c.note)}</div>
                    </div>
                  </div>`
                )
                .join('')}
            </div>
            <div class="panel">
              ${state.server.devices
                .map(
                  (d) => `<div class="list-row">
                    <div class="row-icon ok">M</div>
                    <div class="row-body">
                      <div class="row-title">${esc(d.name)} <span class="pill ok">${esc(d.status)}</span></div>
                      <div class="row-sub">已纳管 ${d.toolsCount} 个开发工具 · 最近活跃：${esc(d.lastActive)}</div>
                    </div>
                  </div>`
                )
                .join('')}
            </div>`
          : sub === 'providers'
          ? `<div class="panel">
              ${state.providers
                .map(
                  (p) => `<div class="list-row">
                    <div class="row-icon">${esc(p.vendor[0])}</div>
                    <div class="row-body">
                      <div class="row-title">${esc(p.name)} <span class="pill">${esc(p.model)}</span></div>
                      <div class="row-sub">${esc(p.endpoint)} · 秘密：${esc(p.secretRule)} · 身份：${esc(p.identityRule)}</div>
                    </div>
                    <span class="pill ok">正常</span>
                  </div>`
                )
                .join('')}
            </div>`
          : `<div class="panel panel-pad">
              <div class="row-between" style="margin-bottom:14px">
                <div>
                  <div style="font-size:15px;font-weight:700">本机数据快照</div>
                  <div style="font-size:12.5px;color:var(--muted)">定期备份会话与经验库，不包含你的 API 密钥。</div>
                </div>
                <button class="btn btn-primary btn-sm" data-act="create-backup">立即创建备份</button>
              </div>
              ${state.backups
                .map(
                  (b) => `<div class="list-row" style="padding-inline:0">
                    <div class="row-body">
                      <div class="row-title">${esc(b.id)}</div>
                      <div class="row-sub">大小 ${esc(b.size)}</div>
                    </div>
                    <span class="pill ok">${esc(b.status)}</span>
                  </div>`
                )
                .join('')}
            </div>`
      }
    `;
  }

  global.TMServiceViews = {
    render(state) {
      const p = state.servicePage;
      const pendingPrivacy = state.privacyEvents.filter((e) => e.status === 'pending').length;
      const pendingCand = state.candidates.filter((c) => !c.adopted).length;
      const crumbs = {
        overview: 'TraceMason 控制台 / 概览',
        privacy: 'TraceMason 控制台 / 隐私外发防护',
        experiences: 'TraceMason 控制台 / 经验与技能',
        connect: 'TraceMason 控制台 / 接入与设备',
      };

      let body = '';
      if (p === 'overview') body = renderOverview(state);
      else if (p === 'privacy') body = renderPrivacy(state);
      else if (p === 'experiences') body = renderExperiences(state);
      else body = renderConnect(state);

      return `
        <div class="shell">
          <aside class="sidebar">
            <div class="service-brand">
              <div class="service-icon">T</div>
              <div>
                <strong>TraceMason</strong>
                <span>个人服务端控制台</span>
              </div>
            </div>

            <div class="nav-sec">工作台</div>
            <button class="nav-item ${p === 'overview' ? 'active' : ''}" data-act="service-page" data-page="overview">
              ${ICONS.home} 概览
            </button>
            <button class="nav-item ${p === 'privacy' ? 'active' : ''}" data-act="service-page" data-page="privacy">
              ${ICONS.shield} 隐私外发防护
              ${pendingPrivacy ? `<span class="nav-count alert">${pendingPrivacy}</span>` : ''}
            </button>
            <button class="nav-item ${p === 'experiences' ? 'active' : ''}" data-act="service-page" data-page="experiences">
              ${ICONS.spark} 经验与技能
              ${pendingCand ? `<span class="nav-count">${pendingCand}</span>` : ''}
            </button>

            <div class="nav-sec">配置与安全</div>
            <button class="nav-item ${p === 'connect' ? 'active' : ''}" data-act="service-page" data-page="connect">
              ${ICONS.plug} 接入与设备
            </button>

            <div class="side-bottom" style="padding:12px 10px 0;font-size:11.5px;color:#758ba8">
              <div>仅本机回环可访问</div>
              <div style="margin-top:2px">原文不写入外部云端</div>
            </div>
          </aside>

          <section class="work">
            <header class="work-head">
              <span>${crumbs[p] || ''}</span>
              <span>127.0.0.1:8766</span>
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
