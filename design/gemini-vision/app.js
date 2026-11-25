/* TraceMason Vision Prototype — Controller & Native Modal Sheets */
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
          <h3>切换 ${esc(tool.name)} 的模型线路</h3>
          <p style="font-size:13px;color:var(--muted);margin:0 0 12px">将仅更新以下字段，并自动保留当前配置作为恢复点。</p>
          <div class="code-diff">
            <span class="del">- model = "${esc(cur.model)}"  # ${esc(cur.name)}</span>
            <span class="add">+ model = "${esc(next.model)}"  # ${esc(next.name)}</span>
          </div>
          <div class="row" style="justify-content:flex-end;margin-top:16px">
            <button class="btn" data-act="close-modal">取消</button>
            <button class="btn btn-primary" data-act="apply-switch" data-tool="${tool.id}" data-provider="${next.id}">确认应用</button>
          </div>
        </div>
      `;
    } else if (state.modal.type === 'correct') {
      const sess = state.sessions.find((s) => s.id === state.modal.sessionId);
      html = `
        <div class="modal">
          <h3>纠正这次回答</h3>
          <p style="font-size:13px;color:var(--muted);margin:0 0 12px">写下你希望 ${esc(sess.tool)} 下次遵守的要求，系统会先对比效果，再由你决定是否启用。</p>
          <textarea id="correct-text" class="input" rows="3" style="resize:vertical">只改了代码，还没有跑测试验证。以后请不要直接告诉我任务完成，必须附上测试结果。</textarea>
          <div class="row" style="justify-content:flex-end;margin-top:16px">
            <button class="btn" data-act="close-modal">取消</button>
            <button class="btn btn-primary" data-act="submit-correct" data-id="${sess.id}">保存纠正</button>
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
    if (el.dataset.surface) {
      actions.setSurface(el.dataset.surface);
      return;
    }

    switch (el.dataset.act) {
      case 'reset':
        actions.reset();
        break;
      case 'client-page':
        actions.setClientPage(el.dataset.page);
        break;
      case 'service-page':
        actions.setServicePage(el.dataset.page, el.dataset.sub);
        break;
      case 'open-switch':
        actions.openModal({ type: 'switch', toolId: el.dataset.tool, providerId: el.dataset.provider });
        break;
      case 'apply-switch':
        actions.applySwitch(el.dataset.tool, el.dataset.provider);
        break;
      case 'rollback-tool':
        actions.rollbackTool(el.dataset.tool);
        break;
      case 'verify-tool':
        actions.verifyTool(el.dataset.tool);
        break;
      case 'privacy-check':
        actions.runPrivacyCheck(el.dataset.tool);
        break;
      case 'resolve-privacy':
        actions.resolvePrivacy(el.dataset.id, el.dataset.decision);
        break;
      case 'pick-session':
        global.TM.getState().selectedSessionId = el.dataset.id;
        render();
        break;
      case 'open-correct':
        actions.openModal({ type: 'correct', sessionId: el.dataset.id });
        break;
      case 'submit-correct': {
        const txt = document.getElementById('correct-text');
        actions.submitCorrection(el.dataset.id, txt ? txt.value : '');
        break;
      }
      case 'close-modal':
        actions.closeModal();
        break;
      case 'verify-cand':
        actions.verifyCandidate(el.dataset.id);
        break;
      case 'adopt-cand':
        actions.adoptCandidate(el.dataset.id);
        break;
      case 'toggle-exp':
        actions.toggleExperience(el.dataset.id);
        break;
      case 'toggle-tool-exp':
        actions.toggleToolExperience(el.dataset.tool, el.dataset.exp);
        break;
      case 'issue-code':
        actions.issuePairingCode();
        break;
      case 'pair-connect': {
        const inp = document.getElementById('client-pair-code');
        actions.connectWithCode(inp ? inp.value : '');
        break;
      }
      case 'create-backup':
        actions.createBackup();
        break;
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
