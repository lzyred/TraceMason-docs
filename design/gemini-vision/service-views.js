/* TraceMason Core Service (Web Console) — Full 6-Module Governance & Analytics Suite */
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
    target: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',
    spark: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/></svg>',
    plug: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a6 6 0 0 1-12 0V8z"/></svg>',
    db: '<svg class="ico" viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
    plus: '<svg class="ico" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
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
    const newFb = state.feedbacks.filter((f) => f.status === 'new').length;
    const pendingCand = state.candidates.filter((c) => !c.adopted).length;
    const activeSkills = state.skills.filter((s) => s.active).length;

    return `
      <div class="heading">
        <div>
          <h1>工作概览</h1>
          <p>汇总出站隐私防护、任务质量与重复纠正趋势、待确认事项与本机服务运行状态。</p>
        </div>
        <span class="pill ok">管理 8766 · 代理 8768 · 设备 8769 运行正常</span>
      </div>

      <div class="grid grid-4" style="margin-bottom:18px">
        <div class="kpi">
          <div class="kpi-head"><span>待确认隐私拦截</span></div>
          <div class="kpi-val" style="color:${pendingPrivacy ? 'var(--red)' : 'var(--green)'}">${pendingPrivacy}</div>
          <div class="kpi-foot">原文不离开本机</div>
        </div>
        <div class="kpi">
          <div class="kpi-head"><span>待提炼用户纠正</span></div>
          <div class="kpi-val" style="color:var(--blue)">${newFb}</div>
          <div class="kpi-foot">来自跨工具会话捕获</div>
        </div>
        <div class="kpi">
          <div class="kpi-head"><span>生效中的经验资产</span></div>
          <div class="kpi-val" style="color:var(--green)">${activeSkills}</div>
          <div class="kpi-foot">同族单一生效 · 可撤销</div>
        </div>
        <div class="kpi">
          <div class="kpi-head"><span>近 14 天重复纠正率</span></div>
          <div class="kpi-val">11%</div>
          <div class="kpi-foot" style="color:var(--green)">较应用经验前下降 23%</div>
        </div>
      </div>

      <div class="panel panel-pad">
        <div class="row-between" style="margin-bottom:12px">
          <div>
            <div style="font-size:15px;font-weight:700">重复纠正下降趋势（近 7 天真实任务）</div>
            <div style="font-size:12.5px;color:var(--muted)">对比启用经验证经验前后的同类纠偏频率</div>
          </div>
          <span class="pill ok">34% → 11%</span>
        </div>
        <svg viewBox="0 0 640 115" style="width:100%;height:105px;display:block">
          <defs>
            <linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#215ad1" stop-opacity="0.22"/>
              <stop offset="100%" stop-color="#215ad1" stop-opacity="0.01"/>
            </linearGradient>
          </defs>
          <line x1="0" y1="25" x2="640" y2="25" stroke="#e2e8f0" stroke-dasharray="3 4"/>
          <line x1="0" y1="65" x2="640" y2="65" stroke="#e2e8f0" stroke-dasharray="3 4"/>
          <line x1="0" y1="100" x2="640" y2="100" stroke="#e2e8f0"/>
          <path d="M20,28 L120,38 L220,52 L320,58 L420,74 L520,84 L620,91 L620,100 L20,100 Z" fill="url(#gArea)"/>
          <path d="M20,28 L120,38 L220,52 L320,58 L420,74 L520,84 L620,91" fill="none" stroke="#215ad1" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="20" cy="28" r="4" fill="#215ad1"/>
          <circle cx="620" cy="91" r="4.5" fill="#16794c"/>
          <text x="16" y="18" font-size="11" fill="#64748b">34%</text>
          <text x="594" y="80" font-size="11" font-weight="700" fill="#16794c">11%</text>
        </svg>
      </div>

      <div class="section-label"><span>待处理事项</span></div>
      <div class="panel">
        ${state.privacyEvents
          .filter((e) => e.status === 'pending')
          .map(
            (e) => `<div class="list-row">
              <div class="row-icon danger">${ICONS.shield}</div>
              <div class="row-body">
                <div class="row-title">${esc(e.summary)} <span class="pill danger">隐私拦截</span></div>
                <div class="row-sub">${esc(e.tool)} · ${esc(e.time)} · <code>${esc(e.id)}</code></div>
              </div>
              <button class="btn btn-sm btn-primary" data-act="service-page" data-page="audit" data-sub="privacy">去处理</button>
            </div>`
          )
          .join('')}
        ${state.feedbacks
          .filter((f) => f.status === 'new')
          .map(
            (f) => `<div class="list-row">
              <div class="row-icon purple">${ICONS.target}</div>
              <div class="row-body">
                <div class="row-title">「${esc(f.quote)}」 <span class="pill blue">新纠正</span></div>
                <div class="row-sub">${esc(f.tool)} · 来自会话「${esc(f.sessionTitle)}」</div>
              </div>
              <button class="btn btn-sm btn-primary" data-act="promote-fb" data-id="${f.id}">提炼为经验</button>
            </div>`
          )
          .join('')}
        ${state.candidates
          .filter((c) => !c.adopted)
          .map(
            (c) => `<div class="list-row">
              <div class="row-icon purple">${ICONS.spark}</div>
              <div class="row-body">
                <div class="row-title">${esc(c.title)} <span class="pill purple">候选经验</span></div>
                <div class="row-sub">${c.verified ? 'A/B 验证已通过，待发布' : '待运行 A/B 对照验证'}</div>
              </div>
              <button class="btn btn-sm btn-soft" data-act="service-page" data-page="evolution" data-sub="experiments">进入验证场</button>
            </div>`
          )
          .join('')}
      </div>
    `;
  }

  function renderAudit(state) {
    const sub = state.auditSub;
    return `
      <div class="heading">
        <div>
          <h1>使用审计与隐私防护</h1>
          <p>支持 OpenAI/Codex、DeepSeek、Claude 三种 JSON 协议；不可审查上传、WebSocket 与压缩正文直接拒止。</p>
        </div>
      </div>

      <div class="seg">
        <button class="${sub === 'privacy' ? 'active' : ''}" data-act="service-page" data-page="audit" data-sub="privacy">隐私防护工作台（${state.privacyEvents.length}）</button>
        <button class="${sub === 'dryrun' ? 'active' : ''}" data-act="service-page" data-page="audit" data-sub="dryrun">策略试检（不调模型）</button>
        <button class="${sub === 'sessions' ? 'active' : ''}" data-act="service-page" data-page="audit" data-sub="sessions">会话与原文审计（${state.sessions.length}）</button>
      </div>

      ${
        sub === 'privacy'
          ? state.privacyEvents
              .map(
                (ev) => `<div class="panel panel-pad">
                  <div class="row-between">
                    <div class="row">
                      <span class="pill ${ev.status === 'pending' ? 'danger' : ev.status === 'released' ? 'ok' : ''}">
                        ${ev.status === 'pending' ? '已拦截 · 待确认' : ev.status === 'released' ? '已脱敏放行' : '已拒止'}
                      </span>
                      <strong style="font-size:15px">${esc(ev.summary)}</strong>
                      <code>${esc(ev.id)}</code>
                    </div>
                    <span style="font-size:12px;color:var(--muted)">${esc(ev.tool)} · ${esc(ev.time)} · ${esc(ev.riskType)}</span>
                  </div>
                  <div class="privacy-compare">
                    <div class="privacy-pane">
                      <div style="font-size:11.5px;font-weight:700;color:var(--red);margin-bottom:6px">原始内容（仅留存本机）</div>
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
                          <button class="btn btn-sm" data-act="resolve-privacy" data-id="${ev.id}" data-decision="blocked">保持阻断</button>
                          <button class="btn btn-sm btn-primary" data-act="resolve-privacy" data-id="${ev.id}" data-decision="released">领取脱敏候选并放行</button>
                        </div>`
                      : ''
                  }
                </div>`
              )
              .join('')
          : sub === 'dryrun'
          ? `<div class="panel panel-pad">
              <div style="font-size:15px;font-weight:700;margin-bottom:4px">本机策略试检</div>
              <div style="font-size:12.5px;color:var(--muted);margin-bottom:12px">输入任意文本测试当前秘密移除与身份别名规则，纯本机执行，绝不调用上游模型。</div>
              <textarea id="dryrun-input" class="input" rows="3">${esc(state.dryRunInput)}</textarea>
              <div class="row" style="margin-top:10px;justify-content:flex-end">
                <button class="btn btn-primary btn-sm" data-act="run-dryrun">运行策略试检</button>
              </div>
              ${
                state.dryRunResult
                  ? `<div class="privacy-pane safe" style="margin-top:14px">
                      <div class="row-between" style="margin-bottom:6px">
                        <strong style="color:var(--green)">脱敏试检结果（命中 ${state.dryRunResult.hitCount} 处敏感项）</strong>
                        <span style="font-size:12px;color:var(--muted)">${esc(state.dryRunResult.time)}</span>
                      </div>
                      <div>${esc(state.dryRunResult.masked)}</div>
                    </div>`
                  : ''
              }
            </div>`
          : `<div class="panel">
              ${state.sessions
                .map(
                  (s) => `<div class="list-row">
                    <div class="row-body">
                      <div class="row-title">${esc(s.title)} <span class="pill">${esc(s.tool)}</span></div>
                      <div class="row-sub">项目 ${esc(s.project)} · 耗时 ${esc(s.latency)} · 用量 ${esc(s.tokens)}</div>
                    </div>
                    <span class="pill ${s.evidenceStatus === 'verified' ? 'ok' : 'warn'}">${s.evidenceStatus === 'verified' ? '含真实测试证据' : '缺测试证据'}</span>
                    <button class="btn btn-sm" data-act="jump-session" data-id="${s.id}">查看详情</button>
                  </div>`
                )
                .join('')}
            </div>`
      }
    `;
  }

  function renderQuality(state) {
    const sub = state.qualitySub;
    return `
      <div class="heading">
        <div>
          <h1>质量评估与反馈</h1>
          <p>核对完成声明与真实执行证据，汇总用户纠正与返工记录，用真实数据衡量模型表现与成本。</p>
        </div>
      </div>

      <div class="seg">
        <button class="${sub === 'feedback' ? 'active' : ''}" data-act="service-page" data-page="quality" data-sub="feedback">反馈与返工（${state.feedbacks.length}）</button>
        <button class="${sub === 'tasks' ? 'active' : ''}" data-act="service-page" data-page="quality" data-sub="tasks">任务完成证据核验</button>
        <button class="${sub === 'reports' ? 'active' : ''}" data-act="service-page" data-page="quality" data-sub="reports">周期用量与成本报告</button>
      </div>

      ${
        sub === 'feedback'
          ? `<div class="panel">
              ${state.feedbacks
                .map(
                  (f) => `<div class="list-row">
                    <div class="row-body">
                      <div class="row-title">「${esc(f.quote)}」 <span class="pill">${esc(f.tool)}</span></div>
                      <div class="row-sub">来源会话：${esc(f.sessionTitle)} · ${esc(f.time)}</div>
                    </div>
                    ${
                      f.status === 'new'
                        ? `<button class="btn btn-sm btn-primary" data-act="promote-fb" data-id="${f.id}">提炼为候选经验</button>`
                        : '<span class="pill ok">已提炼</span>'
                    }
                  </div>`
                )
                .join('')}
            </div>`
          : sub === 'tasks'
          ? `<div class="panel">
              ${state.sessions
                .map(
                  (s) => `<div class="list-row">
                    <div class="row-body">
                      <div class="row-title">${esc(s.title)}</div>
                      <div class="row-sub">${esc(s.tool)} · ${esc(s.project)} · ${esc(s.tokens)}</div>
                    </div>
                    <span class="pill ${s.evidenceStatus === 'verified' ? 'ok' : 'danger'}">${s.evidenceStatus === 'verified' ? '声明与测试证据一致' : '宣称完成但未运行测试'}</span>
                  </div>`
                )
                .join('')}
            </div>`
          : `<div class="grid grid-3">
              <div class="kpi"><div class="kpi-head"><span>近 7 天真实任务</span></div><div class="kpi-val">42 次</div><div class="kpi-foot">Codex 26 · Claude 12 · Gemini 4</div></div>
              <div class="kpi"><div class="kpi-head"><span>累计输入 / 输出 Token</span></div><div class="kpi-val">184.2 K</div><div class="kpi-foot">按上游真实 usage 统计，未知不估 0</div></div>
              <div class="kpi"><div class="kpi-head"><span>单次经验注入平均增量</span></div><div class="kpi-val">+120 tok</div><div class="kpi-foot">换取同类重复纠正率下降 23%</div></div>
            </div>`
      }
    `;
  }

  function renderEvolution(state) {
    const sub = state.evoSub;
    return `
      <div class="heading">
        <div>
          <h1>经验与 Skills 进化中枢</h1>
          <p>每条经验都必须有来源、有适用边界；经无规则/有规则对照验证通过后才发布，且随时可停用或回滚。</p>
        </div>
      </div>

      <div class="seg">
        <button class="${sub === 'candidates' ? 'active' : ''}" data-act="service-page" data-page="evolution" data-sub="candidates">经验候选（${state.candidates.length}）</button>
        <button class="${sub === 'experiments' ? 'active' : ''}" data-act="service-page" data-page="evolution" data-sub="experiments">A/B 对照验证实验</button>
        <button class="${sub === 'catalog' ? 'active' : ''}" data-act="service-page" data-page="evolution" data-sub="catalog">Skill 资产库（${state.skills.length}）</button>
      </div>

      ${
        sub === 'candidates'
          ? state.candidates
              .map(
                (c) => `<div class="panel panel-pad">
                  <div class="row-between" style="margin-bottom:8px">
                    <div style="font-size:15.5px;font-weight:700">${esc(c.title)}</div>
                    <button class="btn btn-sm btn-primary" data-act="service-page" data-page="evolution" data-sub="experiments">前往 A/B 验证 →</button>
                  </div>
                  <div style="font-size:13px;color:var(--muted);margin-bottom:10px">来源：${esc(c.fromQuote)} · 适用范围：${esc(c.scope)}</div>
                  <div class="row">
                    <span class="pill ok">必含项：${c.mustInclude.map(esc).join('、')}</span>
                    <span class="pill danger">禁用项：${c.mustNotInclude.map(esc).join('、')}</span>
                  </div>
                </div>`
              )
              .join('')
          : sub === 'experiments'
          ? state.candidates
              .map(
                (c) => `<div class="panel panel-pad">
                  <div class="row-between" style="margin-bottom:8px">
                    <div>
                      <div style="font-size:15.5px;font-weight:700">${esc(c.title)}</div>
                      <div style="font-size:12.5px;color:var(--muted)">同模型、同任务对照测试 · 成本增量：${esc(c.costDelta)}</div>
                    </div>
                    <div class="row">
                      ${
                        c.adopted
                          ? '<span class="pill ok">已发布至 Skill 库</span>'
                          : c.verified
                          ? `<button class="btn btn-sm btn-primary" data-act="adopt-cand" data-id="${c.id}">发布为 Skill v1.0</button>`
                          : `<button class="btn btn-sm btn-soft" data-act="verify-cand" data-id="${c.id}">运行 A/B 对照</button>`
                      }
                    </div>
                  </div>
                  <div class="compare-grid">
                    <div class="compare-card">
                      <div style="font-size:12px;font-weight:700;color:var(--red);margin-bottom:6px">对照组（无规则基线）</div>
                      <div style="font-size:13px;white-space:pre-wrap">${esc(c.beforeExample)}</div>
                    </div>
                    <div class="compare-card after">
                      <div class="row-between" style="margin-bottom:6px">
                        <span style="font-size:12px;font-weight:700;color:var(--green)">实验组（应用候选经验）</span>
                        <span class="pill ok">${c.verified ? '确定性检查通过' : '待运行'}</span>
                      </div>
                      <div style="font-size:13px;white-space:pre-wrap">${esc(c.afterExample)}</div>
                    </div>
                  </div>
                </div>`
              )
              .join('')
          : `<div class="panel">
              ${state.skills
                .map(
                  (s) => `<div class="list-row">
                    <div class="row-icon purple">${ICONS.spark}</div>
                    <div class="row-body">
                      <div class="row-title">${esc(s.name)} <span class="pill">${esc(s.version)}</span></div>
                      <div class="row-sub">${esc(s.summary)} · <span style="color:var(--green)">${esc(s.impact)}</span></div>
                    </div>
                    <button class="switch ${s.active ? 'on' : ''}" data-act="toggle-skill" data-id="${s.id}"></button>
                  </div>`
                )
                .join('')}
            </div>`
      }
    `;
  }

  function renderChannels(state) {
    const sub = state.chanSub;
    return `
      <div class="heading">
        <div>
          <h1>渠道与设备接入</h1>
          <p>集中管理 OpenAI/Codex、Claude、DeepSeek 透明代理账号（不做订阅转换）与已配对的客户端设备。</p>
        </div>
        ${
          sub === 'providers'
            ? `<button class="btn btn-primary" data-act="open-add-provider">${ICONS.plus} 添加 API 账号</button>`
            : `<button class="btn btn-primary" data-act="issue-code">${ICONS.plus} 签发一次性配对码</button>`
        }
      </div>

      <div class="seg">
        <button class="${sub === 'providers' ? 'active' : ''}" data-act="service-page" data-page="channels" data-sub="providers">API 账号与渠道（${state.providers.length}）</button>
        <button class="${sub === 'devices' ? 'active' : ''}" data-act="service-page" data-page="channels" data-sub="devices">客户端设备与密钥（${state.device.devices.length}）</button>
      </div>

      ${
        sub === 'providers'
          ? `<div class="panel">
              ${state.providers
                .map(
                  (p) => `<div class="list-row">
                    <div class="row-icon">${esc(p.vendor[0])}</div>
                    <div class="row-body">
                      <div class="row-title">${esc(p.name)} <span class="pill">${esc(p.protocol)}</span> <span class="pill blue">${esc(p.model)}</span></div>
                      <div class="row-sub">代理入口 <code>${esc(p.proxyUrl)}</code> · ${esc(p.lastTest)}</div>
                    </div>
                    <button class="btn btn-sm" data-act="test-provider" data-id="${p.id}">连通测速</button>
                  </div>`
                )
                .join('')}
            </div>`
          : `<div class="panel panel-pad">
              <div style="font-size:14px;font-weight:700;margin-bottom:8px">待核销的一次性激活码（1 小时有效）</div>
              ${state.device.pairingCodes
                .map(
                  (c) => `<div class="row-between" style="padding:8px 0;border-top:1px solid #edf1f6">
                    <div><code style="font-size:15px;letter-spacing:2px;font-weight:700">${esc(c.code)}</code> · <span style="font-size:12.5px;color:var(--muted)">${esc(c.account)}</span></div>
                    <span class="pill ${c.used ? 'ok' : 'blue'}">${c.used ? '已核销' : esc(c.expires)}</span>
                  </div>`
                )
                .join('')}
            </div>
            <div class="panel">
              ${state.device.devices
                .map(
                  (d) => `<div class="list-row">
                    <div class="row-icon ok">M</div>
                    <div class="row-body">
                      <div class="row-title">${esc(d.name)} <span class="pill ok">${esc(d.status)}</span></div>
                      <div class="row-sub">${esc(d.gen)} · 会话${esc(d.session)} · 已纳管 ${d.tools} 个开发工具</div>
                    </div>
                  </div>`
                )
                .join('')}
            </div>`
      }
    `;
  }

  function renderOps(state) {
    const sub = state.opsSub;
    return `
      <div class="heading">
        <div>
          <h1>系统与本地运维</h1>
          <p>管理分库保留策略、单库一致性在线快照、完整性摘要校验与隔离目录恢复演练。</p>
        </div>
        <button class="btn btn-primary" data-act="create-backup">立即创建在线备份</button>
      </div>

      <div class="seg">
        <button class="${sub === 'backups' ? 'active' : ''}" data-act="service-page" data-page="ops" data-sub="backups">在线备份与演练</button>
        <button class="${sub === 'storage' ? 'active' : ''}" data-act="service-page" data-page="ops" data-sub="storage">采集与存储策略</button>
      </div>

      ${
        sub === 'backups'
          ? `<div class="panel">
              ${state.ops.backups
                .map(
                  (b) => `<div class="list-row">
                    <div class="row-icon">${ICONS.db}</div>
                    <div class="row-body">
                      <div class="row-title">${esc(b.id)} <span class="pill">${esc(b.size)}</span></div>
                      <div class="row-sub">SHA-256：<code>${esc(b.sha)}</code> · 权限 0600（不含上游密钥）</div>
                    </div>
                    <div class="row">
                      <span class="pill ok">摘要完整</span>
                      ${
                        b.rehearsed
                          ? '<span class="pill ok">隔离演练通过</span>'
                          : `<button class="btn btn-sm" data-act="rehearse-backup" data-id="${b.id}">隔离恢复演练</button>`
                      }
                    </div>
                  </div>`
                )
                .join('')}
            </div>`
          : `<div class="panel panel-pad">
              <div style="font-size:14px;font-weight:700;margin-bottom:6px">本地 SQLite 分库存储</div>
              <div style="font-size:13px;color:var(--ink-2);margin-bottom:8px">${esc(state.ops.storage)}</div>
              <div style="font-size:12.5px;color:var(--muted)">自动清理策略：${esc(state.ops.retention)}</div>
            </div>`
      }
    `;
  }

  global.TMServiceViews = {
    render(state) {
      const p = state.servicePage;
      const pendingPrivacy = state.privacyEvents.filter((e) => e.status === 'pending').length;
      const newFb = state.feedbacks.filter((f) => f.status === 'new').length;
      const pendingCand = state.candidates.filter((c) => !c.adopted).length;

      const crumbs = {
        overview: 'TraceMason 控制台 / 工作概览',
        audit: 'TraceMason 控制台 / 使用审计与隐私防护',
        quality: 'TraceMason 控制台 / 质量评估与反馈',
        evolution: 'TraceMason 控制台 / 经验与 Skills 进化中枢',
        channels: 'TraceMason 控制台 / 渠道与设备接入',
        ops: 'TraceMason 控制台 / 系统与本地运维',
      };

      let body = '';
      if (p === 'overview') body = renderOverview(state);
      else if (p === 'audit') body = renderAudit(state);
      else if (p === 'quality') body = renderQuality(state);
      else if (p === 'evolution') body = renderEvolution(state);
      else if (p === 'channels') body = renderChannels(state);
      else body = renderOps(state);

      return `
        <div class="shell">
          <aside class="sidebar">
            <div class="service-brand">
              <div class="service-icon">T</div>
              <div>
                <strong>TraceMason</strong>
                <span>治理与经验中枢</span>
              </div>
            </div>

            <div class="nav-sec">核心工作台</div>
            <button class="nav-item ${p === 'overview' ? 'active' : ''}" data-act="service-page" data-page="overview">
              ${ICONS.home} 工作概览
            </button>
            <button class="nav-item ${p === 'audit' ? 'active' : ''}" data-act="service-page" data-page="audit">
              ${ICONS.shield} 审计与隐私防护
              ${pendingPrivacy ? `<span class="nav-count alert">${pendingPrivacy}</span>` : ''}
            </button>
            <button class="nav-item ${p === 'quality' ? 'active' : ''}" data-act="service-page" data-page="quality">
              ${ICONS.target} 质量评估与反馈
              ${newFb ? `<span class="nav-count">${newFb}</span>` : ''}
            </button>
            <button class="nav-item ${p === 'evolution' ? 'active' : ''}" data-act="service-page" data-page="evolution">
              ${ICONS.spark} 经验与 Skills
              ${pendingCand ? `<span class="nav-count">${pendingCand}</span>` : ''}
            </button>

            <div class="nav-sec">基础设施</div>
            <button class="nav-item ${p === 'channels' ? 'active' : ''}" data-act="service-page" data-page="channels">
              ${ICONS.plug} 渠道与设备接入
            </button>
            <button class="nav-item ${p === 'ops' ? 'active' : ''}" data-act="service-page" data-page="ops">
              ${ICONS.db} 系统与本地运维
            </button>

            <div class="side-bottom" style="padding:12px 10px 0;font-size:11.5px;color:#758ba8">
              <div>管理口 127.0.0.1:8766</div>
              <div style="margin-top:2px">设备口 :8769（独立隔离）</div>
            </div>
          </aside>

          <section class="work">
            <header class="work-head">
              <span>${crumbs[p] || ''}</span>
              <span>私有本机运行 · 原文不外传</span>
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
