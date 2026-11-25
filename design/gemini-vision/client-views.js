/* TraceMason Client Mini (macOS Native) — Complete Full-Feature Views */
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
    chart: '<svg class="ico" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    server: '<svg class="ico" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><line x1="6" y1="6.5" x2="6.01" y2="6.5"/><line x1="6" y1="17.5" x2="6.01" y2="17.5"/></svg>',
    activity: '<svg class="ico" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    check: '<svg class="ico" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
    undo: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>',
    plus: '<svg class="ico" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    plug: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a6 6 0 0 1-12 0V8z"/></svg>',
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
          <button class="btn" data-act="open-add-provider">${ICONS.plus} 添加供应商</button>
          <button class="btn btn-primary" data-act="verify-tool" data-tool="${tool.id}" ${!tool.cliInstalled ? 'disabled' : ''}>${ICONS.check} 验证 CLI</button>
        </div>
      </div>

      ${
        !tool.cliInstalled
          ? `<div class="panel panel-pad" style="border-color:#f59e0b;background:#fffbeb">
              <div class="row-between">
                <div>
                  <div style="font-weight:700;font-size:14px">本机尚未检测到 ${esc(tool.name)} CLI</div>
                  <div style="font-size:12.5px;color:var(--ink-2);margin-top:3px">安装命令：<code>${esc(tool.installCmd)}</code></div>
                </div>
                <button class="btn btn-primary btn-sm" data-act="install-cli" data-tool="${tool.id}">一键安装并检测</button>
              </div>
            </div>`
          : ''
      }

      <div class="hero-card">
        <div class="hero-top">
          <span class="hero-pill">${tool.status === 'ready' ? '已就绪 · 隐私外发防护开启' : '配置已变更 · 建议验证 CLI'}</span>
          <span class="hero-tag">${esc(tool.checkedAt)}</span>
        </div>
        <h2>${esc(activeProv.name)}</h2>
        <div class="hero-specs">
          <span>默认模型：<strong>${esc(activeProv.model)}</strong></span>
          <span>最近延迟：<strong>${esc(activeProv.latencyMs)} ms</strong></span>
          <span>已启用经验：<strong>${activeSkills.length} 条</strong></span>
          <span>已启用 MCP：<strong>${tool.enabledMcp.length} 个</strong></span>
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
        <span style="font-weight:500;color:var(--muted)">切换前预览原位 Diff，保留自定义字段与注释</span>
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
                <button class="btn btn-sm" data-act="test-provider" data-id="${p.id}">测速</button>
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
          <div style="font-size:14px;font-weight:700;margin-bottom:8px">已启用的经验（Skills）</div>
          ${state.skills
            .filter((s) => s.local && s.active)
            .map((s) => {
              const on = tool.enabledSkills.includes(s.id);
              return `<div class="row-between" style="padding:8px 0;border-top:1px solid #edf1f6">
                <div>
                  <div style="font-size:13px;font-weight:600">${esc(s.name)} <span class="pill">${esc(s.localVersion)}</span></div>
                  <div style="font-size:12px;color:var(--muted)">${esc(s.scope)}</div>
                </div>
                <button class="switch ${on ? 'on' : ''}" data-act="toggle-tool-skill" data-tool="${tool.id}" data-skill="${s.id}"></button>
              </div>`;
            })
            .join('')}
        </div>

        <div class="panel panel-pad">
          <div style="font-size:14px;font-weight:700;margin-bottom:8px">已挂载的 MCP 服务</div>
          ${state.mcpServers
            .map((m) => {
              const on = tool.enabledMcp.includes(m.id);
              return `<div class="row-between" style="padding:8px 0;border-top:1px solid #edf1f6">
                <div>
                  <div style="font-size:13px;font-weight:600">${esc(m.name)} <span class="pill">${esc(m.transport)}</span></div>
                  <div style="font-size:12px;color:var(--muted)">${esc(m.desc)}</div>
                </div>
                <button class="switch ${on ? 'on' : ''}" data-act="toggle-tool-mcp" data-tool="${tool.id}" data-mcp="${m.id}"></button>
              </div>`;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  function renderWorkspace(state) {
    return `
      <div class="heading">
        <div>
          <h1>项目规则与 MCP 工作区</h1>
          <p>按本机 Git 仓库自动下发经过验证的经验约束，并统一管理各工具的 MCP 扩展服务。</p>
        </div>
      </div>

      <div class="section-label"><span>Git 项目自动规则注入</span></div>
      <div class="panel">
        ${state.projects
          .map((proj) => {
            const names = proj.rules.map((rid) => state.skills.find((s) => s.id === rid)?.name).filter(Boolean);
            return `<div class="list-row">
              <div class="row-icon purple">${ICONS.folder}</div>
              <div class="row-body">
                <div class="row-title">${esc(proj.name)} <span class="pill">${esc(proj.branch)}</span></div>
                <div class="row-sub"><code>${esc(proj.path)}</code> · ${names.length ? '已注入：' + names.map(esc).join('、') : '未关联专属规则'}</div>
              </div>
              <div class="row">
                <span style="font-size:12px;color:var(--muted)">${proj.autoInject ? '自动注入开启' : '已暂停'}</span>
                <button class="switch ${proj.autoInject ? 'on' : ''}" data-act="toggle-proj" data-id="${proj.id}"></button>
              </div>
            </div>`;
          })
          .join('')}
      </div>

      <div class="section-label"><span>本机 MCP 服务目录</span></div>
      <div class="panel">
        ${state.mcpServers
          .map(
            (m) => `<div class="list-row">
              <div class="row-icon ${m.status === 'running' ? 'ok' : ''}">${ICONS.plug}</div>
              <div class="row-body">
                <div class="row-title">${esc(m.name)} <span class="pill">${esc(m.transport)}</span> <span class="pill ${m.status === 'running' ? 'ok' : ''}">${m.status === 'running' ? '运行中' : '已暂停'}</span></div>
                <div class="row-sub">${esc(m.desc)} · <code>${esc(m.cmd)}</code></div>
              </div>
            </div>`
          )
          .join('')}
      </div>
    `;
  }

  function renderSessions(state) {
    const q = (state.sessionQuery || '').trim().toLowerCase();
    const f = state.sessionFilter;
    const list = state.sessions.filter((s) => {
      if (f === 'local' && !s.local) return false;
      if (f === 'cloud' && !s.cloud) return false;
      if (f === 'missing' && s.evidenceStatus !== 'missing') return false;
      return !q || s.title.toLowerCase().includes(q) || s.project.toLowerCase().includes(q) || s.device.toLowerCase().includes(q);
    });
    const active = list.find((s) => s.id === state.selectedSessionId) || list[0];
    const mode = state.sessionViewMode;

    return `
      <div class="heading">
        <div>
          <h1>跨设备会话浏览器</h1>
          <p>合并 MacBook Pro 与 Mac mini 上的多工具会话，支持在终端继续、加密备份与一键纠正。</p>
        </div>
        <input id="client-session-search" class="input" style="width:240px" placeholder="搜索标题、项目或设备..." value="${esc(state.sessionQuery)}" />
      </div>

      <div class="seg">
        <button class="${f === 'all' ? 'active' : ''}" data-act="sess-filter" data-filter="all">全部（${state.sessions.length}）</button>
        <button class="${f === 'local' ? 'active' : ''}" data-act="sess-filter" data-filter="local">本机可用</button>
        <button class="${f === 'cloud' ? 'active' : ''}" data-act="sess-filter" data-filter="cloud">已同步服务端</button>
        <button class="${f === 'missing' ? 'active' : ''}" data-act="sess-filter" data-filter="missing">缺测试证据</button>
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
                  <span style="font-size:11.5px;color:var(--muted)">${esc(s.project)} · ${esc(s.device)}</span>
                  ${s.corrected ? '<span class="pill ok">已纠正</span>' : s.evidenceStatus === 'missing' ? '<span class="pill warn">缺证据</span>' : '<span class="pill ok">已验证</span>'}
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
                    <div style="font-size:12px;color:var(--muted)">${esc(active.tool)} · ${esc(active.device)} · ${active.local ? '本机可用' : '仅服务器'} · ${active.cloud ? '已云端备份' : '仅本机'}</div>
                  </div>
                  <div class="row">
                    <button class="btn btn-primary btn-sm" data-act="open-resume" data-id="${active.id}">${active.local ? '在终端继续' : '取回并继续'}</button>
                    ${active.local && !active.cloud ? `<button class="btn btn-sm" data-act="backup-session" data-id="${active.id}">备份到服务器</button>` : ''}
                    ${active.corrected ? '<span class="pill ok">已记录纠正</span>' : `<button class="btn btn-soft btn-sm" data-act="open-correct" data-id="${active.id}">纠正回答</button>`}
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
                            ${m.toolsUsed ? `<div class="row" style="margin-top:8px">${m.toolsUsed.map((u) => `<span class="pill blue">${esc(u)}</span>`).join('')}</div>` : ''}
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
    const tab = state.skillTab;
    const list = state.skills.filter((s) => (tab === 'installed' ? s.local : s.cloud));
    return `
      <div class="heading">
        <div>
          <h1>技能库（~/.tracemason/skills）</h1>
          <p>管理本机已安装技能与服务端共享资产，支持文件差异比对、按工具软链启用与版本回滚。</p>
        </div>
      </div>

      <div class="seg">
        <button class="${tab === 'installed' ? 'active' : ''}" data-act="skill-tab" data-tab="installed">本机已安装（${state.skills.filter((s) => s.local).length}）</button>
        <button class="${tab === 'server' ? 'active' : ''}" data-act="skill-tab" data-tab="server">服务器技能库（${state.skills.filter((s) => s.cloud).length}）</button>
      </div>

      <div class="skills-grid">
        ${list
          .map(
            (s) => `<div class="skill-card">
              <div class="row-between">
                <div class="row" style="gap:6px">
                  <span class="pill purple">${esc(tab === 'installed' ? s.localVersion : s.version)}</span>
                  ${s.local && !s.synced ? '<span class="pill warn">服务端有新版</span>' : s.local ? '<span class="pill ok">已同步</span>' : '<span class="pill blue">仅服务器</span>'}
                </div>
                ${s.local ? `<button class="switch ${s.active ? 'on' : ''}" data-act="toggle-skill" data-id="${s.id}"></button>` : ''}
              </div>
              <div style="font-size:15px;font-weight:700">${esc(s.name)}</div>
              <div style="font-size:13px;color:var(--ink-2);flex:1">${esc(s.summary)}</div>
              <div style="font-size:11.5px;color:var(--muted)">包含文件：<code>${s.files.map(esc).join(', ')}</code></div>
              <div style="padding-top:10px;border-top:1px solid var(--line);font-size:12px;color:var(--green)">${esc(s.impact)}</div>
              ${
                !s.local
                  ? `<button class="btn btn-primary btn-sm" data-act="install-skill" data-id="${s.id}">安装到本机 ~/.tracemason/skills</button>`
                  : !s.synced
                  ? `<button class="btn btn-primary btn-sm" data-act="open-skill-diff" data-id="${s.id}">比较版本差异并拉取</button>`
                  : ''
              }
            </div>`
          )
          .join('')}
      </div>
    `;
  }

  function renderUsage(state) {
    return `
      <div class="heading">
        <div>
          <h1>本机用量与效率</h1>
          <p>按上游真实返回 usage 统计各开发工具的调用分布、响应延迟与经验生效收益。</p>
        </div>
      </div>

      <div class="grid grid-4" style="margin-bottom:16px">
        <div class="kpi"><div class="kpi-head"><span>今日调用次数</span></div><div class="kpi-val">166</div><div class="kpi-foot">Codex 68 · Claude 41 · Gemini 23</div></div>
        <div class="kpi"><div class="kpi-head"><span>累计 Token 消耗</span></div><div class="kpi-val">248.6 K</div><div class="kpi-foot">缓存命中率 41%</div></div>
        <div class="kpi"><div class="kpi-head"><span>平均首文本延迟</span></div><div class="kpi-val">162 ms</div><div class="kpi-foot">全部经本机网关转发</div></div>
        <div class="kpi"><div class="kpi-head"><span>隐私拦截保护</span></div><div class="kpi-val" style="color:var(--green)">19 次</div><div class="kpi-foot">近 7 天零敏感凭据外泄</div></div>
      </div>

      <div class="panel">
        ${state.providers
          .map(
            (p) => `<div class="list-row">
              <div class="row-icon">${esc(p.vendor[0])}</div>
              <div class="row-body">
                <div class="row-title">${esc(p.name)} <span class="pill">${esc(p.model)}</span></div>
                <div class="row-sub">今日请求 ${p.requestsToday} 次 · 成功率 ${esc(p.successRate)} · 平均延迟 ${p.latencyMs} ms</div>
              </div>
              <span class="pill ok">健康</span>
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
          <p>通过一次性配对码连接私有 TraceMason 服务；支持 30 天设备会话与 7 天密钥安全轮换。</p>
        </div>
        <span class="pill ok">第 ${dev.currentGen} 代密钥生效中</span>
      </div>

      <div class="grid grid-2">
        <div class="panel panel-pad">
          <div style="font-size:15px;font-weight:700;margin-bottom:4px">绑定私有服务</div>
          <div style="font-size:12.5px;color:var(--muted);margin-bottom:12px">设备入口 <code>${esc(dev.gatewayUrl)}</code> · 会话剩余 ${dev.sessionRemainingDays} 天</div>
          <div class="row">
            <input id="client-pair-code" class="input" style="flex:1" placeholder="输入服务端 6 位配对码" value="${esc(latestCode)}" />
            <button class="btn btn-primary" data-act="pair-connect">绑定设备</button>
          </div>
        </div>

        <div class="panel panel-pad">
          <div style="font-size:15px;font-weight:700;margin-bottom:4px">密钥轮换（第 6 天自动续领）</div>
          <div style="font-size:12.5px;color:var(--muted);margin-bottom:12px">续领新代密钥后，须经真实 CLI 验证与审计确认才退役旧代。</div>
          <div class="row">
            <button class="btn btn-sm" data-act="start-rotate" ${dev.pendingGen ? 'disabled' : ''}>续领下一代密钥</button>
            <button class="btn btn-sm btn-primary" data-act="finish-rotate" ${!dev.pendingGen ? 'disabled' : ''}>验证 CLI 并退役旧代</button>
          </div>
        </div>
      </div>

      <div class="panel panel-pad">
        <div style="font-size:14px;font-weight:700;margin-bottom:8px">配对与轮换时间线</div>
        ${dev.history.map((h) => `<div style="font-size:12.5px;color:var(--ink-2);padding:6px 0;border-top:1px solid #edf1f6">${esc(h)}</div>`).join('')}
      </div>
    `;
  }

  function renderDiagnostics(state) {
    const snap = {
      app: 'TraceMason Client Mini',
      build: 32,
      pid: 48291,
      device: state.device.deviceName,
      active_generation: state.device.currentGen,
      tools_ready: Object.values(state.tools).filter((t) => t.status === 'ready').length + '/4',
      synced_skills: state.skills.filter((s) => s.synced).length + '/' + state.skills.length,
    };
    return `
      <div class="heading">
        <div>
          <h1>诊断与本机只读调试（tm-debug）</h1>
          <p>发送虚构凭据探针并按 Request-ID 反查服务端处置；关闭后诊断套接字立即撤除。</p>
        </div>
        <div class="row">
          <button class="btn btn-soft" data-act="privacy-check" data-tool="codex">发送隐私自检探针</button>
          <button class="switch ${state.debugEnabled ? 'on' : ''}" data-act="toggle-debug"></button>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="panel panel-pad">
          <div style="font-size:14px;font-weight:700;margin-bottom:8px">实时运行事件流</div>
          <div class="code-diff">${state.debugEvents.map(esc).join('\n')}</div>
        </div>
        <div class="panel panel-pad">
          <div class="row-between" style="margin-bottom:8px">
            <span style="font-size:14px;font-weight:700">tm-debug JSON 快照</span>
            <span class="pill ${state.debugEnabled ? 'ok' : ''}">${state.debugEnabled ? 'Unix Socket 监听中' : '已撤除'}</span>
          </div>
          ${state.debugEnabled ? `<div class="code-diff">${esc(JSON.stringify(snap, null, 2))}</div>` : '<div style="color:var(--muted);padding:16px 0">只读调试已关闭。</div>'}
        </div>
      </div>
    `;
  }

  global.TMClientViews = {
    render(state) {
      const p = state.clientPage;
      const missingCount = state.sessions.filter((s) => s.evidenceStatus === 'missing' && !s.corrected).length;
      const updateSkillCount = state.skills.filter((s) => !s.synced).length;

      let body = '';
      if (p.startsWith('tool-')) body = renderToolPage(state, p.slice(5));
      else if (p === 'workspace') body = renderWorkspace(state);
      else if (p === 'sessions') body = renderSessions(state);
      else if (p === 'skills') body = renderSkills(state);
      else if (p === 'usage') body = renderUsage(state);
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
            ${Object.values(state.tools)
              .map(
                (t) => `<button class="nav-item ${p === 'tool-' + t.id ? 'active' : ''}" data-act="client-page" data-page="tool-${t.id}">
                  <span class="glyph ${t.cls}">${t.glyph}</span> ${esc(t.name)}
                </button>`
              )
              .join('')}

            <div class="nav-sec">工作资料</div>
            <button class="nav-item ${p === 'sessions' ? 'active' : ''}" data-act="client-page" data-page="sessions">
              ${ICONS.chat} 会话
              ${missingCount ? `<span class="nav-count alert">${missingCount}</span>` : ''}
            </button>
            <button class="nav-item ${p === 'skills' ? 'active' : ''}" data-act="client-page" data-page="skills">
              ${ICONS.spark} 技能库
              ${updateSkillCount ? `<span class="nav-count">${updateSkillCount}</span>` : ''}
            </button>
            <button class="nav-item ${p === 'workspace' ? 'active' : ''}" data-act="client-page" data-page="workspace">
              ${ICONS.folder} 项目与 MCP
            </button>
            <button class="nav-item ${p === 'usage' ? 'active' : ''}" data-act="client-page" data-page="usage">
              ${ICONS.chart} 用量与效率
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
              <span>TraceMason Client Mini · v0.1.3</span>
              <span>已连接私有服务 · macOS 钥匙串保护</span>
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
