/* TraceMason 0.0.1 — Daily-UI Accessible Controller, Detail Drawers, Inline Dirty-Draft Guard & Partial Patching */
(function (global) {
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  let lastFocusedEl = null;
  let drawerMountedKey = null;

  function saveScrollPositions() {
    const map = {};
    document.querySelectorAll('[data-scroll-key]').forEach((el) => {
      map[el.dataset.scrollKey] = el.scrollTop;
    });
    return map;
  }
  function restoreScrollPositions(map) {
    document.querySelectorAll('[data-scroll-key]').forEach((el) => {
      if (map[el.dataset.scrollKey] !== undefined) el.scrollTop = map[el.dataset.scrollKey];
    });
  }

  function renderStageBar(state) {
    const tr = global.TM.tr;
    document.querySelectorAll('.stage-btn[data-surface]').forEach((b) => {
      b.classList.toggle('active', b.dataset.surface === state.surface);
    });
    const rbBtn = document.getElementById('btn-review-bar');
    if (rbBtn) rbBtn.textContent = tr('reviewBar');
    const dkBtn = document.getElementById('dark-toggle');
    if (dkBtn) dkBtn.textContent = state.dark ? tr('light') : tr('dark');
    const rsBtn = document.getElementById('btn-reset');
    if (rsBtn) rsBtn.textContent = tr('reset');
    const cDot = document.getElementById('client-dot');
    const sDot = document.getElementById('server-dot');
    if (cDot) cDot.style.display = state.clientNoticeDot ? 'inline-block' : 'none';
    if (sDot) sDot.style.display = state.serverNoticeDot ? 'inline-block' : 'none';
  }

  // Review Bar: Holds ALL simulation controls (Clock, Expiry, Faults, Concurrency) + 2 product-decision TBD items!
  function renderReviewBar(state) {
    const bar = document.getElementById('review-bar');
    if (!bar) return;
    bar.classList.toggle('hidden', !state.reviewBarOpen);
    const sc = state.scenarios;
    const tool = state.tools[state.selectedTool];
    const preset = !tool.cliInstalled ? 'uninstalled' : tool.configReadState;
    const nowStr = global.TMFormatTime(global.TM.getSimNowMs());

    bar.innerHTML = `
      <div class="review-row">
        <span class="review-tag">模拟服务端时钟</span>
        <code>${esc(nowStr)}</code>
        <button type="button" class="btn btn-sm" data-act="clock-reset">重置时钟</button>
        <button type="button" class="btn btn-sm" data-act="clock-1s">+1s</button>
        <button type="button" class="btn btn-sm" data-act="clock-1h">+1h</button>
        <button type="button" class="btn btn-sm" data-act="clock-1d">+1d</button>
        <button type="button" class="btn btn-sm" data-act="clock-rem-86401">剩 86401s</button>
        <button type="button" class="btn btn-sm" data-act="clock-rem-86400">剩 86400s</button>
        <button type="button" class="btn btn-sm" data-act="clock-code-boundary">跳至激活码刚好到期</button>
        <span class="review-sep"></span>
        <button type="button" class="btn btn-sm" data-act="sim-session-expired">仅会话到期</button>
        <button type="button" class="btn btn-sm" data-act="sim-key-expired">仅 Key 到期</button>
        <button type="button" class="btn btn-sm" data-act="sim-retired-key">写入未到期已退役旧 Key</button>
        <button type="button" class="btn btn-sm" data-act="sim-other-dev-backup">另一设备抢先提交会话备份</button>
        <button type="button" class="btn btn-sm" data-act="sim-secret-in-session">会话注入密钥(验隐私预检)</button>
        <button type="button" class="btn btn-sm" data-act="run-auto-backup">触发自动备份队列</button>
      </div>
      <div class="review-row">
        <span class="review-tag">评审模拟栏</span>
        <label>工具起点(${esc(tool.name)}):
          <select id="rb-tool-state" class="select" style="width:auto;padding:2px 6px;font-size:12px">
            <option value="uninstalled" ${preset==='uninstalled'?'selected':''}>未安装</option>
            <option value="empty" ${preset==='empty'?'selected':''}>已安装未配置</option>
            <option value="external_modified" ${preset==='external_modified'?'selected':''}>外部改写</option>
            <option value="matched" ${preset==='matched'?'selected':''}>已有配置</option>
          </select>
        </label>
        <label>账号测试:
          <select id="rb-prov-mode" class="select" style="width:auto;padding:2px 6px;font-size:12px">
            <option value="ok" ${sc.providerTestMode==='ok'?'selected':''}>正常</option>
            <option value="empty-catalog" ${sc.providerTestMode==='empty-catalog'?'selected':''}>空目录</option>
            <option value="auth-401" ${sc.providerTestMode==='auth-401'?'selected':''}>鉴权 401</option>
            <option value="m2-404" ${sc.providerTestMode==='m2-404'?'selected':''}>目录成功生成 404</option>
            <option value="stale-a-on-b" ${sc.providerTestMode==='stale-a-on-b'?'selected':''}>A 慢 (1.8s) B 快 (0.2s)</option>
          </select>
        </label>
        <label>轮换忙碌工具:
          <select id="rb-rot-busy" class="select" style="width:auto;padding:2px 6px;font-size:12px">
            <option value="">无</option><option value="codex" ${sc.rotationBusyTool==='codex'?'selected':''}>codex</option><option value="claude" ${sc.rotationBusyTool==='claude'?'selected':''}>claude</option><option value="gemini" ${sc.rotationBusyTool==='gemini'?'selected':''}>gemini</option>
          </select>
        </label>
        <label>轮换失败工具:
          <select id="rb-rot-fail" class="select" style="width:auto;padding:2px 6px;font-size:12px">
            <option value="">无</option><option value="codex" ${sc.rotationFailTool==='codex'?'selected':''}>codex</option><option value="claude" ${sc.rotationFailTool==='claude'?'selected':''}>claude</option><option value="gemini" ${sc.rotationFailTool==='gemini'?'selected':''}>gemini</option>
          </select>
        </label>
        <label>技能库态:
          <select id="rb-skill-scan" class="select" style="width:auto;padding:2px 6px;font-size:12px">
            <option value="ready" ${state.skillScanState==='ready'?'selected':''}>正常</option>
            <option value="scanning" ${state.skillScanState==='scanning'?'selected':''}>扫描中</option>
            <option value="empty" ${state.skillScanState==='empty'?'selected':''}>空库</option>
            <option value="unreadable" ${state.skillScanState==='unreadable'?'selected':''}>不可读</option>
          </select>
        </label>
      </div>
      <div class="review-row">
        <label><input id="rb-2nd-fail" type="checkbox" ${sc.secondFileWriteFail?'checked':''}/> 第2文件写入失败</label>
        <label><input id="rb-cli-fail" type="checkbox" ${sc.cliLaunchFail?'checked':''}/> CLI 启动失败</label>
        <label><input id="rb-sess-fail" type="checkbox" ${sc.sessionFetchFail?'checked':''}/> 会话下载失败</label>
        <label><input id="rb-sk-unw" type="checkbox" ${sc.skillDirUnwritable?'checked':''}/> 技能目录不可写</label>
        <label><input id="rb-sk-lmod" type="checkbox" ${sc.skillLocalModAfterCompare?'checked':''}/> 比较后改本地</label>
        <label><input id="rb-sk-rmod" type="checkbox" ${sc.skillRemoteModAfterCompare?'checked':''}/> 比较后改远端</label>
        <label><input id="rb-clip-deny" type="checkbox" ${sc.clipboardDeny?'checked':''}/> 拒绝剪贴板权限</label>
        <button type="button" class="btn btn-sm" data-act="toggle-offline">${state.serverOffline ? '恢复 Server 连接' : '断开 Server'}</button>
        <button type="button" class="btn btn-sm" data-act="seed-skills">注入100技能</button>
        <button type="button" class="btn btn-sm" data-surface="${state.surface === 'split' ? 'client' : 'split'}">${state.surface === 'split' ? '退出并排' : '并排核对'}</button>
      </div>
      <div class="review-tbd">待产品定案（评审项）：① 零个受管 CLI 时七天轮换如何确认（原型显式拒绝自动退役旧代）；② 模型测试回复正文是否允许持久保存（当前仅当次结果窗查看，不写入 localStorage）。</div>
    `;
  }

  function patchAccountTestDrawer(state) {
    const d = state.drawer;
    if (!d || d.type !== 'server-account-test') return;
    const catReg = document.getElementById('sat-catalog-region');
    const staleReg = document.getElementById('sat-stale-region');
    const resReg = document.getElementById('sat-result-region');
    const tr = global.TM.tr;

    if (staleReg) {
      staleReg.innerHTML = d.staleLog ? `<div class="callout ok">${esc(d.staleLog)}</div>` : '';
    }
    if (catReg) {
      if (d.catalogLoading) {
        catReg.innerHTML = `<div style="font-size:12px;color:var(--text-3)">${tr('', '正在拉取上游目录...', 'Fetching upstream catalog...')}</div>`;
      } else {
        const statusTone = d.catalogStatus === 'ok' ? 'ok' : d.catalogStatus === 'empty' ? 'warn' : 'danger';
        const statusBadge = d.catalogStatus === 'ok'
          ? tr('', '✓ 1. 上游目录：拉取成功', '✓ 1. Catalog: OK')
          : d.catalogStatus === 'empty'
            ? tr('', '⚠ 1. 上游目录：空目录', '⚠ 1. Catalog: Empty')
            : d.catalogStatus === 'local_error'
              ? tr('', '✕ 1. 上游目录：本地错误（未发送）', '✕ 1. Catalog: Local Error')
              : tr('', '✕ 1. 上游目录：拉取失败', '✕ 1. Catalog: Upstream Error');
        const httpStr = d.catalogHttp !== null && d.catalogHttp !== undefined ? `HTTP ${d.catalogHttp}` : 'HTTP —';
        const msStr = d.catalogMs !== null && d.catalogMs !== undefined ? `${d.catalogMs} ms` : '— ms';
        catReg.innerHTML = `
          <div class="callout ${statusTone === 'ok' ? 'ok' : statusTone === 'warn' ? 'warn' : 'danger'}" style="margin-bottom:8px;padding:8px 11px">
            <div class="row" style="margin-bottom:3px">
              <span class="pill ${statusTone}">${esc(statusBadge)}</span>
              <span class="pill num">${esc(httpStr)}</span>
              <span class="pill num">${esc(msStr)}</span>
              <span class="pill num">${tr('', '上游调用', 'Upstream')}: ${d.catalogUpstreamCalls ?? 0}</span>
            </div>
            <div style="font-size:12px">${esc(d.catalogMessage)}</div>
          </div>
          ${d.catalog.length
            ? `<div class="row" style="gap:6px">${d.catalog.map((m) => `<button type="button" class="btn btn-sm ${m === d.modelInput ? 'btn-primary' : ''}" data-act="pick-test-model" data-model="${esc(m)}">${esc(m)}</button>`).join('')}</div>`
            : `<div style="font-size:12px;color:var(--text-3)">${tr('', '目录列表为空（未虚构默认模型）；请在下方手输模型 ID。', 'Catalog is empty; type model ID below.')}</div>`}`;
      }
    }
    if (resReg) {
      if (!d.result) {
        resReg.innerHTML = '';
      } else {
        const r = d.result;
        const httpText = r.http !== null && r.http !== undefined ? `HTTP ${r.http}` : tr('', 'HTTP —（未发送）', 'HTTP — (Not Sent)');
        const msText = r.ms !== null && r.ms !== undefined ? `${r.ms} ms` : '— ms';
        resReg.innerHTML = `
          <div class="panel panel-pad" style="margin-top:12px;border-color:${r.ok ? 'var(--green)' : 'var(--red)'}">
            <div class="row-between" style="margin-bottom:8px">
              <div class="row">
                <span class="pill ${r.ok ? 'ok' : 'danger'}">${r.localError ? tr('', '✕ 2. 生成测试：本地错误', '✕ 2. Generate: Local Error') : (r.ok ? '✓ ' : '✕ ') + tr('', `2. 生成测试：${httpText}`, `2. Generate: ${httpText}`)}</span>
                <strong>${esc(r.accountName)}${r.model ? ` · <code>${esc(r.model)}</code>` : ''}</strong>
              </div>
              <div class="row">
                <span class="pill num">${tr('', '上游发送', 'Upstream')}: ${r.upstreamCalls ?? 0}</span>
                <span class="num" style="font-size:12px;color:var(--text-3)">${esc(msText)}${r.reqId ? ` · <code>${esc(r.reqId)}</code>` : ''}</span>
              </div>
            </div>
            ${r.reqPath ? `<div style="font-size:12px;color:var(--text-3);margin-bottom:6px">${tr('', '协议路径', 'Path')}: <code>${esc(r.reqPath)}</code></div>` : ''}
            ${r.reqPayload ? `<div class="code-box" style="margin-bottom:8px">${esc(r.reqPayload)}</div>` : ''}
            <div style="font-size:13px;line-height:1.6"><strong>${tr('', '当次结果（不落盘）', 'Result (transient)')}: </strong>${esc(r.text)}</div>
          </div>`;
      }
    }
  }

  function renderDrawer(state) {
    const backdrop = document.getElementById('drawer-backdrop');
    if (!backdrop) return;
    const d = state.drawer;
    const tr = global.TM.tr;
    const sep = global.TMI18n.sep(state.lang);

    if (!d) {
      backdrop.classList.add('hidden');
      backdrop.innerHTML = '';
      drawerMountedKey = null;
      if (lastFocusedEl && document.contains(lastFocusedEl)) {
        lastFocusedEl.focus();
        lastFocusedEl = null;
      }
      return;
    }

    const mountKey = `${d.type}:${d.accountId || d.toolId || d.skillId || d.sessId || d.devId || d.reqId || 'new'}:${d.routeId || d.direction || ''}:${d.confirmDiscard ? 'cd' : ''}`;
    if (d.type === 'server-account-test' && drawerMountedKey === mountKey) {
      patchAccountTestDrawer(state);
      return;
    }

    if (!drawerMountedKey) lastFocusedEl = document.activeElement;
    drawerMountedKey = mountKey;

    let head = '', body = '', foot = '';

    if (d.type === 'disk-files') {
      const tool = state.tools[d.toolId];
      const files = tool.diskFiles || [];
      head = `${esc(tool.name)} · ${tr('', '当前磁盘生效文件（回读快照）', 'Current Disk Files')}`;
      body = files.length ? files.map((f) => `
        <div class="row-between" style="margin-bottom:6px">
          <strong><code>${esc(f.path)}</code></strong>
          <button type="button" class="btn btn-sm" data-act="copy-text" data-copy="${esc(f.content)}">${tr('copy')}</button>
        </div>
        <div class="code-box" style="margin-bottom:14px">${esc(f.content)}</div>
      `).join('') : `<div style="color:var(--text-3)">${tr('', '当前目录无生效配置文件。', 'No active config files on disk.')}</div>`;
      foot = `<button type="button" class="btn btn-primary" data-act="close-drawer">${tr('close')}</button>`;
    }

    else if (d.type === 'route-detail') {
      const tool = state.tools[d.toolId];
      const route = tool.routes.find((r) => r.id === d.routeId);
      const previewRoute = global.TM.resolveRouteForPreview(route);
      const files = global.TM.buildToolFiles(tool, previewRoute);
      const isCur = tool.liveConfig && tool.activeRouteId === route.id && tool.configReadState === 'matched';
      head = `${esc(tool.name)} · ${esc(route.name)}`;
      body = `
        <div class="panel panel-pad" style="margin-bottom:12px">
          <div style="margin-bottom:5px"><strong>${tr('', '接入方式', 'Mode')}${sep}</strong>${route.mode === 'managed' ? tr('managedBadge') : tr('directBadge')} ${isCur ? `<span class="pill ok">✓ ${tr('activeBadge')}</span>` : ''}</div>
          <div style="margin-bottom:5px"><strong>${tr('', '模型', 'Model')}${sep}</strong><code>${esc(route.model)}</code></div>
          <div style="margin-bottom:5px"><strong>${tr('', '完整地址', 'Endpoint')}${sep}</strong><code>${esc(route.baseUrl)}</code></div>
          <div><strong>${tr('', '认证格式', 'Auth Format')}${sep}</strong><code>${esc(route.authMode || 'api_key')}</code></div>
        </div>
        <div class="sec-title"><span>${tr('', '目标配置文件预览（可直接复制）', 'Generated Files Preview')}</span></div>
        ${files.map((f) => `
          <div class="row-between" style="margin-bottom:5px">
            <strong><code>${esc(f.path)}</code></strong>
            <button type="button" class="btn btn-sm" data-act="copy-text" data-copy="${esc(f.content)}">${tr('copy')}</button>
          </div>
          <div class="code-box" style="margin-bottom:12px">${esc(f.content)}</div>
        `).join('')}
        ${tool.restorePoints.length ? `
          <div class="sec-title"><span>${tr('', '本机恢复点', 'Restore Points')} (${tool.restorePoints.length})</span></div>
          <div class="panel">
            ${tool.restorePoints.map((rp) => `
              <div class="list-row">
                <div class="row-body"><div class="row-title">${esc(rp.label)}</div><div class="row-sub">${esc(rp.time)}</div></div>
                <button type="button" class="btn btn-sm" data-act="restore-snapshot-id" data-tool="${tool.id}" data-rpid="${esc(rp.id)}">${tr('', '恢复到此快照', 'Restore')}</button>
              </div>`).join('')}
          </div>` : ''}`;
      foot = `
        <button type="button" class="btn" data-act="close-drawer">${tr('close')}</button>
        <button type="button" class="btn" data-act="open-route-editor" data-tool="${tool.id}" data-route="${route.id}">${tr('editRoute')}</button>
        ${!isCur ? `<button type="button" class="btn btn-primary" data-act="open-file-preview" data-tool="${tool.id}" data-route="${route.id}" data-apply="1" ${!tool.cliInstalled ? 'disabled' : ''}>${tr('', '预览差异并切换', 'Preview & Switch')}</button>` : ''}`;
    }

    else if (d.type === 'file-preview') {
      const tool = state.tools[d.toolId];
      const route = tool.routes.find((r) => r.id === d.routeId);
      const previewRoute = global.TM.resolveRouteForPreview(route);
      const afterFiles = global.TM.buildToolFiles(tool, previewRoute);
      const diffs = global.TM.buildUnifiedDiff(tool.diskFiles || [], afterFiles);
      head = `${esc(tool.name)} · ${tr('', '预览写入差异', 'Preview File Diff')} · ${esc(route.name)}`;
      body = diffs.map((df) => `
        <div class="row-between" style="margin-bottom:6px">
          <strong><code>${esc(df.path)}</code> ${df.removed ? `<span class="pill warn">${tr('', '切换后不再写入此文件', 'Not written in target mode')}</span>` : ''}</strong>
          ${!df.removed ? `<button type="button" class="btn btn-sm" data-act="copy-text" data-copy="${esc(df.fullContent)}">${tr('copy')}</button>` : ''}
        </div>
        <div class="code-box" style="margin-bottom:14px">${df.lines.map((l) => `<span class="${l.type === 'add' ? 'add' : l.type === 'del' ? 'del' : ''}">${esc(l.text)}</span>`).join('')}</div>
      `).join('');
      foot = `<button type="button" class="btn" data-act="close-drawer">${tr('cancel')}</button>${d.allowApply ? `<button type="button" class="btn btn-primary" data-act="apply-route" data-tool="${tool.id}" data-route="${route.id}">${tr('', '确认写入并回读', 'Apply & Readback')}</button>` : ''}`;
    }

    else if (d.type === 'route-editor') {
      const tool = state.tools[d.toolId];
      const r = d.routeId ? tool.routes.find((x) => x.id === d.routeId) : null;
      head = r ? `${tr('editRoute')} · ${esc(r.name)}` : `${tr('addRoute')} (${esc(tool.name)})`;
      body = `
        <div class="field"><label for="re-name">${tr('', '线路名称', 'Route Name')}</label><input id="re-name" data-autofocus class="input" value="${esc(r ? r.name : '')}" placeholder="${tr('', '例如：公司内网中转', 'e.g. Corporate Proxy')}" /></div>
        <div class="grid grid-2">
          <div class="field"><label for="re-mode">${tr('', '接入方式', 'Mode')}</label><select id="re-mode" class="select"><option value="direct" ${!r||r.mode==='direct'?'selected':''}>${tr('directBadge')}</option><option value="managed" ${r?.mode==='managed'?'selected':''}>${tr('managedBadge')}</option></select></div>
          <div class="field"><label for="re-acct">${tr('', '托管目标账号（仅托管模式）', 'Managed Account')}</label><select id="re-acct" class="select">${state.serverAccounts.map((a) => `<option value="${a.id}" ${r?.accountId===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select></div>
        </div>
        ${tool.id === 'codex' ? `<div class="field"><label for="re-auth">${tr('', 'Codex 认证文件格式', 'Codex Auth Format')}</label><select id="re-auth" class="select">
          <option value="auth_json_key" ${!r||r.authMode==='auth_json_key'?'selected':''}>config.toml + auth.json (OPENAI_API_KEY)</option>
          <option value="inline_bearer" ${r?.authMode==='inline_bearer'?'selected':''}>config.toml 内联令牌 (experimental_bearer_token)</option>
          <option value="official_oauth" ${r?.authMode==='official_oauth'?'selected':''}>Official OAuth (auth.json)</option>
        </select></div>` : (tool.id === 'gemini' ? `<div class="field"><label for="re-auth">${tr('', '认证方式', 'Auth Mode')}</label><select id="re-auth" class="select"><option value="api_key" ${!r||r.authMode!=='official_oauth'?'selected':''}>API Key (.env + settings.json)</option><option value="official_oauth" ${r?.authMode==='official_oauth'?'selected':''}>Official OAuth (settings.json)</option></select></div>` : '')}
        <div class="field"><label for="re-url">${tr('', '上游 / 网关地址', 'Endpoint URL')}</label><input id="re-url" class="input" value="${esc(r ? r.baseUrl : 'https://api.openai.com/v1')}" /></div>
        <div class="field"><label for="re-model">${tr('', '默认模型', 'Model')}</label><input id="re-model" class="input" value="${esc(r ? r.model : 'gpt-5.2-codex')}" /></div>
        <div class="field"><label for="re-token">${tr('', '凭据密钥（留空保留原凭据；缺凭据线路请在此补填）', 'Credential Secret')}</label><input id="re-token" type="password" autocomplete="off" class="input" placeholder="${r && r.hasCredential ? esc(r.token) : tr('', '输入虚构凭据...', 'Enter key...')}" /></div>`;
      foot = `<button type="button" class="btn" data-act="close-drawer">${tr('cancel')}</button><button type="button" class="btn btn-primary" data-act="save-local-route" data-tool="${tool.id}" data-route="${r ? r.id : ''}">${tr('', '保存草稿', 'Save Draft')}</button>`;
    }

    else if (d.type === 'import-cc') {
      const list = state.importCandidates.filter((c) => c.tool === d.toolId);
      head = `${tr('importRoutes')} · ${esc(state.tools[d.toolId].name)}`;
      body = `<div class="panel">${list.map((c) => `
        <div class="list-row">
          <div class="row-body">
            <div class="row-title">${esc(c.name)} <span class="pill">${esc(c.source)}</span> ${c.duplicate ? `<span class="pill warn">⚠ ${tr('', '重名', 'Duplicate')}</span>` : ''} ${!c.hasCredential ? `<span class="pill danger">✕ ${tr('missingCredBadge')}</span>` : `<span class="pill ok">✓ ${tr('', '含凭据', 'Has Key')}</span>`}</div>
            <div class="row-sub"><code>${esc(c.baseUrl)}</code> · <code>${esc(c.model)}</code></div>
          </div>
          ${c.imported ? `<span class="pill ok">✓ ${tr('', '已导入', 'Imported')}</span>` : `<button type="button" class="btn btn-sm btn-primary" data-act="do-import" data-id="${c.id}">${tr('', '只读导入', 'Import')}</button>`}
        </div>`).join('')}</div>`;
      foot = `<button type="button" class="btn" data-act="close-drawer">${tr('close')}</button>`;
    }

    else if (d.type === 'privacy-test') {
      const tool = state.tools[d.toolId];
      const live = tool.liveConfig;
      const acct = state.serverAccounts.find((a) => a.id === live?.accountId);
      head = `${tr('privacyTest')} · ${esc(tool.name)}`;
      body = `
        <p style="margin-top:0;font-size:13px;color:var(--text-2)">${tr('', '选择虚构输入样本发送至托管网关，实际处置结果严格由服务端目标账号策略计算：', 'Send fictional payload; disposition is computed from target account policy:')}</p>
        <div class="callout ok" style="font-size:12px;padding:7px 11px">
          <strong>${tr('', '合规探针通道', 'Probe Transport')}${sep}</strong><code>https://127.0.0.1:8769/device/verifications</code>（${tr('', '使用设备会话鉴权，绝不越界访问 8766 管理口，兼容 Codex auth.json', 'Device session auth on 8769 — never touches 8766 admin port')}）
        </div>
        ${acct ? `<div class="callout">${tr('', '磁盘生效目标账号', 'Live Target')}: <strong>${esc(acct.name)}</strong> · ${tr('', '秘密策略', 'Secret')}: <strong>${esc(acct.secretPolicy)}</strong> · ${tr('', '身份策略', 'Identity')}: <strong>${esc(acct.identityPolicy)}</strong></div>` : ''}
        <div class="grid" style="gap:10px">
          <div class="panel panel-pad"><div class="row-between"><div><strong>${tr('', '样本 1：普通无敏感文本', 'Sample 1: Normal Text')}</strong><div class="row-sub">${tr('', '不含邮箱或密钥', 'No sensitive tokens')}</div></div><button type="button" class="btn btn-sm btn-primary" data-act="run-privacy-sample" data-tool="${tool.id}" data-payload="normal">${tr('', '发送样本', 'Send')}</button></div></div>
          <div class="panel panel-pad"><div class="row-between"><div><strong>${tr('', '样本 2：含虚构邮箱输入', 'Sample 2: Fictional Email')}</strong><div class="row-sub">${tr('', '触发账号身份策略', 'Evaluated against identity policy')}</div></div><button type="button" class="btn btn-sm btn-primary" data-act="run-privacy-sample" data-tool="${tool.id}" data-payload="email">${tr('', '发送样本', 'Send')}</button></div></div>
          <div class="panel panel-pad"><div class="row-between"><div><strong>${tr('', '样本 3：含虚构密钥输入', 'Sample 3: Fictional Secret Key')}</strong><div class="row-sub">${tr('', '触发账号秘密策略（若拦截则上游调用为 0）', 'Evaluated against secret policy (0 upstream calls if blocked)')}</div></div><button type="button" class="btn btn-sm btn-primary" data-act="run-privacy-sample" data-tool="${tool.id}" data-payload="secret">${tr('', '发送样本', 'Send')}</button></div></div>
        </div>`;
      foot = `<button type="button" class="btn" data-act="close-drawer">${tr('close')}</button>`;
    }

    else if (d.type === 'skill-compare') {
      const sk = state.skills.find((x) => x.id === d.skillId);
      const dir = d.direction || 'pull';
      const localChanged = sk.localHash !== d.expectedLocalHash;
      const remoteChanged = sk.remoteHash !== d.expectedRemoteHash;
      const diffRes = global.TM.buildUnifiedDiff(
        [{ path: 'SKILL.md', content: dir === 'pull' ? sk.localContent : sk.remoteContent }],
        [{ path: 'SKILL.md', content: dir === 'pull' ? sk.remoteContent : sk.localContent }]
      )[0];
      head = `${tr('', '技能比较与同步', 'Compare & Sync Skill')} · ${esc(sk.name)}`;
      body = `
        <div class="seg" style="margin-bottom:10px">
          <button type="button" class="${dir === 'pull' ? 'active' : ''}" data-act="skill-compare-dir" data-dir="pull">${tr('', `远端 (${sk.remoteVer}) → 覆盖本机 (${sk.localVer})`, `Remote (${sk.remoteVer}) → Local (${sk.localVer})`)}</button>
          <button type="button" class="${dir === 'push' ? 'active' : ''}" data-act="skill-compare-dir" data-dir="push">${tr('', `本机 (${sk.localVer}) → 覆盖远端 (${sk.remoteVer})`, `Local (${sk.localVer}) → Remote (${sk.remoteVer})`)}</button>
        </div>
        ${state.serverOffline ? `<div class="callout danger">✕ ${tr('', 'Server 当前离线，无法执行同步；本机与远端两侧内容均保持不变。', 'Server offline; neither side modified.')}</div>` : ''}
        ${localChanged || remoteChanged ? `<div class="callout danger">✕ ${tr('', '比较快照后内容已发生改动，确认同步将被中止；请点击下方重新比较。', 'Content changed since compare snapshot; re-compare before syncing.')}</div>` : ''}
        <div class="callout warn">
          <strong>${tr('', '覆盖影响', 'Overwrite Impact')}${sep}</strong>
          ${dir === 'pull'
            ? tr('', `将用远端版本 ${sk.remoteVer} (${sk.remoteHash}) 覆盖本机目录 ${sk.dir} 的 ${sk.localVer} (${sk.localHash})。`, `Remote ${sk.remoteVer} will overwrite local ${sk.localVer} at ${sk.dir}.`)
            : tr('', `将用本机版本 ${sk.localVer} (${sk.localHash}) 覆盖远端备份的 ${sk.remoteVer} (${sk.remoteHash})。`, `Local ${sk.localVer} will overwrite remote ${sk.remoteVer}.`)}
        </div>
        <div class="grid grid-2" style="margin-bottom:12px">
          <div><div style="font-size:11.5px;font-weight:700;margin-bottom:4px">${tr('', '本机内容', 'Local')} (${esc(sk.localVer)} · <code>${esc(sk.localHash)}</code>)</div><div class="code-box">${esc(sk.localContent)}</div></div>
          <div><div style="font-size:11.5px;font-weight:700;margin-bottom:4px">${tr('', '远端内容', 'Remote')} (${esc(sk.remoteVer)} · <code>${esc(sk.remoteHash)}</code>)</div><div class="code-box">${esc(sk.remoteContent)}</div></div>
        </div>
        <div style="font-size:11.5px;font-weight:700;margin-bottom:4px">${tr('', '目标变更差异预览', 'Target Diff Preview')}</div>
        <div class="code-box">${diffRes.lines.map((l) => `<span class="${l.type === 'add' ? 'add' : l.type === 'del' ? 'del' : ''}">${esc(l.text)}</span>`).join('')}</div>`;
      foot = `
        <button type="button" class="btn" data-act="close-drawer">${tr('cancel')}</button>
        ${sk.nameConflict ? `<button type="button" class="btn" data-act="skill-save-as" data-id="${sk.id}">${tr('', '远端另存为新技能', 'Save Remote Copy')}</button>` : ''}
        <button type="button" class="btn btn-primary" data-act="confirm-skill-sync" data-id="${sk.id}" data-dir="${dir}" data-lhash="${esc(d.expectedLocalHash)}" data-rhash="${esc(d.expectedRemoteHash)}">${dir === 'pull' ? tr('', '确认从远端恢复', 'Confirm Restore') : tr('', '确认备份到远端', 'Confirm Upload')}</button>`;
    }

    else if (d.type === 'server-account-detail') {
      const a = state.serverAccounts.find((x) => x.id === d.accountId);
      const refs = state.clients.filter((c) => c.status !== 'revoked' && c.authorizedAccounts.includes(a.id));
      const revokedRefs = state.clients.filter((c) => c.status === 'revoked' && c.authorizedAccounts.includes(a.id));
      head = `${tr('', '账号详情', 'Account Details')} · ${esc(a.name)}`;
      body = `
        <div class="panel panel-pad" style="margin-bottom:12px">
          <div style="margin-bottom:6px"><strong>${tr('', '状态', 'Status')}${sep}</strong><span class="pill ${a.enabled ? 'ok' : 'muted'}">${a.enabled ? tr('enabled') : tr('disabled')}</span> · ${a.hasCredential ? `<code>${esc(a.apiKeyMasked)}</code>` : `<span class="pill danger">${tr('', '未配置凭据', 'No Credential')}</span>`}</div>
          <div style="margin-bottom:6px"><strong>${tr('', '协议与根地址', 'Protocol & URL')}${sep}</strong><code>${esc(a.protocol)}</code> · <code>${esc(a.baseUrl)}</code></div>
          <div style="margin-bottom:6px"><strong>${tr('', '默认模型（预填源）', 'Default Model')}${sep}</strong><code>${esc(a.defaultModel)}</code></div>
          <div style="margin-bottom:6px"><strong>${tr('', '隐私策略', 'Privacy Policy')}${sep}</strong>${tr('', '秘密', 'Secret')} <strong>${esc(a.secretPolicy)}</strong> · ${tr('', '身份', 'Identity')} <strong>${esc(a.identityPolicy)}</strong></div>
          <div><strong>${tr('', '有效引用设备（排除已撤销）', 'Active Authorized Devices')} (${refs.length})${sep}</strong>${refs.length ? refs.map((c) => `${esc(c.name)} (<code>${esc(c.id)}</code>)`).join('、') : tr('', '无', 'None')}${revokedRefs.length ? `<div style="font-size:11.5px;color:var(--text-3);margin-top:4px">${tr('', `已排除 ${revokedRefs.length} 台历史已撤销设备`, `${revokedRefs.length} revoked legacy devices excluded`)}</div>` : ''}</div>
        </div>`;
      foot = `
        <button type="button" class="btn" data-act="close-drawer">${tr('close')}</button>
        <button type="button" class="btn" data-act="open-server-account-editor" data-id="${a.id}">${tr('', '编辑配置与策略', 'Edit Account')}</button>
        <button type="button" class="btn btn-primary" data-act="open-server-account-test" data-id="${a.id}">${tr('', '账号测试', 'Test Account')}</button>`;
    }

    else if (d.type === 'server-account-editor') {
      const a = d.accountId ? state.serverAccounts.find((x) => x.id === d.accountId) : null;
      head = a ? `${tr('editRoute')} · ${esc(a.name)}` : tr('', '新增上游账号', 'Add Upstream Account');
      body = `
        <div class="field"><label for="sa-name">${tr('', '账号名称', 'Account Name')}</label><input id="sa-name" data-autofocus class="input" value="${esc(a ? a.name : '')}" placeholder="${tr('', '例如：OpenAI 备用账号', 'e.g. OpenAI Backup')}" /></div>
        <div class="field"><label for="sa-proto">${tr('', '协议', 'Protocol')}</label><select id="sa-proto" class="select"><option value="responses" ${a?.protocol==='responses'?'selected':''}>OpenAI Responses</option><option value="messages" ${a?.protocol==='messages'?'selected':''}>Anthropic Messages</option><option value="gemini" ${a?.protocol==='gemini'?'selected':''}>Antigravity / Gemini</option></select></div>
        <div class="field"><label for="sa-url">${tr('', '上游根地址', 'Base URL')}</label><input id="sa-url" class="input" value="${esc(a ? a.baseUrl : 'https://api.openai.com/v1')}" /></div>
        <div class="field"><label for="sa-model">${tr('', '默认模型（仅用于预填，不虚构为上游目录项）', 'Default Model (prefill only)')}</label><input id="sa-model" class="input" value="${esc(a ? a.defaultModel : 'gpt-5.2-codex')}" /></div>
        <div class="field"><label for="sa-key">${tr('', '上游密钥（留空则新账号不具备凭据；修改地址/协议/密钥将使旧测试标为历史）', 'Upstream Secret')}</label><input id="sa-key" type="password" autocomplete="off" class="input" placeholder="${a && a.hasCredential ? esc(a.apiKeyMasked) : tr('', '留空将显示未配置凭据', 'Leave empty for unconfigured')}" /></div>
        <div class="grid grid-2">
          <div class="field"><label for="sa-sec">${tr('', '秘密策略', 'Secret Policy')}</label><select id="sa-sec" class="select"><option value="block" ${!a||a.secretPolicy==='block'?'selected':''}>block</option><option value="redact" ${a?.secretPolicy==='redact'?'selected':''}>redact</option><option value="allow" ${a?.secretPolicy==='allow'?'selected':''}>allow</option></select></div>
          <div class="field"><label for="sa-id">${tr('', '身份策略', 'Identity Policy')}</label><select id="sa-id" class="select"><option value="redact" ${!a||a.identityPolicy==='redact'?'selected':''}>redact</option><option value="block" ${a?.identityPolicy==='block'?'selected':''}>block</option></select></div>
        </div>`;
      foot = `<button type="button" class="btn" data-act="close-drawer">${tr('cancel')}</button><button type="button" class="btn btn-primary" data-act="save-server-account" data-id="${a ? a.id : ''}">${tr('save')}</button>`;
    }

    else if (d.type === 'server-account-test') {
      const a = state.serverAccounts.find((x) => x.id === d.accountId);
      head = `${tr('', '单账号模型测试', 'Account Model Test')} · ${esc(a.name)}`;
      body = `
        <div class="row-between" style="margin-bottom:8px">
          <div class="row">${state.serverAccounts.map((x) => `<button type="button" class="btn btn-sm ${x.id===a.id?'btn-primary':''}" data-act="open-server-account-test" data-id="${x.id}">${esc(x.name)}</button>`).join('')}</div>
          <button type="button" class="btn btn-sm" data-act="refresh-catalog" data-id="${a.id}">${tr('', '刷新目录', 'Refresh Catalog')}</button>
        </div>
        <div style="font-size:12px;color:var(--text-3);margin-bottom:8px">
          ${tr('', '账号默认模型（预填源）', 'Account Default')}${sep}<code>${esc(a.defaultModel)}</code> · ${tr('', '协议', 'Protocol')}${sep}<code>${esc(a.protocol)}</code>
        </div>
        <div id="sat-stale-region"></div>
        <div class="field"><label>${tr('', '上游目录返回（点选直接填入下方提交模型；空目录不虚构默认项）', 'Upstream Catalog')}</label><div id="sat-catalog-region"></div></div>
        <div class="field"><label for="sat-model-input">${tr('', '本次提交模型 ID（唯一提交值，支持点选或手输）', 'Submitted Model ID')}</label><input id="sat-model-input" data-autofocus class="input" value="${esc(d.modelInput)}" /></div>
        <div class="field"><label for="sat-prompt">${tr('', '测试提示词（支持换行与引号）', 'Test Prompt')}</label><textarea id="sat-prompt" class="input" rows="3">${esc(d.prompt)}</textarea></div>
        <div id="sat-result-region"></div>`;
      foot = `<button type="button" class="btn" data-act="close-drawer">${tr('close')}</button><button type="button" class="btn btn-primary" data-act="run-server-account-test" data-id="${a.id}">${tr('', '发送测试', 'Send Test')}</button>`;
    }

    else if (d.type === 'audit-detail') {
      const g = state.gatewayAudits.find((x) => x.reqId === d.reqId);
      const acct = state.serverAccounts.find((a) => a.id === g?.accountId);
      head = `${tr('', '网关处置详情', 'Gateway Audit Detail')} · ${esc(g?.reqId || '')}`;
      body = g ? `
        <div class="panel panel-pad">
          <table class="kv-table">
            <tr><th>${tr('', '请求 ID', 'Request ID')}</th><td><code>${esc(g.reqId)}</code></td></tr>
            <tr><th>${tr('', '时间', 'Time')}</th><td class="num">${esc(g.time)}</td></tr>
            <tr><th>${tr('', '来源设备 / 工具 / 代次', 'Device / Tool / Gen')}</th><td><code>${esc(g.deviceId)}</code> · ${esc(g.tool)} · ${g.keyGen !== undefined ? `Gen-${g.keyGen}` : '—'}</td></tr>
            <tr><th>${tr('', '目标账号', 'Account')}</th><td>${esc(acct ? acct.name : g.accountId)} (<code>${esc(g.accountId)}</code>)</td></tr>
            <tr><th>${tr('', '命中规则与分类', 'Rule & Category')}</th><td><code>${esc(g.rule)}</code> · ${esc(g.riskCategory)}</td></tr>
            <tr><th>${tr('', '处置动作', 'Disposition')}</th><td><span class="pill ${g.disposition === 'blocked' ? 'danger' : g.disposition === 'redacted' ? 'warn' : 'ok'}">${tr(g.disposition, g.disposition, g.disposition)}</span> · ${esc(g.actionSummary)}</td></tr>
            <tr><th>${tr('', '上游外发次数', 'Upstream Calls')}</th><td class="num"><strong>${g.upstreamCalls}</strong></td></tr>
            <tr><th>${tr('', '敏感原文留存', 'Raw Secret Storage')}</th><td><span class="pill ok">✓ ${tr('', '无原文留存（仅记录规则与摘要）', 'Zero raw secret values stored')}</span></td></tr>
          </table>
        </div>` : '';
      foot = `<button type="button" class="btn btn-primary" data-act="close-drawer">${tr('close')}</button>`;
    }

    else if (d.type === 'client-detail') {
      const dev = state.clients.find((c) => c.id === d.devId);
      const now = global.TM.getSimNowMs();
      const acctNameById = new Map(state.serverAccounts.map((a) => [a.id, a.name]));
      const activeKey = dev ? global.TM.findActiveGeneration(dev) : null;
      head = `${tr('', '设备管理', 'Manage Device')} · ${esc(dev.name)} (${esc(dev.id)})`;
      body = `
        <div class="panel panel-pad" style="margin-bottom:12px">
          <div style="margin-bottom:6px"><strong>${tr('', '唯一设备 ID', 'Device ID')}${sep}</strong><code>${esc(dev.id)}</code> · rev ${dev.revision || 1} · <span class="pill ${dev.status === 'active' ? 'ok' : dev.status === 'revoked' ? 'danger' : 'warn'}">${tr(dev.status, dev.status, dev.status)}</span></div>
          <div style="margin-bottom:6px"><strong>${tr('', '授权账号范围', 'Authorized Accounts')}${sep}</strong>${dev.authorizedAccounts.length ? dev.authorizedAccounts.map((id) => esc(acctNameById.get(id) || id)).join('、') : tr('', '无授权（0 个账号）', 'None (0 accounts)')}</div>
          ${dev.status === 'active' ? `
            <div style="margin-bottom:6px"><strong>${tr('', '设备会话到期', 'Session Expires')}${sep}</strong><code>${esc(global.TMFormatTime(dev.sessionExpiresAtMs))}</code></div>
            <div style="margin-bottom:6px"><strong>${tr('', '当前 7 天网关 Key', 'Active Gateway Key')}${sep}</strong>Gen-${dev.currentGen} · ${tr('', '到期', 'Expires')} <code>${esc(activeKey ? global.TMFormatTime(activeKey.expiresAtMs) : '—')}</code></div>` : ''}
          <div><strong>${tr('', '同步作用域 (8769 /sync/*)', 'Sync Scope (8769)')}${sep}</strong><span class="pill ${dev.syncStatus === 'active' ? 'ok' : dev.syncStatus === 'revoked' ? 'danger' : 'muted'}">${dev.syncStatus === 'active' ? `✓ ${esc(dev.syncTokenMasked || '已开通')}` : dev.syncStatus === 'revoked' ? tr('', '✕ 已吊销', '✕ Revoked') : (dev.syncEnabled ? tr('', '激活时自动开通', 'Auto on Activate') : tr('', '未授权', 'Disabled'))}</span></div>
          ${dev.activationCode && !dev.codeUsed && !dev.codeInvalidated ? `
            <div class="callout ok" style="margin-top:10px;margin-bottom:0">
              <div class="row-between">
                <span><strong>${tr('', '一次性激活码（仅当次显示）', 'One-Time Code')}</strong>${sep}<code>${esc(dev.activationCode)}</code></span>
                <button type="button" class="btn btn-sm" data-act="copy-text" data-copy="${esc(dev.activationCode)}">${tr('copy')}</button>
              </div>
              <div style="font-size:11.5px;margin-top:4px">${tr('', '有效期至', 'Expires')}${sep}<code>${esc(global.TMFormatTime(dev.codeExpiresAtMs))}</code></div>
            </div>` : (dev.activationCodeHash && !dev.codeUsed && !dev.codeInvalidated ? `
            <div class="callout warn" style="margin-top:10px;margin-bottom:0">
              ${tr('', '激活码 SHA-256 摘要已持久保存', 'Activation SHA-256 digest saved')}${sep}<code>${esc(dev.activationCodeHash.slice(0, 16))}…</code> · ${now >= dev.codeExpiresAtMs ? tr('', '已到期', 'Expired') : tr('', '待核销（原码刷新后有效）', 'Pending')}
            </div>` : '')}
        </div>`;
      foot = `
        <button type="button" class="btn" data-act="close-drawer">${tr('close')}</button>
        <button type="button" class="btn" data-act="open-edit-client" data-id="${dev.id}">${tr('', '编辑授权', 'Edit Access')}</button>
        ${dev.status === 'active' && dev.syncStatus === 'active' ? `<button type="button" class="btn btn-danger" data-act="revoke-client-sync" data-id="${dev.id}">${tr('', '仅吊销同步凭据', 'Revoke Sync Only')}</button>` : ''}
        ${dev.status !== 'revoked' ? `<button type="button" class="btn" data-act="reissue-code" data-id="${dev.id}">${tr('', '重发激活码', 'Reissue Code')}</button>` : ''}
        ${dev.status !== 'revoked' ? `<button type="button" class="btn btn-danger" data-act="open-confirm-revoke" data-id="${dev.id}">${tr('', '撤销此设备', 'Revoke Device')}</button>` : ''}`;
    }

    else if (d.type === 'confirm-revoke-client') {
      const dev = state.clients.find((c) => c.id === d.devId);
      const acctNameById = new Map(state.serverAccounts.map((a) => [a.id, a.name]));
      head = tr('', `确认撤销设备 · ${dev.name}`, `Confirm Revoke · ${dev.name}`);
      body = `
        <div class="panel panel-pad" style="margin-bottom:12px">
          <div style="margin-bottom:5px"><strong>${tr('', '撤销对象', 'Target Device')}${sep}</strong>${esc(dev.name)} (<code>${esc(dev.id)}</code>)</div>
          <div style="margin-bottom:5px"><strong>${tr('', '当前状态', 'Current Status')}${sep}</strong>${tr(dev.status, dev.status, dev.status)} · Gen-${dev.currentGen}</div>
          <div><strong>${tr('', '受影响授权账号', 'Affected Grants')}${sep}</strong>${dev.authorizedAccounts.length ? dev.authorizedAccounts.map((id) => esc(acctNameById.get(id) || id)).join('、') : tr('', '无授权（0 个账号）', 'None')}</div>
        </div>
        <div class="callout danger">
          <strong>⚠ ${tr('', '撤销影响', 'Revocation Impact')}${sep}</strong>
          ${tr('', '撤销后将立即作废该设备的未用激活码、设备会话及全部 7 天网关 Key；同名其他设备不受任何影响。此操作不可逆。', 'Immediately invalidates unused activation codes, device session, and all gateway keys for this device ID only. Other devices with the same name are untouched.')}
        </div>`;
      foot = `
        <button type="button" class="btn" data-act="open-client-detail" data-id="${dev.id}">${tr('cancel')}</button>
        <button type="button" class="btn btn-danger" data-act="revoke-client" data-id="${dev.id}">${tr('', '确认撤销设备', 'Confirm Revoke')}</button>`;
    }

    else if (d.type === 'create-client' || d.type === 'edit-client') {
      const dev = d.devId ? state.clients.find((c) => c.id === d.devId) : null;
      head = dev ? `${tr('', '编辑设备授权', 'Edit Device Access')} · ${esc(dev.name)} (${esc(dev.id)})` : tr('', '创建客户端设备', 'Create Client Device');
      body = `
        ${!dev ? `<div class="field"><label for="cc-name">${tr('', '设备名称（服务端自动分配唯一 ID 并生成高熵一次性激活码）', 'Device Name')}</label><input id="cc-name" data-autofocus class="input" value="" placeholder="${tr('', '例如：MacBook Air', 'e.g. MacBook Air')}" /></div>` : ''}
        <div class="field"><label>${tr('', '授权账号（激活后客户端自动下发对应托管线路）', 'Authorized Accounts (Auto-provisioned on activation)')}</label>
          ${state.serverAccounts.map((a) => `<label style="display:flex;align-items:center;gap:6px;font-weight:500"><input type="checkbox" class="cc-acct" value="${a.id}" ${dev ? (dev.authorizedAccounts.includes(a.id) ? 'checked' : '') : ''} /> ${esc(a.name)}</label>`).join('')}
        </div>
        <div class="field">
          <label style="display:flex;align-items:center;gap:6px;font-weight:600">
            <input type="checkbox" id="cc-sync" ${!dev || dev.syncEnabled !== false ? 'checked' : ''} />
            ${tr('', '激活时一并签发会话与技能同步作用域（8769 /sync/*，可事后独立吊销）', 'Auto-grant Sync Scope (8769 /sync/*) on activation')}
          </label>
        </div>`;
      foot = `<button type="button" class="btn" data-act="close-drawer">${tr('cancel')}</button><button type="button" class="btn btn-primary" data-act="${dev ? 'do-edit-client' : 'do-create-client'}" data-id="${dev ? dev.id : ''}">${tr('save')}</button>`;
    }

    else if (d.type === 'add-correction') {
      head = `${tr('', '纠正消息', 'Correct Message')} ${esc(d.msgId)}`;
      body = `
        <div class="field"><label for="cor-txt">${tr('', '纠正意见（必填，不自动填充默认文案）', 'Correction Note (required)')}</label><textarea id="cor-txt" data-autofocus class="input" rows="3" placeholder="${tr('', '输入具体纠正要求...', 'Enter specific correction...')}"></textarea></div>
        <div class="field"><label for="cor-skill">${tr('', '关联目标技能', 'Target Skill')}</label>
          <select id="cor-skill" class="select">
            <option value="">${tr('', '仅保留纠正记录（不关联技能）', 'Keep record only (no skill)')}</option>
            ${state.skills.map((s) => `<option value="${s.id}">${esc(s.name)} (${esc(s.localVer)})</option>`).join('')}
          </select>
        </div>`;
      foot = `<button type="button" class="btn" data-act="close-drawer">${tr('cancel')}</button><button type="button" class="btn btn-primary" data-act="do-add-correction" data-sess="${d.sessId}" data-msg="${d.msgId}">${tr('save')}</button>`;
    }

    else if (d.type === 'session-skill-diff') {
      const s = state.sessions.find((x) => x.id === d.sessId);
      const cor = s.corrections.find((c) => c.id === d.corId);
      const sk = state.skills.find((x) => x.id === cor.targetSkillId);
      head = `${tr('', '预览技能差异', 'Preview Skill Diff')} · ${esc(sk.name)}`;
      body = `
        <p style="margin-top:0;font-size:12.5px;color:var(--text-3)"><code>${esc(sk.dir)}/SKILL.md</code> · rev ${sk.localRev}</p>
        <div class="code-box"><span class="del">  ${esc(sk.localContent)}</span><span class="add">+ - [来自会话 ${esc(s.id)}] ${esc(cor.text)}</span></div>`;
      foot = `<button type="button" class="btn" data-act="close-drawer">${tr('cancel')}</button><button type="button" class="btn btn-primary" data-act="do-apply-skill-diff" data-sess="${s.id}" data-cor="${cor.id}" data-rev="${sk.localRev}">${tr('', '确认应用', 'Apply Diff')}</button>`;
    }

    else if (d.type === 'confirm-restore-session') {
      head = tr('', `确认恢复会话历史备份 (v${d.targetRev})`, `Confirm Session Restore (v${d.targetRev})`);
      body = `
        <div class="panel panel-pad" style="margin-bottom:12px">
          <div><strong>${tr('', '当前本机状态', 'Current local')}${sep}</strong>${d.currentMsgCount} ${tr('', '条消息', 'messages')} · ${tr('', '远端最新', 'Remote latest')} v${d.remoteLatestVersion}（${tr('', '基准', 'base')} v${d.lastSeenRemoteVersion}）</div>
          <div style="margin-top:6px"><strong>${tr('', '目标恢复版本', 'Target backup')}${sep}</strong>v${d.targetRev}（${d.targetMsgCount} ${tr('', '条消息', 'messages')} · ${esc(d.targetTime)}）</div>
          <div style="margin-top:6px;font-size:12px;color:var(--text-3)">${tr('', `恢复后仅替换本机内容并记录恢复来源 v${d.targetRev}；服务端历史 v1..v${d.remoteLatestVersion} 完整保留，后续备份将基于 v${d.lastSeenRemoteVersion} 分配新版本 v${d.remoteLatestVersion + 1}。`, `Server history v1..v${d.remoteLatestVersion} remains intact; next backup allocates v${d.remoteLatestVersion + 1}.`)}</div>
        </div>
        ${d.hasUnsavedLocal || d.unsavedMsgs > 0
          ? `<div class="callout danger">⚠ <strong>${tr('', '影响范围警告', 'Overwrite Impact')}${sep}</strong>${tr('', `当前本机存在尚未备份的新改动或较新消息（将替换 ${d.unsavedMsgs} 条消息）。建议选择「保留本地副本并恢复」。`, `Local session has newer/unsaved messages (${d.unsavedMsgs} will be replaced).`)}</div>`
          : `<div class="callout warn">${tr('', '将把本机会话消息替换为所选历史备份版本。', 'This will replace local messages with the selected backup.')}</div>`}`;
      foot = `
        <button type="button" class="btn" data-act="close-drawer">${tr('cancel')}</button>
        <button type="button" class="btn" data-act="do-restore-sess-overwrite" data-id="${d.sessId}" data-rev="${d.targetRev}">${tr('', `直接覆盖为 v${d.targetRev}`, `Overwrite to v${d.targetRev}`)}</button>
        <button type="button" class="btn btn-primary" data-act="do-restore-sess-keep" data-id="${d.sessId}" data-rev="${d.targetRev}">${tr('', '保留本地副本并恢复', 'Keep Local Copy & Restore')}</button>`;
    }

    else if (d.type === 'session-conflict-compare') {
      head = tr('', `会话备份冲突比较 (基准 v${d.expectedBase} vs 远端 v${d.remoteLatestRev})`, `Session Conflict (Base v${d.expectedBase} vs Remote v${d.remoteLatestRev})`);
      body = `
        <div class="callout warn">${tr('', `「${d.remoteDevice}」已于 ${d.remoteTime} 提交了远端最新 v${d.remoteLatestRev}。请比较两侧消息后选择处理方式：`, `${d.remoteDevice} committed remote v${d.remoteLatestRev}. Compare before proceeding:`)}</div>
        <div class="grid grid-2">
          <div>
            <div style="font-size:12px;font-weight:700;margin-bottom:4px">${tr('', `本机待提交内容 (${d.localMessages.length} 条)`, `Local (${d.localMessages.length} msgs)`)}</div>
            <div class="code-box">${d.localMessages.map((m) => `[${esc(m.role)} ${esc(m.id)}] ${esc(m.text)}`).join('\n\n')}</div>
          </div>
          <div>
            <div style="font-size:12px;font-weight:700;margin-bottom:4px">${tr('', `远端最新 v${d.remoteLatestRev} (${d.remoteMessages.length} 条)`, `Remote v${d.remoteLatestRev} (${d.remoteMessages.length} msgs)`)}</div>
            <div class="code-box">${d.remoteMessages.map((m) => `[${esc(m.role)} ${esc(m.id)}] ${esc(m.text)}`).join('\n\n')}</div>
          </div>
        </div>`;
      foot = `
        <button type="button" class="btn" data-act="close-drawer">${tr('cancel')}</button>
        <button type="button" class="btn" data-act="resolve-sess-conflict" data-id="${d.sessId}" data-choice="adopt-remote">${tr('', `采用远端最新 v${d.remoteLatestRev}`, `Adopt Remote v${d.remoteLatestRev}`)}</button>
        <button type="button" class="btn btn-primary" data-act="resolve-sess-conflict" data-id="${d.sessId}" data-choice="rebase-local">${tr('', `确认差异并更新基准至 v${d.remoteLatestRev}`, `Rebase to v${d.remoteLatestRev}`)}</button>`;
    }

    else if (d.type === 'confirm-skill-sync') {
      const sk = state.skills.find((x) => x.id === d.skillId);
      head = d.direction === 'pull' ? tr('', '确认从远端覆盖本机技能', 'Confirm Restore From Remote') : tr('', '确认将本机技能上传至远端', 'Confirm Upload To Remote');
      body = `<p style="margin-top:0">${esc(sk.name)} (<code>${esc(sk.dir)}</code>)</p><div class="callout warn">${tr('', `已绑定比较快照（本地 ${d.expectedLocalHash} / 远端 ${d.expectedRemoteHash}）。确认时若任一侧发生变化将自动中止。`, `Bound to compare digests (local ${d.expectedLocalHash} / remote ${d.expectedRemoteHash}).`)}</div>`;
      foot = `<button type="button" class="btn" data-act="close-drawer">${tr('cancel')}</button><button type="button" class="btn btn-primary" data-act="confirm-skill-sync" data-id="${sk.id}" data-dir="${d.direction}" data-lhash="${esc(d.expectedLocalHash)}" data-rhash="${esc(d.expectedRemoteHash)}">${tr('', '确认覆盖', 'Confirm')}</button>`;
    }

    else if (d.type === 'workspace-map') {
      const ws = (state.workspaces || []).find((w) => w.id === d.wsId);
      head = `${tr('', '工作区本机路径映射', 'Workspace Local Path Mapping')} · ${esc(ws ? ws.name : d.wsId)}`;
      body = ws ? `
        <div class="panel panel-pad" style="margin-bottom:12px">
          <div style="margin-bottom:6px"><strong>${tr('', '规范工作区 ID', 'Canonical ID')}${sep}</strong><code>${esc(ws.id)}</code> ${ws.repoKind === 'monorepo' ? `<span class="pill purple">Monorepo</span>` : ''}</div>
          <div style="margin-bottom:6px"><strong>${tr('', 'Git 远端 + 子路径指纹', 'Git Remote :: Subpath')}${sep}</strong><code>${esc(ws.gitRemote)}${ws.subpath && ws.subpath !== '.' ? `::${esc(ws.subpath)}` : ''}</code> · branch <code>${esc(ws.branch)}</code></div>
          <div style="font-size:12px;color:var(--text-3)">${tr('', '跨机同步会话通过 (gitRemote, subpath) 规范工作区 ID 归一化，Monorepo 多子项目严格隔离并按本机映射路径精准续聊。', 'Normalized by (gitRemote, subpath) so monorepo packages stay isolated across machines.')}</div>
        </div>
        <div class="field"><label for="ws-local-path">${tr('', '本机工作区路径', 'Local Directory Path')}</label><input id="ws-local-path" data-autofocus class="input" value="${esc(ws.localPath)}" /></div>` : '';
      foot = `<button type="button" class="btn" data-act="close-drawer">${tr('cancel')}</button><button type="button" class="btn btn-primary" data-act="save-ws-map" data-ws="${esc(d.wsId)}">${tr('save')}</button>`;
    }

    else if (d.type === 'manual-copy') {
      head = tr('', '剪贴板权限受限 · 请手工复制', 'Clipboard Denied — Copy Manually');
      body = `<p style="margin-top:0;font-size:13px;color:var(--text-2)">${tr('', '已自动全选下方文本，请按 Cmd/Ctrl + C 复制：', 'Text selected below; press Cmd/Ctrl + C:')}</p><textarea id="manual-copy-box" data-autofocus class="input mono" rows="10" readonly>${esc(d.text)}</textarea>`;
      foot = `<button type="button" class="btn btn-primary" data-act="close-drawer">${tr('close')}</button>`;
    }

    const dirtyBar = d.confirmDiscard ? `
      <div class="drawer-dirty-bar">
        <span>⚠ ${tr('', '当前表单存在未保存修改，请选择继续编辑或放弃修改：', 'Unsaved changes in form. Continue editing or discard?')}</span>
        <div class="row">
          <button type="button" class="btn btn-sm" data-act="drawer-keep-editing">${tr('', '继续编辑', 'Keep Editing')}</button>
          <button type="button" class="btn btn-sm btn-danger" data-act="drawer-force-close">${tr('', '放弃并关闭', 'Discard & Close')}</button>
        </div>
      </div>` : '';

    backdrop.innerHTML = `<div class="drawer" role="dialog" aria-modal="true" aria-label="${esc(head)}"><div class="drawer-head"><h3>${head}</h3><button type="button" class="btn btn-sm" data-act="close-drawer">${tr('close')}</button></div><div class="drawer-body">${body}</div>${dirtyBar}<div class="drawer-foot">${foot}</div></div>`;
    backdrop.classList.remove('hidden');

    if (d.type === 'server-account-test') patchAccountTestDrawer(state);

    const focusTarget = backdrop.querySelector('[data-autofocus]') || backdrop.querySelector('button');
    if (focusTarget) {
      focusTarget.focus();
      if (d.type === 'manual-copy' && focusTarget.select) focusTarget.select();
    }
  }

  function render() {
    const state = global.TM.getState();
    const scrollMap = saveScrollPositions();
    document.documentElement.classList.toggle('dark', !!state.dark);
    renderStageBar(state);
    renderReviewBar(state);

    const vp = document.getElementById('viewport');
    const cPane = document.getElementById('pane-client');
    const sPane = document.getElementById('pane-service');
    vp.classList.toggle('split', state.surface === 'split');
    cPane.classList.toggle('hidden', state.surface === 'server');
    sPane.classList.toggle('hidden', state.surface === 'client');

    if (state.surface !== 'server') cPane.innerHTML = global.TMClientViews.render(state);
    if (state.surface !== 'client') sPane.innerHTML = global.TMServiceViews.render(state);
    restoreScrollPositions(scrollMap);
    renderDrawer(state);
  }

  function tryCloseDrawer() {
    const state = global.TM.getState();
    if (state.drawer && state.drawer.dirty && !state.drawer.confirmDiscard) {
      state.drawer.confirmDiscard = true;
      renderDrawer(state);
      return;
    }
    global.TM.actions.closeDrawer();
  }

  async function handleCopy(btn, text) {
    const state = global.TM.getState();
    try {
      if (state.scenarios.clipboardDeny || !navigator.clipboard) throw new Error('denied');
      await navigator.clipboard.writeText(text);
      const oldText = btn.textContent;
      btn.textContent = global.TM.tr('copied');
      setTimeout(() => { if (document.contains(btn)) btn.textContent = oldText; }, 1600);
    } catch (_) {
      global.TM.actions.openDrawer({ type: 'manual-copy', text });
    }
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act], [data-surface]');
    if (!el) {
      if (e.target && e.target.id === 'drawer-backdrop') tryCloseDrawer();
      return;
    }
    const { actions } = global.TM;
    const state = global.TM.getState();
    if (el.dataset.surface) { actions.setSurface(el.dataset.surface); return; }

    switch (el.dataset.act) {
      case 'toggle-review': actions.toggleReviewBar(); break;
      case 'toggle-dark': actions.toggleDark(); break;
      case 'reset': actions.reset(); break;
      case 'toggle-offline': actions.toggleOffline(); break;
      case 'seed-skills': actions.seedManySkills(); break;
      case 'clock-reset': actions.resetSimClock(); break;
      case 'clock-1s': actions.advanceSimClockMs(1000); break;
      case 'clock-1h': actions.advanceSimClockMs(3600 * 1000); break;
      case 'clock-1d': actions.advanceSimClockMs(86400 * 1000); break;
      case 'clock-rem-86401': actions.jumpClockToRenewalRemainingSec(86401); break;
      case 'clock-rem-86400': actions.jumpClockToRenewalRemainingSec(86400); break;
      case 'clock-code-boundary': actions.jumpClockToActivationBoundary(); break;
      case 'sim-session-expired': actions.triggerSessionOnlyExpired(); break;
      case 'sim-key-expired': actions.triggerGatewayKeyOnlyExpired(); break;
      case 'sim-retired-key': actions.injectRetiredUnexpiredKeyToSelectedTool(); break;
      case 'sim-other-dev-backup': actions.simulateOtherDeviceSessionBackup(); break;
      case 'client-nav': actions.setClientNav(el.dataset.nav, el.dataset.sub); break;
      case 'server-nav': actions.setServerNav(el.dataset.nav, el.dataset.sub); break;
      case 'return-server-settings': actions.returnFromServerSettings(); break;
      case 'cancel-backup-return': actions.cancelBackupPairingReturn(); break;
      case 'select-tool': actions.selectTool(el.dataset.tool); break;
      case 'install-redetect': actions.installAndRedetect(el.dataset.tool); break;
      case 'open-import': actions.openDrawer({ type: 'import-cc', toolId: el.dataset.tool }); break;
      case 'do-import': actions.importCandidate(el.dataset.id); break;
      case 'open-route-detail': actions.openDrawer({ type: 'route-detail', toolId: el.dataset.tool, routeId: el.dataset.route }); break;
      case 'open-route-editor': actions.openDrawer({ type: 'route-editor', toolId: el.dataset.tool, routeId: el.dataset.route || null, dirty: false }); break;
      case 'save-local-route':
        actions.saveLocalRoute(el.dataset.tool, {
          id: el.dataset.route || null,
          name: document.getElementById('re-name')?.value,
          mode: document.getElementById('re-mode')?.value,
          accountId: document.getElementById('re-acct')?.value,
          authMode: document.getElementById('re-auth')?.value,
          baseUrl: document.getElementById('re-url')?.value,
          model: document.getElementById('re-model')?.value,
          token: document.getElementById('re-token')?.value,
        });
        break;
      case 'open-disk-files': actions.openDrawer({ type: 'disk-files', toolId: el.dataset.tool }); break;
      case 'open-file-preview': actions.openDrawer({ type: 'file-preview', toolId: el.dataset.tool, routeId: el.dataset.route, allowApply: !!el.dataset.apply }); break;
      case 'discard-draft': actions.discardRouteDraft(el.dataset.tool); break;
      case 'apply-route': actions.applyRouteSwitch(el.dataset.tool, el.dataset.route); break;
      case 'restore-snapshot': actions.restoreFromSnapshot(el.dataset.tool); break;
      case 'restore-snapshot-id': actions.restoreFromSnapshot(el.dataset.tool, el.dataset.rpid); actions.closeDrawer(); break;
      case 'copy-text': handleCopy(el, el.dataset.copy || ''); break;
      case 'cli-verify': actions.runCliVerify(el.dataset.tool, el.dataset.payload); break;
      case 'open-privacy-test': actions.openDrawer({ type: 'privacy-test', toolId: el.dataset.tool }); break;
      case 'run-privacy-sample': actions.runCliVerify(el.dataset.tool, el.dataset.payload); actions.closeDrawer(); break;
      case 'inspect-audit': actions.inspectAuditReq(el.dataset.req, el.dataset.tool); break;
      case 'open-audit-detail': actions.openDrawer({ type: 'audit-detail', reqId: el.dataset.req }); break;
      case 'return-to-tool': actions.returnFromAuditToTool(); break;
      case 'pick-session': state.selectedSessionId = el.dataset.id; state.highlightMsgId = null; state.sessionHistoryOpen = false; render(); break;
      case 'toggle-sess-history': actions.toggleSessionHistory(); break;
      case 'fetch-session': actions.fetchRemoteSession(el.dataset.id); break;
      case 'launch-session': actions.launchSessionCli(el.dataset.id); break;
      case 'append-msg': actions.appendSessionMessage(el.dataset.id); break;
      case 'backup-session': actions.backupSession(el.dataset.id); break;
      case 'open-sess-conflict': actions.openSessionConflictCompare(el.dataset.id); break;
      case 'resolve-sess-conflict': actions.resolveSessionConflict(el.dataset.id, el.dataset.choice); break;
      case 'open-restore-sess': actions.openRestoreSessionDrawer(el.dataset.id, el.dataset.rev); break;
      case 'do-restore-sess-keep': actions.restoreSessionBackupVersion(el.dataset.id, el.dataset.rev, true); break;
      case 'do-restore-sess-overwrite': actions.restoreSessionBackupVersion(el.dataset.id, el.dataset.rev, false); break;
      case 'open-correction': actions.openDrawer({ type: 'add-correction', sessId: el.dataset.sess, msgId: el.dataset.msg, dirty: false }); break;
      case 'do-add-correction': actions.addSessionCorrection(el.dataset.sess, el.dataset.msg, document.getElementById('cor-txt')?.value, document.getElementById('cor-skill')?.value); break;
      case 'locate-msg': state.highlightMsgId = el.dataset.msg; render(); break;
      case 'open-session-skill-diff': actions.openDrawer({ type: 'session-skill-diff', sessId: el.dataset.sess, corId: el.dataset.cor }); break;
      case 'do-apply-skill-diff': actions.applySessionProposedSkillDiff(el.dataset.sess, el.dataset.cor, Number(el.dataset.rev)); break;
      case 'pick-skill': state.selectedSkillId = el.dataset.id; render(); break;
      case 'skill-rescan-ready': actions.setSkillScanState('ready'); break;
      case 'open-skill-compare': actions.openSkillCompareDrawer(el.dataset.id); break;
      case 'skill-compare-dir':
        if (state.drawer && state.drawer.type === 'skill-compare') {
          state.drawer.direction = el.dataset.dir;
          renderDrawer(state);
        }
        break;
      case 'compare-skill': actions.compareSkillVersions(el.dataset.id); break;
      case 'sync-skill': actions.syncSkillDirection(el.dataset.id, el.dataset.dir, false); break;
      case 'confirm-skill-sync': actions.syncSkillDirection(el.dataset.id, el.dataset.dir, true, { localHash: el.dataset.lhash, remoteHash: el.dataset.rhash }); break;
      case 'skill-save-as': actions.resolveSkillConflictSaveAs(el.dataset.id); actions.closeDrawer(); break;
      case 'toggle-skill-tool': actions.toggleSkillTool(el.dataset.skill, el.dataset.tool); break;
      case 'rescan-skill-tool': actions.rescanSkillTool(el.dataset.skill, el.dataset.tool); break;
      case 'save-srv-url': actions.updateMiniServerUrl(document.getElementById('mini-srv-url')?.value); break;
      case 'query-device-identity': actions.queryDeviceIdentity(); break;
      case 'refresh-device-session': actions.refreshDeviceSession(el.dataset.dev); break;
      case 'send-heartbeat': actions.sendDeviceHeartbeat(el.dataset.dev); break;
      case 'set-bridge-mode': actions.setCliBridgeMode(el.dataset.mode); break;
      case 'silent-rotate-all': actions.runSilentBridgeRotation(el.dataset.dev); break;
      case 'toggle-e2ee': actions.toggleE2eeEnabled(); break;
      case 'toggle-preupload-scan': actions.togglePreUploadPrivacyScan(); break;
      case 'sim-secret-in-session': actions.simulateSecretInSelectedSession(); break;
      case 'set-cidr-mode': actions.setAdminCidrMode(el.dataset.mode); break;
      case 'toggle-admin-lock': actions.toggleAdminSessionLock(); break;
      case 'grant-sync-scope': actions.grantDeviceSyncScope(el.dataset.dev); break;
      case 'apply-all-managed': actions.applyAllManagedRoutes(); break;
      case 'run-auto-backup': actions.runAutoBackupNow(); break;
      case 'toggle-ab-enabled': actions.updateAutoBackupConfig({ enabled: !(state.autoBackup && state.autoBackup.enabled) }); break;
      case 'toggle-ab-sessions': actions.updateAutoBackupConfig({ includeSessions: !(state.autoBackup && state.autoBackup.includeSessions) }); break;
      case 'toggle-ab-skills': actions.updateAutoBackupConfig({ includeSkills: !(state.autoBackup && state.autoBackup.includeSkills) }); break;
      case 'toggle-ab-exclude-ws': actions.toggleExcludedWorkspace(el.dataset.ws); break;
      case 'open-ws-map': actions.openDrawer({ type: 'workspace-map', wsId: el.dataset.ws, dirty: false }); break;
      case 'save-ws-map': actions.updateWorkspaceLocalPath(el.dataset.ws, document.getElementById('ws-local-path')?.value); actions.closeDrawer(); break;
      case 'unbind-mini': actions.unbindMiniDevice(); break;
      case 'mini-activate': actions.activateMiniDevice(document.getElementById('mini-act-code')?.value); break;
      case 'mini-pair-backup': actions.completeBackupPairing(document.getElementById('mini-bkp-token')?.value); break;
      case 'rot-start': {
        const d = state.clients.find((c) => c.id === el.dataset.dev);
        actions.startRotation(el.dataset.dev, { expectedGen: d ? d.currentGen : 0 });
        break;
      }
      case 'rot-retry': {
        const d = state.clients.find((c) => c.id === el.dataset.dev);
        actions.startRotation(el.dataset.dev, { operation: el.dataset.op || d?.pendingOpId, expectedGen: d ? d.currentGen : 0 });
        break;
      }
      case 'rot-idle': actions.rotationApplyToolAfterIdle(el.dataset.dev, el.dataset.tool); break;
      case 'rot-verify-cli': actions.rotationVerifyToolCli(el.dataset.dev, el.dataset.tool); break;
      case 'rot-confirm-audit': actions.rotationConfirmToolAudit(el.dataset.dev, el.dataset.tool); break;
      case 'rot-retire': actions.rotationRetireOldGen(el.dataset.dev); break;
      case 'toggle-debug': actions.toggleDebug(); break;
      case 'toggle-server-account': actions.toggleServerAccount(el.dataset.id); break;
      case 'open-server-account-detail': actions.openDrawer({ type: 'server-account-detail', accountId: el.dataset.id }); break;
      case 'open-server-account-editor': actions.openDrawer({ type: 'server-account-editor', accountId: el.dataset.id || null, dirty: false }); break;
      case 'save-server-account':
        actions.saveServerAccount({
          id: el.dataset.id || null,
          name: document.getElementById('sa-name')?.value,
          protocol: document.getElementById('sa-proto')?.value,
          baseUrl: document.getElementById('sa-url')?.value,
          defaultModel: document.getElementById('sa-model')?.value,
          newSecret: document.getElementById('sa-key')?.value,
          secretPolicy: document.getElementById('sa-sec')?.value,
          identityPolicy: document.getElementById('sa-id')?.value,
        });
        break;
      case 'open-server-account-test': actions.openAccountTestDrawer(el.dataset.id); break;
      case 'refresh-catalog': actions.fetchAccountCatalog(el.dataset.id); break;
      case 'pick-test-model': {
        if (state.drawer && state.drawer.type === 'server-account-test') {
          state.drawer.modelInput = el.dataset.model;
          const inp = document.getElementById('sat-model-input');
          if (inp) inp.value = el.dataset.model;
          patchAccountTestDrawer(state);
        }
        break;
      }
      case 'run-server-account-test':
        actions.runServerAccountTest(el.dataset.id, document.getElementById('sat-model-input')?.value, document.getElementById('sat-prompt')?.value);
        break;
      case 'open-client-detail': actions.openDrawer({ type: 'client-detail', devId: el.dataset.id }); break;
      case 'open-confirm-revoke': actions.openDrawer({ type: 'confirm-revoke-client', devId: el.dataset.id }); break;
      case 'open-create-client': actions.openDrawer({ type: 'create-client', dirty: false }); break;
      case 'open-edit-client': actions.openDrawer({ type: 'edit-client', devId: el.dataset.id, dirty: false }); break;
      case 'client-filter': actions.setClientFilterStatus(el.dataset.status); break;
      case 'revoke-client-sync': actions.revokeClientSyncScope(el.dataset.id); if (state.drawer && state.drawer.type === 'client-detail') actions.openDrawer({ type: 'client-detail', devId: el.dataset.id }); break;
      case 'do-create-client': {
        const accts = [...document.querySelectorAll('.cc-acct:checked')].map((x) => x.value);
        const syncEnabled = document.getElementById('cc-sync')?.checked !== false;
        actions.createClientDevice(document.getElementById('cc-name')?.value, accts, { syncEnabled });
        break;
      }
      case 'do-edit-client': {
        const accts = [...document.querySelectorAll('.cc-acct:checked')].map((x) => x.value);
        const syncEnabled = document.getElementById('cc-sync')?.checked !== false;
        actions.updateClientAccounts(el.dataset.id, accts, { syncEnabled });
        break;
      }
      case 'reissue-code': actions.reissueActivationCode(el.dataset.id); actions.openDrawer({ type: 'client-detail', devId: el.dataset.id }); break;
      case 'revoke-client': actions.revokeClientDevice(el.dataset.id); actions.closeDrawer(); break;
      case 'drawer-keep-editing':
        if (state.drawer) { state.drawer.confirmDiscard = false; renderDrawer(state); }
        break;
      case 'drawer-force-close': actions.closeDrawer(); break;
      case 'close-drawer': tryCloseDrawer(); break;
    }
  });

  document.addEventListener('change', (e) => {
    const id = e.target && e.target.id;
    const { actions } = global.TM;
    const state = global.TM.getState();
    if (id === 'lang-select') actions.setLang(e.target.value);
    else if (id === 'ab-trigger') actions.updateAutoBackupConfig({ triggerMode: e.target.value });
    else if (id === 'sf-tool') { state.sessionFilterTool = e.target.value; render(); }
    else if (id === 'sf-proj') { state.sessionFilterProject = e.target.value; render(); }
    else if (id === 'sf-src') { state.sessionFilterSource = e.target.value; render(); }
    else if (id === 'sf-rec') { state.sessionFilterRecency = e.target.value; render(); }
    else if (id === 'sk-src') { state.skillFilterSource = e.target.value; render(); }
    else if (id === 'sk-tool') { state.skillFilterTool = e.target.value; render(); }
    else if (id === 'af-acct') { state.auditFilterAccount = e.target.value; render(); }
    else if (id === 'af-dev') { state.auditFilterDevice = e.target.value; render(); }
    else if (id === 'af-disp') { state.auditFilterDisposition = e.target.value; render(); }
    else if (id === 'rb-tool-state') actions.setToolStateScenario(state.selectedTool, e.target.value);
    else if (id === 'rb-prov-mode') actions.setScenario('providerTestMode', e.target.value);
    else if (id === 'rb-rot-busy') actions.setScenario('rotationBusyTool', e.target.value);
    else if (id === 'rb-rot-fail') actions.setScenario('rotationFailTool', e.target.value);
    else if (id === 'rb-skill-scan') actions.setSkillScanState(e.target.value);
    else if (id === 'rb-2nd-fail') actions.setScenario('secondFileWriteFail', e.target.checked);
    else if (id === 'rb-cli-fail') actions.setScenario('cliLaunchFail', e.target.checked);
    else if (id === 'rb-sess-fail') actions.setScenario('sessionFetchFail', e.target.checked);
    else if (id === 'rb-sk-unw') actions.setScenario('skillDirUnwritable', e.target.checked);
    else if (id === 'rb-sk-lmod') actions.setScenario('skillLocalModAfterCompare', e.target.checked);
    else if (id === 'rb-sk-rmod') actions.setScenario('skillRemoteModAfterCompare', e.target.checked);
    else if (id === 'rb-clip-deny') actions.setScenario('clipboardDeny', e.target.checked);
  });

  document.addEventListener('input', (e) => {
    const id = e.target && e.target.id;
    const state = global.TM.getState();
    if (e.target.closest('.drawer') && state.drawer) {
      if (id === 'sat-model-input') state.drawer.modelInput = e.target.value;
      else if (id === 'sat-prompt') state.drawer.prompt = e.target.value;
      else state.drawer.dirty = true;
      return;
    }
    if (id === 'sess-search' || id === 'sk-search' || id === 'audit-search') {
      if (id === 'sess-search') state.sessionQuery = e.target.value;
      if (id === 'sk-search') state.skillQuery = e.target.value;
      if (id === 'audit-search') state.auditQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const next = document.getElementById(id);
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    }
  });

  document.addEventListener('keydown', (e) => {
    const state = global.TM.getState();
    if (!state.drawer) return;
    if (e.key === 'Escape') { e.preventDefault(); tryCloseDrawer(); return; }
    if (e.key === 'Tab') {
      const drawer = document.querySelector('.drawer');
      if (!drawer) return;
      const focusables = [...drawer.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')];
      if (!focusables.length) return;
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  global.TM.subscribe(render);
  global.TM.subscribeDrawerPatch(patchAccountTestDrawer);
  render();
})(window);
