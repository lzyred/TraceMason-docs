/* TraceMason Core Service (Web Governance & Experience Hub) Views */
(function (global) {
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderOverview(state) {
    const blockedCount = state.audits.filter((a) => a.action === 'blocked').length;
    const newFbCount = state.feedbacks.filter((f) => f.status === 'new').length;
    const pendingExpCount = state.candidates.filter((c) => c.experimentStatus === 'pending').length;
    const activeSkillsCount = state.skills.filter((s) => s.status === 'active').length;

    return `
      <div class="page-header">
        <div>
          <h1>工作概览（TraceMason 治理与经验中枢）</h1>
          <p>连接本机客户端出站网关、隐私防御闸门、质量纠偏评估与可验证经验进化闭环。</p>
        </div>
        <span class="badge ok">● 服务健康 · ${esc(state.ops.ports)}</span>
      </div>

      <div class="grid grid-4" style="margin-bottom:16px">
        <div class="kpi">
          <div class="kpi-label">隐私闸门待处理拦截</div>
          <div class="kpi-val" style="color:${blockedCount ? 'var(--danger)' : 'var(--success)'}">${blockedCount}</div>
          <div class="kpi-meta">所有出站强制过 Transport.request</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">待提炼显式纠偏</div>
          <div class="kpi-val" style="color:var(--accent)">${newFbCount}</div>
          <div class="kpi-meta">来自多工具会话阅读器捕获</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">待验证候选经验</div>
          <div class="kpi-val" style="color:var(--purple)">${pendingExpCount}</div>
          <div class="kpi-meta">需通过无规则/有规则 A/B 对照</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">全网生效 Skill 资产</div>
          <div class="kpi-val" style="color:var(--success)">${activeSkillsCount}</div>
          <div class="kpi-meta">同族单一生效 · 来源可查 · 可撤销</div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">待处理事项队列（一键直达闭环处理）</h2>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>类型</th><th>摘要与证据来源</th><th>状态</th><th>快捷处理</th></tr></thead>
            <tbody>
              ${state.audits
                .filter((a) => a.action === 'blocked')
                .map(
                  (a) => `<tr>
                    <td><span class="badge danger">隐私拦截</span></td>
                    <td><code>${esc(a.reqId)}</code> · ${esc(a.riskType)}（工具：${esc(a.tool.toUpperCase())}）</td>
                    <td>${esc(a.statusText)}</td>
                    <td><button class="btn btn-sm btn-primary" data-act="service-tab" data-tab="audit" data-sub="privacy">前往隐私工作台</button></td>
                  </tr>`
                )
                .join('')}
              ${state.feedbacks
                .filter((f) => f.status === 'new')
                .map(
                  (f) => `<tr>
                    <td><span class="badge accent">用户纠偏</span></td>
                    <td><code>${esc(f.eventId)}</code> · 「${esc(f.userQuote)}」</td>
                    <td>待提炼为有边界候选规则</td>
                    <td><button class="btn btn-sm btn-primary" data-act="promote-fb" data-id="${f.id}">一键提炼为候选经验</button></td>
                  </tr>`
                )
                .join('')}
              ${state.candidates
                .filter((c) => !c.publishedSkillId)
                .map(
                  (c) => `<tr>
                    <td><span class="badge purple">经验实验</span></td>
                    <td><code>${esc(c.id)}</code> · ${esc(c.title)}</td>
                    <td>${c.experimentStatus === 'passed' ? 'A/B 实验已通过，待发布' : '待运行 A/B 对照实验'}</td>
                    <td><button class="btn btn-sm btn-primary" data-act="service-tab" data-tab="evolution" data-sub="experiments">进入 A/B 验证场</button></td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderAudit(state) {
    const sub = state.serviceSubTab.audit;
    return `
      <div class="page-header">
        <div>
          <h1>使用审计 & 隐私外发防护工作台</h1>
          <p>支持 OpenAI/Codex、DeepSeek、Claude 三种文本 JSON 协议；不可审查上传与压缩载荷直接拒止，绝不自动重试原客户端。</p>
        </div>
      </div>

      <div class="subtabs">
        <button class="subtab ${sub === 'privacy' ? 'active' : ''}" data-act="service-tab" data-tab="audit" data-sub="privacy">🛡️ 隐私防护闸门（${state.audits.length}）</button>
        <button class="subtab ${sub === 'sessions' ? 'active' : ''}" data-act="service-tab" data-tab="audit" data-sub="sessions">📑 全量会话与原文审计（${state.sessions.length}）</button>
      </div>

      ${
        sub === 'privacy'
          ? state.audits
              .map(
                (a) => `<div class="card">
                  <div class="card-head">
                    <div>
                      <span class="badge ${a.action === 'blocked' ? 'danger' : 'ok'}">${esc(a.statusText)}</span>
                      <strong style="margin-left:8px">${esc(a.riskType)}</strong>
                      <code style="margin-left:8px">${esc(a.reqId)}</code>
                    </div>
                    <div class="row">
                      <small style="color:var(--text-muted)">${esc(a.time)} · ${esc(a.tool.toUpperCase())} · 规则 <code>${esc(a.rule)}</code></small>
                      ${
                        a.action === 'blocked' && a.rule !== 'format.unsupported_binary'
                          ? `<button class="btn btn-sm btn-success" data-act="resolve-audit" data-id="${a.reqId}" data-decision="release">✓ 领取脱敏候选并放行</button>
                             <button class="btn btn-sm btn-danger" data-act="resolve-audit" data-id="${a.reqId}" data-decision="block">✕ 保持阻断</button>`
                          : ''
                      }
                    </div>
                  </div>
                  <div class="grid grid-2">
                    <div>
                      <div style="font-size:12px;font-weight:700;color:var(--danger);margin-bottom:4px">拦截前原文（仅留存本机加密库，未外发）</div>
                      <pre class="code">${esc(a.rawSnippet)}</pre>
                    </div>
                    <div>
                      <div style="font-size:12px;font-weight:700;color:var(--success);margin-bottom:4px">脱敏/别名化后候选载荷</div>
                      <pre class="code">${esc(a.redactedSnippet)}</pre>
                    </div>
                  </div>
                </div>`
              )
              .join('')
          : `<div class="card">
              <div class="table-wrap">
                <table>
                  <thead><tr><th>会话 ID</th><th>标题与项目</th><th>工具</th><th>Overclaim 监测</th><th>操作</th></tr></thead>
                  <tbody>
                    ${state.sessions
                      .map(
                        (s) => `<tr>
                          <td><code>${esc(s.id)}</code></td>
                          <td><b>${esc(s.title)}</b><br><small style="color:var(--text-muted)">${esc(s.project)}</small></td>
                          <td><span class="badge">${esc(s.tool.toUpperCase())}</span></td>
                          <td>${s.hasOverclaim ? '<span class="badge danger">⚠️ 检测到无证据完成声明</span>' : '<span class="badge ok">✅ 附带真实测试证据</span>'}</td>
                          <td><button class="btn btn-sm" data-act="jump-client-session" data-id="${s.id}">在阅读器查看</button></td>
                        </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>`
      }
    `;
  }

  function renderQuality(state) {
    const sub = state.serviceSubTab.quality;
    return `
      <div class="page-header">
        <div>
          <h1>质量评估（反馈挖掘与 Overclaim 监测）</h1>
          <p>源自 TraceMason 价值验证体系：用真实执行证据区分“可用”与“有效”，防止模型在缺测试证据时宣称任务完成。</p>
        </div>
      </div>

      <div class="subtabs">
        <button class="subtab ${sub === 'feedback' ? 'active' : ''}" data-act="service-tab" data-tab="quality" data-sub="feedback">📌 反馈与返工捕获池（${state.feedbacks.length}）</button>
        <button class="subtab ${sub === 'reports' ? 'active' : ''}" data-act="service-tab" data-tab="quality" data-sub="reports">📊 周期质量与成本报告</button>
      </div>

      ${
        sub === 'feedback'
          ? `<div class="card">
              <div class="table-wrap">
                <table>
                  <thead><tr><th>反馈 ID / 来源</th><th>工具</th><th>用户原始纠偏</th><th>状态</th><th>流转操作</th></tr></thead>
                  <tbody>
                    ${state.feedbacks
                      .map(
                        (f) => `<tr>
                          <td><b>${esc(f.id)}</b><br><code>${esc(f.eventId)}</code></td>
                          <td><span class="badge">${esc(f.tool.toUpperCase())}</span></td>
                          <td>「${esc(f.userQuote)}」</td>
                          <td><span class="badge ${f.status === 'promoted' ? 'ok' : 'warn'}">${f.status === 'promoted' ? '已提炼为候选规则' : '新捕获待提炼'}</span></td>
                          <td>
                            ${
                              f.status === 'new'
                                ? `<button class="btn btn-sm btn-primary" data-act="promote-fb" data-id="${f.id}">提炼为有边界候选经验 →</button>`
                                : `<button class="btn btn-sm" data-act="service-tab" data-tab="evolution" data-sub="candidates">查看候选</button>`
                            }
                          </td>
                        </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>`
          : `<div class="grid grid-3">
              <div class="kpi">
                <div class="kpi-label">近 7 天真实任务数</div>
                <div class="kpi-val">42 次</div>
                <div class="kpi-meta">Codex 26 · Claude 12 · Gemini 4</div>
              </div>
              <div class="kpi">
                <div class="kpi-label">重复纠偏率变化</div>
                <div class="kpi-val" style="color:var(--success)">34% → 11%</div>
                <div class="kpi-meta">应用经验证 Skill 后实测下降 23pp</div>
              </div>
              <div class="kpi">
                <div class="kpi-label">经验注入平均 Token 增量</div>
                <div class="kpi-val">+133 tok</div>
                <div class="kpi-meta">成本可追溯 · 未知费用不估算为 0</div>
              </div>
            </div>`
      }
    `;
  }

  function renderEvolution(state) {
    const sub = state.serviceSubTab.evolution;
    return `
      <div class="page-header">
        <div>
          <h1>经验与 Skills 进化中枢（核心灵魂）</h1>
          <p>“你纠正过的问题，不该每次重教。”—— 每条经验必须写清来源、适用边界，通过 A/B 对照验证后方可发布，且随时可撤销。</p>
        </div>
      </div>

      <div class="subtabs">
        <button class="subtab ${sub === 'candidates' ? 'active' : ''}" data-act="service-tab" data-tab="evolution" data-sub="candidates">1. 经验候选（${state.candidates.length}）</button>
        <button class="subtab ${sub === 'experiments' ? 'active' : ''}" data-act="service-tab" data-tab="evolution" data-sub="experiments">2. A/B 对照验证实验场</button>
        <button class="subtab ${sub === 'catalog' ? 'active' : ''}" data-act="service-tab" data-tab="evolution" data-sub="catalog">3. Skill 资产库（${state.skills.length}）</button>
      </div>

      ${
        sub === 'candidates'
          ? state.candidates
              .map(
                (c) => `<div class="card">
                  <div class="card-head">
                    <div>
                      <span class="badge purple">${esc(c.id)}</span>
                      <strong style="margin-left:8px">${esc(c.title)}</strong>
                    </div>
                    <div class="row">
                      <span class="badge">来源：${esc(c.sourceEventId)}</span>
                      <button class="btn btn-sm btn-primary" data-act="run-ab" data-id="${c.id}">🧪 运行无规则 vs 有规则 A/B 实验</button>
                    </div>
                  </div>
                  <p style="margin:6px 0;font-size:13px"><b>适用边界：</b>${esc(c.scope)}</p>
                  <p style="margin:6px 0;font-size:13px"><b>规则正文：</b>${esc(c.ruleText)}</p>
                  <div class="row" style="margin-top:8px">
                    <span class="badge ok">必含检查：${c.mustInclude.map(esc).join('、')}</span>
                    <span class="badge danger">禁用模式：${c.mustNotInclude.map(esc).join('、')}</span>
                  </div>
                </div>`
              )
              .join('')
          : sub === 'experiments'
          ? state.candidates
              .map(
                (c) => `<div class="card">
                  <div class="card-head">
                    <div>
                      <strong>${esc(c.title)}</strong> <code style="margin-left:6px">${esc(c.id)}</code>
                    </div>
                    <div class="row">
                      <button class="btn btn-sm" data-act="run-ab" data-id="${c.id}">▶ ${c.abResult ? '重跑 A/B 对照' : '启动 A/B 对照实验'}</button>
                      ${
                        c.experimentStatus === 'passed' && !c.publishedSkillId
                          ? `<button class="btn btn-sm btn-success" data-act="publish-skill" data-id="${c.id}">🚀 验收通过 · 发布为 Skill v1.0</button>`
                          : c.publishedSkillId
                          ? `<span class="badge ok">已发布 (${esc(c.publishedSkillId)})</span>`
                          : ''
                      }
                    </div>
                  </div>
                  ${
                    c.abResult
                      ? `<div class="ab-grid">
                          <div class="ab-box fail">
                            <div class="row-between" style="margin-bottom:6px">
                              <b>对照组（无规则基线）</b>
                              <span class="badge danger">${c.abResult.baseline.tokens} tokens</span>
                            </div>
                            <div style="font-size:13px;margin-bottom:8px">${esc(c.abResult.baseline.output)}</div>
                            <div style="font-size:12px;font-weight:700;color:var(--danger)">${esc(c.abResult.baseline.check)}</div>
                          </div>
                          <div class="ab-box pass">
                            <div class="row-between" style="margin-bottom:6px">
                              <b>实验组（注入候选规则）</b>
                              <span class="badge ok">${c.abResult.treatment.tokens} tokens (${esc(c.abResult.treatment.deltaTokens)})</span>
                            </div>
                            <div style="font-size:13px;margin-bottom:8px">${esc(c.abResult.treatment.output)}</div>
                            <div style="font-size:12px;font-weight:700;color:var(--success)">${esc(c.abResult.treatment.check)}</div>
                          </div>
                        </div>`
                      : '<p style="color:var(--text-muted);font-size:13px">点击上方「启动 A/B 对照实验」，同模型、同任务分别执行无规则与有规则调用，并跑确定性检查。</p>'
                  }
                </div>`
              )
              .join('')
          : `<div class="card">
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Skill 名称 / 版本</th><th>来源与作用域</th><th>实测效果证据</th><th>状态</th><th>治理操作</th></tr></thead>
                  <tbody>
                    ${state.skills
                      .map(
                        (s) => `<tr>
                          <td><b>${esc(s.name)}</b> <span class="badge purple">${esc(s.version)}</span></td>
                          <td><code>${esc(s.source)}</code><br><small style="color:var(--text-muted)">${esc(s.scope)}</small></td>
                          <td style="color:var(--success);font-size:12.5px">${esc(s.effectRate)}</td>
                          <td><span class="badge ${s.status === 'active' ? 'ok' : 'danger'}">${s.status === 'active' ? '生效中（同族唯一）' : '已停用'}</span></td>
                          <td><button class="btn btn-sm" data-act="toggle-skill" data-id="${s.id}">${s.status === 'active' ? '撤销/停用' : '重新启用'}</button></td>
                        </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>`
      }
    `;
  }

  function renderSystem(state) {
    const sub = state.serviceSubTab.system;
    const dev = state.device;
    return `
      <div class="page-header">
        <div>
          <h1>系统管理、设备授权与本地 Ops</h1>
          <p>管理多供应商透明路由、签发一次性设备激活码，以及基于 SQLite Online Backup API 的一致性快照与恢复演练。</p>
        </div>
      </div>

      <div class="subtabs">
        <button class="subtab ${sub === 'devices' ? 'active' : ''}" data-act="service-tab" data-tab="system" data-sub="devices">🔐 客户端设备接入（8769）</button>
        <button class="subtab ${sub === 'providers' ? 'active' : ''}" data-act="service-tab" data-tab="system" data-sub="providers">🔌 API 账号与路由</button>
        <button class="subtab ${sub === 'ops' ? 'active' : ''}" data-act="service-tab" data-tab="system" data-sub="ops">💾 本地 Ops 备份与演练</button>
      </div>

      ${
        sub === 'devices'
          ? `<div class="card">
              <div class="card-head">
                <div>
                  <h2 class="card-title">签发一次性激活码（有效期 1 小时）</h2>
                  <div class="card-sub">客户端绑定状态：<b>${dev.paired ? '🟢 ' + esc(dev.deviceName) + ' 已绑定 (Gen-' + dev.currentGen + ')' : '🟠 尚未绑定'}</b></div>
                </div>
                <button class="btn btn-primary" data-act="issue-code">＋ 签发新激活码</button>
              </div>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>一次性激活码</th><th>授权账号</th><th>签发时间</th><th>状态</th></tr></thead>
                  <tbody>
                    ${dev.issuedCodes
                      .map(
                        (c) => `<tr>
                          <td><code><b>${esc(c.code)}</b></code></td>
                          <td><code>${esc(c.accountId)}</code></td>
                          <td>${esc(c.createdAt)}（有效 ${esc(c.expiresIn)}）</td>
                          <td><span class="badge ${c.used ? 'ok' : 'accent'}">${c.used ? '已核销绑定' : '待客户端绑定'}</span></td>
                        </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>`
          : sub === 'providers'
          ? `<div class="card">
              <div class="table-wrap">
                <table>
                  <thead><tr><th>账号名称</th><th>协议（不做订阅转换）</th><th>本地兼容网关路径</th><th>隐私策略</th></tr></thead>
                  <tbody>
                    ${state.providers
                      .map(
                        (p) => `<tr>
                          <td><b>${esc(p.name)}</b></td>
                          <td>${esc(p.protocol)} · <code>${esc(p.model)}</code></td>
                          <td><code>${esc(p.proxyPath)}</code></td>
                          <td>秘密：<b>${p.secretPolicy}</b> / 身份：<b>${p.identityPolicy}</b></td>
                        </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>`
          : `<div class="card">
              <div class="card-head">
                <div>
                  <h2 class="card-title">SQLite 在线快照与隔离恢复演练</h2>
                  <div class="card-sub">数据目录：${esc(state.ops.dbSize)} · 备份文件权限 0600，不包含主密钥</div>
                </div>
                <button class="btn btn-primary" data-act="create-backup">💾 创建一致性在线备份</button>
              </div>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>备份 ID</th><th>创建时间</th><th>SHA-256 摘要</th><th>校验与隔离演练</th></tr></thead>
                  <tbody>
                    ${state.ops.backups
                      .map(
                        (b) => `<tr>
                          <td><code>${esc(b.id)}</code></td>
                          <td>${esc(b.time)}</td>
                          <td><code>${esc(b.sha256)}</code></td>
                          <td>
                            <span class="badge ok">摘要完整</span>
                            ${
                              b.rehearsed
                                ? '<span class="badge ok" style="margin-left:6px">隔离恢复演练通过</span>'
                                : `<button class="btn btn-sm" style="margin-left:6px" data-act="rehearse-backup" data-id="${b.id}">执行隔离恢复演练</button>`
                            }
                          </td>
                        </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>`
      }
    `;
  }

  global.TMServiceViews = {
    render(state) {
      const blockedCount = state.audits.filter((a) => a.action === 'blocked').length;
      const newFbCount = state.feedbacks.filter((f) => f.status === 'new').length;
      const pendingExpCount = state.candidates.filter((c) => !c.publishedSkillId).length;

      const navItems = [
        { id: 'overview', label: '📊 工作概览', pill: '' },
        { id: 'audit', label: '🛡️ 使用审计与隐私', pill: blockedCount || '' },
        { id: 'quality', label: '🎯 质量评估与反馈', pill: newFbCount || '' },
        { id: 'evolution', label: '🧬 经验与 Skills', pill: pendingExpCount || '' },
        { id: 'system', label: '⚙️ 系统与设备运维', pill: '' },
      ];

      let content = '';
      if (state.serviceTab === 'overview') content = renderOverview(state);
      else if (state.serviceTab === 'audit') content = renderAudit(state);
      else if (state.serviceTab === 'quality') content = renderQuality(state);
      else if (state.serviceTab === 'evolution') content = renderEvolution(state);
      else content = renderSystem(state);

      return `
        <div class="shell">
          <aside class="sidebar">
            <div class="side-head">
              <div class="side-head-title">TraceMason Service</div>
              <div class="side-head-sub">私有网关与经验治理中枢</div>
            </div>
            <div class="nav-group">
              <div class="nav-group-label">服务控制台</div>
              ${navItems
                .map(
                  (item) => `<button class="nav-btn ${state.serviceTab === item.id ? 'active' : ''}" data-act="service-tab" data-tab="${item.id}">
                    <span>${item.label}</span>
                    ${item.pill ? `<span class="nav-pill">${item.pill}</span>` : ''}
                  </button>`
                )
                .join('')}
            </div>
            <div class="side-footer">
              <div>管理口：<code>127.0.0.1:8766</code></div>
              <div style="margin-top:3px">代理口：<code>127.0.0.1:8768</code></div>
              <div style="margin-top:3px">设备口：<code>:8769</code> (独立隔离)</div>
            </div>
          </aside>
          <main class="main">${content}</main>
        </div>
      `;
    },
  };
})(window);
