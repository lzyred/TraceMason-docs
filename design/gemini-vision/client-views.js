/* TraceMason Client Mini (macOS Native) — Complete Current Facts + Ultimate Vision */
(function (global) {
  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const ICONS = {
    folder: '<svg class="ico" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    chat: '<svg class="ico" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    spark: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/></svg>',
    server: '<svg class="ico" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><line x1="6" y1="6.5" x2="6.01" y2="6.5"/><line x1="6" y1="17.5" x2="6.01" y2="17.5"/></svg>',
    activity: '<svg class="ico" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    check: '<svg class="ico" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
    undo: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>',
    plus: '<svg class="ico" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  };

  function renderToolPage(state, toolId) {
    const tool = state.tools[toolId];
    const activeProv = state.providers.find((p) => p.id === tool.activeProviderId) || state.providers[0];
    const activeSkills = state.skills.filter((s) => s.active && tool.enabledSkills.includes(s.id));

    return `
      <div class="heading">
        <div>
          <h1>${esc(tool.name)}</h1>
          <p>配置目录 <code>${esc(tool.configDir)}</code> · 本机版本 ${esc(tool.cliVersion)} · 凭据存入 macOS 钥匙串</p>
        </div>
        <div class="row">
          ${tool.backupProviderId ? `<button class="btn" data-act="rollback-tool" data-tool="${tool.id}">${ICONS.undo} 恢复原有配置</button>` : ''}
          <button class="btn" data-act="open-add-provider">${ICONS.plus} 新增线路</button>
          <button class="btn btn-primary" data-act="verify-tool" data-tool="${tool.id}">${ICONS.check} 验证 CLI</button>
        </div>
      </div>

      <div class="hero-card">
        <div class="hero-top">
          <span class="hero-pill">${tool.status === 'ready' ? '已就绪 · 隐私外发防护开启' : '配置已变更 · 建议验证 CLI'}</span>
          <span class="hero-tag">${esc(tool.checkedAt)}</span>
        </div>
        <h2>${esc(activeProv.name)}</h2>
        <div class="hero-specs">
          <span>当前模型：<strong>${esc(activeProv.model)}</strong></span>
          <span>最近测速：<strong>${esc(activeProv.latencyMs)} ms</strong></span>
          <span>已注入经验：<strong>${activeSkills.length} 条</strong></span>
        </div>
        <div class="hero-route">
          <span>${esc(tool.name)}</span>
          <i class="route-line"></i>
          <span>TraceMason 隐私防护</span>
          <i class="route-line"></i>
          <span>${esc(activeProv.vendor)}</span>
        </div>
        <div class="hero-actions">
          <button class="btn-hero solid" data-act="verify-tool" data-tool="${tool.id}">隔离验证 CLI</button>
          <button class="btn-hero" data-act="privacy-check" data-tool="${tool.id}">测试网关隐私</button>
          <button class="btn-hero" data-act="test-provider" data-id="${activeProv.id}">发送模型测试消息</button>
        </div>
      </div>

      <div class="section-label">
        <span>模型供应商线路</span>
        <span style="font-weight:500;color:var(--muted)">支持单模型测速、预览配置 Diff 写入与一键恢复点回滚</span>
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
                  ${isCurrent ? '<span class="pill ok">当前生效</span>' : ''}
                  <span class="pill">${esc(p.model)}</span>
                </div>
                <div class="row-sub">${esc(p.lastTest)} · 秘密：${p.secretPolicy === 'block' ? '拦截' : '移除'} / 身份：别名化</div>
              </div>
              <div class="row">
                <button class="btn btn-sm" data-act="test-provider" data-id="${p.id}">测试</button>
                ${
                  isCurrent
                    ? ''
                    : `<button class="btn btn-sm btn-primary" data-act="open-switch" data-tool="${tool.id}" data-provider="${p.id}">预览并切换</button>`
                }
              </div>
            </div>`;
          })
          .join('')}
      </div>

      <div class="grid grid-2">
        <div class="panel panel-pad">
          <div style="font-size:14px;font-weight:700;margin-bottom:8px">对该工具生效的经验（Skills）</div>
          ${state.skills
            .filter((s) => s.active)
            .map((s) => {
              const on = tool.enabledSkills.includes(s.id);
              return `<div class="row-between" style="padding:8px 0;border-top:1px solid #edf1f6">
                <div>
                  <div style="font-size:13px;font-weight:600">${esc(s.name)} <span class="pill">${esc(s.version)}</span></div>
                  <div style="font-size:12px;color:var(--muted)">${esc(s.scope)}</div>
                </div>
                <button class="switch ${on ? 'on' : ''}" data-act="toggle-tool-skill" data-tool="${tool.id}" data-skill="${s.id}"></button>
              </div>`;
            })
            .join('')}
        </div>

        <div class="panel panel-pad">
          <div style="font-size:14px;font-weight:700;margin-bottom:8px">本机 CLI 环境与安装命令</div>
          <div style="font-size:12.5px;color:var(--muted);margin-bottom:8px">配置文件：<code>${esc(tool.configFile)}</code></div>
          <div class="code-diff" style="margin:0;padding:10px 12px">${esc(tool.installCmd)}</div>
          <div style="font-size:12px;color:var(--muted);margin-top:8px">若特定项目含覆盖配置，可在对应项目目录另行核验。</div>
        </div>
      </div>
    `;
  }

  function renderProjects(state) {
    return `
      <div class="heading">
        <div>
          <h1>项目规则动态注入</h1>
          <p>按本机 Git 项目目录自动下发经过验证的工作经验，在不同仓库切换时无需重复解释项目约束。</p>
        </div>
      </div>

      <div class="panel">
        ${state.projects
          .map((proj) => {
            const names = proj.rules
              .map((rid) => state.skills.find((s) => s.id === rid)?.name)
              .filter(Boolean);
            return `<div class="list-row">
              <div class="row-icon purple">${ICONS.folder}</div>
              <div class="row-body">
                <div class="row-title">${esc(proj.name)} <span class="pill">${esc(proj.branch)}</span></div>
                <div class="row-sub"><code>${esc(proj.path)}</code> · ${
              names.length ? '已关联：' + names.map(esc).join('、') : '未关联项目专属经验'
            }</div>
              </div>
              <div class="row">
                <span style="font-size:12px;color:var(--muted)">${proj.autoInject ? '自动注入开启' : '已暂停'}</span>
                <button class="switch ${proj.autoInject ? 'on' : ''}" data-act="toggle-proj" data-id="${proj.id}"></button>
              </div>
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
    const mode = state.sessionViewMode;

    return `
      <div class="heading">
        <div>
          <h1>跨工具会话浏览器</h1>
          <p>合并 Codex、Claude Code、Gemini CLI 的本机与服务器记录，支持正文搜索、原文查看与一键纠正。</p>
        </div>
        <input id="client-session-search" class="input" style="width:240px" placeholder="按标题、项目或正文搜索..." value="${esc(state.sessionQuery)}" />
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
                  ${s.corrected ? '<span class="pill ok">已记录纠正</span>' : s.evidenceStatus === 'missing' ? '<span class="pill warn">缺测试证据</span>' : '<span class="pill ok">已验证</span>'}
                </div>
              </button>`
            )
            .join('')}
        </div>

        <div class="panel panel-pad" style="margin:0">
          ${
            active
              ? `<div class="row-between" style="padding-bottom:12px;border-bottom:1px solid var(--line);margin-bottom:12px">
                  <div>
                    <h2 style="margin:0 0 3px;font-size:17px">${esc(active.title)}</h2>
                    <div style="font-size:12px;color:var(--muted)">${esc(active.tool)} · ${esc(active.project)} · ${esc(active.latency)} · ${esc(active.tokens)}</div>
                  </div>
                  <div class="row">
                    ${
                      active.corrected
                        ? '<span class="pill ok">已同步至服务端反馈池</span>'
                        : `<button class="btn btn-soft btn-sm" data-act="open-correct" data-id="${active.id}">纠正这次回答</button>`
                    }
                  </div>
                </div>
                <div class="seg" style="margin-bottom:10px">
                  <button class="${mode === 'reader' ? 'active' : ''}" data-act="sess-mode" data-mode="reader">对话阅读</button>
                  <button class="${mode === 'raw-req' ? 'active' : ''}" data-act="sess-mode" data-mode="raw-req">发送原文</button>
                  <button class="${mode === 'raw-res' ? 'active' : ''}" data-act="sess-mode" data-mode="raw-res">返回原文</button>
                </div>
                ${
                  mode === 'reader'
                    ? active.messages
                        .map(
                          (m) => `<div class="msg-block">
                            <div class="msg-meta">
                              <strong>${m.role === 'user' ? '你' : esc(active.tool)}</strong>
                              <span>${m.flag ? `<span class="pill warn" style="margin-right:8px">${esc(m.flag)}</span>` : ''}${esc(m.time)}</span>
                            </div>
                            <div class="msg-text">${esc(m.text)}</div>
                            ${
                              m.toolsUsed
                                ? `<div class="row" style="margin-top:8px">${m.toolsUsed.map((u) => `<span class="pill blue">${esc(u)}</span>`).join('')}</div>`
                                : ''
                            }
                          </div>`
                        )
                        .join('')
                    : `<div class="code-diff">${esc(mode === 'raw-req' ? active.rawReq : active.rawRes)}</div>`
                }`
              : '<div style="color:var(--muted)">没有匹配的会话。</div>'
          }
        </div>
      </div>
    `;
  }

  function renderSkills(state) {
    return `
      <div class="heading">
        <div>
          <h1>技能与经验库（~/.tracemason/skills）</h1>
          <p>与服务端双向比对文件差异后拉取或上传，并按需软链到各开发工具；支持历史版本恢复。</p>
        </div>
      </div>

      <div class="skills-grid">
        ${state.skills
          .map(
            (s) => `<div class="skill-card">
              <div class="row-between">
                <div class="row" style="gap:6px">
                  <span class="pill purple">${esc(s.version)}</span>
                  <span class="pill ${s.synced ? 'ok' : 'warn'}">${s.synced ? '本机最新' : '服务端有更新'}</span>
                </div>
                <button class="switch ${s.active ? 'on' : ''}" data-act="toggle-skill" data-id="${s.id}"></button>
              </div>
              <div style="font-size:15px;font-weight:700">${esc(s.name)}</div>
              <div style="font-size:13px;color:var(--ink-2);flex:1">${esc(s.summary)}</div>
              <div style="padding-top:10px;border-top:1px solid var(--line);font-size:12px;color:var(--muted)">
                <div>本机版本：${esc(s.localVersion)} · 范围：${esc(s.scope)}</div>
                <div style="color:var(--green);margin-top:3px">${esc(s.impact)}</div>
              </div>
              ${
                !s.synced
                  ? `<button class="btn btn-primary btn-sm" data-act="open-skill-diff" data-id="${s.id}">比较差异并拉取更新</button>`
                  : ''
              }
            </div>`
          )
          .join('')}
      </div>
    `;
  }

  function renderServer(state) {
    const dev = state.device;
    const latestCode = dev.pairingCodes.find((c) => !c.used)?.code || '';
    return `
      <div class="heading">
        <div>
          <h1>设备与服务器（网关设备身份）</h1>
          <p>通过一次性配对码连接私有 TraceMason 服务；支持 30 天设备会话与 7 天密钥自动轮换。</p>
        </div>
        <span class="pill ok">第 ${dev.currentGen} 代密钥生效中</span>
      </div>

      <div class="grid grid-2">
        <div class="panel panel-pad">
          <div style="font-size:15px;font-weight:700;margin-bottom:4px">设备入口与配对</div>
          <div style="font-size:12.5px;color:var(--muted);margin-bottom:12px">设备专用入口：<code>${esc(dev.gatewayUrl)}</code> · 会话剩余 ${dev.sessionRemainingDays} 天</div>
          <div class="row">
            <input id="client-pair-code" class="input" style="flex:1" placeholder="输入服务端 6 位配对码" value="${esc(latestCode)}" />
            <button class="btn btn-primary" data-act="pair-connect">绑定设备</button>
          </div>
        </div>

        <div class="panel panel-pad">
          <div style="font-size:15px;font-weight:700;margin-bottom:4px">网关密钥安全轮换</div>
          <div style="font-size:12.5px;color:var(--muted);margin-bottom:12px">续领新代密钥后，须经真实 CLI 验证与审计确认才退役旧代，避免中断进行中的会话。</div>
          <div class="row">
            <button class="btn btn-sm" data-act="start-rotate" ${dev.pendingGen ? 'disabled' : ''}>续领下一代密钥</button>
            <button class="btn btn-sm btn-primary" data-act="finish-rotate" ${!dev.pendingGen ? 'disabled' : ''}>验证 CLI 并退役旧代</button>
          </div>
        </div>
      </div>

      <div class="panel panel-pad">
        <div style="font-size:14px;font-weight:700;margin-bottom:8px">配对与轮换记录</div>
        ${dev.history.map((h) => `<div style="font-size:12.5px;color:var(--ink-2);padding:5px 0;border-top:1px solid #edf1f6">${esc(h)}</div>`).join('')}
      </div>
    `;
  }

  function renderDiagnostics(state) {
    const snap = {
      app: 'TraceMason Client Mini',
      version: '0.1.3',
      device: state.device.deviceName,
      active_generation: state.device.currentGen,
      tools_ready: Object.values(state.tools).filter((t) => t.status === 'ready').length + '/3',
      synced_skills: state.skills.filter((s) => s.synced).length + '/' + state.skills.length,
    };
    return `
      <div class="heading">
        <div>
          <h1>诊断与本机只读调试</h1>
          <p>主动测试网关隐私拦截并反查处置记录；开启后本机用户可通过 <code>tm-debug</code> 读取运行快照。</p>
        </div>
        <div class="row">
          <button class="btn btn-soft" data-act="privacy-check" data-tool="codex">发送隐私自检请求</button>
          <button class="switch ${state.debugEnabled ? 'on' : ''}" data-act="toggle-debug" aria-label="开关只读调试"></button>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="panel panel-pad">
          <div style="font-size:14px;font-weight:700;margin-bottom:10px">最近网关处置关联（按请求 ID 反查）</div>
          ${state.privacyEvents
            .slice(0, 3)
            .map(
              (ev) => `<div style="padding:10px 0;border-top:1px solid #edf1f6">
                <div class="row-between">
                  <code>${esc(ev.id)}</code>
                  <span class="pill ${ev.status === 'pending' ? 'danger' : ev.status === 'released' ? 'ok' : ''}">${ev.status === 'pending' ? '已拦截待确认' : ev.status === 'released' ? '已脱敏放行' : '已拒止'}</span>
                </div>
                <div style="font-size:12.5px;color:var(--muted);margin-top:4px">${esc(ev.summary)}</div>
              </div>`
            )
            .join('')}
        </div>

        <div class="panel panel-pad">
          <div class="row-between" style="margin-bottom:8px">
            <span style="font-size:14px;font-weight:700">本机只读快照（tm-debug）</span>
            <span class="pill ${state.debugEnabled ? 'ok' : ''}">${state.debugEnabled ? '监听中' : '已关闭并撤除'}</span>
          </div>
          ${
            state.debugEnabled
              ? `<div class="code-diff">${esc(JSON.stringify(snap, null, 2))}</div>`
              : '<div style="font-size:13px;color:var(--muted);padding:16px 0">开关关闭后诊断套接字已立即撤除。</div>'
          }
        </div>
      </div>
    `;
  }

  global.TMClientViews = {
    render(state) {
      const p = state.clientPage;
      const missingCount = state.sessions.filter((s) => s.evidenceStatus === 'missing' && !s.corrected).length;
      const updateSkillCount = state.skills.filter((s) => !s.synced).length;
      const crumbs = {
        'tool-codex': '开发工具 / Codex',
        'tool-claude': '开发工具 / Claude Code',
        'tool-gemini': '开发工具 / Gemini CLI',
        projects: '工作区 / 项目规则注入',
        sessions: '知识与记录 / 历史会话',
        skills: '知识与记录 / 技能与经验库',
        server: '连接与安全 / 设备与服务器',
        diagnostics: '连接与安全 / 诊断与 Debug',
      };

      let body = '';
      if (p === 'tool-codex') body = renderToolPage(state, 'codex');
      else if (p === 'tool-claude') body = renderToolPage(state, 'claude');
      else if (p === 'tool-gemini') body = renderToolPage(state, 'gemini');
      else if (p === 'projects') body = renderProjects(state);
      else if (p === 'sessions') body = renderSessions(state);
      else if (p === 'skills') body = renderSkills(state);
      else if (p === 'server') body = renderServer(state);
      else body = renderDiagnostics(state);

      return `
        <div class="shell">
          <aside class="sidebar">
            <div class="lights"><i></i><i></i><i></i></div>
            <div class="client-brand">
              <div class="client-icon">Tm</div>
              <div>
                <strong>TraceMason</strong>
                <span>Client Mini · macOS</span>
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

            <div class="nav-sec">知识与工作区</div>
            <button class="nav-item ${p === 'projects' ? 'active' : ''}" data-act="client-page" data-page="projects">
              ${ICONS.folder} 项目规则注入
            </button>
            <button class="nav-item ${p === 'sessions' ? 'active' : ''}" data-act="client-page" data-page="sessions">
              ${ICONS.chat} 历史会话
              ${missingCount ? `<span class="nav-count alert">${missingCount}</span>` : ''}
            </button>
            <button class="nav-item ${p === 'skills' ? 'active' : ''}" data-act="client-page" data-page="skills">
              ${ICONS.spark} 技能与经验
              ${updateSkillCount ? `<span class="nav-count">${updateSkillCount} 更新</span>` : ''}
            </button>

            <div class="side-bottom">
              <button class="nav-item ${p === 'server' ? 'active' : ''}" data-act="client-page" data-page="server">
                ${ICONS.server} 设备与服务器
              </button>
              <button class="nav-item ${p === 'diagnostics' ? 'active' : ''}" data-act="client-page" data-page="diagnostics">
                ${ICONS.activity} 诊断与 Debug
              </button>
              <div class="device-foot">
                <i class="status-dot"></i>
                <span>MacBook Pro · 第 ${state.device.currentGen} 代</span>
              </div>
            </div>
          </aside>

          <section class="work">
            <header class="work-head">
              <span>${crumbs[p] || ''}</span>
              <span>网关已连接 · macOS 钥匙串保护</span>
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
