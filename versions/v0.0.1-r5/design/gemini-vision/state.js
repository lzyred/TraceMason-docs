/* TraceMason 0.0.1 — Deterministic State Engine (Aligned to Service clients.py & backup/routes.py) */
(function (global) {
  const STORAGE_KEY = 'tracemason_v001_clean_state_v4';
  const HOUR_MS = 3600 * 1000;
  const DAY_MS = 86400 * 1000;

  // Strict Field-Level Whitelist Persistence (NEVER persist raw secrets, pairing tokens, plaintext activation codes, drawer, or test replies!)
  const PERSIST_KEYS = [
    'surface', 'dark', 'lang', 'serverOffline', 'simBaseMs', 'simOffsetMs',
    'clientNav', 'clientSettingsSub', 'selectedTool', 'serverNav', 'serverSettingsSub',
    'clientFilterStatus', 'workspaces', 'bridgeConfig', 'e2ee', 'serverAuth', 'autoBackup',
    'scenarios', 'selectedSessionId', 'selectedSkillId', 'skillScanState',
    'metrics', 'reqSeq', 'deviceSeq', 'serverAccounts', 'tools', 'importCandidates',
    'miniClientId', 'miniServerUrl',
    'gatewayAudits', 'sessions', 'skills', 'debugEnabled', 'debugLogs',
  ];

  function getSimNowMs(st) {
    const s = st || state;
    return (s.simBaseMs || Date.now()) + (s.simOffsetMs || 0);
  }
  function simHMS(st) {
    return new Date(getSimNowMs(st)).toISOString().slice(11, 19);
  }
  function simYMDHM(st) {
    return global.TMFormatShortTime(getSimNowMs(st));
  }

  function snapshotLiveConfig(route, keyMeta) {
    if (!route) return null;
    const isManaged = route.mode === 'managed';
    return {
      routeId: route.id,
      name: route.name,
      mode: route.mode,
      authMode: route.authMode || 'api_key',
      accountId: isManaged ? route.accountId : undefined,
      baseUrl: route.baseUrl,
      model: route.model,
      token: isManaged && keyMeta ? keyMeta.tokenMasked : route.token,
      hasCredential: isManaged && keyMeta ? true : route.hasCredential,
      deviceId: isManaged ? (keyMeta ? keyMeta.deviceId : (route.deviceId || null)) : null,
      gatewayKeyGen: isManaged ? (keyMeta ? keyMeta.gen : (route.gatewayKeyGen || 0)) : 0,
      gatewayKeyHash: isManaged ? (keyMeta ? keyMeta.keyHash : (route.gatewayKeyHash || null)) : null,
    };
  }

  function findActiveGeneration(dev) {
    if (!dev || !Array.isArray(dev.generations)) return null;
    return dev.generations.find((g) => g.status === 'active') || null;
  }

  function findPendingGeneration(dev) {
    if (!dev || !Array.isArray(dev.generations)) return null;
    return dev.generations.find((g) => g.status === 'pending' && g.gen === dev.pendingGen) || null;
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
        // Field-level hydration for clients: restores Server digest, expiry & redemption status WITHOUT raw activationCode!
        if (Array.isArray(saved.clientsMeta)) {
          base.clients = saved.clientsMeta.map((cm) => ({
            id: cm.id,
            name: cm.name,
            revision: cm.revision || 1,
            authorizedAccounts: Array.isArray(cm.authorizedAccounts) ? [...cm.authorizedAccounts] : [],
            activationCode: '', // Plaintext code is NEVER persisted across reload!
            activationCodeHash: cm.activationCodeHash || null,
            usedCodeHashes: Array.isArray(cm.usedCodeHashes) ? [...cm.usedCodeHashes] : [],
            invalidatedCodeHashes: Array.isArray(cm.invalidatedCodeHashes) ? [...cm.invalidatedCodeHashes] : [],
            codeExpiresAtMs: cm.codeExpiresAtMs ?? null,
            codeUsed: !!cm.codeUsed,
            codeInvalidated: !!cm.codeInvalidated,
            status: cm.status || 'pending',
            pairedAtMs: cm.pairedAtMs ?? null,
            lastHeartbeatAtMs: cm.lastHeartbeatAtMs ?? null,
            syncEnabled: cm.syncEnabled !== false,
            syncStatus: cm.syncStatus || 'none',
            syncGen: cm.syncGen || 0,
            syncExpiresAtMs: cm.syncExpiresAtMs ?? null,
            syncTokenHash: cm.syncTokenHash || null,
            syncTokenMasked: cm.syncTokenMasked || '',
            syncIssuedAtMs: cm.syncIssuedAtMs ?? null,
            sessionExpiresAtMs: cm.sessionExpiresAtMs ?? null,
            currentGen: cm.currentGen || 0,
            pendingGen: cm.pendingGen ?? null,
            pendingOpId: cm.pendingOpId ?? null,
            rotationExpectedRevision: cm.rotationExpectedRevision ?? null,
            generations: Array.isArray(cm.generations) ? cm.generations.map((g) => ({ ...g, op: g.op ?? null })) : [],
            toolRotations: cm.toolRotations ? JSON.parse(JSON.stringify(cm.toolRotations)) : {},
          }));
        }
      }
    } catch (_) {}

    // Ensure initial diskFiles & liveConfig are populated from disk readback for matched tools
    Object.values(base.tools).forEach((tool) => {
      if (tool.configReadState === 'matched' && tool.activeRouteId) {
        const r = tool.routes.find((x) => x.id === tool.activeRouteId);
        if (r) {
          if (!tool.liveConfig) tool.liveConfig = snapshotLiveConfig(r);
          if (!tool.diskFiles) tool.diskFiles = buildToolFiles(tool, tool.liveConfig);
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
    const live = tool.liveConfig;
    // Compare semantic fields directly (ignoring live rotation token updates if draft is untouched)
    if (draftRoute.name !== live.name || draftRoute.mode !== live.mode || (draftRoute.authMode || 'api_key') !== (live.authMode || 'api_key')
      || draftRoute.baseUrl !== live.baseUrl || draftRoute.model !== live.model || draftRoute.accountId !== live.accountId) {
      return true;
    }
    if (draftRoute.mode === 'direct' && (draftRoute.token !== live.token || draftRoute.hasCredential !== live.hasCredential)) {
      return true;
    }
    return false;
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
      // Field-level sanitization: NEVER write serverToken or raw activationCode or raw gatewayKey to localStorage!
      safe.backupPairingMeta = {
        miniPaired: !!state.backupPairing.miniPaired,
        lastSync: state.backupPairing.lastSync || '',
      };
      safe.clientsMeta = state.clients.map((c) => ({
        id: c.id,
        name: c.name,
        revision: c.revision || 1,
        authorizedAccounts: [...c.authorizedAccounts],
        activationCodeHash: c.activationCodeHash || null,
        usedCodeHashes: [...(c.usedCodeHashes || [])].slice(-20),
        invalidatedCodeHashes: [...(c.invalidatedCodeHashes || [])].slice(-20),
        codeExpiresAtMs: c.codeExpiresAtMs ?? null,
        codeUsed: !!c.codeUsed,
        codeInvalidated: !!c.codeInvalidated,
        status: c.status,
        pairedAtMs: c.pairedAtMs ?? null,
        lastHeartbeatAtMs: c.lastHeartbeatAtMs ?? null,
        syncEnabled: c.syncEnabled !== false,
        syncStatus: c.syncStatus || 'none',
        syncGen: c.syncGen || 0,
        syncExpiresAtMs: c.syncExpiresAtMs ?? null,
        syncTokenHash: c.syncTokenHash || null,
        syncTokenMasked: c.syncTokenMasked || '',
        syncIssuedAtMs: c.syncIssuedAtMs ?? null,
        sessionExpiresAtMs: c.sessionExpiresAtMs ?? null,
        currentGen: c.currentGen || 0,
        pendingGen: c.pendingGen ?? null,
        pendingOpId: c.pendingOpId ?? null,
        rotationExpectedRevision: c.rotationExpectedRevision ?? null,
        generations: (c.generations || []).map((g) => ({
          gen: g.gen,
          keyHash: g.keyHash,
          tokenMasked: g.tokenMasked,
          issuedAtMs: g.issuedAtMs,
          expiresAtMs: g.expiresAtMs,
          status: g.status,
          op: g.op ?? null,
        })),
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

  function toast(text) {
    const id = Math.random().toString(36).slice(2);
    toasts.push({ id, text: String(text) });
    renderToasts();
    setTimeout(() => {
      const i = toasts.findIndex((t) => t.id === id);
      if (i >= 0) toasts.splice(i, 1);
      renderToasts();
    }, 3600);
  }

  function renderToasts() {
    const wrap = document.getElementById('toast-wrap');
    if (!wrap) return;
    wrap.replaceChildren();
    for (const item of toasts) {
      const div = document.createElement('div');
      div.className = 'toast';
      div.textContent = item.text;
      wrap.appendChild(div);
    }
  }

  function tr(key, zh, en) { return global.TMI18n.tr(state.lang, key, zh, en); }
  function nextReqId() { state.reqSeq += 1; return 'REQ-' + state.reqSeq; }
  function logDiag(msg) {
    state.debugLogs.unshift(`${simHMS()} ${msg}`);
    if (state.debugLogs.length > 40) state.debugLogs.pop();
  }

  // Repair #3: Strictly enumerate managed CLI routes from ON-DISK liveConfig & binding (NEVER unapplied drafts!)
  function getManagedLiveTargets(devId) {
    const targetDevId = devId || state.miniClientId;
    if (!targetDevId) return [];
    return Object.values(state.tools)
      .filter((t) => (
        t.cliInstalled
        && t.configReadState === 'matched'
        && t.liveConfig
        && t.liveConfig.mode === 'managed'
        && (t.liveConfig.deviceId || state.miniClientId) === targetDevId
      ))
      .map((t) => ({
        toolId: t.id,
        toolName: t.name,
        routeId: t.liveConfig.routeId,
        routeName: t.liveConfig.name,
        accountId: t.liveConfig.accountId,
        configRevision: t.configRevision,
        deviceId: t.liveConfig.deviceId || targetDevId,
        gatewayKeyGen: t.liveConfig.gatewayKeyGen || 0,
      }));
  }

  function getManagedToolIds(devId) {
    return getManagedLiveTargets(devId).map((x) => x.toolId);
  }

  // Repair #1: Check device session strictly against unified simulated clock (now >= expires => expired!)
  function validateDeviceSession(dev) {
    const now = getSimNowMs();
    if (state.serverOffline) return { ok: false, code: 'OFFLINE', reason: tr('', 'Server 当前离线，无法校验设备会话', 'Server offline — cannot verify device session') };
    if (!dev || dev.status === 'pending') return { ok: false, code: '401', reason: tr('', '设备尚未完成激活，请先在下方输入一次性激活码绑定', 'Device not activated — bind using a one-time activation code') };
    if (dev.status === 'revoked') return { ok: false, code: '403', reason: tr('', '设备已被管理员撤销，设备会话已作废', 'Device revoked by admin; session invalidated') };
    if (!dev.sessionExpiresAtMs || now >= dev.sessionExpiresAtMs) {
      return {
        ok: false,
        code: '401',
        reason: tr('', `设备会话已到期（now ≥ ${global.TMFormatTime(dev.sessionExpiresAtMs)}），拒绝身份查询/续领/确认。请管理员重发激活码后重新激活绑定。`, `Device session expired (now >= ${global.TMFormatTime(dev.sessionExpiresAtMs)}). Ask admin to reissue an activation code and re-activate.`),
      };
    }
    return { ok: true, now };
  }

  // Shared 7-Day Renewal Window & Idempotency Eligibility Check (Mirrors accounts/clients.py:rotate lines 136-153)
  function getRotationEligibility(dev, opts) {
    const nowMs = getSimNowMs();
    const nowSec = Math.floor(nowMs / 1000);
    const current = findActiveGeneration(dev);
    const pending = dev && Array.isArray(dev.generations)
      ? (dev.generations.find((g) => g.status === 'pending' && Math.floor(g.expiresAtMs / 1000) > nowSec) || null)
      : null;
    const expiresSec = current ? Math.floor(current.expiresAtMs / 1000) : null;
    const remainingSec = expiresSec !== null ? (expiresSec - nowSec) : null;
    const earliestRenewSec = expiresSec !== null ? (expiresSec - 86400) : null;
    const earliestRenewAtMs = earliestRenewSec !== null ? (earliestRenewSec * 1000) : null;
    const baseMeta = {
      nowSec,
      expiresSec,
      remainingSec,
      earliestRenewSec,
      earliestRenewAtMs,
      currentGen: current ? current.gen : 0,
      pendingGen: pending ? pending.gen : null,
      pendingOpId: pending ? (pending.op || dev.pendingOpId || null) : null,
    };

    const sessCheck = validateDeviceSession(dev);
    if (!sessCheck.ok) {
      return {
        ...baseMeta,
        eligible: false,
        replay: false,
        status: sessCheck.code === 'OFFLINE' ? 503 : Number(sessCheck.code) || 401,
        code: sessCheck.code === 'OFFLINE' ? 'offline' : (sessCheck.code === '403' ? 'device_revoked' : 'invalid_session'),
        reason: sessCheck.reason,
      };
    }

    if (pending) {
      const hasExplicitOp = opts && opts.operation !== undefined && opts.operation !== null;
      if (hasExplicitOp) {
        if (typeof opts.operation !== 'string' || opts.operation.length < 1 || opts.operation.length > 128) {
          return { ...baseMeta, eligible: false, replay: false, status: 400, code: 'invalid_operation', reason: tr('', '缺少续领操作编号。', 'Missing renewal operation ID.') };
        }
        const activeOp = pending.op || dev.pendingOpId;
        if (activeOp && activeOp === opts.operation) {
          return {
            ...baseMeta,
            eligible: true,
            replay: true,
            status: 200,
            code: 'ok',
            generation: pending.gen,
            expiresAtMs: pending.expiresAtMs,
            opId: activeOp,
            reason: '',
          };
        }
      }
      return {
        ...baseMeta,
        eligible: false,
        replay: false,
        status: 409,
        code: 'rotation_pending',
        reason: tr('', `已有待确认轮换（Gen-${pending.gen}），拒绝发起另一笔续领。`, `Rotation Gen-${pending.gen} is already pending.`),
      };
    }

    const expectedGen = opts && opts.expectedGen !== undefined && opts.expectedGen !== null ? Number(opts.expectedGen) : null;
    if (!current || (expectedGen !== null && current.gen !== expectedGen)) {
      return {
        ...baseMeta,
        eligible: false,
        replay: false,
        status: 409,
        code: 'rotation_unavailable',
        reason: tr('', '当前活动代次与预期代次不匹配，请刷新凭据状态。', 'Active generation does not match expected generation; refresh status.'),
      };
    }
    if ((expiresSec - nowSec) > 86400) {
      return {
        ...baseMeta,
        eligible: false,
        replay: false,
        status: 409,
        code: 'rotation_unavailable',
        reason: tr('', `当前 7 天网关 Key 剩余 ${remainingSec} 秒（> 86400 秒），尚未进入到期前 24 小时续领窗口。最早可续领时间：${global.TMFormatTime(earliestRenewAtMs)}。`, `Active 7-day key has ${remainingSec}s left (> 86400s). Earliest renewal: ${global.TMFormatTime(earliestRenewAtMs)}.`),
      };
    }

    return { ...baseMeta, eligible: true, replay: false, status: 200, code: 'ok', reason: '' };
  }

  function issueGenerationOnServer(dev, isPending, opId) {
    const now = getSimNowMs();
    const maxGen = (dev.generations || []).reduce((acc, g) => Math.max(acc, g.gen), dev.currentGen || 0);
    const nextGen = maxGen + 1;
    const rawKey = global.TMRandomToken(`tmk_gen${nextGen}_`, 24);
    const rec = {
      gen: nextGen,
      keyHash: global.TMSha256(rawKey),
      tokenMasked: `tmk_gen${nextGen}_****${rawKey.slice(-4)}`,
      issuedAtMs: now,
      expiresAtMs: now + 7 * DAY_MS,
      status: isPending ? 'pending' : 'active',
      op: isPending ? (opId || null) : null,
    };
    if (!Array.isArray(dev.generations)) dev.generations = [];
    dev.generations.push(rec);
    return rec;
  }

  function protocolToToolId(protocol) {
    if (protocol === 'messages') return 'claude';
    if (protocol === 'gemini') return 'gemini';
    return 'codex';
  }

  // v0.0.1-r2: Automatically materialize assigned Server Provider accounts as ready managed CLI routes
  // (Uses device 7-day temporary gateway key; Server transparently replaces with upstream secret & converts protocol)
  function syncAutoProvisionedRoutesForDevice(dev) {
    if (!dev || dev.status !== 'active') return 0;
    const activeKey = findActiveGeneration(dev);
    const baseEndpoint = (state.miniServerUrl || 'https://127.0.0.1:8769').replace(/\/+$/, '');
    const authSet = new Set(dev.authorizedAccounts || []);
    let provisionedCount = 0;

    // 1. Flag previously auto-provisioned managed routes whose grant was removed
    Object.values(state.tools).forEach((tool) => {
      tool.routes.forEach((r) => {
        if (r.mode === 'managed' && r.accountId) {
          if (authSet.has(r.accountId)) {
            r.revokedGrant = false;
            if (activeKey) {
              r.deviceId = dev.id;
              r.gatewayKeyGen = activeKey.gen;
              r.gatewayKeyHash = activeKey.keyHash;
              r.token = activeKey.tokenMasked;
              r.hasCredential = true;
            }
          } else if (r.autoProvisioned || r.deviceId === dev.id) {
            r.revokedGrant = true;
          }
        }
      });
    });

    // 2. Ensure every authorized account has a ready managed route in its corresponding CLI tool
    for (const acctId of dev.authorizedAccounts || []) {
      const acct = state.serverAccounts.find((a) => a.id === acctId);
      if (!acct) continue;
      const toolId = protocolToToolId(acct.protocol);
      const tool = state.tools[toolId];
      if (!tool) continue;

      let route = tool.routes.find((r) => r.mode === 'managed' && r.accountId === acct.id);
      if (!route) {
        route = {
          id: `rt-auto-${acct.id}`,
          name: `TraceMason 托管 · ${acct.name}`,
          mode: 'managed',
          authMode: toolId === 'codex' ? 'auth_json_key' : 'api_key',
          accountId: acct.id,
          baseUrl: `${baseEndpoint}/proxy/${acct.id}`,
          model: acct.defaultModel,
          token: activeKey ? activeKey.tokenMasked : '(unbound)',
          hasCredential: !!activeKey,
          deviceId: dev.id,
          gatewayKeyGen: activeKey ? activeKey.gen : 0,
          gatewayKeyHash: activeKey ? activeKey.keyHash : null,
          autoProvisioned: true,
          revokedGrant: false,
        };
        tool.routes.push(route);
      } else {
        route.baseUrl = `${baseEndpoint}/proxy/${acct.id}`;
        route.model = route.model || acct.defaultModel;
        route.deviceId = dev.id;
        route.gatewayKeyGen = activeKey ? activeKey.gen : 0;
        route.gatewayKeyHash = activeKey ? activeKey.keyHash : null;
        route.token = activeKey ? activeKey.tokenMasked : route.token;
        route.hasCredential = !!activeKey;
        route.autoProvisioned = true;
        route.revokedGrant = false;
      }
      provisionedCount += 1;
    }
    return provisionedCount;
  }

  // v0.0.1-r3: Issue device-scoped sync credential with 7-day expiry matching tmk_ (ONLY hash & masked value stored!)
  function issueSyncCredentialForDevice(dev) {
    if (!dev || dev.status !== 'active') return null;
    const now = getSimNowMs();
    const nextSyncGen = (dev.syncGen || 0) + 1;
    const rawSync = global.TMRandomToken(`tmsync_g${nextSyncGen}_`, 24);
    dev.syncEnabled = true;
    dev.syncStatus = 'active';
    dev.syncGen = nextSyncGen;
    dev.syncExpiresAtMs = now + 7 * DAY_MS;
    dev.syncTokenHash = global.TMSha256(rawSync);
    dev.syncTokenMasked = `tmsync_g${nextSyncGen}_****${rawSync.slice(-4)}`;
    dev.syncIssuedAtMs = now;
    if (dev.id === state.miniClientId) {
      state.backupPairing.miniPaired = true;
      state.backupPairing.lastSync = simHMS();
    }
    return { masked: dev.syncTokenMasked, gen: nextSyncGen, issuedAtMs: now, expiresAtMs: dev.syncExpiresAtMs };
  }

  // v0.0.1-r3: Authoritative global C/S pairing status for persistent Client Mini chrome
  function getClientPairingStatus() {
    const dev = state.miniClientId ? state.clients.find((c) => c.id === state.miniClientId) || null : null;
    const now = getSimNowMs();
    const serverName = (state.serverInfo && state.serverInfo.serverName) || 'TraceMason Server';
    if (!dev) {
      return { state: 'unpaired', tone: 'warn', dot: 'off', label: tr('', '未配对 · 点击连接 Server', 'Unpaired · Connect Server'), shortLabel: tr('', '未配对', 'Unpaired'), dev: null, serverName };
    }
    if (dev.status === 'revoked') {
      return { state: 'revoked', tone: 'danger', dot: 'off', label: tr('', `已撤销 · ${dev.id}`, `Revoked · ${dev.id}`), shortLabel: tr('', '凭据已撤销', 'Revoked'), dev, serverName };
    }
    if (dev.status !== 'active') {
      return { state: 'pending', tone: 'warn', dot: 'off', label: tr('', `待激活 · ${dev.id}`, `Pending · ${dev.id}`), shortLabel: tr('', '待激活', 'Pending'), dev, serverName };
    }
    const sessionExpired = !dev.sessionExpiresAtMs || now >= dev.sessionExpiresAtMs;
    if (sessionExpired) {
      return { state: 'expired', tone: 'danger', dot: 'off', label: tr('', `会话已到期 · ${dev.id}`, `Session Expired · ${dev.id}`), shortLabel: tr('', '会话到期', 'Expired'), dev, serverName };
    }
    if (state.serverOffline) {
      return { state: 'offline', tone: 'warn', dot: 'off', label: tr('', `已配对（离线）· ${dev.id}`, `Paired (Offline) · ${dev.id}`), shortLabel: tr('', '已配对 · 离线', 'Paired · Offline'), dev, serverName };
    }
    return {
      state: 'paired',
      tone: 'ok',
      dot: 'on',
      label: tr('', `已配对 · ${dev.name} (${dev.id})`, `Paired · ${dev.name} (${dev.id})`),
      shortLabel: tr('', `已配对 · ${dev.id}`, `Paired · ${dev.id}`),
      dev,
      serverName,
    };
  }

  function hasHighRiskSecretInSession(sess) {
    const pat = /(sk-(?:live|proj|ant)-[A-Za-z0-9]{6,}|AKIA[0-9A-Z]{8,}|BEGIN [A-Z ]*PRIVATE KEY)/i;
    return (sess.messages || []).some((m) => pat.test(m.text || ''));
  }

  function getAutoBackupPendingSummary() {
    const ab = state.autoBackup || { enabled: false, includeSessions: true, includeSkills: true, excludedWorkspaces: [] };
    const excluded = new Set(ab.excludedWorkspaces || []);
    const pendingSessions = state.sessions.filter((s) => s.local && s.hasUnsavedLocalChanges && !excluded.has(s.workspaceId || `ws-${s.project}`));
    const excludedSessions = state.sessions.filter((s) => s.local && s.hasUnsavedLocalChanges && excluded.has(s.workspaceId || `ws-${s.project}`));
    const pendingSkills = state.skills.filter((sk) => sk.localHash !== sk.remoteHash && !sk.nameConflict);
    const conflictedSkills = state.skills.filter((sk) => !!sk.nameConflict);
    return {
      pendingSessionsCount: pendingSessions.length,
      excludedSessionsCount: excludedSessions.length,
      pendingSkillsCount: pendingSkills.length,
      conflictedSkillsCount: conflictedSkills.length,
      totalEligible: (ab.includeSessions ? pendingSessions.length : 0) + (ab.includeSkills ? pendingSkills.length : 0),
    };
  }

  function applyKeyToToolLiveConfig(tool, dev, keyRec) {
    if (!tool || !tool.liveConfig || tool.liveConfig.mode !== 'managed') return;
    tool.liveConfig = {
      ...tool.liveConfig,
      deviceId: dev.id,
      gatewayKeyGen: keyRec.gen,
      gatewayKeyHash: keyRec.keyHash,
      token: keyRec.tokenMasked,
      hasCredential: true,
    };
    tool.diskFiles = buildToolFiles(tool, tool.liveConfig);
    tool.configRevision += 1;
    // Update the underlying managed route template only if it is still managed (NEVER clobber a user's saved direct draft!)
    const r = tool.routes.find((x) => x.id === tool.liveConfig.routeId);
    if (r && r.mode === 'managed') {
      r.deviceId = dev.id;
      r.gatewayKeyGen = keyRec.gen;
      r.gatewayKeyHash = keyRec.keyHash;
      r.token = keyRec.tokenMasked;
      r.hasCredential = true;
    }
    tool.lastWrite = {
      ok: true,
      time: simHMS(),
      files: tool.diskFiles.map((f) => f.path),
      readbackHash: global.TMHash(tool.diskFiles.map((f) => f.content).join('\n')),
    };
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

    // --- Repair #1: Unified Simulated Clock & Targeted Expiry Scenarios ---
    advanceSimClockMs(deltaMs) {
      state.simOffsetMs = (state.simOffsetMs || 0) + Number(deltaMs || 0);
      toast(tr('', `模拟服务端时钟已推进至 ${global.TMFormatTime(getSimNowMs())}`, `Simulated clock advanced to ${global.TMFormatTime(getSimNowMs())}`));
      emit();
    },
    resetSimClock() {
      state.simOffsetMs = 0;
      toast(tr('', `模拟服务端时钟已归零：${global.TMFormatTime(getSimNowMs())}`, `Simulated clock reset: ${global.TMFormatTime(getSimNowMs())}`));
      emit();
    },
    jumpClockToActivationBoundary() {
      const pending = state.clients.find((c) => c.activationCodeHash && !c.codeUsed && !c.codeInvalidated && c.codeExpiresAtMs);
      if (!pending) {
        toast(tr('', '当前没有待核销的激活码，请先在服务端创建设备或重发码', 'No pending activation code — create device or reissue first'));
        return;
      }
      state.simOffsetMs = pending.codeExpiresAtMs - state.simBaseMs; // Exact boundary: now === expires!
      toast(tr('', `已将模拟时钟设至 ${pending.id} 激活码刚好到期边界 (now === expires)`, `Clock set to exact expiry boundary for ${pending.id} (now === expires)`));
      emit();
    },
    jumpClockToRenewalRemainingSec(remainingSec) {
      const dev = state.clients.find((c) => c.id === state.miniClientId);
      const activeKey = dev && dev.status === 'active' ? findActiveGeneration(dev) : null;
      if (!activeKey) {
        toast(tr('', '当前无已激活绑定设备的活动网关 Key', 'No active gateway key on bound device'));
        return;
      }
      const expiresSec = Math.floor(activeKey.expiresAtMs / 1000);
      const targetSec = expiresSec - Number(remainingSec);
      state.simOffsetMs = (targetSec * 1000) - state.simBaseMs;
      toast(tr('', `已将模拟时钟调至 ${dev.id} Gen-${activeKey.gen} 剩余 ${remainingSec} 秒 (${global.TMFormatTime(getSimNowMs())})`, `Clock set to ${remainingSec}s remaining for ${dev.id} Gen-${activeKey.gen}`));
      emit();
    },
    triggerSessionOnlyExpired() {
      const dev = state.clients.find((c) => c.id === state.miniClientId);
      if (!dev || dev.status !== 'active') { toast(tr('', '当前无已激活绑定设备', 'No active bound device')); return; }
      const now = getSimNowMs();
      dev.sessionExpiresAtMs = now; // Exact boundary now >= sessionExpiresAtMs!
      const activeKey = findActiveGeneration(dev);
      if (activeKey && activeKey.expiresAtMs <= now) activeKey.expiresAtMs = now + 3 * DAY_MS; // Ensure gateway key stays valid!
      toast(tr('', `已构造「仅设备会话到期」：会话 now ≥ 到期，7 天网关 Key 仍有效`, `Simulated session-only expiry (gateway key remains valid)`));
      emit();
    },
    triggerGatewayKeyOnlyExpired() {
      const dev = state.clients.find((c) => c.id === state.miniClientId);
      if (!dev || dev.status !== 'active') { toast(tr('', '当前无已激活绑定设备', 'No active bound device')); return; }
      const now = getSimNowMs();
      if (!dev.sessionExpiresAtMs || dev.sessionExpiresAtMs <= now) dev.sessionExpiresAtMs = now + 20 * DAY_MS; // Keep session valid!
      const activeKey = findActiveGeneration(dev);
      if (activeKey) activeKey.expiresAtMs = now; // Exact boundary now >= expires!
      toast(tr('', `已构造「仅 7 天网关 Key 到期」：Gen-${dev.currentGen} now ≥ 到期，设备会话仍有效`, `Simulated gateway-key-only expiry (device session remains valid)`));
      emit();
    },
    injectRetiredUnexpiredKeyToSelectedTool() {
      const dev = state.clients.find((c) => c.id === state.miniClientId);
      const t = state.tools[state.selectedTool];
      if (!dev || dev.status !== 'active') { toast(tr('', '当前无已激活绑定设备', 'No active bound device')); return; }
      if (!t || t.configReadState !== 'matched' || !t.liveConfig || t.liveConfig.mode !== 'managed') {
        toast(tr('', `请先将 ${t ? t.name : '当前工具'} 切换至「托管线路」再测试已退役旧 Key`, `Switch ${t ? t.name : 'tool'} to a managed route first`));
        return;
      }
      const now = getSimNowMs();
      let retired = (dev.generations || []).find((g) => g.status === 'retired' && g.expiresAtMs > now);
      if (!retired) {
        const rawOld = global.TMRandomToken('tmk_gen0_retired_', 20);
        retired = {
          gen: 0,
          keyHash: global.TMSha256(rawOld),
          tokenMasked: `tmk_gen0_****${rawOld.slice(-4)}`,
          issuedAtMs: now - 2 * DAY_MS,
          expiresAtMs: now + 5 * DAY_MS, // NOT expired yet, but RETIRED!
          status: 'retired',
        };
        dev.generations.unshift(retired);
      }
      applyKeyToToolLiveConfig(t, dev, retired);
      toast(tr('', `已将未到期但已退役的旧代 Key (Gen-${retired.gen}) 写入 ${t.name} 磁盘，可立即点击「验证 CLI」复验`, `Wrote unexpired retired Gen-${retired.gen} key to ${t.name}; click Verify CLI`));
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
      if (nav === 'settings' && state.serverNav !== 'settings') {
        state.returnServerNavAfterSettings = state.serverNav;
      } else if (nav !== 'settings') {
        state.returnServerNavAfterSettings = null;
      }
      state.serverNav = nav;
      if (nav === 'settings' && sub) state.serverSettingsSub = sub;
      emit();
    },
    returnFromServerSettings() {
      const target = state.returnServerNavAfterSettings || 'providers';
      state.returnServerNavAfterSettings = null;
      state.serverNav = target;
      emit();
    },
    toggleSessionHistory() {
      state.sessionHistoryOpen = !state.sessionHistoryOpen;
      emit();
    },
    cancelBackupPairingReturn() {
      if (state.returnTargetAfterBackupPair) {
        const ret = state.returnTargetAfterBackupPair;
        state.returnTargetAfterBackupPair = null;
        state.clientNav = ret.nav;
        if (ret.nav === 'sessions') state.selectedSessionId = ret.id;
        if (ret.nav === 'skills') state.selectedSkillId = ret.id;
        toast(tr('', '已返回原条目（未完成备份配对）', 'Returned to previous item (unpaired)'));
        emit();
      }
    },
    selectTool(id) { state.selectedTool = id; emit(); },
    openDrawer(d) { state.drawer = d; emit(); },
    closeDrawer() {
      pendingTimers.forEach(clearTimeout);
      pendingTimers = [];
      state.drawer = null;
      emit();
    },

    // --- 1. Tools: Honest States, Install, Import, CRUD, Write+Rollback ---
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
        t.liveConfig = r ? snapshotLiveConfig(r) : null;
        t.diskFiles = t.liveConfig ? buildToolFiles(t, t.liveConfig) : [];
      }
      emit();
    },
    installAndRedetect(toolId) {
      const t = state.tools[toolId];
      if (state.scenarios.installFail) {
        t.lastInstallError = tr('', `安装命令退出码 1（检测目录 ${t.binaryPath} 未发现可执行文件），请检查网络或 PATH 后重试`, `Install exited with code 1 (binary not found at ${t.binaryPath}).`);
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
          hasCredential: draft.authMode === 'official_oauth' ? true : (draft.mode === 'managed' ? true : tokenInput.length > 0),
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
      r.deviceId = t.liveConfig.deviceId;
      r.gatewayKeyGen = t.liveConfig.gatewayKeyGen;
      r.gatewayKeyHash = t.liveConfig.gatewayKeyHash;
      toast(tr('', `已放弃 ${t.name} 未应用的草稿改动`, `Discarded unapplied draft changes for ${t.name}`));
      emit();
    },
    applyRouteSwitch(toolId, routeId) {
      const t = state.tools[toolId];
      const route = t.routes.find((r) => r.id === routeId);
      if (!route) return;
      if (route.mode !== 'managed' && !route.hasCredential && route.authMode !== 'official_oauth') {
        toast(tr('', '该线路缺少凭据，请先点击「编辑」补填凭据', 'Missing credential — click Edit to fill it in first'));
        return;
      }

      // Bind managed route strictly to current device's active gateway key generation!
      let keyMeta = null;
      if (route.mode === 'managed') {
        const dev = state.miniClientId ? state.clients.find((c) => c.id === state.miniClientId) : null;
        const activeKey = dev && dev.status === 'active' ? findActiveGeneration(dev) : null;
        if (dev && activeKey) {
          keyMeta = { deviceId: dev.id, gen: activeKey.gen, keyHash: activeKey.keyHash, tokenMasked: activeKey.tokenMasked };
          route.deviceId = dev.id;
          route.gatewayKeyGen = activeKey.gen;
          route.gatewayKeyHash = activeKey.keyHash;
          route.token = activeKey.tokenMasked;
          route.hasCredential = true;
        } else {
          keyMeta = { deviceId: state.miniClientId || null, gen: 0, keyHash: null, tokenMasked: '(unbound)' };
        }
      }

      const nextLive = snapshotLiveConfig(route, keyMeta);
      const prevSnapshot = {
        id: 'rp-' + Date.now(),
        time: simYMDHM(),
        routeId: t.activeRouteId,
        liveConfig: t.liveConfig ? JSON.parse(JSON.stringify(t.liveConfig)) : null,
        configReadState: t.configReadState,
        files: JSON.parse(JSON.stringify(t.diskFiles || [])),
        label: t.liveConfig ? `${t.liveConfig.name} (${t.liveConfig.model})` : '空配置快照',
      };
      const targetFiles = buildToolFiles(t, nextLive);

      if (state.scenarios.secondFileWriteFail && targetFiles.length >= 2) {
        t.restorePoints.unshift(prevSnapshot);
        t.lastWrite = {
          ok: false,
          time: simHMS(),
          error: tr('', `写入第 2 个文件 ${targetFiles[1].path} 失败（EACCES），已自动回滚第 1 个文件 ${targetFiles[0].path} 至原快照`, `Write failed on 2nd file ${targetFiles[1].path} (EACCES); rolled back ${targetFiles[0].path}`),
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
      t.liveConfig = nextLive;
      t.configReadState = 'matched';
      t.configRevision += 1;
      t.lastWrite = {
        ok: true,
        time: simHMS(),
        files: targetFiles.map((f) => f.path),
        readbackHash: global.TMHash(targetFiles.map((f) => f.content).join('\n')),
      };
      state.drawer = null;
      logDiag(`[INFO] tool=${toolId} op=apply_switch rev=${t.configRevision} model=${nextLive.model} readback=${t.lastWrite.readbackHash}`);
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
        if (r) Object.assign(r, t.liveConfig, { id: r.id });
      }
      t.configReadState = rp.configReadState;
      t.configRevision += 1;
      t.lastWrite = { ok: true, time: simHMS(), files: rp.files.map((f) => f.path), readbackHash: global.TMHash(rp.files.map((f) => f.content).join('\n')), restoredFrom: rp.time };
      logDiag(`[INFO] tool=${toolId} op=restore_snapshot from=${rp.time} rev=${t.configRevision}`);
      toast(tr('', `${t.name} 已恢复至快照（${rp.label}）并回读一致`, `${t.name} restored to snapshot (${rp.label})`));
      emit();
    },

    // --- 2. CLI Verify & Gateway Key Auth (Repair #1: Validates EXACT live gateway key, gen, expiry & retired status — INDEPENDENT of device session expiry!) ---
    runCliVerify(toolId, payloadKind) {
      const t = state.tools[toolId];
      if (!t.cliInstalled) { toast(tr('', 'CLI 未安装，无法验证', 'CLI not installed')); return; }
      if (t.configReadState !== 'matched' || !t.liveConfig) { toast(tr('', '当前未匹配生效配置，请先应用线路', 'No active configuration — apply a route first')); return; }
      const live = t.liveConfig;

      if (state.scenarios.cliLaunchFail) {
        t.lastVerify = {
          ok: false, kind: 'cli_launch_failed', routeId: live.routeId, routeName: live.name, configRevision: t.configRevision,
          mode: live.mode, reqId: null, disposition: 'error', upstreamDelta: 0, recoveryAction: null,
          message: tr('', `本机启动 ${t.binaryPath} 失败（进程退出码 127），请检查可执行文件权限或重新安装`, `Failed to launch ${t.binaryPath} (exit 127).`),
        };
        emit();
        return;
      }

      const reqId = nextReqId();
      if (live.mode === 'direct') {
        state.metrics.clientDirectCalls += 1;
        if (state.scenarios.directUpstreamFail) {
          t.lastVerify = {
            ok: false, kind: 'upstream_error', routeId: live.routeId, routeName: live.name, configRevision: t.configRevision,
            mode: 'direct', reqId, disposition: 'error', upstreamDelta: 1, recoveryAction: null,
            message: tr('', `直连上游 ${live.baseUrl} 返回 HTTP 502（不经过 TraceMason 网关）`, `Direct upstream ${live.baseUrl} returned HTTP 502 (bypassed gateway).`),
          };
        } else {
          t.lastVerify = {
            ok: true, kind: 'ok', routeId: live.routeId, routeName: live.name, configRevision: t.configRevision,
            mode: 'direct', reqId, disposition: 'direct', upstreamDelta: 1, recoveryAction: null,
            message: tr('', `本地直连上游 ${live.baseUrl} 返回 OK（未经过网关，不计入服务端调用）`, `Direct upstream ${live.baseUrl} returned OK (not counted in Server metrics)`),
          };
        }
        logDiag(`[VERIFY] tool=${toolId} mode=direct ok=${t.lastVerify.ok}`);
        emit();
        return;
      }

      // Managed Route — Mirrors TraceMason-Service/accounts/clients.py:authorize(token, account)
      const now = getSimNowMs();
      const failManaged = (code, recoveryAction, msgZh, msgEn) => {
        t.lastVerify = {
          ok: false, kind: 'admission_rejected', routeId: live.routeId, routeName: live.name, configRevision: t.configRevision,
          mode: 'managed', reqId, disposition: 'blocked', upstreamDelta: 0, recoveryAction: recoveryAction || null,
          keyGen: live.gatewayKeyGen,
          message: `${code} · ${tr('', msgZh, msgEn)}`,
        };
        logDiag(`[AUTH_DENY] req_id=${reqId} tool=${toolId} code=${code} gen=${live.gatewayKeyGen} upstream_calls=0`);
        emit();
      };

      if (state.serverOffline) return failManaged('OFFLINE', null, '无法连接 Server（当前离线），请恢复网络后重试', 'Server offline — reconnect and retry');
      if (!live.gatewayKeyHash) return failManaged('401', 'open-device-settings', '当前磁盘配置未携带有效网关 Key，请先在「设置 → 设备与服务器」绑定并重新应用托管线路', 'No gateway key in live config — bind device and re-apply route');

      // Locate device and exact generation record matching the live config's gateway key digest
      let matchedDev = null;
      let matchedGen = null;
      for (const c of state.clients) {
        const g = (c.generations || []).find((item) => item.keyHash === live.gatewayKeyHash);
        if (g) { matchedDev = c; matchedGen = g; break; }
      }
      if (!matchedDev || !matchedGen) {
        return failManaged('401', 'open-device-settings', '本次请求携带的网关 Key 无效（服务端未找到匹配凭据），上游调用为 0', 'Invalid gateway key (not found on Server); 0 upstream calls');
      }
      if (matchedDev.status === 'pending') {
        return failManaged('401', 'open-device-settings', '设备尚未完成激活，请前往「设置 → 设备与服务器」绑定', 'Device not activated — bind in Settings');
      }
      if (matchedDev.status === 'revoked') {
        return failManaged('403', 'open-device-settings', '当前设备已被管理员撤销，网关已拒绝所有托管请求（上游调用为 0）', 'Device revoked by admin — rejected (0 upstream calls)');
      }
      // Retired old key MUST be rejected even if its original expiresAtMs is still in the future!
      if (matchedGen.status === 'retired') {
        return failManaged('401', 'open-device-settings', `网关 Key（Gen-${matchedGen.gen}）已退役，即使原到期时间（${global.TMFormatTime(matchedGen.expiresAtMs)}）未到也已被拒绝，上游调用为 0。请应用最新代次配置。`, `Gateway key Gen-${matchedGen.gen} is retired (even though expires ${global.TMFormatTime(matchedGen.expiresAtMs)} is in the future); 0 upstream calls.`);
      }
      // Expiry boundary strictly now >= expires (matching clients.py `expires > now`)
      if (now >= matchedGen.expiresAtMs) {
        return failManaged('401', 'open-device-settings', `7 天网关 Key（Gen-${matchedGen.gen}）已到期（now ≥ ${global.TMFormatTime(matchedGen.expiresAtMs)}），拒绝转发且上游调用为 0。请前往「设置 → 设备与服务器」续领新代凭据。`, `7-day gateway key Gen-${matchedGen.gen} expired (now >= ${global.TMFormatTime(matchedGen.expiresAtMs)}); 0 upstream calls. Renew in Settings.`);
      }
      // Note: Device session expiry does NOT reject model forwarding when the gateway key itself is valid (per clients.py:authorize)!
      if (!matchedDev.authorizedAccounts.includes(live.accountId)) {
        return failManaged('403', null, `设备「${matchedDev.name}」未被授权访问账号 ${live.accountId}（上游调用为 0）`, `Device not authorized for account ${live.accountId} (0 upstream calls)`);
      }
      const acct = state.serverAccounts.find((a) => a.id === live.accountId);
      if (!acct || !acct.enabled) {
        return failManaged('503', null, '目标上游账号已在服务端停用，请联系管理员启用（上游调用为 0）', 'Target upstream account disabled on Server (0 upstream calls)');
      }
      if (!acct.hasCredential) {
        return failManaged('503', null, '目标上游账号缺少凭据，无法转发（上游调用为 0）', 'Target upstream account missing credential (0 upstream calls)');
      }

      // Policy-Driven Privacy Evaluation & ZERO raw secret/email storage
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

      const sessionExpiredNote = (!matchedDev.sessionExpiresAtMs || now >= matchedDev.sessionExpiresAtMs)
        ? tr('', '（注：设备会话已到期，不影响本次有效网关 Key 转发，但续领前需重新激活）', ' (Note: device session expired — forwarding still allowed with valid gateway key, but renewal requires re-activation)')
        : '';

      const auditEntry = {
        reqId, time: simHMS(), deviceId: matchedDev.id, tool: toolId, accountId: acct.id, keyGen: matchedGen.gen,
        disposition, rule, riskCategory, actionSummary, upstreamCalls: upstreamDelta, rawStored: false,
      };
      state.gatewayAudits.unshift(auditEntry);
      state.serverNoticeDot = true;

      t.lastVerify = {
        ok: disposition !== 'blocked',
        kind: disposition === 'blocked' ? 'privacy_blocked' : 'ok',
        routeId: live.routeId, routeName: live.name, accountName: acct.name, configRevision: t.configRevision,
        mode: 'managed', reqId, keyGen: matchedGen.gen, disposition, rule, upstreamDelta, forwardedPreview, recoveryAction: null,
        message: `${reqId} · Gen-${matchedGen.gen} · ${actionSummary}${sessionExpiredNote}`,
      };
      logDiag(`[AUDIT] req_id=${reqId} tool=${toolId} gen=${matchedGen.gen} rule=${rule} disposition=${disposition} upstream_calls=${upstreamDelta}`);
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

    // --- 3. Server Accounts & Honest Catalog/Test (Repair #5) ---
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
        if (changed) existing.configRevision += 1;
        toast(changed ? tr('', '配置已保存，原测试结果已标为历史记录', 'Saved; prior test marked as historical') : tr('', '账号信息已保存', 'Account saved'));
      } else {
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

    openAccountTestDrawer(accountId) {
      const acct = state.serverAccounts.find((a) => a.id === accountId);
      if (!acct) return;
      const preservePrompt = state.drawer && state.drawer.type === 'server-account-test' ? state.drawer.prompt : '请回复 OK 并确认本次模型。';
      state.drawer = {
        type: 'server-account-test',
        accountId: acct.id,
        catalogLoading: true,
        catalogStatus: 'loading', // 'loading' | 'ok' | 'empty' | 'local_error' | 'upstream_error'
        catalogHttp: null,
        catalogMs: null,
        catalogUpstreamCalls: 0,
        catalogMessage: '',
        catalog: [],
        staleLog: '',
        modelInput: acct.defaultModel, // Default model ONLY prefills input; NEVER fabricated into empty catalog!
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

      // Repair #5: Missing credential stops BEFORE sending upstream (HTTP null, ms null, 0 upstream calls)!
      if (!acct.hasCredential) {
        state.drawer.catalogLoading = false;
        state.drawer.catalog = [];
        state.drawer.catalogStatus = 'local_error';
        state.drawer.catalogHttp = null;
        state.drawer.catalogMs = null;
        state.drawer.catalogUpstreamCalls = 0;
        state.drawer.catalogMessage = tr('', '本地校验错误：该账号未配置上游凭据，已阻止目录拉取（HTTP 与耗时为空，上游调用 0 次；下方仍可手输模型 ID）', 'Local validation error: missing credential. Catalog request not sent (HTTP/ms empty, 0 upstream calls).');
        emitDrawerPatch();
        return;
      }

      state.drawer.catalogLoading = true;
      state.drawer.catalogStatus = 'loading';
      state.drawer.catalogHttp = null;
      state.drawer.catalogMs = null;
      state.drawer.catalogMessage = '';
      emitDrawerPatch();

      const mode = state.scenarios.providerTestMode;
      const delayMs = mode === 'stale-a-on-b' ? (acct.id === 'acct-a' ? 1800 : 220) : 160;
      const tid = setTimeout(() => {
        if (!state.drawer || state.drawer.type !== 'server-account-test') return;
        if (state.drawer.accountId !== acct.id || state.drawer.activeCatalogSeq !== reqSeq) {
          state.drawer.staleLog = tr('', `已丢弃账号「${acct.name}」的迟到目录响应（序号 #${reqSeq}），当前目录与输入草稿未受影响`, `Discarded stale catalog from "${acct.name}" (seq #${reqSeq}); current view untouched`);
          emitDrawerPatch();
          return;
        }
        state.drawer.catalogLoading = false;
        if (mode === 'auth-401') {
          state.drawer.catalog = [];
          state.drawer.catalogStatus = 'upstream_error';
          state.drawer.catalogHttp = 401;
          state.drawer.catalogMs = 118;
          state.drawer.catalogUpstreamCalls = 1;
          state.drawer.catalogMessage = tr('', '目录拉取失败：上游拒绝凭据（HTTP 401，耗时 118 ms，仍可手输模型 ID 测试）', 'Catalog fetch failed: HTTP 401 Unauthorized (118 ms). Manual model ID still allowed.');
        } else if (mode === 'empty-catalog' || !acct.catalog || acct.catalog.length === 0) {
          // Repair #5: NEVER fabricate defaultModel into catalog when upstream returns empty!
          state.drawer.catalog = [];
          state.drawer.catalogStatus = 'empty';
          state.drawer.catalogHttp = 200;
          state.drawer.catalogMs = 142;
          state.drawer.catalogUpstreamCalls = 1;
          state.drawer.catalogMessage = tr('', '目录拉取成功（HTTP 200 · 142 ms），但上游返回空目录（0 个模型）。默认模型仅预填在下方输入框，可直接手输模型 ID（如 M2）发送。', 'Catalog succeeded (HTTP 200, 142 ms) with 0 models. Default model only prefills the input; type any model ID (e.g. M2).');
        } else {
          state.drawer.catalog = [...acct.catalog];
          state.drawer.catalogStatus = 'ok';
          state.drawer.catalogHttp = 200;
          state.drawer.catalogMs = 156;
          state.drawer.catalogUpstreamCalls = 1;
          state.drawer.catalogMessage = tr('', `目录拉取成功（HTTP 200 · 156 ms · 返回 ${acct.catalog.length} 个模型）`, `Catalog fetched (HTTP 200 · 156 ms · ${acct.catalog.length} models)`);
        }
        emitDrawerPatch();
      }, delayMs);
      pendingTimers.push(tid);
    },
    runServerAccountTest(accountId, modelInput, prompt) {
      const acct = state.serverAccounts.find((a) => a.id === accountId);
      if (!acct || !state.drawer) return;
      const model = (modelInput || '').trim();
      const mode = state.scenarios.providerTestMode;

      // Repair #5: Pre-send local validation (missing model OR missing credential => NO upstream call, HTTP null, ms null!)
      if (!model) {
        const localRes = {
          ok: false, localError: true, http: null, ms: null, reqId: null, upstreamCalls: 0,
          accountName: acct.name, model: '', reqPath: '', reqPayload: '',
          text: tr('', '本地校验错误：请输入要测试的模型 ID，未向上游发送请求。', 'Local validation error: model ID is required. Request not sent.'),
        };
        state.drawer.modelInput = '';
        state.drawer.prompt = prompt;
        state.drawer.result = localRes;
        emitDrawerPatch();
        return;
      }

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

      if (!acct.hasCredential) {
        const localRes = {
          ok: false, localError: true, http: null, ms: null, reqId: null, upstreamCalls: 0,
          accountName: acct.name, model, reqPath, reqPayload,
          text: tr('', '本地校验错误：该账号未配置上游凭据，发送前已停止（HTTP 留空、耗时留空、上游调用 0 次）。请先编辑账号补填凭据。', 'Local validation error: account has no credential. Stopped before send (HTTP empty, latency empty, 0 upstream calls).'),
        };
        acct.lastTest = {
          status: 'local_error', model, baseUrl: acct.baseUrl, protocol: acct.protocol,
          http: null, ms: null, reqId: null, upstreamCalls: 0, time: simHMS().slice(0, 5),
          errorSummary: localRes.text, configRevision: acct.configRevision,
        };
        state.drawer.modelInput = model;
        state.drawer.prompt = prompt;
        state.drawer.result = localRes;
        emit();
        emitDrawerPatch();
        return;
      }

      // Credential exists => actually dispatch 1 request to upstream and record real HTTP status & latency!
      const reqId = nextReqId();
      state.metrics.gatewayUpstreamResponses += 1;
      state.metrics.providerTestCalls = (state.metrics.providerTestCalls || 0) + 1;
      let result;
      if (mode === 'auth-401') {
        result = {
          ok: false, localError: false, http: 401, ms: 128, reqId, upstreamCalls: 1,
          accountName: acct.name, model, reqPath, reqPayload,
          text: tr('', 'HTTP 401 Unauthorized · 已向上游发送 1 次请求，上游拒绝当前凭据。', 'HTTP 401 Unauthorized — sent 1 upstream request; credential rejected by upstream.'),
        };
      } else if (mode === 'm2-404' || (mode === 'ok' && acct.id === 'acct-d' && model === 'claude-3-9-preview')) {
        result = {
          ok: false, localError: false, http: 404, ms: 214, reqId, upstreamCalls: 1,
          accountName: acct.name, model, reqPath, reqPayload,
          text: tr('', `HTTP 404 Not Found (${reqPath}) · 已向上游发送 1 次生成请求，上游未找到模型 ${model}（与上方目录拉取结果独立）`, `HTTP 404 Not Found (${reqPath}) — model ${model} not found on upstream (distinct from catalog fetch above).`),
        };
      } else {
        result = {
          ok: true, localError: false, http: 200, ms: acct.protocol === 'gemini' ? 295 : 312, reqId, upstreamCalls: 1,
          accountName: acct.name, model, reqPath, reqPayload,
          text: `OK — ${acct.name} (${model}) 返回文本响应。`,
        };
      }

      // Persist ONLY minimal metadata in lastTest (ZERO reply text persisted!)
      acct.lastTest = {
        status: result.ok ? 'pass' : 'fail', model, baseUrl: acct.baseUrl, protocol: acct.protocol,
        http: result.http, ms: result.ms, reqId, upstreamCalls: 1, time: simHMS().slice(0, 5),
        errorSummary: result.ok ? '' : result.text, configRevision: acct.configRevision,
      };
      state.drawer.modelInput = model;
      state.drawer.prompt = prompt;
      state.drawer.result = result;
      emit();
      emitDrawerPatch();
    },

    // --- 4. Client Devices, One-Time Activation Digest & Per-Tool 7-Day Rotation (Repairs #1, #2, #3 + v0.0.1-r2 Unified Dual-Scope) ---
    createClientDevice(name, accountIds, opts) {
      const cleanName = (name || '').trim();
      if (!cleanName) { toast(tr('', '设备名称不能为空', 'Device name is required')); return; }
      const now = getSimNowMs();
      const syncEnabled = !opts || opts.syncEnabled !== false;
      state.deviceSeq += 1;
      const devId = 'dev-' + String(state.deviceSeq).padStart(4, '0');
      const code = global.TMRandomToken('tma_', 24);
      const codeHash = global.TMSha256(code);
      state.clients.unshift({
        id: devId, name: cleanName,
        revision: 1,
        authorizedAccounts: [...accountIds],
        activationCode: code, // Runtime-only plaintext display; NEVER persisted!
        activationCodeHash: codeHash, // Persisted digest on simulated Server!
        usedCodeHashes: [],
        invalidatedCodeHashes: [],
        codeExpiresAtMs: now + HOUR_MS,
        codeUsed: false,
        codeInvalidated: false,
        status: 'pending',
        syncEnabled,
        syncStatus: 'none',
        syncTokenHash: null,
        syncTokenMasked: '',
        syncIssuedAtMs: null,
        sessionExpiresAtMs: null,
        currentGen: 0,
        pendingGen: null,
        pendingOpId: null,
        rotationExpectedRevision: null,
        generations: [],
        toolRotations: {},
      });
      state.drawer = null;
      toast(tr('', `已创建设备 ${devId}，一次性激活码已生成（${syncEnabled ? '含 Gateway + Sync 双作用域' : '仅 Gateway 作用域'}，仅存摘要）`, `Created ${devId}; one-time code issued (${syncEnabled ? 'Gateway + Sync' : 'Gateway only'})`));
      emit();
    },
    updateClientAccounts(devId, accountIds, opts) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev) return;
      dev.authorizedAccounts = [...accountIds];
      if (opts && typeof opts.syncEnabled === 'boolean') {
        dev.syncEnabled = opts.syncEnabled;
        if (!dev.syncEnabled && dev.syncStatus === 'active') {
          dev.syncStatus = 'revoked';
          dev.syncTokenHash = null;
          if (dev.id === state.miniClientId) state.backupPairing.miniPaired = false;
        }
      }
      dev.revision = (dev.revision || 1) + 1;
      if (dev.id === state.miniClientId && dev.status === 'active') {
        syncAutoProvisionedRoutesForDevice(dev);
      }
      state.drawer = null;
      toast(tr('', `已更新设备「${dev.name}」授权账号（共 ${accountIds.length} 个，rev ${dev.revision}）`, `Updated authorized accounts for "${dev.name}" (rev ${dev.revision})`));
      emit();
    },
    setClientFilterStatus(status) {
      state.clientFilterStatus = status || 'all';
      emit();
    },
    reissueActivationCode(devId) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev || dev.status === 'revoked') return;
      const now = getSimNowMs();
      // Mirrors clients.py:84-89: invalidates old code, clears session & active gateway keys!
      if (dev.activationCodeHash) {
        dev.invalidatedCodeHashes = [...(dev.invalidatedCodeHashes || []), dev.activationCodeHash];
      }
      const newCode = global.TMRandomToken('tma_', 24);
      dev.activationCode = newCode;
      dev.activationCodeHash = global.TMSha256(newCode);
      dev.codeExpiresAtMs = now + HOUR_MS;
      dev.codeUsed = false;
      dev.codeInvalidated = false;
      dev.status = 'pending';
      dev.syncStatus = 'none';
      dev.syncTokenHash = null;
      dev.sessionExpiresAtMs = null;
      dev.pendingGen = null;
      dev.pendingOpId = null;
      dev.toolRotations = {};
      (dev.generations || []).forEach((g) => { g.status = 'retired'; });
      dev.revision = (dev.revision || 1) + 1;
      if (dev.id === state.miniClientId) state.backupPairing.miniPaired = false;
      toast(tr('', `已重发一次性激活码（旧码、旧会话、旧代 Key 与旧同步令牌均已立即失效）`, `Reissued activation code (prior code, session, gateway & sync keys invalidated)`));
      emit();
    },
    revokeClientSyncScope(devId) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev || dev.status === 'revoked') return;
      dev.syncStatus = 'revoked';
      dev.syncTokenHash = null;
      dev.revision = (dev.revision || 1) + 1;
      if (dev.id === state.miniClientId) state.backupPairing.miniPaired = false;
      toast(tr('', `已独立吊销设备「${dev.name}」的同步凭据（不影响当前 7 天网关 Key 转发）`, `Revoked sync token for "${dev.name}" (active CLI gateway key unaffected)`));
      emit();
    },
    revokeClientDevice(devId) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev) return;
      if (dev.activationCodeHash) {
        dev.invalidatedCodeHashes = [...(dev.invalidatedCodeHashes || []), dev.activationCodeHash];
      }
      dev.activationCode = '';
      dev.activationCodeHash = null;
      dev.codeInvalidated = true;
      dev.status = 'revoked';
      dev.syncStatus = 'revoked';
      dev.syncTokenHash = null;
      dev.sessionExpiresAtMs = null;
      dev.pendingGen = null;
      dev.pendingOpId = null;
      dev.toolRotations = {};
      (dev.generations || []).forEach((g) => { g.status = 'retired'; });
      dev.revision = (dev.revision || 1) + 1;
      if (dev.id === state.miniClientId) state.backupPairing.miniPaired = false;
      toast(tr('', `已撤销设备「${dev.name}」，激活码、设备会话、网关 Key 与同步凭据全部立即失效`, `Revoked "${dev.name}" — code, session, gateway & sync keys invalidated`));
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
      state.lastDeviceIdentityCheck = null;
      state.lastRotationError = null;
      state.lastRotationReceipt = null;
      toast(tr('', '已解除本机绑定，可输入新激活码重新连接', 'Device unbound'));
      emit();
    },

    // Repair #1: Device Identity Query (/device/me) — checks device session strictly!
    queryDeviceIdentity() {
      const dev = state.miniClientId ? state.clients.find((c) => c.id === state.miniClientId) : null;
      const check = validateDeviceSession(dev);
      if (!check.ok) {
        state.lastDeviceIdentityCheck = { ok: false, code: check.code, time: simHMS(), message: check.reason };
        toast(`${check.code} · ${check.reason}`);
        emit();
        return;
      }
      const activeKey = findActiveGeneration(dev);
      state.lastDeviceIdentityCheck = {
        ok: true,
        code: '200',
        time: simHMS(),
        message: tr('', `身份校验通过（${dev.id} · rev ${dev.revision} · 会话有效至 ${global.TMFormatTime(dev.sessionExpiresAtMs)} · 活动 Key Gen-${activeKey ? activeKey.gen : 0}）`, `Session valid (${dev.id} · rev ${dev.revision} · expires ${global.TMFormatTime(dev.sessionExpiresAtMs)})`),
      };
      toast(tr('', '设备会话有效，身份与授权列表已刷新', 'Device session valid; identity refreshed'));
      emit();
    },

    // v0.0.1-r2: 30-day sliding session renewal (keeps active 7-day gateway key intact!)
    refreshDeviceSession(devId) {
      const targetId = devId || state.miniClientId;
      const dev = state.clients.find((c) => c.id === targetId);
      const check = validateDeviceSession(dev);
      if (!check.ok) {
        state.lastDeviceIdentityCheck = { ok: false, code: check.code, time: simHMS(), message: check.reason };
        toast(`${check.code} · ${check.reason}`);
        emit();
        return { ok: false, code: check.code };
      }
      const now = getSimNowMs();
      dev.sessionExpiresAtMs = now + 30 * DAY_MS;
      dev.revision = (dev.revision || 1) + 1;
      state.lastDeviceIdentityCheck = {
        ok: true,
        code: '200',
        time: simHMS(),
        message: tr('', `设备会话已平滑续期 30 天至 ${global.TMFormatTime(dev.sessionExpiresAtMs)}（活动网关 Key Gen-${dev.currentGen} 零中断）`, `Device session sliding-renewed 30d to ${global.TMFormatTime(dev.sessionExpiresAtMs)} (Gen-${dev.currentGen} uninterrupted)`),
      };
      logDiag(`[SESSION_REFRESH] dev=${dev.id} new_exp=${global.TMFormatTime(dev.sessionExpiresAtMs)}`);
      toast(tr('', '设备会话已平滑续期 30 天（不中断当前网关转发）', 'Device session extended by 30 days (zero downtime)'));
      emit();
      return { ok: true, sessionExpiresAtMs: dev.sessionExpiresAtMs };
    },

    // v0.0.1-r2: Grant device-scoped sync credential directly via active 8769 session (zero manual pairing copy!)
    grantDeviceSyncScope(devId) {
      const targetId = devId || state.miniClientId;
      const dev = state.clients.find((c) => c.id === targetId);
      const check = validateDeviceSession(dev);
      if (!check.ok) {
        toast(`${check.code} · ${check.reason}`);
        return { ok: false, code: check.code };
      }
      issueSyncCredentialForDevice(dev);
      if (state.returnTargetAfterBackupPair) {
        const ret = state.returnTargetAfterBackupPair;
        state.returnTargetAfterBackupPair = null;
        state.clientNav = ret.nav;
        if (ret.nav === 'sessions') state.selectedSessionId = ret.id;
        if (ret.nav === 'skills') state.selectedSkillId = ret.id;
      }
      logDiag(`[SYNC_GRANT] dev=${dev.id} masked=${dev.syncTokenMasked}`);
      toast(tr('', `已通过 8769 设备会话自动签发同步凭据 (${dev.syncTokenMasked})`, `Sync scope granted over 8769 device session (${dev.syncTokenMasked})`));
      emit();
      return { ok: true, masked: dev.syncTokenMasked };
    },

    // v0.0.1-r2: One-click apply all auto-provisioned managed routes across installed CLIs
    applyAllManagedRoutes() {
      const dev = state.miniClientId ? state.clients.find((c) => c.id === state.miniClientId) : null;
      if (!dev || dev.status !== 'active') {
        toast(tr('', '请先完成设备激活绑定后再一键接管托管线路', 'Activate & bind device before applying managed routes'));
        return 0;
      }
      syncAutoProvisionedRoutesForDevice(dev);
      const authSet = new Set(dev.authorizedAccounts || []);
      let applied = 0;
      for (const tool of Object.values(state.tools)) {
        if (!tool.cliInstalled) continue;
        const managed = tool.routes.find((r) => r.mode === 'managed' && r.accountId && authSet.has(r.accountId) && !r.revokedGrant);
        if (!managed) continue;
        actions.applyRouteSwitch(tool.id, managed.id);
        applied += 1;
      }
      if (applied === 0) {
        toast(tr('', '当前设备无已授权且已安装的可接管 CLI', 'No authorized & installed CLIs available to apply'));
      } else {
        toast(tr('', `已一键接管 ${applied} 款 CLI 至 Server 托管网关（临时 Key 已写入并完成回读）`, `Applied managed routes to ${applied} installed CLIs with verified readback`));
      }
      return applied;
    },

    // --- 4B. v0.0.1-r3 Bridge Mode, Silent Dual-Scope Rotation, Heartbeat, E2EE & Single-Port Admin Auth ---
    setCliBridgeMode(mode) {
      const next = mode === 'direct_tls' ? 'direct_tls' : 'local_bridge';
      state.bridgeConfig = { ...(state.bridgeConfig || {}), mode: next };
      const bridgeBase = (state.bridgeConfig.localListen || 'http://127.0.0.1:18769').replace(/\/+$/, '');
      const srvBase = (state.miniServerUrl || 'https://127.0.0.1:8769').replace(/\/+$/, '');
      Object.values(state.tools).forEach((tool) => {
        tool.routes.forEach((r) => {
          if (r.mode === 'managed' && r.accountId) {
            r.transportMode = next;
            r.effectiveCliEndpoint = next === 'local_bridge' ? `${bridgeBase}/bridge/${tool.id}` : `${srvBase}/proxy/${r.accountId}`;
          }
        });
      });
      logDiag(`[BRIDGE] mode=${next}`);
      toast(next === 'local_bridge'
        ? tr('', '已切换为「Mini 本机回环桥接」（零自签证书坑，支持内存静默热切 7 天凭据）', 'Switched to Mini Local Loopback Bridge (zero self-signed cert issues, silent hot-swap)')
        : tr('', '已切换为「正规 TLS 直连 Server」（退出 Mini 后 CLI 仍可用，需受信任 CA 证书）', 'Switched to Direct Trusted-TLS mode (requires trusted CA cert on Server)'));
      emit();
    },
    runSilentBridgeRotation(devId) {
      const targetId = devId || state.miniClientId;
      const dev = state.clients.find((c) => c.id === targetId);
      const check = validateDeviceSession(dev);
      if (!check.ok) {
        toast(`${check.code} · ${check.reason}`);
        return { ok: false, code: check.code };
      }
      if ((state.bridgeConfig && state.bridgeConfig.mode) !== 'local_bridge') {
        toast(tr('', '当前为直连模式，请使用下方 7 天文件轮换窗口流程或切回本机桥接模式', 'Direct mode active — use file rotation below or switch to Local Bridge mode'));
        return { ok: false, code: 'direct_mode' };
      }
      const oldGen = dev.currentGen;
      (dev.generations || []).forEach((g) => { if (g.status === 'active') g.status = 'retired'; });
      const nextKey = issueGenerationOnServer(dev, false, null);
      dev.currentGen = nextKey.gen;
      dev.pendingGen = null;
      dev.pendingOpId = null;
      dev.toolRotations = {};
      dev.lastHeartbeatAtMs = getSimNowMs();

      // Update liveConfig memory binding WITHOUT incrementing CLI disk writes!
      Object.values(state.tools).forEach((tool) => {
        if (tool.liveConfig && tool.liveConfig.mode === 'managed' && (tool.liveConfig.deviceId || state.miniClientId) === dev.id) {
          tool.liveConfig.gatewayKeyGen = nextKey.gen;
          tool.liveConfig.gatewayKeyHash = nextKey.keyHash;
          tool.liveConfig.token = nextKey.tokenMasked;
        }
        tool.routes.forEach((r) => {
          if (r.mode === 'managed' && r.deviceId === dev.id) {
            r.gatewayKeyGen = nextKey.gen;
            r.gatewayKeyHash = nextKey.keyHash;
            r.token = nextKey.tokenMasked;
          }
        });
      });

      let rotatedSyncGen = null;
      if (dev.syncStatus === 'active') {
        const sRes = issueSyncCredentialForDevice(dev);
        rotatedSyncGen = sRes ? sRes.gen : null;
      }
      logDiag(`[SILENT_ROTATE] dev=${dev.id} tmk=${oldGen}->${nextKey.gen} sync_gen=${rotatedSyncGen ?? 'none'} disk_writes=0`);
      toast(tr(
        '',
        `⚡ 桥接静默热切完成：tmk_ 已升至 Gen-${nextKey.gen}${rotatedSyncGen ? `，tmsync_ 同步升至 Sync-Gen-${rotatedSyncGen}` : ''}（0 次改写 CLI 磁盘文件，零中断）`,
        `Silent bridge hot-swap: tmk_ Gen-${nextKey.gen}${rotatedSyncGen ? ` + tmsync_ Gen-${rotatedSyncGen}` : ''} (0 CLI disk writes)`
      ));
      emit();
      return { ok: true, gatewayGen: nextKey.gen, syncGen: rotatedSyncGen, diskWrites: 0 };
    },
    sendDeviceHeartbeat(devId) {
      const targetId = devId || state.miniClientId;
      const dev = state.clients.find((c) => c.id === targetId);
      const check = validateDeviceSession(dev);
      if (!check.ok) {
        toast(`${check.code} · ${check.reason}`);
        return { ok: false, code: check.code };
      }
      dev.lastHeartbeatAtMs = getSimNowMs();
      toast(tr('', `已同步双向心跳（${dev.id} · ${global.TMFormatTime(dev.lastHeartbeatAtMs)}）`, `Heartbeat synced (${dev.id})`));
      emit();
      return { ok: true, lastHeartbeatAtMs: dev.lastHeartbeatAtMs };
    },
    toggleE2eeEnabled() {
      state.e2ee = { ...(state.e2ee || {}), enabled: !(state.e2ee && state.e2ee.enabled) };
      toast(state.e2ee.enabled
        ? tr('', '已开启客户端端到端加密（E2EE · Server 仅盲存密文）', 'Client-side E2EE enabled (Server stores blind ciphertext only)')
        : tr('', '已关闭端到端加密（警告：建议使用默认 E2EE 防止服务端接触会话原文）', 'E2EE disabled (warning: keeping E2EE enabled is strongly recommended)'));
      emit();
    },
    togglePreUploadPrivacyScan() {
      state.e2ee = { ...(state.e2ee || {}), preUploadPrivacyScan: !(state.e2ee && state.e2ee.preUploadPrivacyScan) };
      toast(state.e2ee.preUploadPrivacyScan
        ? tr('', '已开启出机前本地隐私扫描提醒', 'Pre-upload local privacy scan enabled')
        : tr('', '已暂停出机前本地隐私扫描提醒', 'Pre-upload local privacy scan paused'));
      emit();
    },
    simulateSecretInSelectedSession() {
      const s = state.sessions.find((x) => x.id === state.selectedSessionId);
      if (!s || !s.local) return;
      s.messages.push({ id: `m-sec-${Date.now().toString().slice(-4)}`, role: 'user', time: simHMS().slice(0, 5), text: '本地报错贴了测试密钥 sk-live-99887766aabbccdd（用于验证出机前隐私预检拦截）' });
      s.hasUnsavedLocalChanges = true;
      s.privacyScanBlocked = false;
      toast(tr('', `已在会话 ${s.id} 注入疑似密钥样本，触发自动备份将演示本地隐私预检拦截`, `Injected test secret into ${s.id} to verify pre-upload privacy scan`));
      emit();
    },
    setAdminCidrMode(mode) {
      const next = mode === 'lan_vpn' ? 'lan_vpn' : 'loopback_only';
      state.serverAuth = {
        ...(state.serverAuth || {}),
        adminCidrMode: next,
        allowedCidrs: next === 'lan_vpn' ? ['127.0.0.1/32', '::1/128', '192.168.0.0/16', '100.64.0.0/10 (Tailscale)'] : ['127.0.0.1/32', '::1/128'],
      };
      toast(next === 'lan_vpn'
        ? tr('', '单端口 /admin/* 已放行内网与 Tailscale CIDR（仍强制管理员登录）', '/admin/* CIDR expanded to LAN & Tailscale (admin login still mandatory)')
        : tr('', '单端口 /admin/* 已收紧为仅本机回环 CIDR', '/admin/* CIDR restricted to loopback only'));
      emit();
    },
    toggleAdminSessionLock() {
      state.serverAuth = { ...(state.serverAuth || {}), sessionLocked: !(state.serverAuth && state.serverAuth.sessionLocked) };
      toast(state.serverAuth.sessionLocked
        ? tr('', '已锁定管理员会话（演示单端口 /admin/* 强制鉴权门禁）', 'Admin session locked (demonstrating mandatory /admin/* auth gate)')
        : tr('', '管理员 Passkey / 密码鉴权通过，已解锁控制台', 'Admin authenticated via Passkey / password'));
      emit();
    },

    // Repair #2: Atomic Activation Verified Strictly By SHA-256 Digest + Unified Clock (now >= expires => rejected!)
    activateMiniDevice(codeInput) {
      if (state.serverOffline) { toast(tr('', '当前离线，无法连接 Server 激活', 'Offline — cannot activate')); return; }
      const raw = (codeInput || '').trim();
      if (!raw) { toast(tr('', '请输入管理员交付的一次性激活码', 'Enter the one-time activation code from admin')); return; }
      const digest = global.TMSha256(raw);
      const now = getSimNowMs();

      // 1. Check active unredeemed digest first
      const activeMatch = state.clients.find((c) => c.activationCodeHash && c.activationCodeHash === digest);
      if (activeMatch) {
        if (activeMatch.status === 'revoked' || activeMatch.codeInvalidated) {
          toast(tr('', '401 · 该激活码已随设备撤销或重发而失效', '401 · Activation code invalidated'));
          return;
        }
        if (activeMatch.codeUsed) {
          toast(tr('', '401 · 该激活码已核销，拒绝重复激活', '401 · Activation code already redeemed'));
          return;
        }
        // Exact expiry boundary: now >= expires => REJECTED (matches clients.py `activate_until > now`)!
        if (!activeMatch.codeExpiresAtMs || now >= activeMatch.codeExpiresAtMs) {
          toast(tr('', `401 · 该激活码已到期（now ≥ ${global.TMFormatTime(activeMatch.codeExpiresAtMs)}），请管理员重发`, `401 · Activation code expired (now >= ${global.TMFormatTime(activeMatch.codeExpiresAtMs)})`));
          return;
        }

        // Atomic bind + redeem!
        activeMatch.usedCodeHashes = [...(activeMatch.usedCodeHashes || []), activeMatch.activationCodeHash];
        activeMatch.activationCodeHash = null;
        activeMatch.activationCode = '';
        activeMatch.codeUsed = true;
        activeMatch.status = 'active';
        activeMatch.pairedAtMs = now;
        activeMatch.lastHeartbeatAtMs = now;
        activeMatch.revision = (activeMatch.revision || 1) + 1;
        state.serverNoticeDot = true;
        activeMatch.sessionExpiresAtMs = now + 30 * DAY_MS;
        (activeMatch.generations || []).forEach((g) => { if (g.status !== 'retired') g.status = 'retired'; });
        const firstKey = issueGenerationOnServer(activeMatch, false);
        activeMatch.currentGen = firstKey.gen;
        activeMatch.pendingGen = null;
        activeMatch.pendingOpId = null;
        activeMatch.toolRotations = {};

        state.miniClientId = activeMatch.id;
        state.lastDeviceIdentityCheck = null;
        state.lastRotationError = null;
        state.lastRotationReceipt = null;

        // v0.0.1-r2 Unified Single Pairing: atomically issue scoped sync credential (if enabled) & auto-provision assigned CLI routes!
        let syncGranted = false;
        if (activeMatch.syncEnabled !== false) {
          issueSyncCredentialForDevice(activeMatch);
          syncGranted = true;
        } else {
          activeMatch.syncStatus = 'none';
          state.backupPairing.miniPaired = false;
        }
        const provisionedCount = syncAutoProvisionedRoutesForDevice(activeMatch);
        logDiag(`[ENROLL] dev=${activeMatch.id} gen=${firstKey.gen} sync=${syncGranted} auto_routes=${provisionedCount}`);
        toast(tr(
          '',
          `激活成功：已一次签发 Gen-${firstKey.gen} 网关 Key（7 天）、30 天设备会话${syncGranted ? '及 Sync 同步凭据' : ''}，并自动拉取 ${provisionedCount} 条授权托管线路`,
          `Activated "${activeMatch.name}": issued Gen-${firstKey.gen} (7d), 30d session${syncGranted ? ' & sync token' : ''}; auto-provisioned ${provisionedCount} managed routes`
        ));
        emit();
        return;
      }

      // 2. Give precise rejection for already-used or invalidated codes (without leaking valid codes!)
      const usedMatch = state.clients.find((c) => (c.usedCodeHashes || []).includes(digest));
      if (usedMatch) {
        toast(tr('', '401 · 该激活码已核销，拒绝重复激活', '401 · Activation code already redeemed; duplicate rejected'));
        return;
      }
      const invMatch = state.clients.find((c) => (c.invalidatedCodeHashes || []).includes(digest));
      if (invMatch) {
        toast(tr('', '401 · 该激活码已因重发或设备撤销而作废', '401 · Activation code invalidated by reissue or revoke'));
        return;
      }

      toast(tr('', '401 · 激活码无效或不存在，请向管理员核对最新一次性激活码', '401 · Invalid activation code'));
    },

    // Repair #1, #3 & Renewal Window: Strictly mirrors TraceMason-Service/accounts/clients.py:rotate (lines 136-153)
    startRotation(devId, opts) {
      const options = opts || {};
      const hasExplicitOp = Object.prototype.hasOwnProperty.call(options, 'operation');
      if (hasExplicitOp && (typeof options.operation !== 'string' || options.operation.length < 1 || options.operation.length > 128)) {
        const res = { ok: false, status: 400, code: 'invalid_operation', message: tr('', '缺少续领操作编号。', 'Missing renewal operation ID.') };
        state.lastRotationError = { status: 400, code: 'invalid_operation', time: simHMS(), message: res.message };
        toast(`400 invalid_operation · ${res.message}`);
        emit();
        return res;
      }

      const dev = state.clients.find((c) => c.id === devId);
      const nowSec = Math.floor(getSimNowMs() / 1000);

      // Purge expired pending generations before eligibility check (mirrors clients.py:143)
      if (dev && Array.isArray(dev.generations)) {
        const hadExpiredPending = dev.generations.some((g) => g.status === 'pending' && Math.floor(g.expiresAtMs / 1000) <= nowSec);
        if (hadExpiredPending) {
          dev.generations = dev.generations.filter((g) => !(g.status === 'pending' && Math.floor(g.expiresAtMs / 1000) <= nowSec));
          if (!dev.generations.some((g) => g.status === 'pending')) {
            dev.pendingGen = null;
            dev.pendingOpId = null;
            dev.toolRotations = {};
          }
        }
      }

      const opId = hasExplicitOp ? options.operation : `rot_${global.TMRandomToken('', 12)}`;
      const expectedGen = Object.prototype.hasOwnProperty.call(options, 'expectedGen')
        ? options.expectedGen
        : (dev ? dev.currentGen : 0);

      // Shared eligibility gate STRICTLY BEFORE issueGenerationOnServer or ANY CLI config write!
      const elig = getRotationEligibility(dev, { operation: opId, expectedGen });
      if (elig.replay) {
        state.lastRotationError = null;
        state.lastRotationReceipt = {
          ok: true, status: 200, idempotent: true, generation: elig.generation,
          opId: elig.opId, expiresAtMs: elig.expiresAtMs, time: simHMS(),
        };
        toast(tr('', `同一次续领重试幂等命中：返回已有待确认代次 Gen-${elig.generation} (op=${elig.opId})`, `Idempotent renewal retry returned existing pending Gen-${elig.generation}`));
        emit();
        return { ok: true, status: 200, idempotent: true, generation: elig.generation, expiresAtMs: elig.expiresAtMs, opId: elig.opId };
      }

      if (!elig.eligible) {
        state.lastRotationError = {
          status: elig.status,
          code: elig.code,
          time: simHMS(),
          message: elig.reason,
          earliestRenewAtMs: elig.earliestRenewAtMs,
          remainingSec: elig.remainingSec,
          needsReactivate: elig.code === 'invalid_session',
        };
        toast(`${elig.status} ${elig.code} · ${elig.reason}`);
        emit();
        return {
          ok: false,
          status: elig.status,
          code: elig.code,
          message: elig.reason,
          nowSec: elig.nowSec,
          expiresSec: elig.expiresSec,
          remainingSec: elig.remainingSec,
          earliestRenewSec: elig.earliestRenewSec,
          earliestRenewAtMs: elig.earliestRenewAtMs,
        };
      }

      state.lastRotationError = null;
      const pendingKey = issueGenerationOnServer(dev, true, opId);
      dev.pendingGen = pendingKey.gen;
      dev.pendingOpId = opId;
      dev.rotationExpectedRevision = dev.revision;
      dev.toolRotations = {};

      // Enumerate strictly from ON-DISK liveConfig bound to dev.id (NEVER from unapplied direct drafts!)
      const targets = getManagedLiveTargets(dev.id);
      for (const tgt of targets) {
        const isBusy = state.scenarios.rotationBusyTool === tgt.toolId;
        const tool = state.tools[tgt.toolId];
        if (!isBusy) {
          applyKeyToToolLiveConfig(tool, dev, pendingKey);
        }
        dev.toolRotations[tgt.toolId] = {
          toolId: tgt.toolId,
          accountId: tgt.accountId,
          configRevision: tool.configRevision,
          targetGen: pendingKey.gen,
          stage: isBusy ? 'deferred_busy' : 'written',
          cliVerified: false,
          auditConfirmed: false,
          verifyReqId: null,
          lastError: isBusy ? tr('', '检测到活动 CLI 会话，暂缓写入新凭据', 'Active CLI session detected; write deferred') : '',
        };
      }

      state.lastRotationReceipt = {
        ok: true, status: 200, idempotent: false, generation: pendingKey.gen,
        opId, expiresAtMs: pendingKey.expiresAtMs, time: simHMS(),
      };
      toast(targets.length
        ? tr('', `已续领 Gen-${dev.pendingGen} (op=${opId})，从 liveConfig 识别受管工具：${targets.map((x) => x.toolId).join('、')}`, `Renewed Gen-${dev.pendingGen} for live managed tools: ${targets.map((x) => x.toolId).join(', ')}`)
        : tr('', `已续领 Gen-${dev.pendingGen} (op=${opId})（当前零个受管 CLI，确认策略待产品决策，暂不退役旧代）`, `Renewed Gen-${dev.pendingGen} (0 live managed CLIs — policy TBD)`));
      emit();
      return { ok: true, status: 200, idempotent: false, generation: pendingKey.gen, expiresAtMs: pendingKey.expiresAtMs, opId };
    },
    rotationApplyToolAfterIdle(devId, toolId) {
      const dev = state.clients.find((c) => c.id === devId);
      const trState = dev?.toolRotations?.[toolId];
      const pendingKey = findPendingGeneration(dev);
      const tool = state.tools[toolId];
      if (!trState || !pendingKey || !tool) return;
      applyKeyToToolLiveConfig(tool, dev, pendingKey);
      trState.configRevision = tool.configRevision;
      trState.stage = 'written';
      trState.needsRewrite = false;
      trState.lastError = '';
      toast(tr('', `${toolId} 已空闲，已将 Gen-${dev.pendingGen} 写入磁盘 (rev ${tool.configRevision})`, `${toolId} idle; Gen-${dev.pendingGen} written (rev ${tool.configRevision})`));
      emit();
    },
    rotationVerifyToolCli(devId, toolId) {
      const dev = state.clients.find((c) => c.id === devId);
      const trState = dev?.toolRotations?.[toolId];
      const tool = state.tools[toolId];
      const pendingKey = findPendingGeneration(dev);
      if (!trState || !tool || !pendingKey) return;
      if (state.serverOffline) { toast(tr('', 'Server 离线，无法执行轮换验证', 'Server offline')); return; }

      const now = getSimNowMs();
      if (now >= pendingKey.expiresAtMs) {
        trState.stage = 'verify_failed';
        trState.cliVerified = false;
        trState.lastError = tr('', `待确认的 Gen-${pendingKey.gen} 凭据已到期，无法完成验证`, `Pending Gen-${pendingKey.gen} expired`);
        emit();
        return;
      }
      if (!tool.liveConfig || tool.liveConfig.mode !== 'managed' || tool.liveConfig.gatewayKeyHash !== pendingKey.keyHash) {
        trState.stage = 'verify_failed';
        trState.cliVerified = false;
        trState.lastError = tr('', `${toolId} 当前磁盘 liveConfig 未携带目标代次 Gen-${pendingKey.gen} 凭据`, `${toolId} liveConfig does not carry target Gen-${pendingKey.gen} key`);
        emit();
        return;
      }

      const reqId = nextReqId();
      if (state.scenarios.rotationFailTool === toolId) {
        trState.stage = 'verify_failed';
        trState.cliVerified = false;
        trState.auditConfirmed = false;
        trState.verifyReqId = reqId;
        trState.lastError = tr('', `CLI 回复校验失败 (${reqId})，旧代 Gen-${dev.currentGen} 保持有效，可单独重试 ${toolId}`, `CLI verification failed (${reqId}); keeping Gen-${dev.currentGen}. Retry ${toolId}.`);
        toast(tr('', `${toolId} Gen-${trState.targetGen} 验证失败，旧代保持生效`, `${toolId} verification failed; old gen kept active`));
        emit();
        return;
      }

      trState.stage = 'cli_verified';
      trState.cliVerified = true;
      trState.verifyReqId = reqId;
      trState.lastError = '';
      state.metrics.gatewayAttempts += 1;
      state.metrics.gatewayForwarded += 1;
      state.metrics.gatewayUpstreamResponses += 1;
      state.gatewayAudits.unshift({
        reqId, time: simHMS(), deviceId: dev.id, tool: toolId,
        accountId: trState.accountId, keyGen: trState.targetGen,
        disposition: 'allowed', rule: 'rotation.verify', riskCategory: tr('', '轮换验证', 'Rotation Verify'),
        actionSummary: `Gen-${trState.targetGen} ${toolId} CLI 回复验证通过（configRev=${trState.configRevision}）`, upstreamCalls: 1, rawStored: false,
      });
      state.serverNoticeDot = true;
      toast(tr('', `${toolId} CLI 回复验证通过 (${reqId} · Gen-${trState.targetGen})，待服务端审计确认`, `${toolId} CLI reply verified (${reqId}); awaiting audit confirm`));
      emit();
    },
    rotationConfirmToolAudit(devId, toolId) {
      const dev = state.clients.find((c) => c.id === devId);
      const trState = dev?.toolRotations?.[toolId];
      if (!trState || !trState.cliVerified || !trState.verifyReqId) return;
      // Strictly match the audit record for THIS device, tool, reqId, and targetGen!
      const auditMatch = state.gatewayAudits.find((g) => (
        g.reqId === trState.verifyReqId
        && g.deviceId === dev.id
        && g.tool === toolId
        && g.keyGen === trState.targetGen
        && g.disposition !== 'blocked'
      ));
      if (!auditMatch) {
        toast(tr('', `未在服务端审计中匹配到 ${toolId} 的 Gen-${trState.targetGen} 请求 (${trState.verifyReqId})`, `No matching Gen-${trState.targetGen} audit found for ${toolId}`));
        return;
      }
      trState.stage = 'audit_confirmed';
      trState.auditConfirmed = true;
      toast(tr('', `${toolId} 服务端审计已关联确认 (${auditMatch.reqId} · Gen-${trState.targetGen})`, `${toolId} audit confirmed (${auditMatch.reqId})`));
      emit();
    },
    rotationRetireOldGen(devId) {
      const dev = state.clients.find((c) => c.id === devId);
      if (!dev || !dev.pendingGen) return;
      // Repair #1: Confirmation checks device session!
      const sessCheck = validateDeviceSession(dev);
      if (!sessCheck.ok) {
        state.lastRotationError = { code: sessCheck.code, time: simHMS(), message: sessCheck.reason, needsReactivate: true };
        toast(`${sessCheck.code} · ${sessCheck.reason}`);
        emit();
        return;
      }
      if (dev.rotationExpectedRevision !== null && dev.revision !== dev.rotationExpectedRevision) {
        toast(tr('', '409 · 设备授权在轮换期间已变更，请重新检查状态', '409 · Device revision changed during rotation'));
        return;
      }
      const pendingKey = findPendingGeneration(dev);
      const now = getSimNowMs();
      if (!pendingKey || now >= pendingKey.expiresAtMs) {
        toast(tr('', '409 · 待确认新代凭据已失效或到期，无法退役旧代', '409 · Pending generation expired or missing'));
        return;
      }

      // Repair #3: Re-verify liveConfig on disk BEFORE retiring old generation!
      const liveTargets = getManagedLiveTargets(dev.id);
      if (liveTargets.length === 0 && Object.keys(dev.toolRotations).length === 0) {
        toast(tr('', '零受管 CLI 的轮换确认规则仍为待定产品决策，暂不自动退役旧代', '0-CLI rotation confirmation rule is TBD; old gen not retired'));
        return;
      }

      let driftFound = false;
      for (const tgt of liveTargets) {
        const rec = dev.toolRotations[tgt.toolId];
        if (!rec) {
          // A new tool became managed on disk after startRotation! Add it and block retirement.
          const tool = state.tools[tgt.toolId];
          applyKeyToToolLiveConfig(tool, dev, pendingKey);
          dev.toolRotations[tgt.toolId] = {
            toolId: tgt.toolId, accountId: tgt.accountId, configRevision: tool.configRevision, targetGen: pendingKey.gen,
            stage: 'written', cliVerified: false, auditConfirmed: false, verifyReqId: null, needsRewrite: false,
            lastError: tr('', '确认前重新核对发现该工具新切入托管线路，已写入新代，请补充 CLI 验证与审计确认', 'Newly live managed tool detected during pre-confirm check; verify before retiring'),
          };
          driftFound = true;
        } else if (rec.stage === 'deferred_busy') {
          // Intentionally still on old generation waiting for idle CLI — NEVER clobber deferred_busy!
          continue;
        } else if (tgt.configRevision !== rec.configRevision || tgt.gatewayKeyGen !== rec.targetGen) {
          rec.cliVerified = false;
          rec.auditConfirmed = false;
          rec.stage = 'needs_rewrite';
          rec.needsRewrite = true;
          rec.lastError = tr('', `确认前重新核对发现 ${tgt.toolId} 磁盘配置已变化（rev ${rec.configRevision} → ${tgt.configRevision}，Gen-${tgt.gatewayKeyGen}），请重新写入 Gen-${rec.targetGen} 并验证`, `${tgt.toolId} liveConfig changed before confirm; rewrite Gen-${rec.targetGen} and re-verify`);
          driftFound = true;
        }
      }
      if (driftFound) {
        toast(tr('', '确认前重新核对 liveConfig 发现变化，已阻止退役旧代，请补齐受影响工具验证', 'liveConfig changed before confirm — retirement blocked'));
        emit();
        return;
      }

      const entries = Object.values(dev.toolRotations);
      if (!entries.every((e) => e.cliVerified && e.auditConfirmed)) {
        toast(tr('', '仍有受管工具未完成 CLI 回复验证与服务端审计确认，旧代保持有效', 'Some managed tools not verified & audit-confirmed; old gen kept active'));
        return;
      }

      const oldGen = dev.currentGen;
      // Mark previous active generation as RETIRED (preserving original expiresAtMs so unexpired-retired test works!)
      (dev.generations || []).forEach((g) => {
        if (g.status === 'active') g.status = 'retired';
      });
      pendingKey.status = 'active';
      pendingKey.op = null;
      dev.currentGen = pendingKey.gen;
      dev.pendingGen = null;
      dev.pendingOpId = null;
      dev.rotationExpectedRevision = null;
      dev.toolRotations = {};
      state.lastRotationError = null;
      state.lastRotationReceipt = null;
      toast(tr('', `全部受管工具已核验，正式启用 Gen-${dev.currentGen} 并退役 Gen-${oldGen}`, `All managed tools verified; Gen-${dev.currentGen} active, Gen-${oldGen} retired`));
      emit();
    },

    // --- 5. Backup Pairing ---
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
      if (!tok || tok !== state.backupPairing.serverToken) {
        toast(tr('', '备份配对凭据无效，请到 Server「设置 → 备份服务配对」重新复制', 'Invalid pairing token. Copy the current token from Server Settings → Backup Pairing.'));
        return;
      }
      state.backupPairing.miniPaired = true;
      state.backupPairing.lastSync = simHMS();
      const boundDev = state.miniClientId ? state.clients.find((c) => c.id === state.miniClientId) : null;
      if (boundDev && boundDev.status === 'active') {
        issueSyncCredentialForDevice(boundDev);
      }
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

    // --- 5B. v0.0.1-r2 Configurable Auto-Backup Policy & Canonical Workspace Mapping ---
    updateAutoBackupConfig(patch) {
      state.autoBackup = { ...(state.autoBackup || {}), ...(patch || {}) };
      logDiag(`[AUTOBACKUP] cfg enabled=${state.autoBackup.enabled} sessions=${state.autoBackup.includeSessions} skills=${state.autoBackup.includeSkills} trigger=${state.autoBackup.triggerMode}`);
      toast(tr('', '自动备份策略已更新', 'Auto-backup policy updated'));
      emit();
    },
    toggleExcludedWorkspace(wsId) {
      const ab = state.autoBackup || { excludedWorkspaces: [] };
      const set = new Set(ab.excludedWorkspaces || []);
      if (set.has(wsId)) set.delete(wsId);
      else set.add(wsId);
      ab.excludedWorkspaces = [...set];
      state.autoBackup = ab;
      toast(tr('', '工作区自动备份排除名单已更新', 'Workspace auto-backup exclusion updated'));
      emit();
    },
    updateWorkspaceLocalPath(wsId, newPath) {
      const clean = (newPath || '').trim();
      if (!clean) { toast(tr('', '本机工作区路径不能为空', 'Local workspace path cannot be empty')); return; }
      const ws = (state.workspaces || []).find((w) => w.id === wsId);
      if (!ws) return;
      ws.localPath = clean;
      ws.mapped = true;
      state.sessions.forEach((s) => {
        if ((s.workspaceId || `ws-${s.project}`) === wsId) s.dir = clean;
      });
      toast(tr('', `工作区「${ws.name}」本机路径已映射至 ${clean}`, `Mapped workspace "${ws.name}" to ${clean}`));
      emit();
    },
    runAutoBackupNow() {
      if (state.serverOffline) {
        toast(tr('', 'Server 当前离线，自动备份队列将在联网后重试', 'Server offline — auto-backup queue paused until online'));
        return { ok: false, reason: 'offline', syncedSessions: 0, conflicts: 0, syncedSkills: 0, skippedConflictedSkills: 0 };
      }
      if (!state.backupPairing.miniPaired) {
        toast(tr('', '尚未开通同步凭据，请先在「设置 → 设备与服务器」完成一键授权或配对', 'Sync credential not active — authorize in Settings → Devices & Server'));
        return { ok: false, reason: 'unpaired', syncedSessions: 0, conflicts: 0, syncedSkills: 0, skippedConflictedSkills: 0 };
      }
      const ab = state.autoBackup || { enabled: true, includeSessions: true, includeSkills: true, excludedWorkspaces: [] };
      const excluded = new Set(ab.excludedWorkspaces || []);
      const devName = state.clients.find((c) => c.id === state.miniClientId)?.name || 'MacBook Pro';
      let syncedSessions = 0;
      let conflicts = 0;
      let privacyBlocked = 0;
      let syncedSkills = 0;
      let skippedConflictedSkills = 0;
      const e2eeOn = !!(state.e2ee && state.e2ee.enabled);
      const scanOn = !!(state.e2ee && state.e2ee.preUploadPrivacyScan);

      if (ab.includeSessions) {
        for (const s of state.sessions) {
          const wsId = s.workspaceId || `ws-${s.project}`;
          if (!s.local || !s.hasUnsavedLocalChanges || excluded.has(wsId)) continue;
          if (scanOn && hasHighRiskSecretInSession(s)) {
            s.privacyScanBlocked = true;
            privacyBlocked += 1;
            continue;
          }
          s.privacyScanBlocked = false;
          const payloadHash = global.TMMessageHash(s.messages);
          const expectedBase = s.lastSeenRemoteVersion || 0;
          const latest = s.backupVersions.length ? s.backupVersions[s.backupVersions.length - 1] : null;
          const serverVersion = latest ? latest.rev : 0;

          if (latest && latest.contentHash === payloadHash) {
            s.cloud = true;
            s.remoteLatestVersion = serverVersion;
            s.lastSeenRemoteVersion = serverVersion;
            s.hasUnsavedLocalChanges = false;
            s.lastBackupConflict = null;
            s.e2eeEncrypted = e2eeOn;
            s.lastBackupReceipt = { rev: serverVersion, idempotent: true, base: expectedBase, e2ee: e2eeOn, time: simHMS() };
            syncedSessions += 1;
          } else if (expectedBase !== serverVersion) {
            s.lastBackupConflict = {
              expectedBase,
              actualRemoteLatest: serverVersion,
              remoteDevice: latest ? latest.device : '另一台设备',
              remoteTime: latest ? latest.time : '',
              remoteMsgCount: latest ? latest.msgCount : 0,
            };
            conflicts += 1;
          } else {
            const nextRev = serverVersion + 1;
            s.backupVersions.push({
              rev: nextRev, time: simYMDHM(), device: devName,
              msgCount: s.messages.length, contentHash: payloadHash, e2ee: e2eeOn,
              messages: JSON.parse(JSON.stringify(s.messages)),
            });
            s.cloud = true;
            s.remoteLatestVersion = nextRev;
            s.lastSeenRemoteVersion = nextRev;
            s.hasUnsavedLocalChanges = false;
            s.lastBackupConflict = null;
            s.e2eeEncrypted = e2eeOn;
            s.lastBackupReceipt = { rev: nextRev, idempotent: false, base: expectedBase, e2ee: e2eeOn, time: simHMS() };
            syncedSessions += 1;
          }
        }
      }

      if (ab.includeSkills) {
        for (const sk of state.skills) {
          const baseRev = sk.baseRev ?? sk.localRev ?? 1;
          const remoteRev = sk.remoteRev ?? 1;
          if (sk.nameConflict || baseRev !== remoteRev) {
            sk.lastSyncConflict = { status: 409, baseRev, remoteRev };
            skippedConflictedSkills += 1;
            continue;
          }
          if (sk.localHash !== sk.remoteHash) {
            const nextRemoteRev = remoteRev + 1;
            sk.remoteVer = sk.localVer;
            sk.remoteContent = sk.localContent;
            sk.remoteHash = global.TMHash(sk.remoteContent);
            sk.remoteRev = nextRemoteRev;
            sk.baseRev = nextRemoteRev;
            sk.lastSyncConflict = null;
            sk.e2eeEncrypted = e2eeOn;
            sk.source = 'both';
            sk.comparedHashes = { localHash: sk.localHash, remoteHash: sk.remoteHash };
            syncedSkills += 1;
          }
        }
      }

      if (state.e2ee) state.e2ee.lastBlockedSecrets = privacyBlocked;
      const summary = tr(
        '',
        `本次${e2eeOn ? ' E2EE 盲密文' : ''}增量同步：会话 +${syncedSessions}${conflicts ? `（409 冲突保留 ${conflicts}）` : ''}${privacyBlocked ? `（隐私预检拦停 ${privacyBlocked}）` : ''}，技能 +${syncedSkills}${skippedConflictedSkills ? `（409/同名冲突跳过 ${skippedConflictedSkills}）` : ''}`,
        `Auto-backup (${e2eeOn ? 'E2EE' : 'plain'}): +${syncedSessions} sessions${conflicts ? ` (${conflicts} 409)` : ''}${privacyBlocked ? ` (${privacyBlocked} privacy-held)` : ''}, +${syncedSkills} skills${skippedConflictedSkills ? ` (${skippedConflictedSkills} conflicts skipped)` : ''}`
      );
      state.autoBackup.lastAutoRunAt = simHMS();
      state.autoBackup.lastAutoSummary = summary;
      state.backupPairing.lastSync = simHMS();
      logDiag(`[AUTOBACKUP] e2ee=${e2eeOn} sessions=${syncedSessions} conflicts=${conflicts} privacy_blocked=${privacyBlocked} skills=${syncedSkills} skipped=${skippedConflictedSkills}`);
      toast(summary);
      emit();
      return { ok: true, e2ee: e2eeOn, syncedSessions, conflicts, privacyBlocked, syncedSkills, skippedConflictedSkills };
    },

    // --- 6. Sessions (Repair #4: Monotonic Server Version, Idempotency & HTTP 409 Optimistic Concurrency) ---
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
      const latest = s.backupVersions[s.backupVersions.length - 1];
      if (latest) {
        s.messages = JSON.parse(JSON.stringify(latest.messages));
        s.remoteLatestVersion = latest.rev;
        s.lastSeenRemoteVersion = latest.rev;
      }
      s.local = true;
      s.restoredFromVersion = null;
      s.hasUnsavedLocalChanges = false;
      s.lastBackupConflict = null;
      s.resumeStep = { stage: 'fetched', error: '' };
      toast(tr('', `已取回远端最新 v${s.remoteLatestVersion} 并落盘至 ${s.dir}，可启动 ${s.tool} 继续`, `Downloaded remote latest v${s.remoteLatestVersion} to ${s.dir}`));
      emit();
    },
    launchSessionCli(sessId) {
      const s = state.sessions.find((x) => x.id === sessId);
      if (!s) return;
      if (!s.local) { actions.fetchRemoteSession(sessId); return; }
      const tool = state.tools[s.tool];
      if (!tool.cliInstalled || state.scenarios.cliLaunchFail) {
        s.resumeStep = { stage: 'cli_failed', error: tr('', `本机未检测到 ${tool.name} 可执行文件或启动失败（会话文件已保留在本机），请安装后单独重试启动`, `${tool.name} CLI missing or failed to launch (local session kept intact).`) };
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
      s.messages.push({ id: `m-new-${n}`, role: 'user', time: simHMS().slice(0, 5), text: `补充第 ${n} 轮排查记录（基于恢复/编辑后的本地改动）。` });
      s.hasUnsavedLocalChanges = true;
      s.lastBackupReceipt = null;
      toast(tr('', `已新增本机消息（本地有待备份修改；上次所见远端基准 v${s.lastSeenRemoteVersion}）`, `Added local message (unsaved local changes; base v${s.lastSeenRemoteVersion})`));
      emit();
    },
    // Mirrors TraceMason-Service/backup/routes.py:92-101!
    backupSession(sessId) {
      if (state.serverOffline) { toast(tr('', 'Server 离线，无法上传备份', 'Server offline — cannot back up')); return; }
      if (!state.backupPairing.miniPaired) { actions.redirectBackupPairing('sessions', sessId); return; }
      const s = state.sessions.find((x) => x.id === sessId);
      if (!s) return;

      const payloadHash = global.TMMessageHash(s.messages);
      const expectedBase = s.lastSeenRemoteVersion || 0;
      const latest = s.backupVersions.length ? s.backupVersions[s.backupVersions.length - 1] : null;
      const serverVersion = latest ? latest.rev : 0;

      // 1. Idempotency: same content as latest server revision returns same revision (backup/routes.py:94-95)!
      if (latest && latest.contentHash === payloadHash) {
        s.cloud = true;
        s.remoteLatestVersion = serverVersion;
        s.lastSeenRemoteVersion = serverVersion;
        s.hasUnsavedLocalChanges = false;
        s.lastBackupConflict = null;
        s.lastBackupReceipt = { rev: serverVersion, idempotent: true, base: expectedBase, time: simHMS() };
        toast(tr('', `同内容幂等命中：服务端返回同一版本 v${serverVersion}（未重复递增）`, `Idempotent retry: Server returned same version v${serverVersion}`));
        emit();
        return;
      }

      // 2. Optimistic Concurrency Conflict: base != serverVersion => HTTP 409 Conflict (backup/routes.py:96-97)!
      if (expectedBase !== serverVersion) {
        s.lastBackupConflict = {
          expectedBase,
          actualRemoteLatest: serverVersion,
          remoteDevice: latest ? latest.device : '另一台设备',
          remoteTime: latest ? latest.time : '',
          remoteMsgCount: latest ? latest.msgCount : 0,
        };
        toast(tr('', `HTTP 409 冲突：另一设备已将远端推进至 v${serverVersion}（本机基准 v${expectedBase}），请先重新比较！`, `HTTP 409 Conflict: remote is at v${serverVersion} (your base v${expectedBase}). Re-compare first!`));
        emit();
        return;
      }

      // 3. Monotonic Server Allocation: serverVersion + 1 (keeps all historical versions intact!)
      const nextRev = serverVersion + 1;
      const devName = state.clients.find((c) => c.id === state.miniClientId)?.name || 'MacBook Pro';
      s.backupVersions.push({
        rev: nextRev,
        time: simYMDHM(),
        device: devName,
        msgCount: s.messages.length,
        contentHash: payloadHash,
        messages: JSON.parse(JSON.stringify(s.messages)),
      });
      s.cloud = true;
      s.remoteLatestVersion = nextRev;
      s.lastSeenRemoteVersion = nextRev;
      s.hasUnsavedLocalChanges = false;
      s.lastBackupConflict = null;
      s.lastBackupReceipt = { rev: nextRev, idempotent: false, base: expectedBase, time: simHMS() };
      toast(tr('', `备份成功：服务端分配新版本 v${nextRev}（携带基准 v${expectedBase}，历史版本全部保留）`, `Backed up: Server allocated v${nextRev} (base v${expectedBase}; all history preserved)`));
      emit();
    },
    // Review Bar helper: Simulate another device committing a newer version behind local client's back
    simulateOtherDeviceSessionBackup(sessId) {
      const targetId = sessId || state.selectedSessionId;
      const s = state.sessions.find((x) => x.id === targetId);
      if (!s) return;
      const latest = s.backupVersions.length ? s.backupVersions[s.backupVersions.length - 1] : null;
      const serverVersion = latest ? latest.rev : 0;
      const nextRev = serverVersion + 1;
      const remoteMsgs = JSON.parse(JSON.stringify(latest ? latest.messages : s.messages));
      remoteMsgs.push({ id: `m-peer-${nextRev}`, role: 'user', time: simHMS().slice(0, 5), text: `[Mac mini 抢先提交] 远端设备已写入版本 v${nextRev} 的新对话内容。` });
      s.backupVersions.push({
        rev: nextRev,
        time: simYMDHM(),
        device: 'Mac mini（其他设备）',
        msgCount: remoteMsgs.length,
        contentHash: global.TMMessageHash(remoteMsgs),
        messages: remoteMsgs,
      });
      s.cloud = true;
      s.remoteLatestVersion = nextRev;
      // Intentionally DO NOT advance s.lastSeenRemoteVersion so Client's next backup triggers HTTP 409!
      toast(tr('', `已模拟「Mac mini」抢先提交会话 ${s.id} 至远端 v${nextRev}（本机所见基准仍为 v${s.lastSeenRemoteVersion}）`, `Simulated concurrent commit by Mac mini to v${nextRev} (local base still v${s.lastSeenRemoteVersion})`));
      emit();
    },
    openSessionConflictCompare(sessId) {
      const s = state.sessions.find((x) => x.id === sessId);
      if (!s) return;
      const latest = s.backupVersions[s.backupVersions.length - 1];
      state.drawer = {
        type: 'session-conflict-compare',
        sessId: s.id,
        expectedBase: s.lastSeenRemoteVersion,
        remoteLatestRev: s.remoteLatestVersion,
        remoteDevice: latest ? latest.device : '其他设备',
        remoteTime: latest ? latest.time : '',
        localMessages: JSON.parse(JSON.stringify(s.messages)),
        remoteMessages: latest ? JSON.parse(JSON.stringify(latest.messages)) : [],
      };
      emit();
    },
    resolveSessionConflict(sessId, choice) {
      const s = state.sessions.find((x) => x.id === sessId);
      if (!s) return;
      const latest = s.backupVersions[s.backupVersions.length - 1];
      if (choice === 'adopt-remote' && latest) {
        s.messages = JSON.parse(JSON.stringify(latest.messages));
        s.lastSeenRemoteVersion = latest.rev;
        s.restoredFromVersion = latest.rev;
        s.hasUnsavedLocalChanges = false;
        s.lastBackupConflict = null;
        toast(tr('', `已采用远端最新版本 v${latest.rev}`, `Adopted remote latest v${latest.rev}`));
      } else if (choice === 'rebase-local') {
        s.lastSeenRemoteVersion = s.remoteLatestVersion;
        s.lastBackupConflict = null;
        s.hasUnsavedLocalChanges = true;
        toast(tr('', `已确认差异并将基准更新为 v${s.lastSeenRemoteVersion}，现在可提交本地改动为 v${s.remoteLatestVersion + 1}`, `Rebased to v${s.lastSeenRemoteVersion}; ready to submit as v${s.remoteLatestVersion + 1}`));
      }
      state.drawer = null;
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
        remoteLatestVersion: s.remoteLatestVersion,
        lastSeenRemoteVersion: s.lastSeenRemoteVersion,
        currentMsgCount: s.messages.length,
        hasUnsavedLocal: !!s.hasUnsavedLocalChanges,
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
          remoteLatestVersion: 0,
          lastSeenRemoteVersion: 0,
          restoredFromVersion: null,
          hasUnsavedLocalChanges: true,
          lastBackupConflict: null,
          lastBackupReceipt: null,
          backupVersions: [],
        });
      }
      // Repair #4: Restore replaces local messages & sets restoredFromVersion, KEEPING remoteLatestVersion, lastSeenRemoteVersion, and all historical backupVersions intact!
      s.messages = JSON.parse(JSON.stringify(bv.messages));
      s.restoredFromVersion = bv.rev;
      const latest = s.backupVersions[s.backupVersions.length - 1];
      s.hasUnsavedLocalChanges = latest ? (global.TMMessageHash(s.messages) !== latest.contentHash) : true;
      s.lastBackupConflict = null;
      s.lastBackupReceipt = null;
      state.drawer = null;
      toast(keepLocalCopy
        ? tr('', `已保留本地副本，并将本机内容还原自历史版本 v${bv.rev}（远端最新仍为 v${s.remoteLatestVersion}）`, `Kept local copy and restored v${bv.rev} (remote latest remains v${s.remoteLatestVersion})`)
        : tr('', `已将本机内容还原自历史版本 v${bv.rev}（远端最新仍为 v${s.remoteLatestVersion}，v1..v${s.remoteLatestVersion} 仍可取回）`, `Restored from v${bv.rev} (remote latest remains v${s.remoteLatestVersion})`));
      emit();
    },
    addSessionCorrection(sessId, msgId, text, targetSkillId) {
      const clean = (text || '').trim();
      if (!clean) { toast(tr('', '请输入具体的纠正意见，不能提交空白', 'Correction text cannot be empty')); return; }
      const s = state.sessions.find((x) => x.id === sessId);
      if (!s) return;
      s.corrections.push({
        id: 'cor-' + Date.now(), targetMsgId: msgId, text: clean,
        targetSkillId: targetSkillId || null,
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

    // --- 7. Skills ---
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
    openSkillCompareDrawer(skillId) {
      const sk = state.skills.find((x) => x.id === skillId);
      if (!sk) return;
      sk.comparedHashes = { localHash: sk.localHash, remoteHash: sk.remoteHash };
      state.drawer = {
        type: 'skill-compare',
        skillId: sk.id,
        direction: 'pull',
        expectedLocalHash: sk.localHash,
        expectedRemoteHash: sk.remoteHash,
      };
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
      if (state.serverOffline) { toast(tr('', 'Server 已断开，两侧内容均未修改', 'Server offline; neither side modified')); return; }
      if (!state.backupPairing.miniPaired) { actions.redirectBackupPairing('skills', skillId); return; }
      if (!sk.comparedHashes) { toast(tr('', '请先点击「比较版本」核对差异后再同步', 'Compare local vs remote versions first')); return; }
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
        id: newId, name: `${sk.name}-remote-copy`,
        summary: sk.summary || '从远端另存的独立副本',
        applicableTools: sk.applicableTools || ['codex', 'claude', 'gemini'],
        dir: `${sk.dir}-remote-copy`, source: 'local',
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
      if (scanState === 'empty') state.selectedSkillId = null;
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
          summary: `用于规模检索与列表滚动验证的团队规范 #${i}`,
          applicableTools: ['codex', 'claude', 'gemini'],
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

  function resolveRouteForPreview(route) {
    if (!route || route.mode !== 'managed') return route;
    const dev = state.miniClientId ? state.clients.find((c) => c.id === state.miniClientId) : null;
    const activeKey = dev && dev.status === 'active' ? findActiveGeneration(dev) : null;
    if (dev && activeKey) {
      return { ...route, deviceId: dev.id, gatewayKeyGen: activeKey.gen, gatewayKeyHash: activeKey.keyHash, token: activeKey.tokenMasked, hasCredential: true };
    }
    return { ...route, token: '(unbound)', hasCredential: false };
  }

  global.TM = {
    getState: () => state,
    actions,
    getSimNowMs,
    buildToolFiles,
    resolveRouteForPreview,
    buildUnifiedDiff,
    hasPendingDraft,
    getManagedLiveTargets,
    getManagedToolIds,
    getRotationEligibility,
    getAutoBackupPendingSummary,
    getClientPairingStatus,
    syncAutoProvisionedRoutesForDevice,
    findActiveGeneration,
    findPendingGeneration,
    tr,
    toast,
    subscribe(fn) { listeners.add(fn); },
    subscribeDrawerPatch(fn) { drawerPatchListeners.add(fn); },
  };
})(window);
