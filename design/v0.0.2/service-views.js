/* TraceMason Core Service (Web Console) — Studio-Grade 6-Group × 19-Page Suite */
(function (global) {
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
    { id: 'audit', title: '使用审计', subs: [['security', '隐私防护工作台'], ['sessions', '会话与请求'], ['sources', '数据来源']] },
    { id: 'quality', title: '质量评估', subs: [['tasks', '任务质量'], ['feedback', '反馈与返工'], ['reports', '周期报告']] },
    { id: 'skills', title: '经验与 Skills', subs: [['candidates', '经验候选'], ['experiments', 'A/B 验证实验'], ['library', 'Skill 库'], ['application', '应用与效果']] },
    { id: 'employees', title: '虚拟员工', subs: [['list', '员工列表'], ['analyses', '分析记录'], ['memory', '职责与记忆']] },
    { id: 'system', title: '系统管理', subs: [['models', '模型渠道'], ['devices', '客户端设备'], ['storage', '采集与存储'], ['ops', '服务运维'], ['settings', '系统设置']] },
  ];

  function renderParts(parts) {
    return parts.map((p) => (p.secret ? `<mark class="secret">${esc(p.secret)}</mark>` : p.masked ? `<mark class="masked">${esc(p.masked)}</mark>` : esc(p.text))).join('');
  }

  function renderOverview(state, sub) {
    const pendingPrivacy = state.privacyEvents.filter((e) => e.status === 'pending');
    const newFb = state.feedbacks.filter((f) => f.status === 'new');
    const pendingCand = state.candidates.filter((c) => !c.adopted);
    const pendingAn = state.employeeAnalyses.filter((a) => a.verdict === '待人工复核');

    if (sub === 'pending') {
      return `
        <div class="heading"><div><h1>待处理事项</h1><p>集中处置需要人工决策的隐私拦截、新纠正、A/B 验证实验与员工分析。</p></div></div>
        <div class="panel">
          ${pendingPrivacy.map((e) => `<div class="list-row"><div class="row-body"><div class="row-title">${esc(e.summary)} <span class="pill danger">隐私拦截</span></div><div class="row-sub">${esc(e.tool)} · ${esc(e.device)} · ${esc(e.time)}</div></div><button class="btn btn-sm btn-primary" data-act="jump-privacy" data-id="${e.id}">进入工作台</button></div>`).join('')}
          ${newFb.map((f) => `<div class="list-row"><div class="row-body"><div class="row-title">「${esc(f.quote)}」 <span class="pill blue">${esc(f.type)}</span></div><div class="row-sub">${esc(f.tool)} · ${esc(f.sessionTitle)}</div></div><button class="btn btn-sm btn-primary" data-act="promote-fb" data-id="${f.id}">提炼为候选</button></div>`).join('')}
          ${pendingCand.map((c) => `<div class="list-row"><div class="row-body"><div class="row-title">${esc(c.title)} <span class="pill purple">A/B 实验</span></div><div class="row-sub">${c.verified ? '全部案例已通过，待发布' : '待运行 3 例对照套件'}</div></div><button class="btn btn-sm" data-act="service-route" data-group="skills" data-sub="experiments">进入实验场</button></div>`).join('')}
          ${pendingAn.map((a) => `<div class="list-row"><div class="row-body"><div class="row-title">${esc(a.title)} <span class="pill warn">待复核</span></div><div class="row-sub">${esc(a.participants)} · ${esc(a.tokens)}</div></div><button class="btn btn-sm" data-act="service-route" data-group="employees" data-sub="analyses">去复核</button></div>`).join('')}
        </div>
      `;
    }

    return `
      <div class="heading"><div><h1>工作概览</h1><p>多端代理流量、出站隐私拦截、重复纠正下降趋势与模型渠道健康全景。</p></div><span class="pill ok">3 台设备在线 · 4 条渠道健康</span></div>
      <div class="grid grid-4" style="margin-bottom:14px">
        <div class="kpi"><div class="kpi-label">今日代理请求</div><div class="kpi-val">166</div><div class="kpi-sub">成功率 99.3% · 248.6K tokens</div></div>
        <div class="kpi"><div class="kpi-label">待确认隐私拦截</div><div class="kpi-val" style="color:${pendingPrivacy.length ? 'var(--red)' : 'var(--green)'}">${pendingPrivacy.length}</div><div class="kpi-sub">近 7 天拦截 19 次高危外发</div></div>
        <div class="kpi"><div class="kpi-label">重复纠正率</div><div class="kpi-val" style="color:var(--green)">11%</div><div class="kpi-sub">较应用经验前下降 23pp</div></div>
        <div class="kpi"><div class="kpi-label">生效 Skill 资产</div><div class="kpi-val">${state.skills.filter((s) => s.active).length}</div><div class="kpi-sub">同族单一生效 · 可随时撤销</div></div>
      </div>

      <div class="grid" style="grid-template-columns: 1.7fr 1fr; margin-bottom:14px">
        <div class="panel panel-pad" style="margin:0">
          <div class="row-between" style="margin-bottom:10px">
            <div><strong style="font-size:14px">近 7 天任务量与重复纠正率</strong><div style="font-size:12px;color:var(--text-3)">灰柱：每日任务量 · 橙线：重复纠正率（34% → 11%）</div></div>
            <span class="pill ok">显著改善</span>
          </div>
          <svg viewBox="0 0 540 135" style="width:100%;height:130px;display:block">
            <g fill="var(--bg-hover)">
              <rect x="24" y="74" width="36" height="44" rx="5"/><rect x="98" y="64" width="36" height="54" rx="5"/>
              <rect x="172" y="56" width="36" height="62" rx="5"/><rect x="246" y="48" width="36" height="70" rx="5"/>
              <rect x="320" y="52" width="36" height="66" rx="5"/><rect x="394" y="40" width="36" height="78" rx="5"/>
              <rect x="468" y="30" width="36" height="88" rx="5"/>
            </g>
            <path d="M42,26 C116,34 190,48 264,58 C338,70 412,82 486,94" fill="none" stroke="#f97316" stroke-width="2.5" stroke-linecap="round"/>
            <circle cx="42" cy="26" r="4" fill="#f97316"/><circle cx="264" cy="58" r="3.5" fill="#f97316"/><circle cx="486" cy="94" r="4.5" fill="#10b981"/>
            <text x="28" y="16" font-size="11" fill="var(--text-3)">34%</text>
            <text x="474" y="83" font-size="11" font-weight="700" fill="#10b981">11%</text>
          </svg>
        </div>

        <div class="panel panel-pad" style="margin:0">
          <strong style="font-size:14px;display:block;margin-bottom:10px">渠道流量占比</strong>
          <div style="display:flex;align-items:center;gap:16px">
            <svg viewBox="0 0 100 100" style="width:96px;height:96px;flex-shrink:0">
              <circle cx="50" cy="50" r="36" fill="none" stroke="var(--bg-hover)" stroke-width="14"/>
              <circle cx="50" cy="50" r="36" fill="none" stroke="#2563eb" stroke-width="14" stroke-dasharray="92 226" transform="rotate(-90 50 50)"/>
              <circle cx="50" cy="50" r="36" fill="none" stroke="#f97316" stroke-width="14" stroke-dasharray="56 226" stroke-dashoffset="-92" transform="rotate(-90 50 50)"/>
              <circle cx="50" cy="50" r="36" fill="none" stroke="#10b981" stroke-width="14" stroke-dasharray="46 226" stroke-dashoffset="-148" transform="rotate(-90 50 50)"/>
              <circle cx="50" cy="50" r="36" fill="none" stroke="#7c3aed" stroke-width="14" stroke-dasharray="32 226" stroke-dashoffset="-194" transform="rotate(-90 50 50)"/>
            </svg>
            <div style="font-size:12px;display:grid;gap:6px;flex:1">
              <div class="row-between"><span>● OpenAI</span><strong>41%</strong></div>
              <div class="row-between"><span>● Claude</span><strong>25%</strong></div>
              <div class="row-between"><span>● DeepSeek</span><strong>20%</strong></div>
              <div class="row-between"><span>● Gemini</span><strong>14%</strong></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderAudit(state, sub) {
    if (sub === 'sessions') {
      return `
        <div class="heading"><div><h1>会话与请求审计</h1><p>记录每次转发的 HTTP 状态、首字节、总耗时、真实 usage 与工具调用次数。</p></div></div>
        <div class="panel">
          ${state.sessions.map((s) => `
            <div class="list-row">
              <div class="row-body">
                <div class="row-title">${esc(s.title)} <span class="pill">${esc(s.tool)}</span> <span class="pill blue">HTTP ${s.httpStatus}</span></div>
                <div class="row-sub">${esc(s.device)} · ${esc(s.project)} · TTFB ${esc(s.ttfb)} · 总耗时 ${esc(s.latency)} · in ${s.tokensIn} / out ${s.tokensOut} / cache ${s.cachedTokens}</div>
              </div>
              <button class="btn btn-sm" data-act="jump-session" data-id="${s.id}">打开阅读器</button>
            </div>`).join('')}
        </div>
      `;
    }
    if (sub === 'sources') {
      return `
        <div class="heading"><div><h1>上下文数据来源分布</h1><p>监控进入出站闸门的材料结构与默认脱敏策略。</p></div></div>
        <div class="panel panel-pad">
          ${state.dataSources.map((d) => `
            <div style="margin-bottom:14px">
              <div class="row-between" style="font-size:13px;margin-bottom:5px"><strong>${esc(d.name)}</strong><span>${esc(d.count)} (${d.ratio}%) · <span style="color:var(--text-3)">${esc(d.policy)}</span></span></div>
              <div style="height:7px;background:var(--bg-subtle);border-radius:999px;overflow:hidden"><div style="height:100%;width:${d.ratio}%;background:var(--primary);border-radius:999px"></div></div>
            </div>`).join('')}
        </div>
      `;
    }

    // Master-Detail Privacy Workbench
    const activeEv = state.privacyEvents.find((e) => e.id === state.selectedPrivacyId) || state.privacyEvents[0];
    return `
      <div class="heading"><div><h1>隐私外发防护工作台</h1><p>左侧选择拦截事件，右侧深度审查命中规则明细与原文/脱敏对照，并支持不调模型的纯本机策略试检。</p></div></div>
      <div class="master-detail" style="margin-bottom:14px">
        <div class="panel" style="margin:0">
          ${state.privacyEvents.map((ev) => `
            <div class="list-row ${activeEv && activeEv.id === ev.id ? 'selected' : ''}" style="cursor:pointer;display:block" data-act="pick-privacy" data-id="${ev.id}">
              <div class="row-between" style="margin-bottom:4px">
                <code>${esc(ev.id)}</code>
                <span class="pill ${ev.status === 'pending' ? 'danger' : ev.status === 'released' ? 'ok' : ''}">${ev.status === 'pending' ? '待确认' : ev.status === 'released' ? '已脱敏放行' : '已拒止'}</span>
              </div>
              <div style="font-size:13px;font-weight:600;margin-bottom:3px">${esc(ev.summary)}</div>
              <div style="font-size:11.5px;color:var(--text-3)">${esc(ev.tool)} · ${esc(ev.device)} · ${esc(ev.time)}</div>
            </div>`).join('')}
        </div>

        <div class="panel panel-pad" style="margin:0">
          ${activeEv ? `
            <div class="row-between" style="padding-bottom:12px;border-bottom:1px solid var(--border);margin-bottom:12px">
              <div>
                <div style="font-size:16px;font-weight:700">${esc(activeEv.summary)}</div>
                <div style="font-size:12px;color:var(--text-3)">${esc(activeEv.id)} · ${esc(activeEv.account)} · ${esc(activeEv.tool)} (${esc(activeEv.device)})</div>
              </div>
              ${activeEv.status === 'pending' ? `
                <div class="row">
                  <button class="btn btn-sm" data-act="resolve-privacy" data-id="${activeEv.id}" data-decision="blocked">保持阻断</button>
                  <button class="btn btn-sm btn-primary" data-act="resolve-privacy" data-id="${activeEv.id}" data-decision="released">领取脱敏候选放行</button>
                </div>` : `<span class="pill ok">${activeEv.status === 'released' ? '已按脱敏版本放行' : '已永久拒止'}</span>`}
            </div>

            <div style="font-size:12px;font-weight:700;color:var(--text-2);margin-bottom:6px">命中规则明细（${activeEv.hits.length} 项）</div>
            <div class="panel" style="margin-bottom:12px">
              ${activeEv.hits.map((h) => `
                <div class="list-row" style="padding:8px 12px">
                  <span class="pill danger">${esc(h.severity)}</span>
                  <code style="font-weight:600">${esc(h.rule)}</code>
                  <span style="font-size:12px;color:var(--text-3);flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(h.match)}</span>
                  <span class="pill ok">${esc(h.action)}</span>
                </div>`).join('')}
            </div>

            <div class="grid grid-2">
              <div class="privacy-box"><div style="font-size:11.5px;font-weight:700;color:var(--red);margin-bottom:5px">拦截前原文（仅留存本机）</div>${renderParts(activeEv.rawParts)}</div>
              <div class="privacy-box safe"><div style="font-size:11.5px;font-weight:700;color:var(--green);margin-bottom:5px">脱敏候选安全预览</div>${renderParts(activeEv.safeParts)}</div>
            </div>
          ` : ''}
        </div>
      </div>

      <div class="panel panel-pad">
        <div class="row-between" style="margin-bottom:6px"><strong style="font-size:13.5px">本机策略试检（绝不调用上游模型）</strong><button class="btn btn-sm btn-primary" data-act="run-dryrun">运行试检</button></div>
        <textarea id="dryrun-input" class="input" rows="2">${esc(state.dryRunInput)}</textarea>
        ${state.dryRunResult ? `<div class="privacy-box safe" style="margin-top:10px"><strong>命中 ${state.dryRunResult.hitCount} 处敏感项：</strong>${esc(state.dryRunResult.masked)}</div>` : ''}
      </div>
    `;
  }

  function renderQuality(state, sub) {
    if (sub === 'tasks') {
      return `
        <div class="heading"><div><h1>任务质量与完成证据核验</h1><p>核对每项任务的完成声明是否附带真实测试执行结果。</p></div></div>
        <div class="panel">
          ${state.sessions.map((s) => `
            <div class="list-row">
              <div class="row-body">
                <div class="row-title">${esc(s.title)} <span class="pill">${esc(s.tool)}</span></div>
                <div class="row-sub">工具调用 ${s.toolCalls} 次 · 输入 ${s.tokensIn} / 输出 ${s.tokensOut} tokens</div>
              </div>
              <span class="pill ${s.evidenceStatus === 'verified' ? 'ok' : 'danger'}">${s.evidenceStatus === 'verified' ? '声明与测试证据一致' : '宣称完成但未跑测试'}</span>
            </div>`).join('')}
        </div>
      `;
    }
    if (sub === 'reports') {
      const r = state.reports[state.reportPeriod];
      return `
        <div class="heading"><div><h1>周期质量与成本报告</h1><p>按日 / 周 / 月聚合真实任务量、缓存命中率、隐私拦截与返工率变化。</p></div></div>
        <div class="seg">
          <button class="${state.reportPeriod === 'daily' ? 'active' : ''}" data-act="report-period" data-period="daily">日报</button>
          <button class="${state.reportPeriod === 'weekly' ? 'active' : ''}" data-act="report-period" data-period="weekly">周报</button>
          <button class="${state.reportPeriod === 'monthly' ? 'active' : ''}" data-act="report-period" data-period="monthly">月报</button>
        </div>
        <div class="grid grid-4">
          <div class="kpi"><div class="kpi-label">统计周期</div><div class="kpi-val" style="font-size:16px;margin-top:8px">${esc(r.label)}</div><div class="kpi-sub">共 ${r.tasks} 次任务</div></div>
          <div class="kpi"><div class="kpi-label">真实 Token 用量</div><div class="kpi-val">${esc(r.tokens)}</div><div class="kpi-sub">缓存命中 ${esc(r.cacheHit)}</div></div>
          <div class="kpi"><div class="kpi-label">重复返工率</div><div class="kpi-val" style="color:var(--green)">${esc(r.repeatErr)}</div><div class="kpi-sub">环比 ${esc(r.delta)}</div></div>
          <div class="kpi"><div class="kpi-label">隐私拦截</div><div class="kpi-val">${r.privacyBlocked} 次</div><div class="kpi-sub">零敏感凭据外泄</div></div>
        </div>
      `;
    }
    return `
      <div class="heading"><div><h1>反馈与返工捕获池</h1><p>汇总终端与会话阅读器记录的用户纠正，一键提炼为有边界的候选经验。</p></div></div>
      <div class="panel">
        ${state.feedbacks.map((f) => `
          <div class="list-row">
            <div class="row-body">
              <div class="row-title">「${esc(f.quote)}」 <span class="pill">${esc(f.tool)}</span> <span class="pill warn">${esc(f.type)}</span></div>
              <div class="row-sub">来源：${esc(f.sessionTitle)} · ${esc(f.time)}</div>
            </div>
            ${f.status === 'new' ? `<button class="btn btn-sm btn-primary" data-act="promote-fb" data-id="${f.id}">提炼为候选</button>` : '<span class="pill ok">已提炼</span>'}
          </div>`).join('')}
      </div>
    `;
  }

  function renderSkills(state, sub) {
    if (sub === 'experiments') {
      const cand = state.candidates.find((c) => c.id === state.selectedCandidateId) || state.candidates[0];
      const curCase = cand.cases[state.selectedAbCaseIdx] || cand.cases[0];
      return `
        <div class="heading">
          <div><h1>A/B 对照验证实验场</h1><p>多案例同模型逐例对比「无规则基线 vs 应用候选经验」，全部确定性检查通过才允许发布。</p></div>
          <div class="row">
            ${cand.adopted ? '<span class="pill ok">已发布至 Skill 库</span>' : cand.verified ? `<button class="btn btn-primary" data-act="adopt-cand" data-id="${cand.id}">发布为 Skill v1.0</button>` : `<button class="btn btn-primary" data-act="verify-cand" data-id="${cand.id}">运行全部 ${cand.cases.length} 例对照</button>`}
          </div>
        </div>

        <div class="panel panel-pad">
          <div class="row-between" style="margin-bottom:10px">
            <div><strong style="font-size:15px">${esc(cand.title)}</strong> <span class="pill">来源 ${esc(cand.sourceId)}</span></div>
            <span class="pill ${cand.verified ? 'ok' : 'warn'}">${cand.verified ? `全部 ${cand.cases.length}/${cand.cases.length} 通过` : '待运行评测'}</span>
          </div>
          <div class="seg">
            ${cand.cases.map((cs, idx) => `<button class="${idx === state.selectedAbCaseIdx ? 'active' : ''}" data-act="pick-ab-case" data-idx="${idx}">${esc(cs.name)}</button>`).join('')}
          </div>
          <div style="font-size:12.5px;color:var(--text-3);margin-bottom:12px">测试输入：<code>${esc(curCase.prompt)}</code></div>
          <div class="grid grid-2">
            <div class="privacy-box">
              <div class="row-between" style="margin-bottom:6px"><strong style="color:var(--red)">对照组（无规则基线）</strong><span class="pill">${curCase.baseline.tokens} tokens</span></div>
              <div style="white-space:pre-wrap;margin-bottom:10px">${esc(curCase.baseline.text)}</div>
              ${curCase.baseline.checks.map((ck) => `<div style="font-size:12px;color:var(--red)">${esc(ck)}</div>`).join('')}
            </div>
            <div class="privacy-box safe">
              <div class="row-between" style="margin-bottom:6px"><strong style="color:var(--green)">实验组（应用候选规则）</strong><span class="pill ok">${curCase.treatment.tokens} tokens (+${curCase.treatment.tokens - curCase.baseline.tokens})</span></div>
              <div style="white-space:pre-wrap;margin-bottom:10px">${esc(curCase.treatment.text)}</div>
              ${curCase.treatment.checks.map((ck) => `<div style="font-size:12px;color:var(--green)">${esc(ck)}</div>`).join('')}
            </div>
          </div>
        </div>
      `;
    }
    if (sub === 'library') {
      return `
        <div class="heading"><div><h1>Skill 资产库</h1><p>同族规则单一生效，点击任意条目查看完整 SKILL.md、版本历史与启停控制。</p></div></div>
        <div class="panel">
          ${state.skills.map((s) => `
            <div class="list-row">
              <div class="row-body">
                <div class="row-title">${esc(s.name)} <span class="pill purple">${esc(s.version)}</span></div>
                <div class="row-sub">${esc(s.summary)} · 作用域：${esc(s.scope)}</div>
              </div>
              <button class="btn btn-sm" data-act="open-skill-inspector" data-id="${s.id}">查看详情</button>
              <button class="switch ${s.active ? 'on' : ''}" data-act="toggle-skill" data-id="${s.id}"></button>
            </div>`).join('')}
        </div>
      `;
    }
    if (sub === 'application') {
      return `
        <div class="heading"><div><h1>应用与防退步效果</h1><p>追踪已启用 Skill 在真实开发任务中的调用频次与防退步收益。</p></div></div>
        <div class="panel">
          ${state.skills.map((s) => `<div class="list-row"><div class="row-body"><div class="row-title">${esc(s.name)} <span class="pill">${esc(s.version)}</span></div><div class="row-sub">${esc(s.impact)}</div></div><span class="pill ${s.active ? 'ok' : ''}">${s.active ? '生效中' : '已停用'}</span></div>`).join('')}
        </div>
      `;
    }
    return `
      <div class="heading"><div><h1>经验候选</h1><p>每条候选经验都绑定真实来源、适用范围与确定性验收条件。</p></div></div>
      ${state.candidates.map((c) => `
        <div class="panel panel-pad">
          <div class="row-between" style="margin-bottom:6px"><strong>${esc(c.title)}</strong><button class="btn btn-sm btn-primary" data-act="service-route" data-group="skills" data-sub="experiments">进入 A/B 实验 →</button></div>
          <div style="font-size:12.5px;color:var(--text-3);margin-bottom:8px">来源：${esc(c.fromQuote)} · 适用：${esc(c.scope)}</div>
          <div class="row"><span class="pill ok">必含：${c.mustInclude.map(esc).join('、')}</span><span class="pill danger">禁用：${c.mustNotInclude.map(esc).join('、')}</span></div>
        </div>`).join('')}
    `;
  }

  function renderEmployees(state, sub) {
    if (sub === 'analyses') {
      return `
        <div class="heading"><div><h1>协作分析记录</h1><p>方案协作运行器不自动改代码，模型复核与人工接受严格分离。</p></div></div>
        <div class="panel">
          ${state.employeeAnalyses.map((a) => `
            <div class="list-row">
              <div class="row-body">
                <div class="row-title">${esc(a.title)} <span class="pill ${a.verdict === '人工已接受' ? 'ok' : 'warn'}">${esc(a.verdict)}</span></div>
                <div class="row-sub">${esc(a.participants)} · ${esc(a.tokens)} · ${esc(a.time)}</div>
                <div style="font-size:13px;margin-top:5px;color:var(--text-2)">${esc(a.summary)}</div>
              </div>
              ${a.verdict !== '人工已接受' ? `<button class="btn btn-sm btn-primary" data-act="review-analysis" data-id="${a.id}" data-verdict="人工已接受">人工接受</button>` : ''}
            </div>`).join('')}
        </div>
      `;
    }
    if (sub === 'memory') {
      return `
        <div class="heading"><div><h1>角色职责与隔离记忆</h1><p>各虚拟角色仅读取自身作用域内经确认的记忆约束。</p></div></div>
        <div class="panel">
          ${state.employeeMemories.map((m) => `<div class="list-row"><div class="row-body"><div class="row-title"><span class="pill purple">${esc(m.role)}</span> ${esc(m.text)}</div><div class="row-sub">来源：${esc(m.source)}</div></div></div>`).join('')}
        </div>
      `;
    }
    return `
      <div class="heading"><div><h1>虚拟员工列表</h1><p>按角色隔离职责、绑定最新合格 Skill 版本与反馈记忆。</p></div></div>
      <div class="grid grid-3">
        ${state.employees.map((e) => `<div class="panel panel-pad"><div class="row-between" style="margin-bottom:6px"><strong>${esc(e.name)}</strong><span class="pill ok">${esc(e.status)}</span></div><div style="font-size:13px;color:var(--text-2);margin-bottom:10px">${esc(e.role)}</div><div style="font-size:11.5px;color:var(--text-3)">绑定 Skill ${e.boundSkills.length} 条 · 角色记忆 ${e.memoryCount} 条</div></div>`).join('')}
      </div>
    `;
  }

  function renderSystem(state, sub) {
    if (sub === 'devices') {
      return `
        <div class="heading"><div><h1>客户端设备管理（8769）</h1><p>签发一次性 6 位配对码，监控 30 天设备会话与 7 天密钥轮换，支持一键吊销。</p></div><button class="btn btn-primary" data-act="issue-code">签发新配对码</button></div>
        <div class="panel panel-pad">
          <div style="font-weight:700;margin-bottom:6px">一次性配对码</div>
          ${state.device.pairingCodes.map((c) => `<div class="row-between" style="padding:7px 0;border-top:1px solid var(--border)"><div><code style="font-size:14px;font-weight:700;letter-spacing:2px">${esc(c.code)}</code> · <span style="font-size:12px;color:var(--text-3)">${esc(c.account)}</span></div><span class="pill ${c.used ? 'ok' : 'blue'}">${c.used ? '已核销' : esc(c.expires)}</span></div>`).join('')}
        </div>
        <div class="panel">
          ${state.device.devices.map((d) => `
            <div class="list-row">
              <div class="row-body">
                <div class="row-title">${esc(d.name)} <code>${esc(d.clientId)}</code> <span class="pill ${d.status === '在线' ? 'ok' : d.status === '已吊销' ? 'danger' : ''}">${esc(d.status)}</span></div>
                <div class="row-sub">${esc(d.os)} · ${esc(d.gen)} · 会话${esc(d.session)} · 最近活跃 ${esc(d.lastActive)}</div>
              </div>
              ${d.status !== '已吊销' ? `<button class="btn btn-sm btn-danger" data-act="revoke-device" data-id="${d.id}">吊销会话</button>` : ''}
            </div>`).join('')}
        </div>
      `;
    }
    if (sub === 'storage') {
      return `<div class="heading"><div><h1>采集与分库存储</h1><p>requests 与 sessions 双库隔离存储，自动滚动清理。</p></div></div><div class="panel panel-pad"><div style="font-weight:700;margin-bottom:6px">${esc(state.ops.storage)}</div><div style="font-size:12.5px;color:var(--text-3)">保留策略：${esc(state.ops.retention)}</div></div>`;
    }
    if (sub === 'ops') {
      return `
        <div class="heading"><div><h1>服务运维与灾难恢复</h1><p>SQLite Online Backup API 一致性快照、SHA-256 校验与隔离恢复演练。</p></div><button class="btn btn-primary" data-act="create-backup">创建在线快照</button></div>
        <div class="panel">
          ${state.ops.backups.map((b) => `<div class="list-row"><div class="row-body"><div class="row-title">${esc(b.id)} <span class="pill">${esc(b.size)}</span></div><div class="row-sub">SHA-256：<code>${esc(b.sha)}</code> · 权限 0600</div></div><div class="row"><span class="pill ok">摘要完整</span>${b.rehearsed ? '<span class="pill ok">演练通过</span>' : `<button class="btn btn-sm" data-act="rehearse-backup" data-id="${b.id}">隔离恢复演练</button>`}</div></div>`).join('')}
        </div>
      `;
    }
    if (sub === 'settings') {
      return `<div class="heading"><div><h1>系统设置与安全边界</h1><p>回环访问限制、端口隔离与生命周期文件锁。</p></div></div><div class="panel panel-pad"><div style="margin-bottom:8px"><strong>端口策略：</strong><code>${esc(state.ops.ports)}</code></div><div><strong>文件锁：</strong>${esc(state.ops.lockStatus)}</div></div>`;
    }
    const q = (state.channelSearch || '').trim().toLowerCase();
    const list = state.providers.filter((p) => !q || p.name.toLowerCase().includes(q) || p.vendor.toLowerCase().includes(q) || p.model.toLowerCase().includes(q));
    return `
      <div class="heading">
        <div><h1>模型渠道与透明代理</h1><p>不做订阅转换，支持按渠道配置独立隐私策略与实时单模型测试。</p></div>
        <div class="row">
          <input id="channel-search" class="input" style="width:200px" placeholder="筛选渠道或模型..." value="${esc(state.channelSearch)}" />
          <button class="btn btn-primary" data-act="open-provider-editor">添加渠道</button>
        </div>
      </div>
      <div class="panel">
        ${list.map((p) => `
          <div class="list-row">
            <div class="row-icon">${esc(p.vendor[0])}</div>
            <div class="row-body">
              <div class="row-title">${esc(p.name)} <span class="pill">${esc(p.protocol)}</span> <span class="pill blue">${esc(p.model)}</span></div>
              <div class="row-sub"><code>${esc(p.proxyUrl)}</code> · 秘密：${p.secretPolicy === 'block' ? '拦截' : '移除'} · 身份：别名化 · ${esc(p.lastTest)}</div>
            </div>
            <div class="row">
              <button class="btn btn-sm" data-act="open-model-test" data-id="${p.id}">测试</button>
              <button class="btn btn-sm" data-act="open-provider-editor" data-id="${p.id}">编辑</button>
            </div>
          </div>`).join('')}
      </div>
    `;
  }

  global.TMServiceViews = {
    render(state) {
      const g = state.serviceGroup, s = state.serviceSub;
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
            <div class="app-brand"><div class="app-logo">T</div><div><strong>TraceMason</strong><span>治理与经验中枢</span></div></div>
            <div class="nav-sec">六大核心板块</div>
            ${NAV_GROUPS.map((grp) => {
              const badge = grp.id === 'audit' ? pendingPrivacy : grp.id === 'quality' ? newFb : grp.id === 'skills' ? pendingCand : 0;
              return `<button class="nav-item ${g === grp.id ? 'active' : ''}" data-act="service-route" data-group="${grp.id}" data-sub="${grp.subs[0][0]}">${ICONS[grp.id]} ${grp.title} ${badge ? `<span class="nav-badge ${grp.id === 'audit' ? 'alert' : ''}">${badge}</span>` : ''}</button>`;
            }).join('')}
            <div class="side-bottom"><div class="device-pill"><i class="dot-live"></i><span>127.0.0.1:8766</span></div></div>
          </aside>
          <section class="work">
            <header class="work-head">
              <div class="subnav">
                ${curGroup.subs.map(([subId, title]) => `<button class="subnav-btn ${s === subId ? 'active' : ''}" data-act="service-route" data-group="${g}" data-sub="${subId}">${title}</button>`).join('')}
              </div>
              <span>6 组 19 页完整架构</span>
            </header>
            <main class="work-main"><div class="work-wrap">${body}</div></main>
          </section>
        </div>
      `;
    },
  };
})(window);
