/* TraceMason 0.0.1 — Deterministic State Engine (All 35 Audit Items Addressed) */
(function (global) {
  const STORAGE_KEY = 'tracemason_v001_clean_state_v2';
  function nowHMS() { return new Date().toTimeString().slice(0, 8); }
  function nowYMDHM() { return new Date().toISOString().replace('T', ' ').slice(0, 16); }

  // Strict Field-Level Whitelist Persistence (NEVER persist secrets, pairing tokens, unused activation codes, drawer, or test replies!)
  const PERSIST_KEYS = [
    'surface', 'dark', 'lang', 'serverOffline', 'clientNav', 'clientSettingsSub',
    'selectedTool', 'serverNav', 'serverSettingsSub', 'scenarios',
    'selectedSessionId', 'selectedSkillId', 'skillScanState',
    'metrics', 'reqSeq', 'deviceSeq', 'serverAccounts', 'tools', 'importCandidates',
    'miniClientId', 'miniServerUrl',
    'gatewayAudits', 'sessions', 'skills', 'debugEnabled', 'debugLogs',
  ];

  function snapshotLiveConfig(route) {
    if (!route) return null;
    return {
      routeId: route.id, name: route.name, mode: route.mode, authMode: route.authMode || 'api_key',
      accountId: route.accountId, baseUrl: route.baseUrl, model: route.model,
      token: route.token, hasCredential: route.hasCredential,
    };
  }

  function loadState() {
    const base = global.TM001Data();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        for (const k of PERSIST_KEYS) {
          if (saved[k] !== undefined) base[k] = saved[k];
        }
        // Field-level hydration for backupPairing (serverToken stays strictly in runtime memory!)
        if (saved.backupPairingMeta) {
          base.backupPairing.miniPaired = !!saved.backupPairingMeta.miniPaired;
          base.backupPairing.lastSync = saved.backupPairingMeta.lastSync || '';
        }
        // Field-level hydration for clients (activationCode is NEVER persisted to localStorage!)
        if (Array.isArray(saved.clientsMeta)) {
          const baseCodeById = new Map(base.clients.map((c) => [c.id, { code: c.activationCode, exp: c.codeExpiresAt }]));
          base.clients = saved.clientsMeta.map((cm) => {
            const orig = baseCodeById.get(cm.id);
            return {
              ...cm,
              activationCode: (!cm.codeUsed && !cm.codeInvalidated && orig) ? orig.code : '',
              codeExpiresAt: orig ? orig.exp : '',
            };
          });
        }
      }
    } catch (_) {}
    // Ensure initial diskFiles & liveConfig are populated from disk readback for matched tools
    Object.values(base.tools).forEach((tool) => {
      if (tool.configReadState === 'matched' && tool.activeRouteId) {
        const r = tool.routes.find((x) => x.id === tool.activeRouteId);
        if (r) {
          if (!tool.diskFiles) tool.diskFiles = buildToolFiles(tool, r);
          if (!tool.liveConfig) tool.liveConfig = snapshotLiveConfig(r);
        }
      }
    });
    return base;
  }

  // Authentic Per-Tool File Generation & Deep Merge (Supports Codex config.toml + auth.json / OPENAI_API_KEY!)
  function buildToolFiles(tool, route) {
    if (tool.id === 'codex') {
      const mode = route.authMode || 'auth_json_key';
      if (mode === 'official_oauth') {
        return [
          {
            path: `${tool.configDir}/config.toml`,
            content: `# Official OAuth 登录（已清理第三方 custom 路由表）\nmodel = "${route.model}"\n\n${tool.customPreserveToml}`,
          },
          {
            path: `${tool.configDir}/auth.json`,
            content: JSON.stringify({ ...(tool.customPreserveAuthJson || {}), auth_mode: 'official_oauth', tokens: { access_token: 'oauth-****-keychain' } }, null, 2),
          },
        ];
      }
      if (mode === 'auth_json_key') {
        // Real Codex config.toml + auth.json (OPENAI_API_KEY) structure!
        const authObj = {
          ...(tool.customPreserveAuthJson || {}),
          OPENAI_API_KEY: route.hasCredential ? route.token : '',
        };
        return [
          {
            path: `${tool.configDir}/config.toml`,
            content: `model_provider = "custom"\nmodel = "${route.model}"\n\n[model_providers.custom]\nname = "${route.name}"\nbase_url = "${route.baseUrl}"\nwire_api = "responses"\nrequires_openai_auth = true\n\n${tool.customPreserveToml}`,
          },
          {
            path: `${tool.configDir}/auth.json`,
            content: JSON.stringify(authObj, null, 2),
          },
        ];
      }
      // inline_bearer (Codex 0.149+ inline experimental_bearer_token in config.toml)
      return [
        {
          path: `${tool.configDir}/config.toml`,
          content: `model_provider = "custom"\nmodel = "${route.model}"\n\n[model_providers.custom]\nname = "${route.name}"\nbase_url = "${route.baseUrl}"\nwire_api = "responses"\nexperimental_bearer_token = "${route.hasCredential ? route.token : ''}"\n\n${tool.customPreserveToml}`,
        },
      ];
    }
    if (tool.id === 'claude') {
      const mergedEnv = {
        ...(tool.customPreserveJson.env || {}),
        ANTHROPIC_BASE_URL: route.baseUrl,
        ANTHROPIC_AUTH_TOKEN: route.hasCredential ? route.token : '',
        ANTHROPIC_MODEL: route.model,
      };
      const merged = { ...tool.customPreserveJson, model: route.model, env: mergedEnv };
      return [{ path: `${tool.configDir}/settings.json`, content: JSON.stringify(merged, null, 2) }];
    }
    const envLines = [
      `GOOGLE_GEMINI_BASE_URL=${route.baseUrl}`,
      `GEMINI_API_KEY=${route.hasCredential ? route.token : ''}`,
      `GEMINI_MODEL=${route.model}`,
      '',
      tool.customPreserveEnv,
    ].join('\n');
    const selectedType = route.authMode === 'official_oauth' ? 'oauth-personal' : 'gemini-api-key';
    const mergedJson = {
      ...tool.customPreserveJson,
      security: { ...(tool.customPreserveJson.security || {}), auth: { selectedType } },
      model: { ...(tool.customPreserveJson.model || {}), name: route.model },
    };
    return [
      { path: `${tool.configDir}/.env`, content: envLines },
      { path: `${tool.configDir}/settings.json`, content: JSON.stringify(mergedJson, null, 2) },
    ];
  }

  function hasPendingDraft(tool) {
    if (!tool || tool.configReadState !== 'matched' || !tool.activeRouteId || !tool.liveConfig) return false;
    const draftRoute = tool.routes.find((r) => r.id === tool.activeRouteId);
    if (!draftRoute) return false;
    const diskText = JSON.stringify((tool.diskFiles || []).map((f) => [f.path, f.content]));
    const draftText = JSON.stringify(buildToolFiles(tool, draftRoute).map((f) => [f.path, f.content]));
    return diskText !== draftText;
  }

  function buildUnifiedDiff(beforeFiles, afterFiles) {
    const beforeMap = new Map((beforeFiles || []).map((f) => [f.path, f.content]));
    const afterMap = new Map((afterFiles || []).map((f) => [f.path, f.content]));
    const allPaths = [...new Set([...beforeMap.keys(), ...afterMap.keys()])];
    return allPaths.map((p) => {
      const oldText = beforeMap.get(p);
      const newText = afterMap.get(p);
      const oldLines = oldText !== undefined ? oldText.split('\n') : [];
      const newLines = newText !== undefined ? newText.split('\n') : [];
      const out = [];
      const maxLen = Math.max(oldLines.length, newLines.length);
      for (let i = 0; i < maxLen; i++) {
        const o = oldLines[i], n = newLines[i];
        if (o === n) { if (o !== undefined) out.push({ type: 'same', text: '  ' + o }); }
        else {
          if (o !== undefined && o !== '') out.push({ type: 'del', text: '- ' + o });
          if (n !== undefined && n !== '') out.push({ type: 'add', text: '+ ' + n });
        }
      }
      return { path: p, removed: newText === undefined, lines: out, fullContent: newText ?? '' };
    });
  }

  let state = loadState();
  const listeners = new Set();
  const drawerPatchListeners = new Set();
  const toasts = [];
  let catalogSeqCounter = 0;
  let pendingTimers = [];

  function persist() {
    try {
      const safe = {};
      for (const k of PERSIST_KEYS) safe[k] = state[k];
      // Field-level sanitization: NEVER write serverToken or activationCode to localStorage!
      safe.backupPairingMeta = {
        miniPaired: !!state.backupPairing.miniPaired,
        lastSync: state.backupPairing.lastSync || '',
      };
      safe.clientsMeta = state.clients.map((c) => ({
        id: c.id,
        name: c.name,
        authorizedAccounts: [...c.authorizedAccounts],
        codeUsed: !!c.codeUsed,
        codeInvalidated: !!c.codeInvalidated,
        status: c.status,
        sessionExpiresAt: c.sessionExpiresAt,
        keyIssuedAt: c.keyIssuedAt,
        keyExpiresAt: c.keyExpiresAt,
        currentGen: c.currentGen,
        pendingGen: c.pendingGen,
        toolRotations: c.toolRotations || {},
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
    } catch (_) {}
  }

  function emit() {
    persist();
    listeners.forEach((fn) => fn(state));
  }

  function emitDrawerPatch() {
    drawerPatchListeners.forEach((fn) => fn(state));
  }

  // Safe Text-Node Toast Rendering (i29: ZERO HTML interpolation for user strings!)
  function toast(text) {
    const id = Math.random().toString(36).slice(2);
    toasts.push({ id, text: String(text) });
    renderToasts();
    setTimeout(() => {
      const i = toasts.findIndex((t) => t.id === id);
      if (i >= 0) toasts.splice(i, 1);
      renderToasts();
    }, 3400);
  }

  function renderToasts() {
    const wrap = document.getElementById('toast-wrap');
    if (!wrap) return;
    wrap.replaceChildren();
    for (const item of toasts) {
      const div = document.createElement('div');
      div.className = 'toast';
      div.textContent = item.text; // Strictly textContent!
      wrap.appendChild(div);
    }
  }

  function tr(key, zh, en) { return global.TMI18n.tr(state.lang, key, zh, en); }
  function nextReqId() { state.reqSeq += 1; return 'REQ-' + state.reqSeq; }
  function logDiag(msg) {
    state.debugLogs.unshift(`${nowHMS()} ${msg}`);
    if (state.debugLogs.length > 40) state.debugLogs.pop();
  }

  function getManagedToolIds() {
    return Object.values(state.tools)
      .filter((t) => {
        if (!t.cliInstalled || t.configReadState !== 'matched' || !t.activeRouteId) return false;
        const r = t.routes.find((x) => x.id === t.activeRouteId);
        return r && r.mode === 'managed';
      })
      .map((t) => t.id);
  }

  const actions = {
    reset() {
      pendingTimers.forEach(clearTimeout);
      pendingTimers = [];
      localStorage.removeItem(STORAGE_KEY);
      state = loadState();
      document.documentElement.classList.toggle('dark', !!state.dark);
      toast(tr('', '已重置全部 0.0.1 场景数据', 'All 0.0.1 scenario data reset'));
      emit();
    },
    toggleDark() {
      state.dark = !state.dark;
      document.documentElement.classList.toggle('dark', state.dark);
      emit();
    },
    setLang(lang) {
      state.lang = lang;
      toast(tr('', '显示语言已更新', 'Display language updated'));
      emit();
    },
    setSurface(s) {
      state.surface = s;
      if (s === 'client') state.clientNoticeDot = false;
      if (s === 'server') state.serverNoticeDot = false;
      emit();
    },
    toggleReviewBar() { state.reviewBarOpen = !state.reviewBarOpen; emit(); },
    toggleOffline() {
      state.serverOffline = !state.serverOffline;
      toast(state.serverOffline ? tr('', '已断开 Server 连接（离线模式）', 'Disconnected from Server (Offline)') : tr('', '已恢复 Server 连接', 'Reconnected to Server'));
      emit();
    },
    setScenario(key, val) {
      state.scenarios[key] = val;
      if (key === 'skillLocalModAfterCompare' && val) {
        const sk = state.skills.find((x) => x.id === state.selectedSkillId);
        if (sk) {
          sk.localContent += '\n# 本地新改动';
          sk.localHash = global.TMHash(sk.localContent);
        }
      }
      if (key === 'skillRemoteModAfterCompare' && val) {
        const sk = state.skills.find((x) => x.id === state.selectedSkillId);
        if (sk) {
          sk.remoteContent += '\n# 远端新改动';
          sk.remoteHash = global.TMHash(sk.remoteContent);
        }
      }
      toast(tr('', `评审场景已更新：${key}`, `Scenario updated: ${key}`));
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
    closeDrawer() {
      pendingTimers.forEach(clearTimeout);
      pendingTimers = [];
      state.drawer = null;
      emit();
    },

    // --- 1. Tools: Honest States, Install, Import, CRUD, Write+Rollback (i1-i5) ---
    setToolStateScenario(toolId, preset) {
      const t = state.tools[toolId];
      if (preset === 'uninstalled') {
        t.cliInstalled = false; t.configReadState = 'empty'; t.activeRouteId = null; t.liveConfig = null; t.diskFiles = [];
      } else if (preset === 'empty') {
        t.cliInstalled = true; t.configReadState = 'empty'; t.activeRouteId = null; t.liveConfig = null; t.diskFiles = [];
      } else if (preset === 'external_modified') {
        t.cliInstalled = true; t.configReadState = 'external_modified'; t.activeRouteId = null; t.liveConfig = null;
        t.diskFiles = [{ path: `${t.configDir}/external.conf`, content: '# 外部工具直接改写了当前配置文件，未匹配任何已保存线路' }];
      } else {
        t.cliInstalled = true; t.configReadState = 'matched';
        if (!t.activeRouteId && t.routes.length) t.activeRouteId = t.routes[0].id;
        const r = t.routes.find((x) => x.id === t.activeRouteId);
        t.diskFiles = r ? buildToolFiles(t, r) : [];
        t.liveConfig = r ? snapshotLiveConfig(r) : null;
      }
      emit();
    },
    installAndRedetect(toolId) {
      const t = state.tools[toolId];
      if (state.scenarios.installFail) {
        t.lastInstallError = tr('', `安装命令退出码 1（检测目录 ${t.binaryPath} 未发现可执行文件），请检查网络或 PATH 后重试`, `Install exited with code 1 (binary not found at ${t.binaryPath}). Retry after checking PATH.`);
        toast(tr('', `${t.name} 安装失败，可查看原因并重试`, `${t.name} install failed`));
        emit();
        return;
      }
      t.cliInstalled = true;
      t.lastInstallError = '';
      logDiag(`[INFO] tool=${toolId} op=install_redetect binary=${t.binaryPath}`);
      toast(tr('', `已检测到 ${t.name} (${t.binaryPath})`, `Detected ${t.name} at ${t.binaryPath}`));
      emit();
    },
    importCandidate(impId) {
      const c = state.importCandidates.find((x) => x.id === impId);
      if (!c || c.imported) return;
      const t = state.tools[c.tool];
      const finalName = c.duplicate ? `${c.name} (${c.source})` : c.name;
      t.routes.push({
        id: 'rt-imp-' + c.id,
        name: finalName,
        mode: 'direct',
        authMode: c.authMode || (t.id === 'codex' ? 'auth_json_key' : 'api_key'),
        baseUrl: c.baseUrl,
        model: c.model,
        token: c.hasCredential ? 'sk-imported-****09' : '',
        hasCredential: c.hasCredential,
      });
      c.imported = true;
      logDiag(`[INFO] tool=${t.id} op=import_readonly source=${c.source} missing_cred=${!c.hasCredential}`);
      toast(c.hasCredential ? tr('', `已只读导入「${finalName}」`, `Imported "${finalName}"`) : tr('', `已导入「${finalName}」（缺凭据，请点击编辑补填）`, `Imported "${finalName}" (missing credential — click Edit)`));
      emit();
    },
    saveLocalRoute(toolId, draft) {
      const t = state.tools[toolId];
      const name = (draft.name || '').trim();
      const baseUrl = (draft.baseUrl || '').trim();
      const model = (draft.model || '').trim();
      if (!name || !baseUrl || !model) {
        toast(tr('', '线路名称、地址与模型不能为空', 'Route name, endpoint and model are required'));
        return;
      }
      const tokenInput = (draft.token || '').trim();
      const existing = draft.id ? t.routes.find((r) => r.id === draft.id) : null;
      if (existing) {
        existing.name = name;
        existing.mode = draft.mode || existing.mode;
        existing.authMode = draft.authMode || existing.authMode || 'api_key';
        existing.accountId = draft.mode === 'managed' ? (draft.accountId || 'acct-a') : undefined;
        existing.baseUrl = baseUrl;
        existing.model = model;
        if (tokenInput) {
          existing.token = tokenInput.slice(0, 6) + '****' + tokenInput.slice(-3);
          existing.hasCredential = true;
        }
        toast(tr('', `已保存草稿「${name}」（需预览并应用才会写入磁盘）`, `Draft "${name}" saved (preview & apply to write to disk)`));
      } else {
        t.routes.push({
          id: 'rt-' + Math.random().toString(36).slice(2, 7),
          name,
          mode: draft.mode || 'direct',
          authMode: draft.authMode || 'api_key',
          accountId: draft.mode === 'managed' ? (draft.accountId || 'acct-a') : undefined,
          baseUrl,
          model,
          token: tokenInput ? tokenInput.slice(0, 6) + '****' + tokenInput.slice(-3) : '',
          hasCredential: draft.authMode === 'official_oauth' ? true : tokenInput.length > 0,
        });
        toast(tr('', `已新增线路草稿「${name}」`, `Route draft "${name}" created`));
      }
      state.drawer = null;
      emit();
    },
    discardRouteDraft(toolId) {
      const t = state.tools[toolId];
      if (!t || !t.liveConfig || !t.activeRouteId) return;
      const r = t.routes.find((x) => x.id === t.activeRouteId);
      if (!r) return;
      r.name = t.liveConfig.name;
      r.mode = t.liveConfig.mode;
      r.authMode = t.liveConfig.authMode;
      r.accountId = t.liveConfig.accountId;
      r.baseUrl = t.liveConfig.baseUrl;
      r.model = t.liveConfig.model;
      r.token = t.liveConfig.token;
      r.hasCredential = t.liveConfig.hasCredential;
      toast(tr('', `已放弃 ${t.name} 未应用的草稿改动`, `Discarded unapplied draft changes for ${t.name}`));
      emit();
    },
    applyRouteSwitch(toolId, routeId) {
      const t = state.tools[toolId];
      const route = t.routes.find((r) => r.id === routeId);
      if (!route) return;
      if (!route.hasCredential && route.authMode !== 'official_oauth') {
        toast(tr('', '该线路缺少凭据，请先点击「编辑」补填凭据', 'Missing credential — click Edit to fill it in first'));
        return;
      }
      const prevSnapshot = {
        id: 'rp-' + Date.now(),
        time: nowYMDHM(),
        routeId: t.activeRouteId,
        liveConfig: t.liveConfig ? JSON.parse(JSON.stringify(t.liveConfig)) : null,
        configReadState: t.configReadState,
        files: JSON.parse(JSON.stringify(t.diskFiles || [])),
        label: t.liveConfig ? `${t.liveConfig.name} (${t.liveConfig.model})` : '空配置快照',
      };
      const targetFiles = buildToolFiles(t, route);

      if (state.scenarios.secondFileWriteFail && targetFiles.length >= 2) {
        t.restorePoints.unshift(prevSnapshot);
        t.lastWrite = {
          ok: false,
          time: nowHMS(),
          error: tr('', `写入第 2 个文件 ${targetFiles[1].path} 失败（EACCES），已自动回滚第 1 个文件 ${targetFiles[0].path} 至原快照`, `Write failed on 2nd file ${targetFiles[1].path} (EACCES); rolled back ${targetFiles[0].path} to previous snapshot`),
        };
        state.drawer = null;
        logDiag(`[ERROR] tool=${toolId} op=write_failed file=${targetFiles[1].path} rollback=ok`);
        toast(tr('', '第 2 个文件写入失败，已自动回滚并保留原恢复点', '2nd file write failed — rolled back safely'));
        emit();
        return;
      }

      t.restorePoints.unshift(prevSnapshot);
      t.diskFiles = targetFiles;
      t.activeRouteId = route.id;
      t.liveConfig = snapshotLiveConfig(route);
      t.configReadState = 'matched';
      t.configRevision += 1;
      t.lastWrite = {
        ok: true,
        time: nowHMS(),
        files: targetFiles.map((f) => f.path),
        readbackHash: global.TMHash(targetFiles.map((f) => f.content).join('\n')),
      };
      state.drawer = null;
      logDiag(`[INFO] tool=${toolId} op=apply_switch rev=${t.configRevision} model=${route.model} readback=${t.lastWrite.readbackHash}`);
      toast(tr('', `${t.name} 已写入并完成磁盘回读校验 (${t.lastWrite.readbackHash})`, `${t.name} applied & verified readback (${t.lastWrite.readbackHash})`));
      emit();
    },
    restoreFromSnapshot(toolId, rpId) {
      const t = state.tools[toolId];
      const rp = rpId ? t.restorePoints.find((x) => x.id === rpId) : t.restorePoints[0];
      if (!rp) return;
      t.diskFiles = JSON.parse(JSON.stringify(rp.files));
      t.activeRouteId = rp.routeId;
      t.liveConfig = rp.liveConfig ? JSON.parse(JSON.stringify(rp.liveConfig)) : null;
      if (t.liveConfig && rp.routeId) {
        const r = t.routes.find((x) => x.id === rp.routeId);
        if (r) { Object.assign(r, t.liveConfig, { id: r.id }); }
      }
      t.configReadState = rp.configReadState;
      t.configRevision += 1;
      t.lastWrite = { ok: true, time: nowHMS(), files: rp.files.map((f) => f.path), readbackHash: global.TMHash(rp.files.map((f) => f.content).join('\n')), restoredFrom: rp.time };
      logDiag(`[INFO] tool=${toolId} op=restore_snapshot from=${rp.time} rev=${t.configRevision}`);
      toast(tr('', `${t.name} 已恢复至快照（${rp.label}）并回读一致`, `${t.name} restored to snapshot (${rp.label})`));
      emit();
    },

    // --- 2. CLI Verify & Policy-Driven Privacy Evaluation (Uses liveConfig on disk, NEVER unapplied draft!) ---
    runCliVerify(toolId, payloadKind) {
      const t = state.tools[toolId];
      if (!t.cliInstalled) { toast(tr('', 'CLI 未安装，无法验证', 'CLI not installed')); return; }
      if (t.configReadState !== 'matched' || !t.liveConfig) { toast(tr('', '当前未匹配生效配置，请先应用线路', 'No active configuration — apply a route first')); return; }
      const route = { ...t.liveConfig, id: t.liveConfig.routeId };
      if (!route) return;

      if (state.scenarios.cliLaunchFail) {
        t.lastVerify = {
          ok: false, kind: 'cli_launch_failed', routeId: route.id, routeName: route.name, configRevision: t.configRevision,
          mode: route.mode, reqId: null, disposition: 'error', upstreamDelta: 0,
          message: tr('', `本机启动 ${t.binaryPath} 失败（进程退出码 127），请检查可执行文件权限或重新安装`, `Failed to launch ${t.binaryPath} (exit 127). Check binary permissions or reinstall.`),
        };
        emit();
        return;
      }

      const reqId = nextReqId();
      if (route.mode === 'direct') {
        state.metrics.clientDirectCalls += 1; // i13: NEVER added to Server Gateway metrics!
        if (state.scenarios.directUpstreamFail) {
          t.lastVerify = {
            ok: false, kind: 'upstream_error', routeId: route.id, routeName: route.name, configRevision: t.configRevision,
            mode: 'direct', reqId, disposition: 'error', upstreamDelta: 1,
            message: tr('', `直连上游 ${route.baseUrl} 返回 HTTP 502（不经过 TraceMason 网关），请检查直连地址与网络`, `Direct upstream ${route.baseUrl} returned HTTP 502 (bypassed gateway). Check endpoint & network.`),
          };
        } else {
          t.lastVerify = {
            ok: true, kind: 'ok', routeId: route.id, routeName: route.name, configRevision: t.configRevision,
            mode: 'direct', reqId, disposition: 'direct', upstreamDelta: 1,
            message: tr('', `本地直连上游 ${route.baseUrl} 返回 OK（未经过网关，不计入服务端调用）`, `Direct upstream ${route.baseUrl} returned OK (not counted in Server metrics)`),
          };
        }
        logDiag(`[VERIFY] tool=${toolId} mode=direct ok=${t.lastVerify.ok}`);
        emit();
        return;
      }

      // Managed Route — Strict Admission Chain (i18)
      const failManaged = (code, msgZh, msgEn) => {
        t.lastVerify = {
          ok: false, kind: 'admission_rejected', routeId: route.id, routeName: route.name, configRevision: t.configRevision,
          mode: 'managed', reqId, disposition: 'blocked', upstreamDelta: 0,
          message: `${code} · ${tr('', msgZh, msgEn)}`,
        };
        emit();
      };
      if (state.serverOffline) return failManaged('OFFLINE', '无法连接 Server（当前离线），请恢复网络后重试', 'Server offline — reconnect and retry');
      const dev = state.clients.find((c) => c.id === state.miniClientId);
      if (!dev || dev.status === 'pending') return failManaged('401', '设备尚未完成激活，请前往「设置 → 设备与服务器」绑定', 'Device not activated — bind in Settings');
      if (dev.status === 'revoked') return failManaged('403', '当前设备已被管理员撤销，网关已拒绝所有托管请求', 'Device revoked by admin — gateway rejected request');
      if (dev.currentGen <= 0) return failManaged('401', '当前无有效设备代次凭据，请重新激活', 'No valid device credential generation');
      if (!dev.authorizedAccounts.includes(route.accountId)) return failManaged('403', `设备未被授权访问账号 ${route.accountId}`, `Device not authorized for account ${route.accountId}`);
      const acct = state.serverAccounts.find((a) => a.id === route.accountId);
      if (!acct || !acct.enabled) return failManaged('503', '目标上游账号已在服务端停用，请联系管理员启用', 'Target upstream account is disabled on Server');
      if (!acct.hasCredential) return failManaged('503', '目标上游账号缺少凭据，无法转发', 'Target upstream account has no credential');

      // i11 & i12: Policy-Driven Privacy Evaluation (NEVER determined by button!) & ZERO raw values in audit/logs!
      state.metrics.gatewayAttempts += 1;
      const kind = payloadKind || 'normal';
      let disposition = 'allowed', rule = 'none', riskCategory = tr('', '无敏感命中', 'None'), actionSummary = tr('', '未命中敏感规则，原样转发上游', 'No risk rules triggered; forwarded as-is');
      let forwardedPreview = '请回复 OK 确认当前连接。';

      if (kind === 'email') {
        rule = 'identity.email';
        riskCategory = tr('', '个人身份', 'Personal Identity');
        if (acct.identityPolicy === 'block') {
          disposition = 'blocked';
          actionSummary = tr('', '命中个人身份规则，按账号策略拦截（未调用上游）', 'Matched identity rule; blocked per account policy (0 upstream calls)');
          forwardedPreview = '';
        } else if (acct.identityPolicy === 'redact') {
          disposition = 'redacted';
          actionSummary = tr('', '命中个人身份规则，已替换为安全别名后转发上游', 'Matched identity rule; aliased before forwarding');
          forwardedPreview = '测试联系人：[ALIAS_EMAIL_1]，请回复 OK。';
        }
      } else if (kind === 'secret') {
        rule = 'secret.api_key';
        riskCategory = tr('', '认证秘密', 'Auth Secret');
        if (acct.secretPolicy === 'block') {
          disposition = 'blocked';
          actionSummary = tr('', '命中认证秘密规则，按账号策略拦截（未调用上游）', 'Matched secret rule; blocked per account policy (0 upstream calls)');
          forwardedPreview = '';
        } else if (acct.secretPolicy === 'redact') {
          disposition = 'redacted';
          actionSummary = tr('', '命中认证秘密规则，已移除密钥片段后转发上游', 'Matched secret rule; redacted before forwarding');
          forwardedPreview = '测试密钥：[REDACTED_SECRET_1]，请回复 OK。';
        } else {
          disposition = 'allowed';
          actionSummary = tr('', '命中认证秘密规则，按账号放行策略转发', 'Matched secret rule; allowed per account policy');
          forwardedPreview = '(按账号 allow 策略放行)';
        }
      }

      const upstreamDelta = disposition === 'blocked' ? 0 : 1;
      if (disposition === 'blocked') {
        state.metrics.gatewayLocalBlocked += 1;
      } else {
        state.metrics.gatewayForwarded += 1;
        state.metrics.gatewayUpstreamResponses += 1;
      }

      const auditEntry = {
        reqId, time: nowHMS(), deviceId: dev.id, tool: toolId, accountId: acct.id,
        disposition, rule, riskCategory, actionSummary, upstreamCalls: upstreamDelta, rawStored: false,
      };
      state.gatewayAudits.unshift(auditEntry);
      state.serverNoticeDot = true;

      t.lastVerify = {
        ok: disposition !== 'blocked',
        kind: disposition === 'blocked' ? 'privacy_blocked' : 'ok',
        routeId: route.id, routeName: route.name, accountName: acct.name, configRevision: t.configRevision,
        mode: 'managed', reqId, disposition, rule, upstreamDelta, forwardedPreview,
        message: `${reqId} · ${actionSummary}`,
      };
      // Log uses the exact same sanitized rule/action, NEVER raw values!
      logDiag(`[AUDIT] req_id=${reqId} tool=${toolId} rule=${rule} disposition=${disposition} upstream_calls=${upstreamDelta}`);
      emit();
    },

    inspectAuditReq(reqId, fromToolId) {
      state.highlightReqId = reqId;
      state.auditQuery = reqId;
      state.returnToolAfterAudit = fromToolId || state.selectedTool;
      state.serverNav = 'gateway';
      state.surface = 'server';
      emit();
    },
    returnFromAuditToTool() {
      if (state.returnToolAfterAudit) state.selectedTool = state.returnToolAfterAudit;
      state.clientNav = 'tools';
      state.surface = 'client';
      emit();
    },

    // --- 3. Server Accounts & Real Concurrent Async Catalog Test (i6-i10) ---
    saveServerAccount(draft) {
      const name = (draft.name || '').trim();
      const baseUrl = (draft.baseUrl || '').trim();
      const defaultModel = (draft.defaultModel || '').trim();
      if (!name || !baseUrl || !defaultModel) {
        toast(tr('', '账号名称、地址与默认模型不能为空', 'Name, endpoint and default model are required'));
        return;
      }
      const newKey = (draft.newSecret || '').trim();
      const existing = draft.id ? state.serverAccounts.find((a) => a.id === draft.id) : null;
      if (existing) {
        const changed = existing.baseUrl !== baseUrl || existing.protocol !== draft.protocol || existing.defaultModel !== defaultModel || newKey.length > 0;
        existing.name = name;
        existing.protocol = draft.protocol;
        existing.baseUrl = baseUrl;
        existing.defaultModel = defaultModel;
        existing.secretPolicy = draft.secretPolicy;
        existing.identityPolicy = draft.identityPolicy;
        if (newKey) {
          existing.hasCredential = true;
          existing.apiKeyMasked = newKey.slice(0, 6) + '****' + newKey.slice(-4);
        }
        if (changed) existing.configRevision += 1; // i7: bumps revision on address/protocol/model/key change!
        toast(changed ? tr('', '配置已保存，原测试结果已标为历史记录', 'Saved; prior test marked as historical') : tr('', '账号信息已保存', 'Account saved'));
      } else {
        // i6: Empty key => hasCredential: false, catalog: [] (NEVER fabricate fake mask/catalog!)
        const hasCred = newKey.length > 0;
        state.serverAccounts.push({
          id: 'acct-' + Math.random().toString(36).slice(2, 6),
          name, protocol: draft.protocol || 'responses', baseUrl,
          hasCredential: hasCred,
          apiKeyMasked: hasCred ? newKey.slice(0, 6) + '****' + newKey.slice(-4) : '',
          defaultModel,
          catalogSource: 'none',
          catalog: [],
          enabled: draft.enabled !== false,
          configRevision: 1,
          secretPolicy: draft.secretPolicy || 'block',
          identityPolicy: draft.identityPolicy || 'redact',
          lastTest: null,
        });
        toast(hasCred ? tr('', '已新增上游账号', 'Account added') : tr('', '已新增账号（未配置凭据，目录为空）', 'Account added (no credential configured)'));
      }
      state.drawer = null;
      emit();
    },
    toggleServerAccount(accountId) {
      const a = state.serverAccounts.find((x) => x.id === accountId);
      if (!a) return;
      a.enabled = !a.enabled;
      const affected = state.clients.filter((c) => c.authorizedAccounts.includes(a.id)).map((c) => c.name);
      if (!a.enabled && affected.length) {
        toast(tr('', `已停用「${a.name}」，受影响设备：${affected.join('、')}`, `Disabled "${a.name}"; affected devices: ${affected.join(', ')}`));
      } else {
        toast(a.enabled ? tr('', `已启用「${a.name}」`, `Enabled "${a.name}"`) : tr('', `已停用「${a.name}」`, `Disabled "${a.name}"`));
      }
      emit();
    },

    // Real Async Catalog Fetch with Sequence Guard (i8, i9, i31)
    openAccountTestDrawer(accountId) {
      const acct = state.serverAccounts.find((a) => a.id === accountId);
      if (!acct) return;
      const preservePrompt = state.drawer && state.drawer.type === 'server-account-test' ? state.drawer.prompt : '请回复 OK 并确认本次模型。';
      state.drawer = {
        type: 'server-account-test',
        accountId: acct.id,
        catalogLoading: true,
        catalogError: '',
        catalog: [],
        staleLog: '',
        modelInput: acct.defaultModel, // i8: starts at defaultModel, single unified model state!
        prompt: preservePrompt,
        result: null,
        dirty: false,
      };
      emit();
      actions.fetchAccountCatalog(acct.id);
    },
    fetchAccountCatalog(accountId) {
      const acct = state.serverAccounts.find((a) => a.id === accountId);
      if (!acct || !state.drawer || state.drawer.type !== 'server-account-test') return;
      const reqSeq = ++catalogSeqCounter;
      state.drawer.activeCatalogSeq = reqSeq;
      state.drawer.catalogLoading = true;
      state.drawer.catalogError = '';
      emitDrawerPatch();

      const mode = state.scenarios.providerTestMode;
      // i9: Real race! In stale-a-on-b, acct-a takes 1800ms while acct-b takes 200ms!
      const delayMs = mode === 'stale-a-on-b' ? (acct.id === 'acct-a' ? 1800 : 220) : 180;
      const tid = setTimeout(() => {
        if (!state.drawer || state.drawer.type !== 'server-account-test') return;
        if (state.drawer.accountId !== acct.id || state.drawer.activeCatalogSeq !== reqSeq) {
          // Stale response arrived after switching account! Discard without polluting current account or user draft!
          state.drawer.staleLog = tr('', `已丢弃账号「${acct.name}」的迟到目录响应（序号 #${reqSeq}），当前目录与输入草稿未受影响`, `Discarded stale catalog from "${acct.name}" (seq #${reqSeq}); current view untouched`);
          emitDrawerPatch();
          return;
        }
        state.drawer.catalogLoading = false;
        if (!acct.hasCredential || mode === 'auth-401') {
          state.drawer.catalog = [];
          state.drawer.catalogError = tr('', 'HTTP 401 鉴权失败或凭据缺失，无法拉取目录（仍可手输模型 ID 测试）', 'HTTP 401 auth failed or missing credential (manual model ID still allowed)');
        } else if (mode === 'empty-catalog') {
          state.drawer.catalog = [];
          state.drawer.catalogError = tr('', '上游返回空目录，请直接手输模型 ID', 'Upstream returned empty catalog; enter model ID manually');
        } else {
          state.drawer.catalog = acct.catalog.length ? [...acct.catalog] : [acct.defaultModel];
        }
        emitDrawerPatch();
      }, delayMs);
      pendingTimers.push(tid);
    },
    runServerAccountTest(accountId, modelInput, prompt) {
      const acct = state.serverAccounts.find((a) => a.id === accountId);
      if (!acct || !state.drawer) return;
      const model = (modelInput || '').trim() || acct.defaultModel;
      const reqId = nextReqId();
      const mode = state.scenarios.providerTestMode;

      // i10: Structured JSON.stringify + encodeURIComponent for Gemini path!
      let reqPath, reqBodyObj;
      if (acct.protocol === 'messages') {
        reqPath = '/v1/messages';
        reqBodyObj = { model, max_tokens: 64, messages: [{ role: 'user', content: prompt }] };
      } else if (acct.protocol === 'gemini') {
        reqPath = `/v1beta/models/${encodeURIComponent(model)}:generateContent`;
        reqBodyObj = { contents: [{ parts: [{ text: prompt }] }] };
      } else {
        reqPath = '/v1/responses';
        reqBodyObj = { model, input: prompt };
      }
      const reqPayload = JSON.stringify(reqBodyObj, null, 2);

      let result;
      if (!acct.hasCredential || mode === 'auth-401') {
        state.metrics.gatewayUpstreamResponses += 1;
        result = { ok: false, http: 401, ms: 128, reqId, accountName: acct.name, model, reqPath, reqPayload, text: 'HTTP 401 Unauthorized' };
      } else if (mode === 'm2-404') {
        state.metrics.gatewayUpstreamResponses += 1;
        // i10: Report actual HTTP 404 & path without fabricating unproven causes!
        result = { ok: false, http: 404, ms: 214, reqId, accountName: acct.name, model, reqPath, reqPayload, text: `HTTP 404 Not Found (${reqPath}) · 上游未返回可用正文` };
      } else {
        state.metrics.gatewayUpstreamResponses += 1;
        result = { ok: true, http: 200, ms: acct.protocol === 'gemini' ? 295 : 312, reqId, accountName: acct.name, model, reqPath, reqPayload, text: `OK — ${acct.name} (${model}) 返回文本响应。` };
      }

      // Persist ONLY minimal metadata in lastTest (ZERO reply text persisted per i30!)
      acct.lastTest = {
        status: result.ok ? 'pass' : 'fail', model, baseUrl: acct.baseUrl, protocol: acct.protocol,
        http: result.http, ms: result.ms, reqId, configRevision: acct.configRevision,
      };
      state.drawer.modelInput = model;
      state.drawer.prompt = prompt;
      state.drawer.result = result;
      emitDrawerPatch();
      persist();
    },

    // --- 4. Client Devices, Authorization & Per-Tool 7-Day Rotation (i15-i20) ---
    createClientDevice(name, accountIds) {
      const cleanName = (name || '').trim();
      if (!cleanName) { toast(tr('', '设备名称不能为空', 'Device name is required')); return; }
      state.deviceSeq += 1;
      const devId = 'dev-' + String(state.deviceSeq).padStart(4, '0'); // i16: Server assigns guaranteed unique ID!
      const code = 'ACT-' + Math.floor(1000 + Math.random() * 9000);
      state.clients.unshift({
        id: devId, name: cleanName,
        authorizedAccounts: [...accountIds], // i16: 0 selected stays [] (NEVER silently defaults to acct-a!)
        activationCode: code,
        codeExpiresAt: global.TMIsoOffset(0.04),
        codeUsed: false,
        codeInvalidated: false,
        status: 'pending',
        sessionExpiresAt: '',
        keyIssuedAt: '',
        keyExpiresAt: '',
        currentGen: 0,
        pendingGen: null,
        toolRotations: {},
      });
      state.drawer = null;
      toast(tr('', `已创建设备 ${devId}，激活码 ${code}（授权 ${accountIds.length} 个账号）`, `Created ${devId}, code ${code} (${accountIds.length} accounts)`));
      emit();
    },
    updateClientAccounts(devId, accountIds) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev) return;
      dev.authorizedAccounts = [...accountIds];
      state.drawer = null;
      toast(tr('', `已更新设备「${dev.name}」授权账号（共 ${accountIds.length} 个）`, `Updated authorized accounts for "${dev.name}"`));
      emit();
    },
    reissueActivationCode(devId) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev || dev.status === 'revoked') return;
      dev.activationCode = 'ACT-' + Math.floor(1000 + Math.random() * 9000);
      dev.codeExpiresAt = global.TMIsoOffset(0.04);
      dev.codeUsed = false;
      dev.codeInvalidated = false;
      toast(tr('', `已重发激活码 ${dev.activationCode}（旧激活码已失效）`, `Reissued code ${dev.activationCode} (previous invalidated)`));
      emit();
    },
    revokeClientDevice(devId) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev) return;
      dev.status = 'revoked';
      dev.codeInvalidated = true; // i17: Revoking pending device immediately invalidates unused code!
      toast(tr('', `已撤销设备「${dev.name}」并作废其激活码`, `Revoked "${dev.name}" and invalidated activation code`));
      emit();
    },
    updateMiniServerUrl(url) {
      const clean = (url || '').trim();
      if (!/^https?:\/\//.test(clean)) { toast(tr('', '请输入以 http:// 或 https:// 开头的服务地址', 'Enter a URL starting with http:// or https://')); return; }
      state.miniServerUrl = clean;
      toast(tr('', `已更新服务地址为 ${clean}`, `Server address updated to ${clean}`));
      emit();
    },
    unbindMiniDevice() {
      state.miniClientId = null;
      toast(tr('', '已解除本机绑定，可输入新激活码重新连接', 'Device unbound'));
      emit();
    },
    activateMiniDevice(codeInput) {
      if (state.serverOffline) { toast(tr('', '当前离线，无法连接 Server 激活', 'Offline — cannot activate')); return; }
      const code = (codeInput || '').trim().toUpperCase();
      const dev = state.clients.find((c) => c.activationCode === code);
      // i15 & i17: Never leak valid codes; strictly check revoked, invalidated, expired, used!
      if (!dev) { toast(tr('', '激活码无效，请向管理员核对最新一次性激活码', 'Invalid activation code — verify with Server admin')); return; }
      if (dev.status === 'revoked' || dev.codeInvalidated) { toast(tr('', '该激活码已随设备撤销或重发而失效', 'Activation code invalidated (revoked or reissued)')); return; }
      if (dev.codeUsed) { toast(tr('', '该激活码已核销，拒绝重复激活', 'Activation code already used')); return; }
      if (state.scenarios.codeExpired) { toast(tr('', '该激活码已超过 1 小时有效期，请管理员重发', 'Activation code expired (>1h); ask admin to reissue')); return; }

      dev.codeUsed = true;
      dev.status = 'active';
      dev.currentGen = 1;
      dev.sessionExpiresAt = global.TMIsoOffset(30);
      dev.keyIssuedAt = nowYMDHM();
      dev.keyExpiresAt = global.TMIsoOffset(7);
      state.miniClientId = dev.id;
      toast(tr('', `设备「${dev.name}」激活成功，已签发第 1 代 7 天凭据`, `Device "${dev.name}" activated (Gen-1 issued)`));
      emit();
    },

    // i19: Per-Tool 7-Day Rotation State Machine!
    startRotation(devId) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev || dev.status !== 'active') return;
      const managedTools = getManagedToolIds();
      dev.pendingGen = dev.currentGen + 1;
      dev.toolRotations = {};
      for (const tid of managedTools) {
        const isBusy = state.scenarios.rotationBusyTool === tid;
        dev.toolRotations[tid] = {
          stage: isBusy ? 'deferred_busy' : 'written',
          cliVerified: false,
          auditConfirmed: false,
          verifyReqId: null,
          lastError: isBusy ? tr('', '检测到活动 CLI 会话，暂缓写入新凭据', 'Active CLI session detected; write deferred') : '',
        };
      }
      toast(managedTools.length
        ? tr('', `已续领 Gen-${dev.pendingGen}，涉及受管工具：${managedTools.join('、')}`, `Renewed Gen-${dev.pendingGen} for tools: ${managedTools.join(', ')}`)
        : tr('', `已续领 Gen-${dev.pendingGen}（当前零个受管 CLI，确认策略待产品决策）`, `Renewed Gen-${dev.pendingGen} (0 managed CLIs — policy TBD)`));
      emit();
    },
    rotationApplyToolAfterIdle(devId, toolId) {
      const dev = state.clients.find((c) => c.id === devId);
      const trState = dev?.toolRotations?.[toolId];
      if (!trState) return;
      trState.stage = 'written';
      trState.lastError = '';
      toast(tr('', `${toolId} 已空闲，已写入 Gen-${dev.pendingGen} 凭据`, `${toolId} idle; Gen-${dev.pendingGen} written`));
      emit();
    },
    rotationVerifyToolCli(devId, toolId) {
      const dev = state.clients.find((c) => c.id === devId);
      const trState = dev?.toolRotations?.[toolId];
      if (!trState) return;
      const reqId = nextReqId();
      if (state.scenarios.rotationFailTool === toolId) {
        trState.stage = 'verify_failed';
        trState.cliVerified = false;
        trState.verifyReqId = reqId;
        trState.lastError = tr('', `CLI 回复校验失败 (${reqId})，已保留旧代 Gen-${dev.currentGen}，可单独重试 ${toolId}`, `CLI verification failed (${reqId}); keeping Gen-${dev.currentGen}. Retry ${toolId}.`);
        toast(tr('', `${toolId} 新代验证失败，旧代保持生效`, `${toolId} verification failed; old gen kept active`));
        emit();
        return;
      }
      trState.stage = 'cli_verified';
      trState.cliVerified = true;
      trState.verifyReqId = reqId;
      trState.lastError = '';
      state.gatewayAudits.unshift({
        reqId, time: nowHMS(), deviceId: dev.id, tool: toolId,
        accountId: state.tools[toolId].routes.find((r) => r.id === state.tools[toolId].activeRouteId)?.accountId || 'acct-a',
        disposition: 'allowed', rule: 'rotation.verify', riskCategory: tr('', '轮换验证', 'Rotation Verify'),
        actionSummary: `Gen-${dev.pendingGen} ${toolId} CLI 回复验证通过`, upstreamCalls: 1, rawStored: false,
      });
      toast(tr('', `${toolId} CLI 回复验证通过 (${reqId})，待服务端审计确认`, `${toolId} CLI reply verified (${reqId}); awaiting audit confirmation`));
      emit();
    },
    rotationConfirmToolAudit(devId, toolId) {
      const dev = state.clients.find((c) => c.id === devId);
      const trState = dev?.toolRotations?.[toolId];
      if (!trState || !trState.cliVerified) return;
      trState.stage = 'audit_confirmed';
      trState.auditConfirmed = true;
      toast(tr('', `${toolId} 审计已确认成功转发`, `${toolId} audit confirmed`));
      emit();
    },
    rotationRetireOldGen(devId) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev || !dev.pendingGen) return;
      const entries = Object.values(dev.toolRotations);
      if (entries.length === 0) {
        toast(tr('', '零受管 CLI 的轮换确认规则尚未定案，暂不自动退役旧代', '0-CLI rotation confirmation rule is TBD; old gen not retired'));
        return;
      }
      if (!entries.every((e) => e.cliVerified && e.auditConfirmed)) {
        toast(tr('', '仍有工具未完成 CLI 验证与审计确认，拒绝退役旧代', 'Some tools have not completed CLI verify & audit confirm'));
        return;
      }
      const oldGen = dev.currentGen;
      dev.currentGen = dev.pendingGen;
      dev.pendingGen = null;
      dev.toolRotations = {};
      dev.keyIssuedAt = nowYMDHM();
      dev.keyExpiresAt = global.TMIsoOffset(7);
      toast(tr('', `全部受管工具已验收，正式启用 Gen-${dev.currentGen} 并退役 Gen-${oldGen}`, `All managed tools verified; Gen-${dev.currentGen} active, Gen-${oldGen} retired`));
      emit();
    },

    // --- 5. Backup Pairing (i15: Never leak token; returns to original session/skill!) ---
    redirectBackupPairing(nav, id) {
      state.returnTargetAfterBackupPair = { nav, id };
      state.clientNav = 'settings';
      state.clientSettingsSub = 'device';
      toast(tr('', '请先输入管理员提供的备份配对凭据，配对后将自动返回原条目', 'Enter backup pairing credential from Server admin; will return automatically'));
      emit();
    },
    completeBackupPairing(tokenInput) {
      if (state.serverOffline) { toast(tr('', 'Server 离线，无法完成备份配对', 'Server offline — cannot pair')); return; }
      const tok = (tokenInput || '').trim();
      // i15: NEVER print correct server token in error message!
      if (!tok || tok !== state.backupPairing.serverToken) {
        toast(tr('', '备份配对凭据无效，请到 Server「设置 → 备份服务配对」重新复制', 'Invalid pairing token. Copy the current token from Server Settings → Backup Pairing.'));
        return;
      }
      state.backupPairing.miniPaired = true;
      state.backupPairing.lastSync = nowHMS();
      if (state.returnTargetAfterBackupPair) {
        const ret = state.returnTargetAfterBackupPair;
        state.returnTargetAfterBackupPair = null;
        state.clientNav = ret.nav;
        if (ret.nav === 'sessions') state.selectedSessionId = ret.id;
        if (ret.nav === 'skills') state.selectedSkillId = ret.id;
        toast(tr('', '备份配对成功，已自动返回原条目', 'Backup paired; returned to previous item'));
      } else {
        toast(tr('', '备份服务配对成功', 'Backup service paired'));
      }
      emit();
    },

    // --- 6. Sessions (i21-i24: Step-by-step restore, multi-version backup, targeted correction) ---
    fetchRemoteSession(sessId) {
      const s = state.sessions.find((x) => x.id === sessId);
      if (!s) return;
      if (state.serverOffline) {
        s.resumeStep = { stage: 'fetch_failed', error: tr('', 'Server 已断开，无法下载远端会话（仍保持仅远端）', 'Server offline; download failed (remains remote-only)') };
        emit(); return;
      }
      if (!state.backupPairing.miniPaired) { actions.redirectBackupPairing('sessions', sessId); return; }
      if (state.scenarios.sessionFetchFail) {
        s.resumeStep = { stage: 'fetch_failed', error: tr('', '远端拉取失败（网络超时），会话仍保持仅远端状态，可重试下载', 'Remote download timed out; remains remote-only. Retry download.') };
        emit(); return;
      }
      s.local = true;
      s.localRevision = Math.max(s.localRevision, s.remoteRevision);
      s.resumeStep = { stage: 'fetched', error: '' };
      toast(tr('', `已取回并落盘至 ${s.dir}，可启动 ${s.tool} 继续`, `Downloaded to ${s.dir}; ready to launch ${s.tool}`));
      emit();
    },
    launchSessionCli(sessId) {
      const s = state.sessions.find((x) => x.id === sessId);
      if (!s) return;
      if (!s.local) { actions.fetchRemoteSession(sessId); return; }
      const tool = state.tools[s.tool];
      if (!tool.cliInstalled || state.scenarios.cliLaunchFail) {
        s.resumeStep = { stage: 'cli_failed', error: tr('', `本机未检测到 ${tool.name} 可执行文件或启动失败（会话文件已保留在本机），请安装后单独重试启动`, `${tool.name} CLI missing or failed to launch (local session kept intact). Install CLI and retry launch.`) };
        emit(); return;
      }
      s.resumeStep = { stage: 'launched', error: '' };
      logDiag(`[SESSION] launch tool=${s.tool} dir=${s.dir} id=${s.id}`);
      toast(tr('', `已拉起 ${tool.name} 继续会话 ${s.id}（目录 ${s.dir}）`, `Launched ${tool.name} for ${s.id} in ${s.dir}`));
      emit();
    },
    appendSessionMessage(sessId) {
      const s = state.sessions.find((x) => x.id === sessId);
      if (!s || !s.local) return;
      const n = s.messages.length + 1;
      s.messages.push({ id: `m-new-${n}`, role: 'user', time: nowHMS().slice(0, 5), text: `补充第 ${n} 轮排查记录（待再次备份版本）。` });
      s.localRevision += 1; // i23: bumps localRevision > remoteRevision!
      toast(tr('', `已新增本机消息（本机修订 v${s.localRevision}，可再次备份）`, `Added message (local rev v${s.localRevision}; ready to back up)`));
      emit();
    },
    backupSession(sessId) {
      if (state.serverOffline) { toast(tr('', 'Server 离线，无法上传备份', 'Server offline — cannot back up')); return; }
      if (!state.backupPairing.miniPaired) { actions.redirectBackupPairing('sessions', sessId); return; }
      const s = state.sessions.find((x) => x.id === sessId);
      if (!s) return;
      s.cloud = true;
      s.remoteRevision = s.localRevision;
      s.backupVersions.push({ rev: s.remoteRevision, time: nowYMDHM(), msgCount: s.messages.length, messages: JSON.parse(JSON.stringify(s.messages)) });
      toast(tr('', `已备份会话修订 v${s.remoteRevision}`, `Backed up session rev v${s.remoteRevision}`));
      emit();
    },
    openRestoreSessionDrawer(sessId, rev) {
      const s = state.sessions.find((x) => x.id === sessId);
      const bv = s?.backupVersions.find((v) => v.rev === Number(rev));
      if (!bv) return;
      const unsavedMsgs = Math.max(0, s.messages.length - bv.msgCount);
      state.drawer = {
        type: 'confirm-restore-session',
        sessId: s.id,
        targetRev: bv.rev,
        targetTime: bv.time,
        targetMsgCount: bv.msgCount,
        currentLocalRev: s.localRevision,
        currentRemoteRev: s.remoteRevision,
        currentMsgCount: s.messages.length,
        hasUnsavedLocal: s.localRevision > s.remoteRevision,
        unsavedMsgs,
      };
      emit();
    },
    restoreSessionBackupVersion(sessId, rev, keepLocalCopy) {
      const s = state.sessions.find((x) => x.id === sessId);
      const bv = s?.backupVersions.find((v) => v.rev === Number(rev));
      if (!bv) return;
      if (keepLocalCopy) {
        const copyId = `${s.id}-local-${Date.now().toString().slice(-4)}`;
        state.sessions.unshift({
          ...JSON.parse(JSON.stringify(s)),
          id: copyId,
          title: `${s.title} (${tr('', '本地保留副本', 'Local Copy')})`,
          cloud: false,
          remoteRevision: 0,
          backupVersions: [],
          restoredFromRev: null,
        });
      }
      s.messages = JSON.parse(JSON.stringify(bv.messages));
      s.localRevision = bv.rev;
      s.restoredFromRev = bv.rev;
      state.drawer = null;
      toast(keepLocalCopy
        ? tr('', `已保留本地副本，并将原会话还原至备份版本 v${bv.rev}（${bv.msgCount} 条消息）`, `Kept local copy and restored session to backup v${bv.rev}`)
        : tr('', `已还原至备份版本 v${bv.rev}（${bv.msgCount} 条消息）`, `Restored backup v${bv.rev} (${bv.msgCount} messages)`));
      emit();
    },
    addSessionCorrection(sessId, msgId, text, targetSkillId) {
      const clean = (text || '').trim();
      if (!clean) { toast(tr('', '请输入具体的纠正意见，不能提交空白', 'Correction text cannot be empty')); return; } // i24
      const s = state.sessions.find((x) => x.id === sessId);
      if (!s) return;
      s.corrections.push({
        id: 'cor-' + Date.now(), targetMsgId: msgId, text: clean,
        targetSkillId: targetSkillId || null, // null = 仅保留记录
        applied: false, appliedRev: null,
      });
      state.drawer = null;
      toast(tr('', '已保存纠正意见并关联原消息', 'Correction saved & linked to message'));
      emit();
    },
    applySessionProposedSkillDiff(sessId, corId, expectedRev) {
      const s = state.sessions.find((x) => x.id === sessId);
      const cor = s?.corrections.find((c) => c.id === corId);
      if (!cor || !cor.targetSkillId) return;
      if (cor.applied) { toast(tr('', '该纠正已应用，拒绝重复写入', 'Already applied; duplicate write prevented')); return; }
      const sk = state.skills.find((x) => x.id === cor.targetSkillId);
      if (!sk) return;
      if (sk.localRev !== expectedRev) { toast(tr('', '目标技能修订已变化，请重新预览差异', 'Target skill revision changed; re-open diff')); return; }
      sk.localRev += 1;
      sk.localVer = `v1.${sk.localRev}`;
      sk.localContent += `\n- [来自会话 ${s.id}] ${cor.text}`;
      sk.localHash = global.TMHash(sk.localContent);
      cor.applied = true;
      cor.appliedRev = sk.localRev;
      state.drawer = null;
      toast(tr('', `已应用差异至技能「${sk.name}」(${sk.localVer})`, `Applied diff to "${sk.name}" (${sk.localVer})`));
      emit();
    },

    // --- 7. Skills (i25-i28: Offline/Pairing Guard, Dual-Side Hash Concurrency, Tool Write vs Scan) ---
    toggleSkillTool(skillId, toolId) {
      const sk = state.skills.find((x) => x.id === skillId);
      const ts = sk?.toolsState?.[toolId];
      if (!ts) return;
      ts.enabled = !ts.enabled;
      if (!ts.enabled) {
        ts.writeStatus = 'removed';
        ts.scanStatus = 'not_enabled';
      } else {
        actions.rescanSkillTool(skillId, toolId, true);
        return;
      }
      emit();
    },
    rescanSkillTool(skillId, toolId, fromToggle) {
      const sk = state.skills.find((x) => x.id === skillId);
      const ts = sk?.toolsState?.[toolId];
      const tool = state.tools[toolId];
      if (!ts || !tool) return;
      if (state.scenarios.skillDirUnwritable) {
        ts.writeStatus = 'unwritable';
        ts.scanStatus = 'not_found';
        if (!fromToggle) toast(tr('', `${tool.name} 技能目录不可写，无法完成同步`, `${tool.name} skill dir unwritable`));
      } else {
        ts.writeStatus = 'ok';
        ts.scanStatus = tool.cliInstalled ? 'discovered' : 'cli_missing';
      }
      emit();
    },
    compareSkillVersions(skillId) {
      const sk = state.skills.find((x) => x.id === skillId);
      if (!sk) return;
      sk.comparedHashes = { localHash: sk.localHash, remoteHash: sk.remoteHash };
      toast(tr('', `已记录双方版本摘要（本地 ${sk.localHash} / 远端 ${sk.remoteHash}）`, `Compared digests (local ${sk.localHash} / remote ${sk.remoteHash})`));
      emit();
    },
    syncSkillDirection(skillId, direction, confirmed, expectedHashes) {
      const sk = state.skills.find((x) => x.id === skillId);
      if (!sk) return;
      // Strictly enforce online + backup paired for BOTH push & pull!
      if (state.serverOffline) { toast(tr('', 'Server 已断开，两侧内容均未修改', 'Server offline; neither side modified')); return; }
      if (!state.backupPairing.miniPaired) { actions.redirectBackupPairing('skills', skillId); return; }
      // Require compare before overwriting!
      if (!sk.comparedHashes) { toast(tr('', '请先点击「比较版本」核对差异后再同步', 'Compare local vs remote versions first')); return; }
      // Check BOTH source AND destination digests against compared snapshot (and drawer-bound expectedHashes on confirm)!
      const baseline = expectedHashes || sk.comparedHashes;
      const localChanged = sk.localHash !== baseline.localHash || sk.localHash !== sk.comparedHashes.localHash;
      const remoteChanged = sk.remoteHash !== baseline.remoteHash || sk.remoteHash !== sk.comparedHashes.remoteHash;
      if (localChanged || remoteChanged) {
        const who = localChanged && remoteChanged
          ? tr('', '本地与远端两侧', 'both local and remote')
          : localChanged ? tr('', '本地文件', 'local content') : tr('', '远端版本', 'remote content');
        state.drawer = null;
        toast(tr('', `已中止同步：比较后${who}发生新改动，请重新比较确认差异后再决定！`, `Sync blocked: ${who} changed after compare. Re-compare first!`));
        emit(); return;
      }
      if (!confirmed) {
        state.drawer = {
          type: 'confirm-skill-sync',
          skillId,
          direction,
          expectedLocalHash: sk.comparedHashes.localHash,
          expectedRemoteHash: sk.comparedHashes.remoteHash,
        };
        emit(); return;
      }
      if (direction === 'pull') {
        sk.localVer = sk.remoteVer;
        sk.localContent = sk.remoteContent;
        sk.localHash = global.TMHash(sk.localContent);
        sk.localRev += 1;
        sk.nameConflict = false;
        sk.comparedHashes = { localHash: sk.localHash, remoteHash: sk.remoteHash };
        toast(tr('', `已从远端恢复「${sk.name}」至 ${sk.localVer}`, `Restored "${sk.name}" from remote (${sk.localVer})`));
      } else {
        sk.remoteVer = sk.localVer;
        sk.remoteContent = sk.localContent;
        sk.remoteHash = global.TMHash(sk.remoteContent);
        sk.nameConflict = false;
        sk.comparedHashes = { localHash: sk.localHash, remoteHash: sk.remoteHash };
        toast(tr('', `已将本机「${sk.name}」备份至远端`, `Backed up "${sk.name}" to remote`));
      }
      state.drawer = null;
      emit();
    },
    resolveSkillConflictSaveAs(skillId) {
      const sk = state.skills.find((x) => x.id === skillId);
      if (!sk) return;
      const newId = 'skill-copy-' + Date.now();
      state.skills.push({
        id: newId, name: `${sk.name}-remote-copy`, dir: `${sk.dir}-remote-copy`, source: 'local',
        localVer: sk.remoteVer, remoteVer: sk.remoteVer, localRev: 1,
        localContent: sk.remoteContent, remoteContent: sk.remoteContent,
        localHash: sk.remoteHash, remoteHash: sk.remoteHash, comparedHashes: null, nameConflict: false,
        toolsState: {
          codex: { enabled: false, writeStatus: 'none', scanStatus: 'not_enabled', path: `~/.codex/skills/${sk.name}-remote-copy` },
          claude: { enabled: false, writeStatus: 'none', scanStatus: 'not_enabled', path: `~/.claude/skills/${sk.name}-remote-copy` },
          gemini: { enabled: false, writeStatus: 'none', scanStatus: 'not_enabled', path: `~/.gemini/skills/${sk.name}-remote-copy` },
        },
      });
      sk.nameConflict = false;
      state.selectedSkillId = newId;
      toast(tr('', `已将远端版本另存为「${sk.name}-remote-copy」，原本地文件完整保留`, `Saved remote copy as "${sk.name}-remote-copy"`));
      emit();
    },
    setSkillScanState(scanState) {
      state.skillScanState = scanState;
      if (scanState === 'empty') { state.selectedSkillId = null; }
      else if (!state.selectedSkillId && state.skills.length) state.selectedSkillId = state.skills[0].id;
      emit();
    },
    seedManySkills() {
      if (state.skills.length >= 100) { toast(tr('', '已包含 100+ 条技能', 'Already seeded 100+ skills')); return; }
      for (let i = 1; i <= 100; i++) {
        const txt = `# bulk-skill-${i}\n用于规模检索测试的技能示例 #${i}`;
        const h = global.TMHash(txt);
        state.skills.push({
          id: `skill-bulk-${i}`, name: `team-rule-${String(i).padStart(3, '0')}`,
          dir: `~/.tracemason/skills/team-rule-${String(i).padStart(3, '0')}`,
          source: i % 2 === 0 ? 'both' : 'local', localVer: 'v1.0', remoteVer: 'v1.0', localRev: 1,
          localContent: txt, remoteContent: txt, localHash: h, remoteHash: h, comparedHashes: null, nameConflict: false,
          toolsState: {
            codex: { enabled: i % 3 === 0, writeStatus: i % 3 === 0 ? 'ok' : 'none', scanStatus: i % 3 === 0 ? 'discovered' : 'not_enabled', path: `~/.codex/skills/team-rule-${i}` },
            claude: { enabled: false, writeStatus: 'none', scanStatus: 'not_enabled', path: `~/.claude/skills/team-rule-${i}` },
            gemini: { enabled: false, writeStatus: 'none', scanStatus: 'not_enabled', path: `~/.gemini/skills/team-rule-${i}` },
          },
        });
      }
      toast(tr('', '已注入 100 条技能样本供规模检索验证', 'Seeded 100 skills for scale testing'));
      emit();
    },
    toggleDebug() {
      state.debugEnabled = !state.debugEnabled;
      logDiag(`[DEBUG] readonly_debug=${state.debugEnabled ? 'enabled' : 'disabled'}`);
      emit();
    },
  };

  global.TM = {
    getState: () => state,
    actions,
    buildToolFiles,
    buildUnifiedDiff,
    hasPendingDraft,
    getManagedToolIds,
    tr,
    toast,
    subscribe(fn) { listeners.add(fn); },
    subscribeDrawerPatch(fn) { drawerPatchListeners.add(fn); },
  };
})(window);
