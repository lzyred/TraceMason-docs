/* TraceMason Core Service (Web Console) — Full 6-Group × 19-Page Governance Suite */
(function (global) {
  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const ICONS = {
    overview: '<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
    audit: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    quality: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',
    skills: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/></svg>',
    employees: '<svg class="ico" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    system: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>',
  };

  const NAV_GROUPS = [
    { id: 'overview', title: '工作概览', subs: [['summary', '总览'], ['pending', '待处理事项']] },
    { id: 'audit', title: '使用审计', subs: [['security', '安全与隐私防护'], ['sessions', '会话与请求'], ['sources', '数据来源']] },
    { id: 'quality', title: '质量评估', subs: [['tasks', '任务质量'], ['feedback', '反馈与返工'], ['reports', '周期报告']] },
    { id: 'skills', title: '经验与 Skills', subs: [['candidates', '经验候选'], ['experiments', '验证实验'], ['library', 'Skill 库'], ['application', '应用与效果']] },
    { id: 'employees', title: '虚拟员工', subs: [['list', '员工列表'], ['analyses', '分析记录'], ['memory', '职责与记忆']] },
    { id: 'system', title: '系统管理', subs: [['models', '模型连接'], ['devices', '客户端设备'], ['storage', '采集与存储'], ['ops', '服务运维'], ['settings', '系统设置']] },
  ];

  function renderParts(parts) {
    return parts
      .map((p) => (p.secret ? `<mark class="secret">${esc(p.secret)}</mark>` : p.masked ? `<mark class="masked">${esc(p.masked)}</mark>` : esc(p.text)))
      .join('');
  }

  function renderOverview(state, sub) {
    const pendingPrivacy = state.privacyEvents.filter((e) => e.status === 'pending');
    const newFb = state.feedbacks.filter((f) => f.status === 'new');
    const pendingCand = state.candidates.filter((c) => !c.adopted);
    const pendingAnalyses = state.employeeAnalyses.filter((a) => a.verdict === '待人工复核');

    if (sub === 'pending') {
      return `
        <div class="heading"><div><h1>待处理事项</h1><p>汇总全站需要人工确认的隐私拦截、用户纠正、A/B 实验与员工分析报告。</p></div></div>
        <div class="panel">
          ${pendingPrivacy.map((e) => `<div class="list-row"><div class="row-icon danger">${ICONS.audit}</div><div class="row-body"><div class="row-title">${esc(e.summary)} <span class="pill danger">隐私拦截</span></div><div class="row-sub">${esc(e.tool)} · ${esc(e.device)} · ${esc(e.time)}</div></div><button class="btn btn-sm btn-primary" data-act="service-route" data-group="audit" data-sub="security">去处置</button></div>`).join('')}
          ${newFb.map((f) => `<div class="list-row"><div class="row-icon purple">${ICONS.quality}</div><div class="row-body"><div class="row-title">「${esc(f.quote)}」 <span class="pill blue">${esc(f.type)}</span></div><div class="row-sub">${esc(f.tool)} · ${esc(f.sessionTitle)}</div></div><button class="btn btn-sm btn-primary" data-act="promote-fb" data-id="${f.id}">提炼为候选</button></div>`).join('')}
          ${pendingCand.map((c) => `<div class="list-row"><div class="row-icon purple">${ICONS.skills}</div><div class="row-body"><div class="row-title">${esc(c.title)} <span class="pill purple">经验验证</span></div><div class="row-sub">${c.verified ? 'A/B 已通过，待发布' : '待运行 A/B 对照'}</div></div><button class="btn btn-sm btn-soft" data-act="service-route" data-group="skills" data-sub="experiments">进入验证场</button></div>`).join('')}
          ${pendingAnalyses.map((a) => `<div class="list-row"><div class="row-icon">${ICONS.employees}</div><div class="row-body"><div class="row-title">${esc(a.title)} <span class="pill warn">待复核</span></div><div class="row-sub">${esc(a.participants)} · ${esc(a.tokens)}</div></div><button class="btn btn-sm" data-act="service-route" data-group="employees" data-sub="analyses">去复核</button></div>`).join('')}
        </div>
      `;
    }

    return `
      <div class="heading">
        <div><h1>总览</h1><p>实时掌握多端 AI 代理流量、隐私外发防护、质量证据与经验资产收益。</p></div>
        <span class="pill ok">3 台设备在线 · 服务健康</span>
      </div>
      <div class="grid grid-4" style="margin-bottom:16px">
        <div class="kpi"><div class="kpi-head"><span>今日代理请求</span></div><div class="kpi-val">166</div><div class="kpi-foot">4 条上游渠道全部正常</div></div>
        <div class="kpi"><div class="kpi-head"><span>待确认隐私拦截</span></div><div class="kpi-val" style="color:${pendingPrivacy.length ? 'var(--red)' : 'var(--green)'}">${pendingPrivacy.length}</div><div class="kpi-foot">近 7 天共拦截 19 次</div></div>
        <div class="kpi"><div class="kpi-head"><span>重复纠正率</span></div><div class="kpi-val" style="color:var(--green)">11%</div><div class="kpi-foot">启用经验后下降 23%</div></div>
        <div class="kpi"><div class="kpi-head"><span>生效 Skill 资产</span></div><div class="kpi-val">${state.skills.filter((s) => s.active).length}</div><div class="kpi-foot">同族单一生效 · 可撤销</div></div>
      </div>

      <div class="panel panel-pad">
        <div class="row-between" style="margin-bottom:10px">
          <div><div style="font-size:15px;font-weight:700">近 7 天调用量与重复纠正率趋势</div><div style="font-size:12.5px;color:var(--muted)">蓝色柱：每日真实任务量 · 绿色线：同类纠偏率持续下降（34% → 11%）</div></div>
          <span class="pill ok">真实任务证据追踪</span>
        </div>
        <svg viewBox="0 0 640 130" style="width:100%;height:120px;display:block">
          <g fill="#dbeafe">
            <rect x="30" y="75" width="38" height="40" rx="5"/><rect x="115" y="62" width="38" height="53" rx="5"/>
            <rect x="200" y="55" width="38" height="60" rx="5"/><rect x="285" y="48" width="38" height="67" rx="5"/>
            <rect x="370" y="52" width="38" height="63" rx="5"/><rect x="455" y="42" width="38" height="73" rx="5"/>
            <rect x="540" y="34" width="38" height="81" rx="5"/>
          </g>
          <path d="M49,30 L134,38 L219,50 L304,58 L389,74 L474,84 L559,93" fill="none" stroke="#16794c" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="49" cy="30" r="4" fill="#16794c"/><circle cx="559" cy="93" r="4.5" fill="#16794c"/>
          <text x="36" y="20" font-size="11" fill="#16794c" font-weight="600">34%</text>
          <text x="548" y="82" font-size="11" fill="#16794c" font-weight="700">11%</text>
        </svg>
      </div>
    `;
  }

  function renderAudit(state, sub) {
    if (sub === 'sessions') {
      return `
        <div class="heading"><div><h1>会话与请求审计</h1><p>记录每次转发的 HTTP 状态、首字节与总耗时、真实 usage 与工具调用次数。</p></div></div>
        <div class="panel">
          ${state.sessions
            .map(
              (s) => `<div class="list-row">
                <div class="row-body">
                  <div class="row-title">${esc(s.title)} <span class="pill">${esc(s.tool)}</span> <span class="pill blue">HTTP ${s.httpStatus}</span></div>
                  <div class="row-sub">${esc(s.device)} · ${esc(s.project)} · 首字节 ${esc(s.ttfb)} · 总耗时 ${esc(s.latency)} · 输入 ${s.tokensIn} / 输出 ${s.tokensOut} / 缓存 ${s.cachedTokens}</div>
                </div>
                <button class="btn btn-sm" data-act="jump-session" data-id="${s.id}">打开阅读器</button>
              </div>`
            )
            .join('')}
        </div>
      `;
    }
    if (sub === 'sources') {
      return `
        <div class="heading"><div><h1>上下文数据来源分布</h1><p>统计不同类型材料进入出站闸门的占比与默认处置策略。</p></div></div>
        <div class="panel panel-pad">
          ${state.dataSources
            .map(
              (d) => `<div style="margin-bottom:14px">
                <div class="row-between" style="font-size:13px;margin-bottom:5px"><strong>${esc(d.name)}</strong><span>${esc(d.count)}（${d.ratio}%）· <span style="color:var(--muted)">${esc(d.policy)}</span></span></div>
                <div style="height:8px;background:#edf1f6;border-radius:999px;overflow:hidden"><div style="height:100%;width:${d.ratio}%;background:var(--blue);border-radius:999px"></div></div>
              </div>`
            )
            .join('')}
        </div>
      `;
    }
    return `
      <div class="heading"><div><h1>安全与隐私外发防护</h1><p>支持策略试检与拦截候选人工确认；认证头单独注入，不可审查附件强制拒止。</p></div></div>
      <div class="panel panel-pad">
        <div style="font-size:14px;font-weight:700;margin-bottom:6px">策略试检（纯本机规则，不调用上游模型）</div>
        <textarea id="dryrun-input" class="input" rows="2">${esc(state.dryRunInput)}</textarea>
        <div class="row" style="margin-top:8px;justify-content:flex-end"><button class="btn btn-primary btn-sm" data-act="run-dryrun">立即试检</button></div>
        ${state.dryRunResult ? `<div class="privacy-pane safe" style="margin-top:10px"><strong>命中 ${state.dryRunResult.hitCount} 处敏感项：</strong>${esc(state.dryRunResult.masked)}</div>` : ''}
      </div>
      ${state.privacyEvents
        .map(
          (ev) => `<div class="panel panel-pad">
            <div class="row-between">
              <div class="row"><span class="pill ${ev.status === 'pending' ? 'danger' : ev.status === 'released' ? 'ok' : ''}">${ev.status === 'pending' ? '已拦截待确认' : ev.status === 'released' ? '已脱敏放行' : '已拒止'}</span><strong>${esc(ev.summary)}</strong><code>${esc(ev.id)}</code></div>
              <span style="font-size:12px;color:var(--muted)">${esc(ev.tool)} · ${esc(ev.device)} · ${esc(ev.time)}</span>
            </div>
            <div class="privacy-compare">
              <div class="privacy-pane"><div style="font-size:11.5px;font-weight:700;color:var(--red);margin-bottom:4px">原文（仅本机留存）</div>${renderParts(ev.rawParts)}</div>
              <div class="privacy-pane safe"><div style="font-size:11.5px;font-weight:700;color:var(--green);margin-bottom:4px">脱敏候选预览</div>${renderParts(ev.safeParts)}</div>
            </div>
            ${ev.status === 'pending' ? `<div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn btn-sm" data-act="resolve-privacy" data-id="${ev.id}" data-decision="blocked">保持阻断</button><button class="btn btn-sm btn-primary" data-act="resolve-privacy" data-id="${ev.id}" data-decision="released">领取脱敏候选放行</button></div>` : ''}
          </div>`
        )
        .join('')}
    `;
  }

  function renderQuality(state, sub) {
    if (sub === 'tasks') {
      return `
        <div class="heading"><div><h1>任务质量与完成证据核验</h1><p>严格区分“模型口头宣称完成”与“附带真实测试执行证据”。</p></div></div>
        <div class="panel">
          ${state.sessions
            .map(
              (s) => `<div class="list-row">
                <div class="row-body">
                  <div class="row-title">${esc(s.title)} <span class="pill">${esc(s.tool)}</span></div>
                  <div class="row-sub">工具调用 ${s.toolCalls} 次 · 输入 ${s.tokensIn} / 输出 ${s.tokensOut} tokens</div>
                </div>
                <span class="pill ${s.evidenceStatus === 'verified' ? 'ok' : 'danger'}">${s.evidenceStatus === 'verified' ? '有证据通过' : '缺测试证据（疑似虚假完成）'}</span>
              </div>`
            )
            .join('')}
        </div>
      `;
    }
    if (sub === 'reports') {
      const r = state.reports[state.reportPeriod];
      return `
        <div class="heading"><div><h1>周期质量与成本报告</h1><p>按日 / 周 / 月聚合真实调用量、缓存命中率、隐私拦截与重复返工变化。</p></div></div>
        <div class="seg">
          <button class="${state.reportPeriod === 'daily' ? 'active' : ''}" data-act="report-period" data-period="daily">日报</button>
          <button class="${state.reportPeriod === 'weekly' ? 'active' : ''}" data-act="report-period" data-period="weekly">周报</button>
          <button class="${state.reportPeriod === 'monthly' ? 'active' : ''}" data-act="report-period" data-period="monthly">月报</button>
        </div>
        <div class="grid grid-4">
          <div class="kpi"><div class="kpi-head"><span>统计周期</span></div><div class="kpi-val" style="font-size:17px;margin-top:10px">${esc(r.label)}</div><div class="kpi-foot">共完成 ${r.tasks} 次任务</div></div>
          <div class="kpi"><div class="kpi-head"><span>累计 Token</span></div><div class="kpi-val">${esc(r.tokens)}</div><div class="kpi-foot">缓存命中 ${esc(r.cacheHit)}</div></div>
          <div class="kpi"><div class="kpi-head"><span>重复返工率</span></div><div class="kpi-val" style="color:var(--green)">${esc(r.repeatErr)}</div><div class="kpi-foot">环比变化 ${esc(r.delta)}</div></div>
          <div class="kpi"><div class="kpi-head"><span>隐私拦截保护</span></div><div class="kpi-val">${r.privacyBlocked} 次</div><div class="kpi-foot">零凭据泄露事件</div></div>
        </div>
      `;
    }
    return `
      <div class="heading"><div><h1>反馈与返工捕获池</h1><p>汇总终端与阅读器中记录的用户纠偏，筛选高价值问题提炼为有边界经验。</p></div></div>
      <div class="panel">
        ${state.feedbacks
          .map(
            (f) => `<div class="list-row">
              <div class="row-body">
                <div class="row-title">「${esc(f.quote)}」 <span class="pill">${esc(f.tool)}</span> <span class="pill warn">${esc(f.type)}</span></div>
                <div class="row-sub">来源会话：${esc(f.sessionTitle)} · ${esc(f.time)}</div>
              </div>
              ${f.status === 'new' ? `<button class="btn btn-sm btn-primary" data-act="promote-fb" data-id="${f.id}">提炼为候选经验</button>` : '<span class="pill ok">已提炼</span>'}
            </div>`
          )
          .join('')}
      </div>
    `;
  }

  function renderSkills(state, sub) {
    if (sub === 'experiments') {
      return `
        <div class="heading"><div><h1>验证实验（A/B 对照场）</h1><p>同模型、同任务分别执行无规则基线与有规则候选调用，按固定必含/禁用项确定性评测。</p></div></div>
        ${state.candidates
          .map(
            (c) => `<div class="panel panel-pad">
              <div class="row-between" style="margin-bottom:10px">
                <div><strong>${esc(c.title)}</strong> <span class="pill">来源 ${esc(c.sourceId)}</span><div style="font-size:12px;color:var(--muted)">成本增量 ${esc(c.costDelta)} · 对照案例 ${c.casesTotal} 例</div></div>
                <div class="row">
                  ${c.adopted ? '<span class="pill ok">已发布至 Skill 库</span>' : c.verified ? `<button class="btn btn-sm btn-primary" data-act="adopt-cand" data-id="${c.id}">发布为 Skill v1.0</button>` : `<button class="btn btn-sm btn-soft" data-act="verify-cand" data-id="${c.id}">运行 A/B 对照</button>`}
                </div>
              </div>
              <div class="compare-grid">
                <div class="compare-card"><div style="font-size:12px;font-weight:700;color:var(--red);margin-bottom:6px">基线对照组（无规则 · ${c.baselinePass}/${c.casesTotal} 通过）</div><div style="font-size:13px;white-space:pre-wrap">${esc(c.beforeExample)}</div></div>
                <div class="compare-card after"><div class="row-between" style="margin-bottom:6px"><span style="font-size:12px;font-weight:700;color:var(--green)">候选实验组（应用规则 · ${c.treatmentPass}/${c.casesTotal} 通过）</span><span class="pill ok">${c.verified ? '已验收' : '待跑分'}</span></div><div style="font-size:13px;white-space:pre-wrap">${esc(c.afterExample)}</div></div>
              </div>
            </div>`
          )
          .join('')}
      `;
    }
    if (sub === 'library') {
      return `
        <div class="heading"><div><h1>Skill 资产库</h1><p>同族规则强制单一生效，版本可追溯、可随时停用或回滚至旧合格版本。</p></div></div>
        <div class="panel">
          ${state.skills
            .map(
              (s) => `<div class="list-row">
                <div class="row-icon purple">${ICONS.skills}</div>
                <div class="row-body">
                  <div class="row-title">${esc(s.name)} <span class="pill">${esc(s.version)}</span></div>
                  <div class="row-sub">${esc(s.summary)} · 作用域：${esc(s.scope)}</div>
                </div>
                <button class="switch ${s.active ? 'on' : ''}" data-act="toggle-skill" data-id="${s.id}"></button>
              </div>`
            )
            .join('')}
        </div>
      `;
    }
    if (sub === 'application') {
      return `
        <div class="heading"><div><h1>应用与防退步效果</h1><p>追踪每条已发布 Skill 在真实任务中的调用频次与重复纠正改善证据。</p></div></div>
        <div class="panel">
          ${state.skills
            .map(
              (s) => `<div class="list-row">
                <div class="row-body">
                  <div class="row-title">${esc(s.name)} <span class="pill purple">${esc(s.version)}</span></div>
                  <div class="row-sub">${esc(s.impact)}</div>
                </div>
                <span class="pill ${s.active ? 'ok' : ''}">${s.active ? '持续生效中' : '已停用'}</span>
              </div>`
            )
            .join('')}
        </div>
      `;
    }
    return `
      <div class="heading"><div><h1>经验候选</h1><p>来自人工纠正或返工记录的待验证规约，写清适用范围、依据与必含/禁用检查条件。</p></div></div>
      ${state.candidates
        .map(
          (c) => `<div class="panel panel-pad">
            <div class="row-between" style="margin-bottom:8px"><strong>${esc(c.title)}</strong><button class="btn btn-sm btn-primary" data-act="service-route" data-group="skills" data-sub="experiments">发起验证实验 →</button></div>
            <div style="font-size:13px;color:var(--muted);margin-bottom:10px">来源：${esc(c.fromQuote)} · 范围：${esc(c.scope)}</div>
            <div class="row"><span class="pill ok">必含：${c.mustInclude.map(esc).join('、')}</span><span class="pill danger">禁用：${c.mustNotInclude.map(esc).join('、')}</span></div>
          </div>`
        )
        .join('')}
    `;
  }

  function renderEmployees(state, sub) {
    if (sub === 'analyses') {
      return `
        <div class="heading"><div><h1>协作分析记录</h1><p>方案协作运行器不自动改代码，模型复核与人工接受严格分离记录。</p></div></div>
        <div class="panel">
          ${state.employeeAnalyses
            .map(
              (a) => `<div class="list-row">
                <div class="row-body">
                  <div class="row-title">${esc(a.title)} <span class="pill ${a.verdict === '人工已接受' ? 'ok' : 'warn'}">${esc(a.verdict)}</span></div>
                  <div class="row-sub">${esc(a.participants)} · ${esc(a.tokens)} · ${esc(a.time)}</div>
                  <div style="font-size:13px;margin-top:6px;color:var(--ink-2)">${esc(a.summary)}</div>
                </div>
                ${a.verdict !== '人工已接受' ? `<button class="btn btn-sm btn-primary" data-act="review-analysis" data-id="${a.id}" data-verdict="人工已接受">标记接受</button>` : ''}
              </div>`
            )
            .join('')}
        </div>
      `;
    }
    if (sub === 'memory') {
      return `
        <div class="heading"><div><h1>角色职责与隔离记忆</h1><p>各虚拟角色仅读取自身作用域内经确认的记忆约束，防止上下文串味。</p></div></div>
        <div class="panel">
          ${state.employeeMemories
            .map(
              (m) => `<div class="list-row">
                <div class="row-body">
                  <div class="row-title"><span class="pill purple">${esc(m.role)}</span> ${esc(m.text)}</div>
                  <div class="row-sub">来源：${esc(m.source)}</div>
                </div>
              </div>`
            )
            .join('')}
        </div>
      `;
    }
    return `
      <div class="heading"><div><h1>虚拟员工列表</h1><p>按角色隔离职责、关联 Skill 最新合格版本与反馈记忆。</p></div></div>
      <div class="skills-grid">
        ${state.employees
          .map(
            (e) => `<div class="skill-card">
              <div class="row-between"><strong>${esc(e.name)}</strong><span class="pill ok">${esc(e.status)}</span></div>
              <div style="font-size:13px;color:var(--ink-2);flex:1">${esc(e.role)}</div>
              <div style="font-size:12px;color:var(--muted);padding-top:8px;border-top:1px solid var(--line)">绑定 Skill ${e.boundSkills.length} 条 · 角色记忆 ${e.memoryCount} 条</div>
            </div>`
          )
          .join('')}
      </div>
    `;
  }

  function renderSystem(state, sub) {
    if (sub === 'devices') {
      return `
        <div class="heading"><div><h1>客户端设备管理（8769）</h1><p>签发一次性 6 位激活码（1 小时有效），管理 30 天设备会话与 7 天密钥轮换。</p></div><button class="btn btn-primary" data-act="issue-code">签发新配对码</button></div>
        <div class="panel panel-pad">
          <div style="font-size:14px;font-weight:700;margin-bottom:8px">激活码列表</div>
          ${state.device.pairingCodes.map((c) => `<div class="row-between" style="padding:8px 0;border-top:1px solid #edf1f6"><div><code style="font-size:15px;font-weight:700;letter-spacing:2px">${esc(c.code)}</code> · <span style="font-size:12.5px;color:var(--muted)">${esc(c.account)}</span></div><span class="pill ${c.used ? 'ok' : 'blue'}">${c.used ? '已核销' : esc(c.expires)}</span></div>`).join('')}
        </div>
        <div class="panel">
          ${state.device.devices.map((d) => `<div class="list-row"><div class="row-icon ok">M</div><div class="row-body"><div class="row-title">${esc(d.name)} <span class="pill">${esc(d.os)}</span></div><div class="row-sub">${esc(d.gen)} · 会话${esc(d.session)} · 纳管 ${d.tools} 个工具 · 最近活跃 ${esc(d.lastActive)}</div></div><span class="pill ${d.status.includes('在线') ? 'ok' : ''}">${esc(d.status)}</span></div>`).join('')}
        </div>
      `;
    }
    if (sub === 'storage') {
      return `
        <div class="heading"><div><h1>采集与分库存储</h1><p>requests 与 sessions 双库隔离存储，正文默认按保留策略自动滚动清理。</p></div></div>
        <div class="panel panel-pad">
          <div style="font-size:14px;font-weight:700;margin-bottom:6px">SQLite 分库状态</div>
          <div style="font-size:13px;margin-bottom:8px">${esc(state.ops.storage)}</div>
          <div style="font-size:12.5px;color:var(--muted)">保留策略：${esc(state.ops.retention)}</div>
        </div>
      `;
    }
    if (sub === 'ops') {
      return `
        <div class="heading"><div><h1>服务运维与灾难恢复</h1><p>基于 SQLite Online Backup API 创建单库一致快照，支持完整性校验与隔离恢复演练。</p></div><button class="btn btn-primary" data-act="create-backup">创建在线快照</button></div>
        <div class="panel">
          ${state.ops.backups.map((b) => `<div class="list-row"><div class="row-body"><div class="row-title">${esc(b.id)} <span class="pill">${esc(b.size)}</span></div><div class="row-sub">SHA-256：<code>${esc(b.sha)}</code> · 权限 0600（不含主密钥）</div></div><div class="row"><span class="pill ok">摘要完整</span>${b.rehearsed ? '<span class="pill ok">隔离演练通过</span>' : `<button class="btn btn-sm" data-act="rehearse-backup" data-id="${b.id}">隔离恢复演练</button>`}</div></div>`).join('')}
        </div>
      `;
    }
    if (sub === 'settings') {
      return `
        <div class="heading"><div><h1>系统设置与安全边界</h1><p>管理回环访问限制、端口隔离策略与数据目录生命周期锁。</p></div></div>
        <div class="panel panel-pad">
          <div style="font-size:13.5px;margin-bottom:8px"><strong>端口绑定：</strong><code>${esc(state.ops.ports)}</code></div>
          <div style="font-size:13.5px;margin-bottom:8px"><strong>文件锁状态：</strong>${esc(state.ops.lockStatus)}</div>
          <div style="font-size:12.5px;color:var(--muted)">管理端 8766 与兼容代理 8768 强制绑定回环地址，仅设备端口 8769 可按需对局域网开放。</div>
        </div>
      `;
    }
    return `
      <div class="heading"><div><h1>模型连接与渠道（透明代理）</h1><p>管理 OpenAI/Codex、Claude、Gemini、DeepSeek 账号；不做订阅转换，每个账号独立配置隐私策略。</p></div><button class="btn btn-primary" data-act="open-add-provider">添加 API 账号</button></div>
      <div class="panel">
        ${state.providers.map((p) => `<div class="list-row"><div class="row-icon">${esc(p.vendor[0])}</div><div class="row-body"><div class="row-title">${esc(p.name)} <span class="pill">${esc(p.protocol)}</span> <span class="pill blue">${esc(p.model)}</span></div><div class="row-sub"><code>${esc(p.proxyUrl)}</code> · ${esc(p.lastTest)}</div></div><button class="btn btn-sm" data-act="test-provider" data-id="${p.id}">连通测速</button></div>`).join('')}
      </div>
    `;
  }

  global.TMServiceViews = {
    render(state) {
      const g = state.serviceGroup;
      const s = state.serviceSub;
      const curGroup = NAV_GROUPS.find((x) => x.id === g) || NAV_GROUPS[0];
      const pendingPrivacy = state.privacyEvents.filter((e) => e.status === 'pending').length;
      const newFb = state.feedbacks.filter((f) => f.status === 'new').length;
      const pendingCand = state.candidates.filter((c) => !c.adopted).length;

      let body = '';
      if (g === 'overview') body = renderOverview(state, s);
      else if (g === 'audit') body = renderAudit(state, s);
      else if (g === 'quality') body = renderQuality(state, s);
      else if (g === 'skills') body = renderSkills(state, s);
      else if (g === 'employees') body = renderEmployees(state, s);
      else body = renderSystem(state, s);

      return `
        <div class="shell">
          <aside class="sidebar">
            <div class="service-brand">
              <div class="service-icon">T</div>
              <div><strong>TraceMason</strong><span>治理与经验中枢</span></div>
            </div>
            <div class="nav-sec">六大核心板块</div>
            ${NAV_GROUPS.map((grp) => {
              const badge = grp.id === 'audit' ? pendingPrivacy : grp.id === 'quality' ? newFb : grp.id === 'skills' ? pendingCand : 0;
              return `<button class="nav-item ${g === grp.id ? 'active' : ''}" data-act="service-route" data-group="${grp.id}" data-sub="${grp.subs[0][0]}">
                ${ICONS[grp.id]} ${grp.title}
                ${badge ? `<span class="nav-count ${grp.id === 'audit' ? 'alert' : ''}">${badge}</span>` : ''}
              </button>`;
            }).join('')}
            <div class="side-bottom" style="padding:12px 10px 0;font-size:11.5px;color:#758ba8">
              <div>6 组 19 页完整架构</div>
              <div style="margin-top:2px">127.0.0.1:8766</div>
            </div>
          </aside>

          <section class="work">
            <header class="work-head">
              <div class="row" style="gap:6px">
                <span>${curGroup.title}</span>
                <span>/</span>
                ${curGroup.subs.map(([subId, subTitle]) => `<button class="btn btn-sm ${s === subId ? 'btn-soft' : ''}" style="border:0;padding:3px 9px" data-act="service-route" data-group="${g}" data-sub="${subId}">${subTitle}</button>`).join('')}
              </div>
              <span>私有本机运行</span>
            </header>
            <main class="work-main"><div class="work-wrap">${body}</div></main>
          </section>
        </div>
      `;
    },
  };
})(window);
