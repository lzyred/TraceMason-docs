/* TraceMason Client Mini (macOS Native) — Studio-Grade Granular Views */
(function (global) {
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const ICONS = {
    folder: '<svg class="ico" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    chat: '<svg class="ico" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    spark: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/></svg>',
    chart: '<svg class="ico" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    server: '<svg class="ico" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><line x1="6" y1="6.5" x2="6.01" y2="6.5"/><line x1="6" y1="17.5" x2="6.01" y2="17.5"/></svg>',
    activity: '<svg class="ico" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    check: '<svg class="ico" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
    history: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>',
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
          <p>可执行文件 <code>${esc(tool.binaryPath)}</code> · 配置 <code>${esc(tool.configFile)}</code></p>
        </div>
        <div class="row">
          <button class="btn" data-act="open-restore" data-tool="${tool.id}">${ICONS.history} 恢复点 (${tool.restorePoints.length})</button>
          <button class="btn" data-act="open-provider-editor" data-tool="${tool.id}">${ICONS.plus} 新增线路</button>
          <button class="btn btn-primary" data-act="verify-tool" data-tool="${tool.id}" ${!tool.cliInstalled ? 'disabled' : ''}>${ICONS.check} 验证 CLI</button>
        </div>
      </div>

      ${!tool.cliInstalled ? `
        <div class="panel panel-pad" style="border-color:var(--amber);background:var(--amber-soft)">
          <div class="row-between">
            <div>
              <div style="font-weight:700;font-size:13.5px">尚未检测到本机 ${esc(tool.name)} CLI</div>
              <div style="font-size:12px;color:var(--text-2);margin-top:3px">安装命令：<code>${esc(tool.installCmd)}</code></div>
            </div>
            <button class="btn btn-primary btn-sm" data-act="install-cli" data-tool="${tool.id}">一键安装并检测</button>
          </div>
        </div>` : ''}

      <div class="hero">
        <div class="hero-top">
          <span class="pill ok">${tool.status === 'ready' ? '已就绪 · 隐私闸门开启' : '待重新验证 CLI'}</span>
          <span style="font-size:11.5px;color:#a1a1aa">${esc(tool.checkedAt)}</span>
        </div>
        <h2>${esc(activeProv.name)}</h2>
        <div class="hero-meta">
          <span>模型 <strong>${esc(activeProv.model)}</strong></span>
          <span>首文本 <strong>${esc(activeProv.ttfbMs)} ms</strong></span>
          <span>延迟 <strong>${esc(activeProv.latencyMs)} ms</strong></span>
          <span>生效经验 <strong>${activeSkills.length} 条</strong></span>
          <span>挂载 MCP <strong>${tool.enabledMcp.length} 个</strong></span>
        </div>
        <div class="route-bar">
          <span>${esc(tool.name)}</span>
          <i class="route-line"></i>
          <span>TraceMason 隐私网关 (${esc(activeProv.secretPolicy === 'block' ? '秘密拦截' : '秘密移除')})</span>
          <i class="route-line"></i>
          <span>${esc(activeProv.vendor)}</span>
        </div>
        <div class="hero-actions">
          <button class="btn-hero solid" data-act="open-model-test" data-id="${activeProv.id}">发送模型测试消息</button>
          <button class="btn-hero" data-act="privacy-check" data-tool="${tool.id}">测试网关隐私</button>
          <button class="btn-hero" data-act="open-provider-editor" data-tool="${tool.id}" data-id="${activeProv.id}">编辑配置与源码预览</button>
        </div>
      </div>

      <div class="sec-title"><span>模型供应商线路</span><span style="font-weight:500;color:var(--text-3)">点击编辑可实时预览 config.toml / settings.json 写入差异</span></div>
      <div class="panel">
        ${state.providers.map((p) => {
          const isCur = p.id === tool.activeProviderId;
          return `<div class="list-row ${isCur ? 'selected' : ''}">
            <div class="row-icon">${esc(p.vendor[0])}</div>
            <div class="row-body">
              <div class="row-title">${esc(p.name)} ${isCur ? '<span class="pill ok">当前生效</span>' : ''} <span class="pill">${esc(p.model)}</span></div>
              <div class="row-sub">${esc(p.lastTest)} · <code>${esc(p.proxyUrl)}</code></div>
            </div>
            <div class="row">
              <button class="btn btn-sm" data-act="open-model-test" data-id="${p.id}">测试</button>
              <button class="btn btn-sm" data-act="open-provider-editor" data-tool="${tool.id}" data-id="${p.id}">编辑</button>
              ${isCur ? '' : `<button class="btn btn-sm btn-primary" data-act="apply-switch" data-tool="${tool.id}" data-provider="${p.id}">切换使用</button>`}
            </div>
          </div>`;
        }).join('')}
      </div>

      <div class="grid grid-2">
        <div class="panel panel-pad">
          <div class="row-between" style="margin-bottom:8px"><strong style="font-size:13.5px">已生效经验（Skills）</strong><button class="btn btn-sm" data-act="client-page" data-page="skills">管理全部</button></div>
          ${state.skills.filter((s) => s.local && s.active).map((s) => {
            const on = tool.enabledSkills.includes(s.id);
            return `<div class="row-between" style="padding:8px 0;border-top:1px solid var(--border)">
              <div><div style="font-size:13px;font-weight:600">${esc(s.name)} <span class="pill">${esc(s.localVersion)}</span></div><div style="font-size:11.5px;color:var(--text-3)">${esc(s.scope)}</div></div>
              <button class="switch ${on ? 'on' : ''}" data-act="toggle-tool-skill" data-tool="${tool.id}" data-skill="${s.id}"></button>
            </div>`;
          }).join('')}
        </div>

        <div class="panel panel-pad">
          <div class="row-between" style="margin-bottom:8px"><strong style="font-size:13.5px">已挂载 MCP 服务</strong><button class="btn btn-sm" data-act="client-page" data-page="workspace">配置 MCP</button></div>
          ${state.mcpServers.map((m) => {
            const on = tool.enabledMcp.includes(m.id);
            return `<div class="row-between" style="padding:8px 0;border-top:1px solid var(--border)">
              <div><div style="font-size:13px;font-weight:600">${esc(m.name)} <span class="pill">${esc(m.transport)}</span></div><div style="font-size:11.5px;color:var(--text-3)">${esc(m.desc)}</div></div>
              <button class="switch ${on ? 'on' : ''}" data-act="toggle-tool-mcp" data-tool="${tool.id}" data-mcp="${m.id}"></button>
            </div>`;
          }).join('')}
        </div>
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
        <div><h1>跨设备会话浏览器</h1><p>查看完整多轮对话、折叠工具调用输出、在终端继续，或针对任意一轮回复标记纠正。</p></div>
        <input id="client-session-search" class="input" style="width:230px" placeholder="搜索标题、项目或设备..." value="${esc(state.sessionQuery)}" />
      </div>

      <div class="seg">
        <button class="${f === 'all' ? 'active' : ''}" data-act="sess-filter" data-filter="all">全部 (${state.sessions.length})</button>
        <button class="${f === 'local' ? 'active' : ''}" data-act="sess-filter" data-filter="local">本机可用</button>
        <button class="${f === 'cloud' ? 'active' : ''}" data-act="sess-filter" data-filter="cloud">已云端备份</button>
        <button class="${f === 'missing' ? 'active' : ''}" data-act="sess-filter" data-filter="missing">缺测试证据</button>
      </div>

      <div class="master-detail">
        <div class="panel" style="margin:0">
          ${list.map((s) => `
            <div class="list-row ${active && active.id === s.id ? 'selected' : ''}" style="cursor:pointer;display:block" data-act="pick-session" data-id="${s.id}">
              <div class="row-between" style="margin-bottom:4px"><span class="pill">${esc(s.tool)}</span><span style="font-size:11px;color:var(--text-3)">${esc(s.time)}</span></div>
              <div style="font-weight:600;font-size:13px;margin-bottom:4px">${esc(s.title)}</div>
              <div class="row-between"><span style="font-size:11.5px;color:var(--text-3)">${esc(s.project)} · ${esc(s.device)}</span>${s.corrected ? '<span class="pill ok">已纠正</span>' : s.evidenceStatus === 'missing' ? '<span class="pill warn">缺证据</span>' : '<span class="pill ok">已验证</span>'}</div>
            </div>`).join('')}
        </div>

        <div class="panel panel-pad" style="margin:0">
          ${active ? `
            <div class="row-between" style="padding-bottom:12px;border-bottom:1px solid var(--border);margin-bottom:12px">
              <div>
                <div style="font-size:16px;font-weight:700">${esc(active.title)}</div>
                <div style="font-size:12px;color:var(--text-3)">${esc(active.tool)} · ${esc(active.device)} · 首字节 ${esc(active.ttfb)} · ${active.tokensIn + active.tokensOut} tokens</div>
              </div>
              <div class="row">
                <button class="btn btn-primary btn-sm" data-act="open-resume" data-id="${active.id}">${active.local ? '在终端继续' : '取回并继续'}</button>
                ${active.local && !active.cloud ? `<button class="btn btn-sm" data-act="backup-session" data-id="${active.id}">备份</button>` : ''}
              </div>
            </div>
            <div class="seg" style="margin-bottom:10px">
              <button class="${mode === 'reader' ? 'active' : ''}" data-act="sess-mode" data-mode="reader">对话阅读</button>
              <button class="${mode === 'raw-req' ? 'active' : ''}" data-act="sess-mode" data-mode="raw-req">发送原文</button>
              <button class="${mode === 'raw-res' ? 'active' : ''}" data-act="sess-mode" data-mode="raw-res">返回原文</button>
            </div>
            ${mode === 'reader' ? active.messages.map((m) => `
              <div class="turn-card">
                <div class="turn-head">
                  <strong style="color:var(--text-1)">${m.role === 'user' ? '你' : esc(active.tool)}</strong>
                  <div class="row">
                    ${m.flag ? `<span class="pill danger">${esc(m.flag)}</span>` : ''}
                    <span>${esc(m.time)}</span>
                    ${m.role === 'assistant' ? `<button class="btn btn-sm" data-act="open-correct" data-id="${active.id}">纠正此轮</button>` : ''}
                  </div>
                </div>
                <div class="turn-text">${esc(m.text)}</div>
                ${m.toolDetail ? `
                  <details class="tool-call-box">
                    <summary style="cursor:pointer;font-weight:600">工具调用：<code>${esc(m.toolDetail.name)}</code></summary>
                    <div class="code-box" style="margin-top:8px">${esc(m.toolDetail.output)}</div>
                  </details>` : ''}
              </div>`).join('') : `<div class="code-box">${esc(mode === 'raw-req' ? active.rawReq : active.rawRes)}</div>`}
          ` : '<div style="color:var(--text-3)">暂无匹配会话。</div>'}
        </div>
      </div>
    `;
  }

  function renderSkills(state) {
    const tab = state.skillTab;
    const list = state.skills.filter((s) => (tab === 'installed' ? s.local : s.cloud));
    return `
      <div class="heading"><div><h1>技能库（~/.tracemason/skills）</h1><p>点击任意技能打开右侧详情抽屉，查看完整 SKILL.md、版本差异与逐工具启用状态。</p></div></div>
      <div class="seg">
        <button class="${tab === 'installed' ? 'active' : ''}" data-act="skill-tab" data-tab="installed">本机已安装 (${state.skills.filter((s) => s.local).length})</button>
        <button class="${tab === 'server' ? 'active' : ''}" data-act="skill-tab" data-tab="server">服务器资产库 (${state.skills.filter((s) => s.cloud).length})</button>
      </div>
      <div class="panel">
        ${list.map((s) => `
          <div class="list-row">
            <div class="row-icon">${ICONS.spark}</div>
            <div class="row-body">
              <div class="row-title">${esc(s.name)} <span class="pill purple">${esc(tab === 'installed' ? s.localVersion : s.version)}</span> ${s.local && !s.synced ? '<span class="pill warn">有新版</span>' : s.local ? '<span class="pill ok">已同步</span>' : '<span class="pill blue">仅服务器</span>'}</div>
              <div class="row-sub">${esc(s.summary)} · <span style="color:var(--green)">${esc(s.impact)}</span></div>
            </div>
            <div class="row">
              <button class="btn btn-sm" data-act="open-skill-inspector" data-id="${s.id}">详情与版本</button>
              ${!s.local ? `<button class="btn btn-sm btn-primary" data-act="install-skill" data-id="${s.id}">安装</button>` : `<button class="switch ${s.active ? 'on' : ''}" data-act="toggle-skill" data-id="${s.id}"></button>`}
            </div>
          </div>`).join('')}
      </div>
    `;
  }

  function renderWorkspace(state) {
    return `
      <div class="heading"><div><h1>项目规则注入与 MCP</h1><p>按本机 Git 仓库自动下发经过验证的经验规约，并集中管理 MCP 扩展。</p></div></div>
      <div class="sec-title"><span>Git 项目自动规则注入</span></div>
      <div class="panel">
        ${state.projects.map((p) => {
          const names = p.rules.map((rid) => state.skills.find((s) => s.id === rid)?.name).filter(Boolean);
          return `<div class="list-row">
            <div class="row-icon">${ICONS.folder}</div>
            <div class="row-body">
              <div class="row-title">${esc(p.name)} <span class="pill">${esc(p.branch)}</span></div>
              <div class="row-sub"><code>${esc(p.path)}</code> · ${names.length ? '已注入：' + names.map(esc).join('、') : '未关联专属经验'}</div>
            </div>
            <button class="switch ${p.autoInject ? 'on' : ''}" data-act="toggle-proj" data-id="${p.id}"></button>
          </div>`;
        }).join('')}
      </div>
      <div class="sec-title"><span>本机 MCP 服务目录</span></div>
      <div class="panel">
        ${state.mcpServers.map((m) => `
          <div class="list-row">
            <div class="row-icon">${ICONS.plug}</div>
            <div class="row-body">
              <div class="row-title">${esc(m.name)} <span class="pill">${esc(m.transport)}</span> <span class="pill ${m.status === 'running' ? 'ok' : ''}">${m.status === 'running' ? '运行中' : '已暂停'}</span></div>
              <div class="row-sub">${esc(m.desc)} · <code>${esc(m.cmd)}</code></div>
            </div>
          </div>`).join('')}
      </div>
    `;
  }

  function renderUsage(state) {
    return `
      <div class="heading"><div><h1>本机用量与效率</h1><p>按上游真实 usage 统计各工具调用量、缓存命中率与延迟分布。</p></div></div>
      <div class="grid grid-4" style="margin-bottom:14px">
        <div class="kpi"><div class="kpi-label">今日调用</div><div class="kpi-val">166</div><div class="kpi-sub">Codex 68 · Claude 41 · Gemini 23</div></div>
        <div class="kpi"><div class="kpi-label">Token 消耗</div><div class="kpi-val">248.6K</div><div class="kpi-sub">缓存命中率 41%</div></div>
        <div class="kpi"><div class="kpi-label">平均首文本</div><div class="kpi-val">152 ms</div><div class="kpi-sub">全量走本机网关</div></div>
        <div class="kpi"><div class="kpi-label">隐私拦截</div><div class="kpi-val" style="color:var(--green)">19 次</div><div class="kpi-sub">近 7 天零凭据外泄</div></div>
      </div>
      <div class="panel">
        ${state.providers.map((p) => `
          <div class="list-row">
            <div class="row-icon">${esc(p.vendor[0])}</div>
            <div class="row-body">
              <div class="row-title">${esc(p.name)} <span class="pill">${esc(p.model)}</span></div>
              <div class="row-sub">今日 ${p.requestsToday} 次 · ${esc(p.tokensToday)} tokens · 成功率 ${esc(p.successRate)} · 首文本 ${p.ttfbMs} ms</div>
            </div>
            <span class="pill ok">健康</span>
          </div>`).join('')}
      </div>
    `;
  }

  function renderServer(state) {
    const dev = state.device;
    const code = dev.pairingCodes.find((c) => !c.used)?.code || '';
    return `
      <div class="heading"><div><h1>设备与服务器（R10 网关设备身份）</h1><p>通过一次性 6 位配对码连接私有服务，支持 30 天设备会话与 7 天密钥安全轮换。</p></div><span class="pill ok">第 ${dev.currentGen} 代密钥生效中</span></div>
      <div class="grid grid-2">
        <div class="panel panel-pad">
          <div style="font-weight:700;margin-bottom:4px">绑定私有服务</div>
          <div style="font-size:12px;color:var(--text-3);margin-bottom:10px">设备入口 <code>${esc(dev.gatewayUrl)}</code> · 会话剩余 ${dev.sessionRemainingDays} 天</div>
          <div class="row"><input id="client-pair-code" class="input" style="flex:1" value="${esc(code)}" placeholder="输入 6 位配对码" /><button class="btn btn-primary" data-act="pair-connect">绑定</button></div>
        </div>
        <div class="panel panel-pad">
          <div style="font-weight:700;margin-bottom:4px">密钥轮换（第 6 天自动续领）</div>
          <div style="font-size:12px;color:var(--text-3);margin-bottom:10px">续领后必须经真实 CLI 返回预期正文且服务端审计确认，才退役旧代。</div>
          <div class="row">
            <button class="btn btn-sm" data-act="start-rotate" ${dev.pendingGen ? 'disabled' : ''}>续领下一代</button>
            <button class="btn btn-sm btn-primary" data-act="finish-rotate" ${!dev.pendingGen ? 'disabled' : ''}>验证 CLI 并退役旧代</button>
          </div>
        </div>
      </div>
      <div class="panel panel-pad">
        <div style="font-weight:700;margin-bottom:8px">配对与轮换时间线</div>
        ${dev.history.map((h) => `<div style="font-size:12.5px;color:var(--text-2);padding:6px 0;border-top:1px solid var(--border)">${esc(h)}</div>`).join('')}
      </div>
    `;
  }

  function renderDiagnostics(state) {
    const snap = { app: 'TraceMason Client Mini', build: 32, pid: 48291, device: state.device.deviceName, active_gen: state.device.currentGen, tools_ready: Object.values(state.tools).filter((t) => t.status === 'ready').length + '/4' };
    return `
      <div class="heading"><div><h1>诊断与只读调试（tm-debug）</h1><p>发送隐私探针并关联服务端审计；关闭开关后立即撤除诊断套接字。</p></div><div class="row"><button class="btn btn-sm" data-act="privacy-check" data-tool="codex">发送隐私探针</button><button class="switch ${state.debugEnabled ? 'on' : ''}" data-act="toggle-debug"></button></div></div>
      <div class="grid grid-2">
        <div class="panel panel-pad"><div style="font-weight:700;margin-bottom:8px">实时事件流</div><div class="code-box">${state.debugEvents.map(esc).join('\n')}</div></div>
        <div class="panel panel-pad"><div class="row-between" style="margin-bottom:8px"><strong>tm-debug 快照</strong><span class="pill ${state.debugEnabled ? 'ok' : ''}">${state.debugEnabled ? '监听中' : '已撤除'}</span></div>${state.debugEnabled ? `<div class="code-box">${esc(JSON.stringify(snap, null, 2))}</div>` : '<div style="color:var(--text-3)">已关闭。</div>'}</div>
      </div>
    `;
  }

  global.TMClientViews = {
    render(state) {
      const p = state.clientPage;
      const missingCount = state.sessions.filter((s) => s.evidenceStatus === 'missing' && !s.corrected).length;
      const updateSkills = state.skills.filter((s) => !s.synced).length;
      let body = '';
      if (p.startsWith('tool-')) body = renderToolPage(state, p.slice(5));
      else if (p === 'sessions') body = renderSessions(state);
      else if (p === 'skills') body = renderSkills(state);
      else if (p === 'workspace') body = renderWorkspace(state);
      else if (p === 'usage') body = renderUsage(state);
      else if (p === 'server') body = renderServer(state);
      else body = renderDiagnostics(state);

      return `
        <div class="shell">
          <aside class="sidebar">
            <div class="lights"><i></i><i></i><i></i></div>
            <div class="app-brand"><div class="app-logo">Tm</div><div><strong>TraceMason</strong><span>Client Mini · macOS</span></div></div>
            <div class="nav-sec">开发工具</div>
            ${Object.values(state.tools).map((t) => `<button class="nav-item ${p === 'tool-' + t.id ? 'active' : ''}" data-act="client-page" data-page="tool-${t.id}"><span class="glyph ${t.cls}">${t.glyph}</span> ${esc(t.name)}</button>`).join('')}
            <div class="nav-sec">工作资料</div>
            <button class="nav-item ${p === 'sessions' ? 'active' : ''}" data-act="client-page" data-page="sessions">${ICONS.chat} 会话 ${missingCount ? `<span class="nav-badge alert">${missingCount}</span>` : ''}</button>
            <button class="nav-item ${p === 'skills' ? 'active' : ''}" data-act="client-page" data-page="skills">${ICONS.spark} 技能库 ${updateSkills ? `<span class="nav-badge">${updateSkills}</span>` : ''}</button>
            <button class="nav-item ${p === 'workspace' ? 'active' : ''}" data-act="client-page" data-page="workspace">${ICONS.folder} 项目与 MCP</button>
            <button class="nav-item ${p === 'usage' ? 'active' : ''}" data-act="client-page" data-page="usage">${ICONS.chart} 用量与效率</button>
            <div class="side-bottom">
              <button class="nav-item ${p === 'server' ? 'active' : ''}" data-act="client-page" data-page="server">${ICONS.server} 设备与服务器</button>
              <button class="nav-item ${p === 'diagnostics' ? 'active' : ''}" data-act="client-page" data-page="diagnostics">${ICONS.activity} 诊断与 Debug</button>
              <div class="device-pill"><i class="dot-live"></i><span>MacBook Pro · 第 ${state.device.currentGen} 代</span></div>
            </div>
          </aside>
          <section class="work">
            <header class="work-head"><span>TraceMason Client Mini</span><span>已加密连接 · macOS 钥匙串</span></header>
            <main class="work-main"><div class="work-wrap">${body}</div></main>
          </section>
        </div>
      `;
    },
  };
})(window);
