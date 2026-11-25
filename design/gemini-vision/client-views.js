/* TraceMason Client Mini (macOS Native Surface) Views */
(function (global) {
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderTools(state) {
    const tool = state.tools[state.selectedTool];
    const activeProv = state.providers.find((p) => p.id === tool.activeProviderId) || state.providers[0];
    const linkedSkills = state.skills.filter((s) => s.status === 'active' && tool.linkedSkills.includes(s.id));

    return `
      <div class="page-header">
        <div>
          <h1>开发工具与线路管家</h1>
          <p>统一纳管 Codex、Claude Code、Gemini CLI 的本机配置；由 Rust config-editor 原子写入，凭据存入 macOS 钥匙串。</p>
        </div>
        <div class="row">
          <button class="btn" data-act="run-readiness" data-tool="${tool.id}">⚡ 隔离验证 CLI</button>
          <button class="btn btn-primary" data-act="sim-task" data-tool="${tool.id}">▶ 模拟运行一次开发任务</button>
        </div>
      </div>

      <div class="subtabs">
        ${Object.values(state.tools)
          .map(
            (t) => `<button class="subtab ${t.id === state.selectedTool ? 'active' : ''}" data-act="select-tool" data-tool="${t.id}">
              ${esc(t.name)} ${t.readiness === 'pass' ? '●' : '◐'}
            </button>`
          )
          .join('')}
      </div>

      <div class="grid grid-3" style="margin-bottom:14px">
        <div class="kpi">
          <div class="kpi-label">本机配置文件</div>
          <div class="kpi-val" style="font-size:15px;margin-top:8px"><code>${esc(tool.configPath)}</code></div>
          <div class="kpi-meta">${esc(tool.cliVersion)}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">CLI 隔离冒烟状态</div>
          <div class="kpi-val" style="font-size:16px;margin-top:8px">
            <span class="badge ${tool.readiness === 'pass' ? 'ok' : 'warn'}">${tool.readiness === 'pass' ? '已验证通过' : '待重新验证'}</span>
          </div>
          <div class="kpi-meta">${esc(tool.lastCheck)}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">当前动态注入经验 (Skills)</div>
          <div class="kpi-val" style="font-size:20px">${linkedSkills.length} 条</div>
          <div class="kpi-meta">${linkedSkills.length ? linkedSkills.map((s) => esc(s.name)).join(' · ') : '尚未注入，可前往「技能库」软链'}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">供应商线路切换（均经 TraceMason 隐私闸门出站）</h2>
            <div class="card-sub">当前生效：<b>${esc(activeProv.name)}</b> · 代理地址 <code>${esc(activeProv.proxyPath)}</code></div>
          </div>
          <div class="row">
            ${tool.previousProviderId ? `<button class="btn btn-sm" data-act="rollback-tool" data-tool="${tool.id}">↩ 切回上一恢复点</button>` : ''}
            <button class="btn btn-sm btn-danger" data-act="send-probe" data-tool="${tool.id}">🛡️ 发送隐私探针测试</button>
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>线路名称</th><th>协议与模型</th><th>服务端隐私策略</th><th>延迟</th><th>操作</th></tr>
            </thead>
            <tbody>
              ${state.providers
                .map((p) => {
                  const isActive = p.id === tool.activeProviderId;
                  return `<tr>
                    <td><b>${esc(p.name)}</b><br><small style="color:var(--text-muted)"><code>${esc(p.proxyPath)}</code></small></td>
                    <td>${esc(p.protocol)}<br><span class="badge">${esc(p.model)}</span></td>
                    <td>秘密：<b>${p.secretPolicy === 'block' ? '拦截' : '脱敏'}</b> · 身份：<b>${p.identityPolicy === 'alias' ? '别名化' : '拦截'}</b></td>
                    <td>${p.latencyMs}ms</td>
                    <td>
                      ${
                        isActive
                          ? '<span class="badge ok">当前生效</span>'
                          : `<button class="btn btn-sm btn-primary" data-act="preview-switch" data-tool="${tool.id}" data-provider="${p.id}">预览 Diff 并切换</button>`
                      }
                    </td>
                  </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      ${
        state.diffPreviewTool && state.diffPreviewTool.toolId === tool.id
          ? (() => {
              const nextProv = state.providers.find((p) => p.id === state.diffPreviewTool.providerId);
              return `<div class="card" style="border-color:var(--accent);background:#f8fbff">
                <div class="card-head">
                  <h2 class="card-title">配置变更预览（${esc(tool.configPath)}）</h2>
                  <div class="row">
                    <button class="btn btn-sm" data-act="cancel-diff">取消</button>
                    <button class="btn btn-sm btn-primary" data-act="apply-switch" data-tool="${tool.id}" data-provider="${nextProv.id}">确认原子写入</button>
                  </div>
                </div>
                <pre class="code"><span class="diff-meta">--- ${esc(tool.configPath)} (当前配置 · 自动保存恢复点)</span>
<span class="diff-meta">+++ ${esc(tool.configPath)} (目标线路 · Rust config-editor 增量补丁)</span>
<span class="diff-del">- base_url = "${esc(activeProv.proxyPath)}"</span>
<span class="diff-del">- model = "${esc(activeProv.model)}"</span>
<span class="diff-add">+ base_url = "${esc(nextProv.proxyPath)}"</span>
<span class="diff-add">+ model = "${esc(nextProv.model)}"</span>
# 其余用户自定义字段与注释原位保留</pre>
              </div>`;
            })()
          : ''
      }
    `;
  }

  function renderDevice(state) {
    const dev = state.device;
    const latestCode = dev.issuedCodes.find((c) => !c.used)?.code || '';
    return `
      <div class="page-header">
        <div>
          <h1>设备与服务器（网关设备身份 · R10）</h1>
          <p>通过一次性激活码与私有 TraceMason-Service 配对，维护 30 天设备会话与 7 天单调递增密钥轮换。</p>
        </div>
        <span class="badge ${dev.paired ? 'ok' : 'warn'}">${dev.paired ? '已配对 · Gen-' + dev.currentGen + ' 生效中' : '未配对 · 等待激活码'}</span>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <h2 class="card-title">1. 设备入口与一次性激活码绑定</h2>
          <p class="card-sub" style="margin-bottom:12px">默认连接服务端设备端口 <code>${esc(dev.gatewayUrl)}</code>（与管理端 8766 隔离）。</p>
          <div style="margin-bottom:10px">
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">一次性激活码（有效期 1 小时）</label>
            <div class="row">
              <input id="activation-code-input" class="input" style="flex:1" placeholder="例如 TM-ACT-7492" value="${esc(latestCode)}" />
              <button class="btn btn-primary" data-act="pair-device">立即绑定配对</button>
            </div>
          </div>
          <p style="font-size:12px;color:var(--text-secondary);margin:6px 0 0">
            提示：可在「服务端 → 系统管理 → 设备接入」签发新激活码，或直接使用当前有效码 <code>${esc(latestCode || '请在服务端签发')}</code>。
          </p>
        </div>

        <div class="card">
          <h2 class="card-title">2. 第 6 天无感轮换与真实 CLI 验收</h2>
          <p class="card-sub" style="margin-bottom:12px">续领新代密钥后，必须等真实 CLI 返回预期正文且服务端审计确认成功转发，才退役旧代。</p>
          <div class="row" style="margin-bottom:12px">
            <span class="badge accent">当前生效代：${dev.currentGen ? 'Gen-' + dev.currentGen : '无'}</span>
            <span class="badge ${dev.pendingGen ? 'warn' : ''}">待确认代：${dev.pendingGen ? 'Gen-' + dev.pendingGen : '无'}</span>
            <span class="badge">会话剩余：${dev.sessionExpiresDays} 天</span>
          </div>
          <div class="row">
            <button class="btn" data-act="sim-day6" ${!dev.paired || dev.pendingGen ? 'disabled' : ''}>🕒 模拟第 6 天续领新代</button>
            <button class="btn btn-success" data-act="confirm-rotate" ${!dev.pendingGen ? 'disabled' : ''}>✅ 执行 CLI 验收并退役旧代</button>
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">设备配对与轮换时间线</h2>
        <pre class="code">${dev.rotationLog.map(esc).join('\n')}</pre>
      </div>
    `;
  }

  function renderSessions(state) {
    const q = (state.sessionSearch || '').trim().toLowerCase();
    const list = state.sessions.filter(
      (s) => !q || s.title.toLowerCase().includes(q) || s.project.toLowerCase().includes(q) || s.turns.some((t) => t.text.toLowerCase().includes(q))
    );
    const active = list.find((s) => s.id === state.selectedSessionId) || list[0];

    return `
      <div class="page-header">
        <div>
          <h1>跨工具会话浏览器 & 纠偏捕获</h1>
          <p>合并 Codex、Claude Code、Gemini CLI 的本机与云端会话；在阅读器中一键标记模型偏差，直接进入服务端经验提炼链路。</p>
        </div>
        <input id="session-search" class="input" style="width:260px" placeholder="按标题、项目或正文全文搜索..." value="${esc(state.sessionSearch)}" />
      </div>

      <div class="grid" style="grid-template-columns: 300px 1fr; align-items:start">
        <div class="card" style="padding:10px">
          ${list
            .map(
              (s) => `<div data-act="select-session" data-id="${s.id}" style="padding:10px;border-radius:8px;cursor:pointer;margin-bottom:6px;border:1px solid ${
                active && active.id === s.id ? 'var(--accent)' : 'transparent'
              };background:${active && active.id === s.id ? 'var(--accent-soft)' : '#fafbfd'}">
                <div class="row-between" style="margin-bottom:4px">
                  <span class="badge">${esc(s.tool.toUpperCase())}</span>
                  <small style="color:var(--text-muted)">${esc(s.time)}</small>
                </div>
                <div style="font-weight:600;font-size:13px;margin-bottom:4px">${esc(s.title)}</div>
                <div class="row">
                  <small style="color:var(--text-secondary)">${esc(s.project)}</small>
                  ${s.hasOverclaim ? '<span class="badge danger">疑似虚假完成</span>' : '<span class="badge ok">含验证证据</span>'}
                </div>
              </div>`
            )
            .join('')}
        </div>

        <div class="card">
          ${
            active
              ? `<div class="card-head">
                  <div>
                    <h2 class="card-title">${esc(active.title)}</h2>
                    <div class="card-sub">工具：${esc(active.tool.toUpperCase())} · 项目：${esc(active.project)} · 同步状态：${active.synced ? '已与服务端同步' : '仅本机'}</div>
                  </div>
                </div>
                ${active.turns
                  .map(
                    (turn) => `<div class="turn ${turn.role} ${turn.overclaim ? 'overclaim' : ''}">
                      <div class="turn-head">
                        <span><b>${turn.role === 'user' ? '👤 开发者' : '🤖 Agent 回复'}</b> · <code>${esc(turn.eventId)}</code></span>
                        <span>${esc(turn.time)} ${turn.overclaim ? '<span class="badge danger">⚠️ Overclaim 告警：改了代码但 tests_run=0</span>' : ''}</span>
                      </div>
                      <div style="white-space:pre-wrap;margin-bottom:8px">${esc(turn.text)}</div>
                      ${
                        turn.toolCalls
                          ? `<div class="row" style="margin-bottom:8px">${turn.toolCalls.map((tc) => `<span class="badge accent">🔧 ${esc(tc)}</span>`).join('')}</div>`
                          : ''
                      }
                      ${
                        turn.rawJson
                          ? `<details><summary style="cursor:pointer;font-size:12px;color:var(--text-secondary)">查看上游原始元数据 / SSE 合并载荷</summary><pre class="code">${esc(turn.rawJson)}</pre></details>`
                          : ''
                      }
                      ${
                        turn.role === 'assistant' && turn.overclaim
                          ? `<div style="margin-top:10px;padding-top:10px;border-top:1px dashed #fca5a5">
                              ${
                                active.feedbackCaptured
                                  ? `<span class="badge ok">✅ 已捕获纠偏并同步至服务端「质量评估 → 反馈与返工」</span>`
                                  : `<div class="row">
                                      <input id="corr-input-${turn.eventId}" class="input" style="flex:1" value="只改了代码，还没有验证。请不要直接告诉我任务完成。" />
                                      <button class="btn btn-danger btn-sm" data-act="capture-correction" data-session="${active.id}" data-event="${turn.eventId}">📌 标记纠偏并送往提炼</button>
                                    </div>`
                              }
                            </div>`
                          : ''
                      }
                    </div>`
                  )
                  .join('')}`
              : '<p style="color:var(--text-muted)">没有匹配的会话记录。</p>'
          }
        </div>
      </div>
    `;
  }

  function renderSkills(state) {
    const tool = state.tools[state.selectedTool];
    return `
      <div class="page-header">
        <div>
          <h1>本机技能库（~/.tracemason/skills）</h1>
          <p>将服务端经 A/B 实验验证通过的经验 Skill 同步至本机，按工具目录软链动态注入，杜绝“重复教 AI 同一个问题”。</p>
        </div>
        <span class="badge accent">当前注入目标：${esc(tool.name)}</span>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Skill 名称与版本</th><th>来源证据与效果</th><th>本机同步状态</th><th>操作</th></tr>
            </thead>
            <tbody>
              ${state.skills
                .map((s) => {
                  const linked = tool.linkedSkills.includes(s.id);
                  return `<tr>
                    <td>
                      <b>${esc(s.name)}</b> <span class="badge purple">${esc(s.version)}</span>
                      <div style="font-size:12px;color:var(--text-secondary);margin-top:4px">${esc(s.content)}</div>
                    </td>
                    <td>
                      <span class="badge">来源 ${esc(s.source)}</span>
                      <div style="font-size:12px;color:var(--success);margin-top:4px">${esc(s.effectRate)}</div>
                    </td>
                    <td>
                      <span class="badge ${s.syncedLocal ? 'ok' : 'warn'}">${s.syncedLocal ? '已同步 ~/.tracemason/skills' : '云端有新版本待拉取'}</span>
                      ${s.status === 'disabled' ? '<br><span class="badge danger" style="margin-top:4px">服务端已停用</span>' : ''}
                    </td>
                    <td>
                      ${
                        linked
                          ? `<span class="badge ok">已注入 ${esc(tool.name)}</span>`
                          : `<button class="btn btn-sm btn-primary" data-act="sync-skill" data-skill="${s.id}" data-tool="${tool.id}" ${s.status !== 'active' ? 'disabled' : ''}>⬇ 同步并注入 ${esc(tool.name)}</button>`
                      }
                    </td>
                  </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderDebug(state) {
    const snap = global.TM.getDebugSnapshot();
    const recentAudits = state.audits.slice(0, 3);
    return `
      <div class="page-header">
        <div>
          <h1>隐私探针 & 本机只读调试（tm-debug）</h1>
          <p>主动发送虚构凭据探针并按 Request-ID 反查服务端处置；启用后同一 macOS 用户可通过 Unix Socket 读取客户端运行快照。</p>
        </div>
        <div class="row">
          <button class="btn btn-danger" data-act="send-probe" data-tool="${state.selectedTool}">🛡️ 立即发送虚构凭据探针</button>
          <button class="btn" data-act="toggle-debug">${state.debugEnabled ? '关闭 tm-debug 套接字' : '启用 tm-debug 套接字'}</button>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <h2 class="card-title">最近关联的服务端审计处置（按 Request-ID 反查）</h2>
          ${recentAudits
            .map(
              (a) => `<div style="padding:10px;border:1px solid var(--border);border-radius:8px;margin-bottom:8px">
                <div class="row-between">
                  <code>${esc(a.reqId)}</code>
                  <span class="badge ${a.action === 'blocked' ? 'danger' : 'ok'}">${esc(a.statusText)}</span>
                </div>
                <div style="font-size:12px;color:var(--text-secondary);margin-top:4px">风险类别：${esc(a.riskType)} · 规则：<code>${esc(a.rule)}</code></div>
              </div>`
            )
            .join('')}
        </div>

        <div class="card">
          <div class="card-head">
            <h2 class="card-title">tm-debug 实时 JSON 快照</h2>
            <span class="badge ${state.debugEnabled ? 'ok' : 'warn'}">${state.debugEnabled ? 'Unix Socket 监听中' : '套接字已撤除'}</span>
          </div>
          ${
            state.debugEnabled
              ? `<pre class="code">${esc(JSON.stringify(snap, null, 2))}</pre>`
              : '<p style="color:var(--text-muted)">本机只读调试已关闭，诊断套接字已安全撤除。</p>'
          }
        </div>
      </div>
    `;
  }

  global.TMClientViews = {
    render(state) {
      const unlinkedSkills = state.skills.filter((s) => s.status === 'active' && !s.syncedLocal).length;
      const navItems = [
        { id: 'tools', label: '🛠️ 开发工具', pill: '' },
        { id: 'device', label: '🔐 设备与服务器', pill: state.device.paired ? '' : '未配对' },
        { id: 'sessions', label: '💬 会话浏览器', pill: state.sessions.filter((s) => s.hasOverclaim && !s.feedbackCaptured).length || '' },
        { id: 'skills', label: '📚 技能库', pill: unlinkedSkills ? `新 ${unlinkedSkills}` : '' },
        { id: 'debug', label: '🩺 探针与 Debug', pill: '' },
      ];

      let content = '';
      if (state.clientTab === 'tools') content = renderTools(state);
      else if (state.clientTab === 'device') content = renderDevice(state);
      else if (state.clientTab === 'sessions') content = renderSessions(state);
      else if (state.clientTab === 'skills') content = renderSkills(state);
      else content = renderDebug(state);

      return `
        <div class="shell">
          <aside class="sidebar">
            <div class="window-dots"><span class="dot dot-r"></span><span class="dot dot-y"></span><span class="dot dot-g"></span></div>
            <div class="side-head">
              <div class="side-head-title">TraceMason Client Mini</div>
              <div class="side-head-sub">macOS 13+ · Universal · v0.1.3</div>
            </div>
            <div class="nav-group">
              <div class="nav-group-label">本机工作区</div>
              ${navItems
                .map(
                  (item) => `<button class="nav-btn ${state.clientTab === item.id ? 'active' : ''}" data-act="client-tab" data-tab="${item.id}">
                    <span>${item.label}</span>
                    ${item.pill ? `<span class="nav-pill ${item.id === 'skills' ? 'info' : ''}">${item.pill}</span>` : ''}
                  </button>`
                )
                .join('')}
            </div>
            <div class="side-footer">
              <div>网关状态：<b>${state.device.paired ? '🟢 Gen-' + state.device.currentGen + ' 已连接' : '🟠 待激活'}</b></div>
              <div style="margin-top:3px">凭据存储：macOS 钥匙串</div>
            </div>
          </aside>
          <main class="main">${content}</main>
        </div>
      `;
    },
  };
})(window);
