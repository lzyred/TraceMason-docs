/* TraceMason 0.0.1 — Deterministic State Machine with localStorage Persistence & i18n */
(function (global) {
  const STORAGE_KEY = 'tracemason_v001_proto_state';
  function nowHMS() { return new Date().toTimeString().slice(0, 8); }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.serverAccounts && parsed.tools && parsed.clients) return parsed;
      }
    } catch (_) {}
    return global.TM001Data();
  }

  let state = loadState();
  let staleTimer = null;
  const listeners = new Set();
  const toasts = [];

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function emit() {
    persist();
    listeners.forEach((fn) => fn(state));
  }

  function toast(text) {
    const id = Math.random().toString(36).slice(2);
    toasts.push({ id, text });
    const renderT = () => {
      const el = document.getElementById('toast-wrap');
      if (el) el.innerHTML = toasts.map((t) => `<div class="toast">${t.text}</div>`).join('');
    };
    renderT();
    setTimeout(() => {
      const i = toasts.findIndex((t) => t.id === id);
      if (i >= 0) toasts.splice(i, 1);
      renderT();
    }, 3400);
  }

  function nextReqId() {
    state.reqSeq = (state.reqSeq || 1043) + 1;
    return 'REQ-' + state.reqSeq;
  }

  function logDiag(msg) {
    state.debugLogs.unshift(`${nowHMS()} ${msg}`);
    if (state.debugLogs.length > 40) state.debugLogs.pop();
  }

  // Build authentic per-tool disk preview matching config-editor/src/live/project/*.rs
  function buildToolFilePreview(tool, route) {
    if (tool.id === 'codex') {
      return [
        {
          path: `${tool.configDir}/config.toml`,
          content: `# TraceMason 写入字段（其余自定义字段原位保留）
model_provider = "custom"
model = "${route.model}"

[model_providers.custom]
name = "${route.name}"
base_url = "${route.baseUrl}"
wire_api = "responses"
experimental_bearer_token = "${route.token}"

${tool.customPreserve}`,
        },
      ];
    }
    if (tool.id === 'claude') {
      const merged = {
        model: route.model,
        env: {
          ANTHROPIC_BASE_URL: route.baseUrl,
          ANTHROPIC_AUTH_TOKEN: route.token,
          ANTHROPIC_MODEL: route.model,
        },
        ...tool.customPreserve,
      };
      return [{ path: `${tool.configDir}/settings.json`, content: JSON.stringify(merged, null, 2) }];
    }
    // Gemini CLI writes TWO files: .env + settings.json
    const envText = `GOOGLE_GEMINI_BASE_URL=${route.baseUrl}
GEMINI_API_KEY=${route.token}
GEMINI_MODEL=${route.model}

${tool.customPreserveEnv}`;
    const jsonObj = {
      security: { auth: { selectedType: 'gemini-api-key' } },
      model: { name: route.model },
      ...tool.customPreserveJson,
    };
    return [
      { path: `${tool.configDir}/.env`, content: envText },
      { path: `${tool.configDir}/settings.json`, content: JSON.stringify(jsonObj, null, 2) },
    ];
  }

  // Deterministic i18n helper
  function t(zh, en) {
    const lang = state.lang === 'system' ? ((navigator.language || '').startsWith('en') ? 'en' : 'zh') : state.lang;
    return lang === 'en' ? en : zh;
  }

  const actions = {
    reset() {
      localStorage.removeItem(STORAGE_KEY);
      state = global.TM001Data();
      document.documentElement.classList.toggle('dark', !!state.dark);
      toast('已重置全部 0.0.1 场景数据');
      emit();
    },
    toggleDark() {
      state.dark = !state.dark;
      document.documentElement.classList.toggle('dark', state.dark);
      emit();
    },
    setLang(lang) {
      state.lang = lang;
      toast(lang === 'en' ? 'Language switched to English' : lang === 'zh' ? '已切换为简体中文' : '已设为跟随系统语言');
      emit();
    },
    setSurface(s) {
      state.surface = s;
      if (s === 'client') state.clientNoticeDot = false;
      if (s === 'server') state.serverNoticeDot = false;
      emit();
    },
    toggleReviewBar() { state.reviewBarOpen = !state.reviewBarOpen; emit(); },
    setScenario(key, val) {
      state.scenarios[key] = val;
      if (key === 'skillModifiedAfterCompare' && val) {
        const sk = state.skills.find((x) => x.id === state.selectedSkillId);
        if (sk) sk.localModifiedAfterCompare = true;
      }
      toast(`已切换评审场景：${key} = ${val}`);
      emit();
    },
    toggleOffline() {
      state.serverOffline = !state.serverOffline;
      toast(state.serverOffline ? '已断开 Server 连接（演示离线浏览本机会话）' : '已重新连接 Server');
      emit();
    },
    setClientNav(nav, sub) {
      state.clientNav = nav;
      if (nav === 'settings' && sub) state.clientSettingsSub = sub;
      emit();
    },
    setServerNav(nav, sub) {
      state.serverNav = nav;
      if (nav === 'settings' && sub) state.serverSettingsSub = sub;
      emit();
    },
    selectTool(id) { state.selectedTool = id; emit(); },
    openDrawer(d) { state.drawer = d; emit(); },
    closeDrawer() { state.drawer = null; emit(); },

    // 1. Developer Tools: Environment State, Install, CC Switch Import, A -> B -> Restore A
    setToolEnvState(toolId, envState) {
      state.tools[toolId].envState = envState;
      emit();
    },
    installAndRedetect(toolId) {
      const tool = state.tools[toolId];
      tool.envState = 'unconfigured';
      logDiag(`[INFO] tool=${toolId} op=install_redetect result=cli_detected`);
      toast(`${tool.name} 安装完成并已重新检测到本机 CLI`);
      emit();
    },
    importFromCcSwitch(impId) {
      const cand = state.ccSwitchCandidates.find((c) => c.id === impId);
      if (!cand || cand.imported) return;
      const tool = state.tools[cand.tool];
      const finalName = cand.duplicate ? `${cand.name} (导入副本)` : cand.name;
      tool.routes.push({
        id: 'rt-imp-' + cand.id,
        name: finalName,
        mode: 'direct',
        baseUrl: cand.baseUrl,
        model: cand.model,
        token: cand.hasCredential ? 'sk-ccswitch-****imp' : '(缺失凭据 · 需补填)',
        missingCredential: !cand.hasCredential,
      });
      cand.imported = true;
      logDiag(`[INFO] tool=${tool.id} op=import_cc_switch name="${finalName}" missing_cred=${!cand.hasCredential}`);
      toast(cand.hasCredential ? `已只读导入「${finalName}」` : `已导入「${finalName}」（标出缺凭据，应用前需补填）`);
      emit();
    },
    applyRouteSwitch(toolId, routeId) {
      const tool = state.tools[toolId];
      const route = tool.routes.find((r) => r.id === routeId);
      if (!route) return;
      if (route.missingCredential) {
        toast('该导入线路缺少凭据，请先补填凭据再应用');
        return;
      }
      tool.previousRouteId = tool.activeRouteId;
      tool.activeRouteId = routeId;
      tool.envState = 'configured';
      state.drawer = null;
      logDiag(`[INFO] tool=${toolId} op=apply_switch route=${route.name} readback=verified custom_fields=preserved`);
      toast(`${tool.name} 已写入并回读验证一致（自定义字段已完整保留）`);
      emit();
    },
    restorePreviousRoute(toolId) {
      const tool = state.tools[toolId];
      if (!tool.previousRouteId) return;
      tool.activeRouteId = tool.previousRouteId;
      tool.previousRouteId = null;
      logDiag(`[INFO] tool=${toolId} op=restore_route readback=verified`);
      toast(`${tool.name} 已恢复原线路 A 并回读一致`);
      emit();
    },

    // 2. CLI Verify & 3-State Privacy Probe (Allow / Redact / Block with 0 upstream calls)
    runCliVerify(toolId, privacyCase) {
      const tool = state.tools[toolId];
      const route = tool.routes.find((r) => r.id === tool.activeRouteId);
      if (!route) return;
      const reqId = nextReqId();

      if (route.mode === 'direct') {
        state.upstreamCallCount += 1;
        tool.lastVerify = {
          reqId,
          mode: 'direct',
          routeName: route.name,
          disposition: 'direct',
          reply: `直达上游 ${route.baseUrl} 返回 OK（未经过 TraceMason 隐私网关，上游调用 +1）`,
          upstreamDelta: 1,
        };
        logDiag(`[VERIFY] tool=${toolId} mode=direct req_id=${reqId} upstream_calls=+1`);
        toast(`${tool.name} 直连验证完成（直达上游，不经过网关）`);
        emit();
        return;
      }

      // Managed route -> goes through Server Gateway!
      const dev = state.clients.find((c) => c.id === state.miniClientId);
      if (!dev || dev.status === 'revoked') {
        tool.lastVerify = { reqId, mode: 'managed', routeName: route.name, disposition: 'blocked', reply: '403 设备已撤销，网关拒绝转发（上游调用 = 0）', upstreamDelta: 0 };
        toast('设备已撤销，请求被网关拒绝');
        emit();
        return;
      }
      if (!dev.authorizedAccounts.includes(route.accountId)) {
        tool.lastVerify = { reqId, mode: 'managed', routeName: route.name, disposition: 'blocked', reply: '403 越权访问未授权账号，网关拒绝转发（上游调用 = 0）', upstreamDelta: 0 };
        toast('该设备未被授权访问此账号，网关已拒绝');
        emit();
        return;
      }

      const mode = privacyCase || 'allow';
      let disposition = 'allowed', riskCategory = '无风险', reason = '原请求合规放行至上游', reply = `OK · 已通过托管线路转发，请求 ID ${reqId}`, delta = 1;
      if (mode === 'redact') {
        disposition = 'redacted';
        riskCategory = '个人身份 (虚构邮箱 demo@example.invalid)';
        reason = '已替换为 [ALIAS_EMAIL_1] 后转发上游，审计不留原文';
        reply = `OK · 虚构邮箱已脱敏后转发上游，请求 ID ${reqId}`;
        delta = 1;
      } else if (mode === 'block') {
        disposition = 'blocked';
        riskCategory = '认证秘密 (虚构密钥 sk-fake-9988)';
        reason = '命中秘密拦截策略，返回原因与请求 ID，上游调用次数为 0';
        reply = `403 已拦截：检测到虚构密钥（请求 ID ${reqId}，上游调用 = 0）`;
        delta = 0;
      }

      state.upstreamCallCount += delta;
      tool.lastVerify = { reqId, mode: 'managed', routeName: route.name, disposition, reply, upstreamDelta: delta };
      state.gatewayAudits.unshift({
        reqId,
        time: nowHMS(),
        deviceId: dev.id,
        tool: toolId,
        accountId: route.accountId,
        disposition,
        riskCategory,
        reason,
        upstreamCalls: delta,
        rawStored: false,
      });
      state.serverNoticeDot = true;
      logDiag(`[VERIFY] tool=${toolId} mode=managed req_id=${reqId} disposition=${disposition} upstream_delta=${delta}`);
      toast(`托管验证完成（请求 ID：${reqId}，上游调用 +${delta}）`);
      emit();
    },

    // 3. Server Provider Editor & Account Model Test (M1->M2, Gemini path vs body, 404, 401, empty, stale A on B)
    saveServerAccount(draft) {
      const existing = draft.id ? state.serverAccounts.find((a) => a.id === draft.id) : null;
      if (existing) {
        const credChanged = draft.newSecret && draft.newSecret.trim().length > 0;
        existing.name = draft.name || existing.name;
        existing.protocol = draft.protocol || existing.protocol;
        existing.baseUrl = draft.baseUrl || existing.baseUrl;
        existing.defaultModel = draft.defaultModel || existing.defaultModel;
        existing.secretPolicy = draft.secretPolicy || existing.secretPolicy;
        existing.identityPolicy = draft.identityPolicy || existing.identityPolicy;
        if (credChanged) {
          existing.apiKeyMasked = draft.newSecret.slice(0, 6) + '****' + draft.newSecret.slice(-4);
          if (existing.lastTest) existing.lastTest.valid = false; // 换凭据后旧测试失效
        }
        toast(credChanged ? '已更新凭据（旧测试结果已标为失效，请重新测试）' : `已保存上游账号「${existing.name}」`);
      } else {
        const id = 'acct-' + Math.random().toString(36).slice(2, 5);
        state.serverAccounts.push({
          id,
          name: draft.name || '新上游账号',
          protocol: draft.protocol || 'responses',
          baseUrl: draft.baseUrl || 'https://api.openai.com/v1',
          apiKeyMasked: 'sk-new-****1234',
          defaultModel: draft.defaultModel || 'gpt-5.2-codex',
          catalog: [draft.defaultModel || 'gpt-5.2-codex', 'gpt-5.1-mini'],
          enabled: true,
          secretPolicy: draft.secretPolicy || 'block',
          identityPolicy: draft.identityPolicy || 'redact',
          lastTest: null,
        });
        toast('已新增 Server 上游账号');
      }
      state.drawer = null;
      emit();
    },

    openAccountTestDrawer(accountId) {
      if (staleTimer) { clearTimeout(staleTimer); staleTimer = null; }
      const acct = state.serverAccounts.find((a) => a.id === accountId);
      if (!acct) return;
      const mode = state.scenarios.providerTestMode;
      let catalog = [...acct.catalog];
      let catalogNote = `已按账号 ${acct.name} 的凭据拉取上游目录（${catalog.length} 个模型）`;
      if (mode === 'empty-catalog') {
        catalog = [];
        catalogNote = '上游目录返回为空，可直接手输模型 ID 发送测试';
      } else if (mode === 'auth-401') {
        catalog = [];
        catalogNote = 'HTTP 401 鉴权失败：请检查账号凭据后重试，或手输模型 ID 验证错误回执';
      } else if (mode === 'stale-a-on-b') {
        catalogNote = '已切换至当前账号目录（已开启「迟到响应隔离」校验：1.2s 后旧账号 A 的迟到目录到达将被丢弃）';
        const openedId = accountId;
        staleTimer = setTimeout(() => {
          if (state.drawer && state.drawer.type === 'server-account-test' && state.drawer.accountId === openedId) {
            state.drawer.staleGuardLog = `已拦截并丢弃迟到的账号 A 目录响应（当前归属：${acct.name}，选项未被污染）`;
            emit();
          }
        }, 1200);
      }

      const defaultSelected = catalog[1] || catalog[0] || acct.defaultModel; // 便于直接演示选非默认 M2
      state.drawer = {
        type: 'server-account-test',
        accountId: acct.id,
        catalog,
        catalogNote,
        selectedModel: defaultSelected,
        manualModel: '',
        prompt: '请回复 OK 并确认本次模型名。',
        result: null,
        staleGuardLog: '',
      };
      emit();
    },

    runServerAccountTest(accountId, selectedModel, manualModel, prompt) {
      const acct = state.serverAccounts.find((a) => a.id === accountId);
      if (!acct) return;
      const model = (manualModel || '').trim() || selectedModel || acct.defaultModel;
      const reqId = nextReqId();
      const mode = state.scenarios.providerTestMode;

      // Exact protocol path/body encoding per review.html
      let reqPath = '/v1/responses';
      let reqPayload = `{ "model": "${model}", "input": "${prompt}" }`;
      if (acct.protocol === 'messages') {
        reqPath = '/v1/messages';
        reqPayload = `{ "model": "${model}", "messages": [{"role":"user","content":"${prompt}"}] }`;
      } else if (acct.protocol === 'gemini') {
        reqPath = `/v1beta/models/${model}:generateContent`;
        reqPayload = `{ "contents": [{"parts":[{"text":"${prompt}"}]}] }  // 模型已编码进路径`;
      }

      let result;
      if (mode === 'auth-401') {
        result = { ok: false, http: 401, ms: 128, reqId, accountName: acct.name, model, reqPath, reqPayload, text: 'Error 401 Unauthorized: Invalid API key provided.' };
      } else if (mode === 'm2-404') {
        result = { ok: false, http: 404, ms: 214, reqId, accountName: acct.name, model, reqPath, reqPayload, text: `Error 404 Not Found: 目录可见但生成接口不支持模型 "${model}"。` };
      } else {
        state.upstreamCallCount += 1;
        result = { ok: true, http: 200, ms: acct.protocol === 'gemini' ? 295 : 312, reqId, accountName: acct.name, model, reqPath, reqPayload, text: `OK — 上游账号「${acct.name}」已收到模型 ${model} 并返回有效文本。` };
      }

      acct.lastTest = { status: result.ok ? 'pass' : 'fail', model, http: result.http, ms: result.ms, reqId, valid: true };
      if (state.drawer && state.drawer.type === 'server-account-test') {
        state.drawer.selectedModel = selectedModel;
        state.drawer.manualModel = manualModel;
        state.drawer.prompt = prompt;
        state.drawer.result = result;
      }
      emit();
    },

    // 4. Client Management & Multi-Step 7-Day Key Rotation
    createClientDevice(name, devId, accountIds) {
      const code = 'ACT-' + Math.floor(1000 + Math.random() * 9000);
      state.clients.unshift({
        id: devId || 'dev-' + Math.random().toString(36).slice(2, 6),
        name: name || '新开发机',
        authorizedAccounts: accountIds.length ? accountIds : ['acct-a'],
        activationCode: code,
        codeUsed: false,
        status: 'pending',
        sessionExpiresAt: '未激活',
        keyExpiresAt: '未签发',
        currentGen: 0,
        pendingGen: null,
        rotationStage: 'idle',
        pendingTools: [],
        lastError: '',
      });
      state.drawer = null;
      toast(`已创建设备并签发一次性激活码 ${code}`);
      emit();
    },
    activateMiniDevice(codeInput) {
      const code = (codeInput || '').trim().toUpperCase();
      const dev = state.clients.find((c) => c.activationCode === code);
      if (!dev) { toast('激活码不存在'); return; }
      if (dev.codeUsed) { toast('该一次性激活码已被使用，拒绝重复激活'); return; }
      dev.codeUsed = true;
      dev.status = 'active';
      dev.currentGen = 1;
      dev.sessionExpiresAt = '2026-12-26 19:30';
      dev.keyExpiresAt = '2026-12-03 19:30';
      state.miniClientId = dev.id;
      toast(`设备「${dev.name}」激活成功，已下发第 1 代 7 天凭据`);
      emit();
    },
    revokeClientDevice(devId) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev) return;
      dev.status = 'revoked';
      toast(`已撤销设备「${dev.name}」，后续请求将被网关拒绝`);
      emit();
    },
    startRotation(devId) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev || dev.status !== 'active') return;
      dev.pendingGen = dev.currentGen + 1;
      dev.pendingTools = ['codex', 'claude'];
      dev.lastError = '';
      if (state.scenarios.rotationCliBusy) {
        dev.rotationStage = 'deferred_busy';
        toast(`已续领第 ${dev.pendingGen} 代，但检测到活动 CLI（Codex）忙碌，延后应用`);
      } else {
        dev.rotationStage = 'applied_pending_verify';
        toast(`已续领并应用第 ${dev.pendingGen} 代，等待真实 CLI 回复与审计确认`);
      }
      emit();
    },
    rotationApplyAfterIdle(devId) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev) return;
      dev.rotationStage = 'applied_pending_verify';
      toast(`CLI 已空闲，已写入第 ${dev.pendingGen} 代凭据，等待 CLI 验证与审计确认`);
      emit();
    },
    rotationVerifyAndRetire(devId) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev || !dev.pendingGen) return;
      const reqId = nextReqId();
      if (state.scenarios.rotationVerifyFail) {
        dev.rotationStage = 'verify_failed';
        dev.lastError = `CLI 验证返回非预期正文（${reqId}），已保留旧代第 ${dev.currentGen} 代不退役，刷新后仍可见待处理工具`;
        toast('新代验证失败：已保留旧代凭据不中断工作');
        emit();
        return;
      }
      const oldGen = dev.currentGen;
      dev.currentGen = dev.pendingGen;
      dev.pendingGen = null;
      dev.pendingTools = [];
      dev.rotationStage = 'idle';
      dev.lastError = '';
      dev.keyExpiresAt = '2026-12-09 19:30';
      state.gatewayAudits.unshift({
        reqId,
        time: nowHMS(),
        deviceId: dev.id,
        tool: 'codex',
        accountId: dev.authorizedAccounts[0] || 'acct-a',
        disposition: 'allowed',
        riskCategory: '密钥轮换验收',
        reason: `第 ${dev.currentGen} 代凭据 CLI 实测通过并确认转发，已退役第 ${oldGen} 代`,
        upstreamCalls: 1,
        rawStored: false,
      });
      toast(`审计确认通过（${reqId}），已正式退役第 ${oldGen} 代！`);
      emit();
    },

    // 5. Backup Service Pairing (with Return-to-Session flow!)
    gotoBackupPairingFromSession(sessionId) {
      state.returnToSessionAfterPairing = sessionId;
      state.clientNav = 'settings';
      state.clientSettingsSub = 'device';
      toast('请先完成备份服务配对，完成后将自动返回原会话');
      emit();
    },
    completeBackupPairing(tokenInput) {
      const tok = (tokenInput || '').trim();
      if (tok !== state.backupPairing.serverToken) {
        toast(`备份配对凭据不匹配（服务端当前凭据：${state.backupPairing.serverToken}）`);
        return;
      }
      state.backupPairing.miniPaired = true;
      state.backupPairing.lastSync = nowHMS();
      if (state.returnToSessionAfterPairing) {
        state.selectedSessionId = state.returnToSessionAfterPairing;
        state.returnToSessionAfterPairing = null;
        state.clientNav = 'sessions';
        toast('备份服务配对成功，已自动返回原会话条目');
      } else {
        toast('备份服务配对成功');
      }
      emit();
    },

    // 6. Sessions & Corrections
    backupSession(sessId) {
      if (state.serverOffline) { toast('Server 离线，无法上传备份'); return; }
      if (!state.backupPairing.miniPaired) { actions.gotoBackupPairingFromSession(sessId); return; }
      const s = state.sessions.find((x) => x.id === sessId);
      if (s) { s.cloud = true; toast(`已备份会话「${s.title}」(${s.id})`); emit(); }
    },
    restoreAndResumeSession(sessId) {
      const s = state.sessions.find((x) => x.id === sessId);
      if (!s) return;
      s.local = true;
      logDiag(`[SESSION] resume tool=${s.tool} dir=${s.dir} id=${s.id}`);
      toast(`已按原会话身份继续：${s.tool} · ${s.dir} · ${s.id}`);
      emit();
    },
    addSessionCorrection(sessId, msgId, text) {
      const s = state.sessions.find((x) => x.id === sessId);
      if (!s) return;
      s.corrections.push({
        id: 'cor-' + Date.now(),
        targetMsgId: msgId,
        text: text || '请先执行测试再汇报完成。',
        proposedSkillId: 'skill-verify-gate',
        applied: false,
      });
      state.drawer = null;
      toast('已添加纠正意见并绑定原消息');
      emit();
    },
    highlightMessage(msgId) {
      state.highlightMsgId = msgId;
      emit();
    },

    // 7. Skills: Enable/Discovery, Compare, Conflict, Apply Session Diff
    toggleSkillTool(skillId, toolId) {
      const sk = state.skills.find((x) => x.id === skillId);
      if (!sk) return;
      const idx = sk.enabledTools.indexOf(toolId);
      if (idx >= 0) {
        sk.enabledTools.splice(idx, 1);
        sk.discoveredBy[toolId] = '已停用（工具不再发现）';
      } else {
        sk.enabledTools.push(toolId);
        sk.discoveredBy[toolId] = `${state.tools[toolId].name} 已在 ${state.tools[toolId].configDir}/skills/${sk.name} 成功发现`;
      }
      emit();
    },
    markSkillCompared(skillId) {
      const sk = state.skills.find((x) => x.id === skillId);
      if (!sk) return;
      sk.comparedBaseHash = 'hash-v1';
      sk.localModifiedAfterCompare = state.scenarios.skillModifiedAfterCompare;
      emit();
    },
    syncSkillDirection(skillId, direction) {
      const sk = state.skills.find((x) => x.id === skillId);
      if (!sk) return;
      if (direction === 'pull' && (sk.localModifiedAfterCompare || state.scenarios.skillModifiedAfterCompare)) {
        sk.localModifiedAfterCompare = true;
        toast('已中止替换：比较后本机文件发生新改动，请重新比较后再决定！');
        emit();
        return;
      }
      if (direction === 'pull') {
        sk.localVer = sk.remoteVer;
        sk.localContent = sk.remoteContent;
        sk.nameConflict = false;
        sk.localModifiedAfterCompare = false;
        toast(`已从远端恢复「${sk.name}」至 ${sk.localVer}`);
      } else {
        sk.remoteVer = sk.localVer;
        sk.remoteContent = sk.localContent;
        sk.nameConflict = false;
        toast(`已将本机「${sk.name}」备份至远端`);
      }
      emit();
    },
    applySessionProposedSkillDiff(sessId, corId, skillId) {
      const sk = state.skills.find((x) => x.id === skillId);
      const s = state.sessions.find((x) => x.id === sessId);
      const cor = s?.corrections.find((c) => c.id === corId);
      if (sk && cor) {
        sk.localVer = 'v1.2-patched';
        sk.localContent += `\n- [来自会话 ${s.id}] ${cor.text}`;
        cor.applied = true;
        state.drawer = null;
        toast(`已将来自会话的差异应用至技能「${sk.name}」`);
        emit();
      }
    },
    toggleDebug() {
      state.debugEnabled = !state.debugEnabled;
      logDiag(`[DEBUG] local_readonly_debug=${state.debugEnabled ? 'enabled' : 'disabled_socket_removed'}`);
      toast(state.debugEnabled ? '已启用本机只读调试' : '已关闭并立即撤除诊断入口');
      emit();
    },
  };

  global.TM = {
    getState: () => state,
    actions,
    buildToolFilePreview,
    t,
    subscribe(fn) { listeners.add(fn); },
  };
})(window);
