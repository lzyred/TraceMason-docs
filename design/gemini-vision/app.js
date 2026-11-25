/* TraceMason Ultimate Vision — Unified Entry Controller & Event Router */
(function (global) {
  const { state, actions, subscribe } = global.TM;

  function renderTopBar() {
    document.querySelectorAll('[data-surface]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.surface === state.surface);
    });
    const tourBar = document.getElementById('tour-bar');
    if (tourBar) {
      tourBar.classList.toggle('hidden', !state.tourVisible);
      tourBar.querySelectorAll('[data-tour]').forEach((chip) => {
        const key = chip.dataset.tour;
        chip.classList.toggle('done', !!state.tourDone[key]);
      });
    }
  }

  function renderViewport() {
    const vp = document.getElementById('viewport');
    const clientPane = document.getElementById('pane-client');
    const servicePane = document.getElementById('pane-service');

    vp.classList.toggle('split', state.surface === 'split');
    clientPane.classList.toggle('hidden', state.surface === 'service');
    servicePane.classList.toggle('hidden', state.surface === 'client');

    if (state.surface === 'client' || state.surface === 'split') {
      clientPane.innerHTML = global.TMClientViews.render(state);
    }
    if (state.surface === 'service' || state.surface === 'split') {
      servicePane.innerHTML = global.TMServiceViews.render(state);
    }
    renderTopBar();
  }

  // Global Delegated Click Handler
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act], [data-surface], [data-tour]');
    if (!el) return;

    if (el.dataset.surface) {
      actions.setSurface(el.dataset.surface);
      return;
    }

    if (el.dataset.tour) {
      const t = el.dataset.tour;
      if (t === 'pair') {
        actions.setSurface('split');
        actions.setServiceTab('system', 'devices');
        actions.setClientTab('device');
      } else if (t === 'privacy') {
        actions.setSurface('split');
        actions.setClientTab('tools');
        actions.setServiceTab('audit', 'privacy');
      } else if (t === 'feedback') {
        actions.setSurface('client');
        actions.setClientTab('sessions');
      } else if (t === 'evolution') {
        actions.setSurface('service');
        actions.setServiceTab('evolution', 'experiments');
      }
      return;
    }

    const act = el.dataset.act;
    switch (act) {
      case 'toggle-tour':
        actions.toggleTour();
        break;
      case 'client-tab':
        actions.setClientTab(el.dataset.tab);
        break;
      case 'service-tab':
        actions.setServiceTab(el.dataset.tab, el.dataset.sub);
        break;
      case 'select-tool':
        state.selectedTool = el.dataset.tool;
        renderViewport();
        break;
      case 'preview-switch':
        actions.previewToolSwitch(el.dataset.tool, el.dataset.provider);
        break;
      case 'cancel-diff':
        actions.cancelDiffPreview();
        break;
      case 'apply-switch':
        actions.applyToolSwitch(el.dataset.tool, el.dataset.provider);
        break;
      case 'rollback-tool':
        actions.rollbackToolSwitch(el.dataset.tool);
        break;
      case 'run-readiness':
        actions.runCliReadiness(el.dataset.tool);
        break;
      case 'send-probe':
        actions.sendPrivacyProbe(el.dataset.tool);
        break;
      case 'sim-task':
        actions.runSimulatedTaskWithSkills(el.dataset.tool);
        break;
      case 'issue-code':
        actions.issueActivationCode();
        break;
      case 'pair-device': {
        const input = document.getElementById('activation-code-input');
        actions.pairDevice(input ? input.value : '');
        break;
      }
      case 'sim-day6':
        actions.simulateDay6Rotation();
        break;
      case 'confirm-rotate':
        actions.confirmRotationWithCLI();
        break;
      case 'select-session':
        state.selectedSessionId = el.dataset.id;
        renderViewport();
        break;
      case 'jump-client-session':
        state.selectedSessionId = el.dataset.id;
        actions.setClientTab('sessions');
        if (state.surface === 'service') actions.setSurface('client');
        break;
      case 'capture-correction': {
        const inp = document.getElementById('corr-input-' + el.dataset.event);
        actions.captureCorrection(el.dataset.session, el.dataset.event, inp ? inp.value : '');
        break;
      }
      case 'promote-fb':
        actions.promoteFeedbackToCandidate(el.dataset.id);
        actions.setServiceTab('evolution', 'candidates');
        break;
      case 'run-ab':
        actions.runAbExperiment(el.dataset.id);
        actions.setServiceTab('evolution', 'experiments');
        break;
      case 'publish-skill':
        actions.publishCandidateAsSkill(el.dataset.id);
        actions.setServiceTab('evolution', 'catalog');
        break;
      case 'toggle-skill':
        actions.toggleSkillStatus(el.dataset.id);
        break;
      case 'sync-skill':
        actions.syncAndLinkSkillToTool(el.dataset.skill, el.dataset.tool);
        break;
      case 'resolve-audit':
        actions.resolveAudit(el.dataset.id, el.dataset.decision);
        break;
      case 'create-backup':
        actions.createOpsBackup();
        break;
      case 'rehearse-backup':
        actions.rehearseBackup(el.dataset.id);
        break;
      case 'toggle-debug':
        actions.toggleDebug();
        break;
    }
  });

  // Search Input Handler
  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'session-search') {
      state.sessionSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderViewport();
      const next = document.getElementById('session-search');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    }
  });

  subscribe(renderViewport);
  renderViewport();
})(window);
