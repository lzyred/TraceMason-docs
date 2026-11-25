/* TraceMason Ultimate Prototype — Unified Controller & Native Modal Sheets */
(function (global) {
  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderModal(state) {
    const backdrop = document.getElementById('modal-backdrop');
    if (!backdrop) return;
    if (!state.modal) {
      backdrop.classList.add('hidden');
      backdrop.innerHTML = '';
      return;
    }

    let html = '';
    if (state.modal.type === 'switch') {
      const tool = state.tools[state.modal.toolId];
      const cur = state.providers.find((p) => p.id === tool.activeProviderId);
      const next = state.providers.find((p) => p.id === state.modal.providerId);
      html = `
        <div class="modal">
          <h3>预览 ${esc(tool.name)} 配置变更</h3>
          <p style="font-size:13px;color:var(--muted);margin:0 0 10px">仅原位更新选路字段，保留原有注释与自定义项，并自动保存恢复点。</p>
          <div class="code-diff">
            <span class="del">- base_url = "${esc(cur.proxyUrl)}"</span>
            <span class="del">- model = "${esc(cur.model)}"</span>
            <span class="add">+ base_url = "${esc(next.proxyUrl)}"</span>
            <span class="add">+ model = "${esc(next.model)}"</span>
          </div>
          <div class="row" style="justify-content:flex-end;margin-top:16px">
            <button class="btn" data-act="close-modal">取消</button>
            <button class="btn btn-primary" data-act="apply-switch" data-tool="${tool.id}" data-provider="${next.id}">确认写入</button>
          </div>
        </div>
      `;
    } else if (state.modal.type === 'correct') {
      const sess = state.sessions.find((s) => s.id === state.modal.sessionId);
      html = `
        <div class="modal">
          <h3>纠正这次回答</h3>
          <p style="font-size:13px;color:var(--muted);margin:0 0 12px">记录你希望 ${esc(sess.tool)} 下次遵守的要求，系统将先做对照验证，再由你决定是否发布。</p>
          <textarea id="correct-text" class="input" rows="3">只改了代码还没跑测试验证。以后请不要直接告诉我任务完成，必须附上测试结果与未验证范围。</textarea>
          <div class="row" style="justify-content:flex-end;margin-top:16px">
            <button class="btn" data-act="close-modal">取消</button>
            <button class="btn btn-primary" data-act="submit-correct" data-id="${sess.id}">保存纠正</button>
          </div>
        </div>
      `;
    } else if (state.modal.type === 'resume') {
      const sess = state.sessions.find((s) => s.id === state.modal.sessionId);
      html = `
        <div class="modal">
          <h3>${sess.local ? '在本机终端继续会话' : '取回并恢复到本机项目'}</h3>
          <p style="font-size:13px;color:var(--muted);margin:0 0 12px">${esc(sess.title)} · ${esc(sess.tool)}</p>
          <label style="font-size:12.5px;font-weight:600;display:block;margin-bottom:6px">目标项目目录</label>
          <input id="resume-dir" class="input" value="~/Projects/${esc(sess.project)}" />
          <p style="font-size:12px;color:var(--muted);margin:8px 0 0">${sess.local ? '将使用工具原生恢复命令直接打开终端。' : '将校验会话版本后写入原生会话目录，再打开终端。'}</p>
          <div class="row" style="justify-content:flex-end;margin-top:16px">
            <button class="btn" data-act="close-modal">取消</button>
            <button class="btn btn-primary" data-act="confirm-resume" data-id="${sess.id}">确认继续</button>
          </div>
        </div>
      `;
    } else if (state.modal.type === 'skill-diff') {
      const s = state.skills.find((x) => x.id === state.modal.skillId);
      html = `
        <div class="modal">
          <h3>比较本机与服务器版本（${esc(s.name)}）</h3>
          <p style="font-size:13px;color:var(--muted);margin:0 0 10px">确认差异后将更新 <code>~/.tracemason/skills</code> 并同步软链至开发工具。</p>
          <div class="code-diff">
            <span class="del">${esc(s.localDiff ? s.localDiff.del : '- 旧版本')}</span>
            <span class="add">${esc(s.localDiff ? s.localDiff.add : '+ 最新版本')}</span>
          </div>
          <div class="row" style="justify-content:flex-end;margin-top:16px">
            <button class="btn" data-act="close-modal">取消</button>
            <button class="btn btn-primary" data-act="sync-skill" data-id="${s.id}">确认拉取并应用</button>
          </div>
        </div>
      `;
    } else if (state.modal.type === 'add-provider') {
      html = `
        <div class="modal">
          <h3>添加模型供应商线路</h3>
          <p style="font-size:13px;color:var(--muted);margin:0 0 12px">透明代理与隐私出站防护，不做订阅转换。</p>
          <div style="display:grid;gap:10px">
            <input id="np-name" class="input" placeholder="线路名称（例如：OpenAI 备用线）" />
            <input id="np-vendor" class="input" placeholder="厂商（OpenAI / Anthropic / Google / DeepSeek）" value="OpenAI" />
            <input id="np-model" class="input" placeholder="默认模型（例如：gpt-5.2-codex）" value="gpt-5.2-codex" />
            <input id="np-endpoint" class="input" placeholder="上游 API 地址" value="https://api.openai.com/v1" />
          </div>
          <div class="row" style="justify-content:flex-end;margin-top:16px">
            <button class="btn" data-act="close-modal">取消</button>
            <button class="btn btn-primary" data-act="save-provider">保存并接入网关</button>
          </div>
        </div>
      `;
    }

    backdrop.innerHTML = html;
    backdrop.classList.remove('hidden');
  }

  function render() {
    const state = global.TM.getState();
    document.querySelectorAll('[data-surface]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.surface === state.surface);
    });

    const vp = document.getElementById('viewport');
    const cPane = document.getElementById('pane-client');
    const sPane = document.getElementById('pane-service');
    vp.classList.toggle('split', state.surface === 'split');
    cPane.classList.toggle('hidden', state.surface === 'service');
    sPane.classList.toggle('hidden', state.surface === 'client');

    if (state.surface !== 'service') cPane.innerHTML = global.TMClientViews.render(state);
    if (state.surface !== 'client') sPane.innerHTML = global.TMServiceViews.render(state);
    renderModal(state);
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act], [data-surface]');
    if (!el) {
      if (e.target && e.target.id === 'modal-backdrop') global.TM.actions.closeModal();
      return;
    }

    const { actions } = global.TM;
    const state = global.TM.getState();
    if (el.dataset.surface) {
      actions.setSurface(el.dataset.surface);
      return;
    }

    switch (el.dataset.act) {
      case 'reset': actions.reset(); break;
      case 'client-page': actions.setClientPage(el.dataset.page); break;
      case 'service-route': actions.setServiceRoute(el.dataset.group, el.dataset.sub); break;
      case 'install-cli': actions.installCli(el.dataset.tool); break;
      case 'open-switch': actions.openModal({ type: 'switch', toolId: el.dataset.tool, providerId: el.dataset.provider }); break;
      case 'apply-switch': actions.applySwitch(el.dataset.tool, el.dataset.provider); break;
      case 'rollback-tool': actions.rollbackTool(el.dataset.tool); break;
      case 'verify-tool': actions.verifyTool(el.dataset.tool); break;
      case 'test-provider': actions.testProvider(el.dataset.id); break;
      case 'open-add-provider': actions.openModal({ type: 'add-provider' }); break;
      case 'save-provider':
        actions.addProvider(
          document.getElementById('np-name')?.value,
          document.getElementById('np-vendor')?.value,
          document.getElementById('np-model')?.value,
          document.getElementById('np-endpoint')?.value
        );
        break;
      case 'toggle-tool-skill': actions.toggleToolSkill(el.dataset.tool, el.dataset.skill); break;
      case 'toggle-tool-mcp': actions.toggleToolMcp(el.dataset.tool, el.dataset.mcp); break;
      case 'toggle-proj': actions.toggleProjectInject(el.dataset.id); break;
      case 'privacy-check': actions.runPrivacyCheck(el.dataset.tool); break;
      case 'resolve-privacy': actions.resolvePrivacy(el.dataset.id, el.dataset.decision); break;
      case 'run-dryrun': actions.runDryRun(document.getElementById('dryrun-input')?.value || ''); break;
      case 'sess-filter': state.sessionFilter = el.dataset.filter; render(); break;
      case 'pick-session': state.selectedSessionId = el.dataset.id; render(); break;
      case 'sess-mode': state.sessionViewMode = el.dataset.mode; render(); break;
      case 'jump-session':
        state.selectedSessionId = el.dataset.id;
        actions.setClientPage('sessions');
        if (state.surface === 'service') actions.setSurface('client');
        break;
      case 'open-resume': actions.openModal({ type: 'resume', sessionId: el.dataset.id }); break;
      case 'confirm-resume': actions.resumeSession(el.dataset.id, document.getElementById('resume-dir')?.value || '~/Projects'); break;
      case 'backup-session': actions.backupSession(el.dataset.id); break;
      case 'open-correct': actions.openModal({ type: 'correct', sessionId: el.dataset.id }); break;
      case 'submit-correct': actions.submitCorrection(el.dataset.id, document.getElementById('correct-text')?.value); break;
      case 'skill-tab': state.skillTab = el.dataset.tab; render(); break;
      case 'install-skill': actions.installRemoteSkill(el.dataset.id); break;
      case 'open-skill-diff': actions.openModal({ type: 'skill-diff', skillId: el.dataset.id }); break;
      case 'sync-skill': actions.syncSkill(el.dataset.id); break;
      case 'toggle-skill': actions.toggleSkill(el.dataset.id); break;
      case 'promote-fb': actions.promoteFeedback(el.dataset.id); break;
      case 'verify-cand': actions.verifyCandidate(el.dataset.id); break;
      case 'adopt-cand': actions.adoptCandidate(el.dataset.id); break;
      case 'report-period': state.reportPeriod = el.dataset.period; render(); break;
      case 'review-analysis': actions.reviewAnalysis(el.dataset.id, el.dataset.verdict); break;
      case 'issue-code': actions.issuePairingCode(); break;
      case 'pair-connect': actions.pairWithCode(document.getElementById('client-pair-code')?.value); break;
      case 'start-rotate': actions.startKeyRotation(); break;
      case 'finish-rotate': actions.finishKeyRotation(); break;
      case 'create-backup': actions.createBackup(); break;
      case 'rehearse-backup': actions.rehearseBackup(el.dataset.id); break;
      case 'toggle-debug': actions.toggleDebug(); break;
      case 'close-modal': actions.closeModal(); break;
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'client-session-search') {
      global.TM.getState().sessionQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const next = document.getElementById('client-session-search');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    }
  });

  global.TM.subscribe(render);
  render();
})(window);
