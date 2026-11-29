const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const path = require('path');

const DIR = path.resolve(__dirname, '../design/gemini-vision');

function createHarness(storageBacking) {
  const store = storageBacking || new Map();
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };
  const timers = [];
  const ctx = {
    window: null,
    console,
    Date,
    Math,
    JSON,
    Set,
    Map,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Uint8Array,
    Int32Array,
    DataView,
    encodeURIComponent,
    unescape,
    navigator: { language: 'zh-CN' },
    localStorage,
    document: {
      documentElement: { classList: { toggle() {} } },
      getElementById: () => null,
    },
    setTimeout: (fn, ms) => {
      const id = timers.length + 1;
      timers.push({ id, fn, ms, cleared: false });
      return id;
    },
    clearTimeout: (id) => {
      const t = timers.find((x) => x.id === id);
      if (t) t.cleared = true;
    },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const file of ['i18n.js', 'mock-data.js', 'state.js', 'client-views.js', 'service-views.js']) {
    vm.runInContext(fs.readFileSync(path.join(DIR, file), 'utf8'), ctx, { filename: file });
  }
  return {
    ctx,
    store,
    flushTimers: () => {
      const due = timers.filter((t) => !t.cleared);
      due.sort((a, b) => a.ms - b.ms);
      for (const t of due) {
        if (!t.cleared) { t.cleared = true; t.fn(); }
      }
    },
  };
}

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS [${passed}]: ${name}`);
}

// =========================================================================
// REPAIR 1: Credential Expiry & Unified Simulated Clock (Session vs 7-Day Key vs Retired Key)
// =========================================================================
test('1A. Session-only expiry rejects identity query & renewal, while valid gateway key STILL forwards model requests', () => {
  const { ctx } = createHarness();
  const { TM } = ctx;
  // Switch Codex to managed route
  TM.actions.applyRouteSwitch('codex', 'rt-codex-managed');
  assert.strictEqual(TM.getState().tools.codex.liveConfig.mode, 'managed');
  assert.strictEqual(TM.getState().tools.codex.liveConfig.gatewayKeyGen, 1);

  // Trigger session-only expiry (now >= sessionExpiresAtMs, active key still valid)
  TM.actions.triggerSessionOnlyExpired();
  const dev = TM.getState().clients.find((c) => c.id === 'dev-0001');
  assert.ok(TM.getSimNowMs() >= dev.sessionExpiresAtMs);
  assert.ok(TM.getSimNowMs() < TM.findActiveGeneration(dev).expiresAtMs);

  // Identity query MUST fail
  TM.actions.queryDeviceIdentity();
  assert.strictEqual(TM.getState().lastDeviceIdentityCheck.ok, false);
  assert.strictEqual(TM.getState().lastDeviceIdentityCheck.code, '401');

  // Renewal MUST fail
  TM.actions.startRotation('dev-0001');
  assert.strictEqual(dev.pendingGen, null);
  assert.strictEqual(TM.getState().lastRotationError.code, 'invalid_session');
  assert.strictEqual(TM.getState().lastRotationError.status, 401);

  // Model forwarding with valid Gen-1 gateway key MUST SUCCEED!
  const beforeUp = TM.getState().metrics.gatewayUpstreamResponses;
  TM.actions.runCliVerify('codex', 'normal');
  assert.strictEqual(TM.getState().tools.codex.lastVerify.ok, true);
  assert.strictEqual(TM.getState().metrics.gatewayUpstreamResponses, beforeUp + 1);
});

test('1B. Gateway-key-only expiry rejects model request with 0 upstream calls, while valid session STILL allows renewal', () => {
  const { ctx } = createHarness();
  const { TM } = ctx;
  TM.actions.applyRouteSwitch('codex', 'rt-codex-managed');

  // Trigger gateway-key-only expiry (now >= key.expiresAtMs, session still valid)
  TM.actions.triggerGatewayKeyOnlyExpired();
  const beforeUp = TM.getState().metrics.gatewayUpstreamResponses;
  TM.actions.runCliVerify('codex', 'normal');
  assert.strictEqual(TM.getState().tools.codex.lastVerify.ok, false);
  assert.strictEqual(TM.getState().tools.codex.lastVerify.upstreamDelta, 0);
  assert.strictEqual(TM.getState().tools.codex.lastVerify.recoveryAction, 'open-device-settings');
  assert.strictEqual(TM.getState().metrics.gatewayUpstreamResponses, beforeUp);

  // Valid session CAN start renewal!
  TM.actions.startRotation('dev-0001');
  const dev = TM.getState().clients.find((c) => c.id === 'dev-0001');
  assert.strictEqual(dev.pendingGen, 2);
});

test('1C. Retired old gateway key is rejected with 0 upstream calls EVEN IF not yet expired', () => {
  const { ctx } = createHarness();
  const { TM } = ctx;
  TM.actions.applyRouteSwitch('codex', 'rt-codex-managed');
  TM.actions.injectRetiredUnexpiredKeyToSelectedTool();

  const dev = TM.getState().clients.find((c) => c.id === 'dev-0001');
  const retired = dev.generations.find((g) => g.status === 'retired');
  assert.ok(retired && TM.getSimNowMs() < retired.expiresAtMs, 'retired key must have future expiry');

  const beforeUp = TM.getState().metrics.gatewayUpstreamResponses;
  TM.actions.runCliVerify('codex', 'normal');
  assert.strictEqual(TM.getState().tools.codex.lastVerify.ok, false);
  assert.strictEqual(TM.getState().tools.codex.lastVerify.upstreamDelta, 0);
  assert.ok(TM.getState().tools.codex.lastVerify.message.includes('已退役'));
  assert.strictEqual(TM.getState().metrics.gatewayUpstreamResponses, beforeUp);
});

// =========================================================================
// REPAIR 2: One-Time Activation Code Digest Persistence Across Reload
// =========================================================================
test('2A. Admin issues code -> reload (plaintext absent from localStorage!) -> original code activates once -> duplicate rejected', () => {
  const sharedStore = new Map();
  const h1 = createHarness(sharedStore);
  h1.ctx.TM.actions.createClientDevice('MacBook Air QA', ['acct-a', 'acct-b']);
  const created = h1.ctx.TM.getState().clients[0];
  const issuedCode = created.activationCode;
  assert.ok(issuedCode && issuedCode.startsWith('tma_') && issuedCode.length >= 24, 'high-entropy code issued');
  assert.ok(created.activationCodeHash && created.activationCodeHash.length === 64, 'SHA-256 digest stored');

  // Verify raw plaintext activation code AND backup pairing secret are NOT in localStorage!
  const rawJson = sharedStore.get('tracemason_v001_clean_state_v4');
  assert.ok(rawJson, 'state persisted');
  assert.strictEqual(rawJson.includes(issuedCode), false, 'raw activationCode MUST NOT be in localStorage');
  assert.strictEqual(rawJson.includes('BKP-PAIR-9104-TM'), false, 'raw serverToken MUST NOT be in localStorage');

  // Simulate full browser reload into fresh VM!
  const h2 = createHarness(sharedStore);
  const reloadedDev = h2.ctx.TM.getState().clients.find((c) => c.id === created.id);
  assert.strictEqual(reloadedDev.activationCode, '', 'plaintext cleared after reload');
  assert.strictEqual(reloadedDev.activationCodeHash, created.activationCodeHash, 'digest restored after reload');

  // Activate with original code -> MUST SUCCEED ONCE!
  h2.ctx.TM.actions.activateMiniDevice(issuedCode);
  assert.strictEqual(h2.ctx.TM.getState().miniClientId, created.id);
  assert.strictEqual(reloadedDev.status, 'active');
  assert.strictEqual(reloadedDev.codeUsed, true);
  assert.strictEqual(reloadedDev.activationCodeHash, null);

  // Duplicate use of exact same code -> MUST BE REJECTED!
  h2.ctx.TM.actions.unbindMiniDevice();
  h2.ctx.TM.actions.activateMiniDevice(issuedCode);
  assert.strictEqual(h2.ctx.TM.getState().miniClientId, null);
});

test('2B. Exact expiry boundary (now === expires), old code after reissue, and unused code after revoke all rejected', () => {
  const { ctx } = createHarness();
  const { TM } = ctx;

  // Case 1: Exact expiry boundary now === codeExpiresAtMs
  TM.actions.createClientDevice('Expiry Boundary Device', ['acct-a']);
  const devExp = TM.getState().clients[0];
  const codeExp = devExp.activationCode;
  TM.actions.unbindMiniDevice();
  TM.actions.jumpClockToActivationBoundary();
  assert.strictEqual(TM.getSimNowMs(), devExp.codeExpiresAtMs);
  TM.actions.activateMiniDevice(codeExp);
  assert.strictEqual(TM.getState().miniClientId, null, 'now === expires must reject');

  // Reset clock for next tests
  TM.actions.resetSimClock();

  // Case 2: Reissue invalidates old code immediately; new code works
  TM.actions.createClientDevice('Reissue Test Device', ['acct-a']);
  const devRe = TM.getState().clients[0];
  const oldCode = devRe.activationCode;
  TM.actions.reissueActivationCode(devRe.id);
  const newCode = devRe.activationCode;
  assert.notStrictEqual(oldCode, newCode);
  TM.actions.activateMiniDevice(oldCode);
  assert.strictEqual(TM.getState().miniClientId, null, 'old code after reissue must reject');
  TM.actions.activateMiniDevice(newCode);
  assert.strictEqual(TM.getState().miniClientId, devRe.id, 'new reissued code must succeed');

  // Case 3: Revoke invalidates unused code immediately
  TM.actions.unbindMiniDevice();
  TM.actions.createClientDevice('Revoke Test Device', ['acct-a']);
  const devRev = TM.getState().clients[0];
  const revCode = devRev.activationCode;
  TM.actions.revokeClientDevice(devRev.id);
  TM.actions.activateMiniDevice(revCode);
  assert.strictEqual(TM.getState().miniClientId, null, 'revoked unused code must reject');
});

// =========================================================================
// REPAIR 3: 7-Day Rotation Enumerating liveConfig + Partial Failure Persistence + 0-CLI TBD
// =========================================================================
test('3A. Codex live managed + unapplied direct draft saved -> rotation STILL includes Codex; Gemini fails -> reload -> retry Gemini only -> retire Gen-1', () => {
  const sharedStore = new Map();
  const h1 = createHarness(sharedStore);
  const TM1 = h1.ctx.TM;

  // Apply managed routes to BOTH Codex and Gemini
  TM1.actions.applyRouteSwitch('codex', 'rt-codex-managed');
  TM1.actions.applyRouteSwitch('gemini', 'rt-gemini-managed');

  // Save an UNAPPLIED direct draft on Codex active route!
  TM1.actions.saveLocalRoute('codex', {
    id: 'rt-codex-managed',
    name: 'Direct Draft Only',
    mode: 'direct',
    authMode: 'auth_json_key',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-5.2-codex',
    token: 'sk-draft-123456',
  });
  assert.strictEqual(TM1.getState().tools.codex.liveConfig.mode, 'managed', 'liveConfig stays managed');
  assert.strictEqual(TM1.getState().tools.codex.routes.find((r) => r.id === 'rt-codex-managed').mode, 'direct', 'draft is direct');
  assert.strictEqual(JSON.stringify(TM1.getManagedToolIds('dev-0001').sort()), JSON.stringify(['codex', 'gemini']), 'getManagedToolIds MUST include codex from liveConfig!');

  // Set Gemini to fail verification, start rotation
  TM1.actions.setScenario('rotationFailTool', 'gemini');
  TM1.actions.startRotation('dev-0001');
  const dev1 = TM1.getState().clients.find((c) => c.id === 'dev-0001');
  assert.strictEqual(dev1.pendingGen, 2);
  assert.ok(dev1.toolRotations.codex && dev1.toolRotations.gemini, 'both codex and gemini in toolRotations');
  assert.strictEqual(dev1.toolRotations.codex.accountId, 'acct-a');
  assert.strictEqual(dev1.toolRotations.codex.targetGen, 2);

  // Verify Codex succeeds + confirm audit; Gemini fails
  TM1.actions.rotationVerifyToolCli('dev-0001', 'codex');
  TM1.actions.rotationConfirmToolAudit('dev-0001', 'codex');
  assert.strictEqual(dev1.toolRotations.codex.stage, 'audit_confirmed');

  TM1.actions.rotationVerifyToolCli('dev-0001', 'gemini');
  assert.strictEqual(dev1.toolRotations.gemini.stage, 'verify_failed');

  // Attempt to retire old gen -> MUST BE REJECTED; Gen-1 stays active!
  TM1.actions.rotationRetireOldGen('dev-0001');
  assert.strictEqual(dev1.currentGen, 1);
  assert.strictEqual(dev1.generations.find((g) => g.gen === 1).status, 'active');

  // Simulate browser reload!
  const h2 = createHarness(sharedStore);
  const TM2 = h2.ctx.TM;
  const dev2 = TM2.getState().clients.find((c) => c.id === 'dev-0001');
  assert.strictEqual(dev2.currentGen, 1);
  assert.strictEqual(dev2.pendingGen, 2);
  assert.strictEqual(dev2.toolRotations.codex.stage, 'audit_confirmed', 'codex stays confirmed across reload');
  assert.strictEqual(dev2.toolRotations.gemini.stage, 'verify_failed', 'gemini stays failed across reload');

  // Retry ONLY Gemini after clearing fail toggle
  TM2.actions.setScenario('rotationFailTool', '');
  TM2.actions.rotationVerifyToolCli('dev-0001', 'gemini');
  TM2.actions.rotationConfirmToolAudit('dev-0001', 'gemini');
  TM2.actions.rotationRetireOldGen('dev-0001');

  assert.strictEqual(dev2.currentGen, 2);
  assert.strictEqual(dev2.pendingGen, null);
  assert.strictEqual(dev2.generations.find((g) => g.gen === 1).status, 'retired', 'Gen-1 retired');
  assert.strictEqual(dev2.generations.find((g) => g.gen === 2).status, 'active', 'Gen-2 active');
});

test('3B. Zero managed CLIs explicitly stays TBD and refuses to auto-retire old generation', () => {
  const { ctx } = createHarness();
  const { TM } = ctx;
  assert.strictEqual(JSON.stringify(TM.getManagedToolIds('dev-0001')), '[]');
  TM.actions.startRotation('dev-0001');
  const dev = TM.getState().clients.find((c) => c.id === 'dev-0001');
  assert.strictEqual(dev.pendingGen, 2);
  TM.actions.rotationRetireOldGen('dev-0001');
  assert.strictEqual(dev.currentGen, 1, '0-CLI rotation MUST NOT auto-retire Gen-1');
  assert.strictEqual(dev.generations.find((g) => g.gen === 1).status, 'active');
});

// =========================================================================
// REPAIR 4: Monotonic Session Versioning, Idempotency & HTTP 409 Conflict
// =========================================================================
test('4. Remote v3 -> restore v1 -> edit & backup produces v4 (keeping v2, v3) -> same retry returns v4 -> peer commit causes HTTP 409 conflict', () => {
  const { ctx } = createHarness();
  const { TM } = ctx;
  // Pair backup service first
  TM.actions.completeBackupPairing('BKP-PAIR-9104-TM');

  const sess = TM.getState().sessions.find((s) => s.id === 'sess-codex-01');
  assert.strictEqual(sess.remoteLatestVersion, 3);
  assert.strictEqual(sess.lastSeenRemoteVersion, 3);
  assert.strictEqual(sess.backupVersions.length, 3);

  // Restore v1 (overwrite) -> remoteLatestVersion & lastSeenRemoteVersion stay 3, restoredFromVersion = 1, v2 & v3 remain downloadable!
  TM.actions.restoreSessionBackupVersion('sess-codex-01', 1, false);
  assert.strictEqual(sess.restoredFromVersion, 1);
  assert.strictEqual(sess.remoteLatestVersion, 3);
  assert.strictEqual(sess.lastSeenRemoteVersion, 3);
  assert.strictEqual(sess.messages.length, 1);
  assert.strictEqual(JSON.stringify(sess.backupVersions.map((v) => v.rev)), JSON.stringify([1, 2, 3]));

  // Add new message & backup -> Server allocates v4!
  TM.actions.appendSessionMessage('sess-codex-01');
  assert.strictEqual(sess.hasUnsavedLocalChanges, true);
  TM.actions.backupSession('sess-codex-01');
  assert.strictEqual(sess.remoteLatestVersion, 4);
  assert.strictEqual(sess.lastSeenRemoteVersion, 4);
  assert.strictEqual(sess.hasUnsavedLocalChanges, false);
  assert.strictEqual(sess.lastBackupReceipt.idempotent, false);
  assert.strictEqual(JSON.stringify(sess.backupVersions.map((v) => v.rev)), JSON.stringify([1, 2, 3, 4]), 'v2 and v3 still downloadable alongside new v4');

  // Retry exact same submission -> idempotent return v4, NO v5!
  TM.actions.backupSession('sess-codex-01');
  assert.strictEqual(sess.remoteLatestVersion, 4);
  assert.strictEqual(sess.backupVersions.length, 4);
  assert.strictEqual(sess.lastBackupReceipt.idempotent, true);

  // Another device commits v5 concurrently -> local edits & submits with base v4 -> HTTP 409 conflict!
  TM.actions.simulateOtherDeviceSessionBackup('sess-codex-01');
  assert.strictEqual(sess.remoteLatestVersion, 5);
  assert.strictEqual(sess.lastSeenRemoteVersion, 4);

  TM.actions.appendSessionMessage('sess-codex-01');
  TM.actions.backupSession('sess-codex-01');
  assert.ok(sess.lastBackupConflict, 'HTTP 409 conflict must be recorded');
  assert.strictEqual(sess.lastBackupConflict.expectedBase, 4);
  assert.strictEqual(sess.lastBackupConflict.actualRemoteLatest, 5);
  assert.strictEqual(sess.backupVersions.length, 5, 'conflicting submit must NOT overwrite or add version');

  // Rebase after comparing -> next backup produces v6!
  TM.actions.resolveSessionConflict('sess-codex-01', 'rebase-local');
  TM.actions.backupSession('sess-codex-01');
  assert.strictEqual(sess.remoteLatestVersion, 6);
  assert.strictEqual(sess.lastBackupConflict, null);
});

// =========================================================================
// REPAIR 5: Provider Catalog Honesty & Pre-Send Local Validation
// =========================================================================
test('5A. Empty catalog displays empty (NEVER fabricates defaultModel), allows manual M2 entry', () => {
  const h = createHarness();
  const { TM } = h.ctx;
  TM.actions.setScenario('providerTestMode', 'empty-catalog');
  TM.actions.openAccountTestDrawer('acct-a');
  h.flushTimers();
  const d = TM.getState().drawer;
  assert.strictEqual(JSON.stringify(d.catalog), '[]', 'empty catalog MUST remain []');
  assert.strictEqual(d.catalogStatus, 'empty');
  assert.strictEqual(d.modelInput, 'gpt-5.2-codex', 'defaultModel only prefills input');

  // Manually submit M2
  TM.actions.runServerAccountTest('acct-a', 'M2-custom-model', 'hello');
  assert.strictEqual(d.result.ok, true);
  assert.strictEqual(d.result.model, 'M2-custom-model');
  assert.strictEqual(d.result.http, 200);
});

test('5B. Missing credential fails locally BEFORE send: HTTP null, latency null, 0 upstream calls', () => {
  const h = createHarness();
  const { TM } = h.ctx;
  TM.actions.saveServerAccount({
    name: 'No-Key Account',
    protocol: 'responses',
    baseUrl: 'https://api.example.com/v1',
    defaultModel: 'm1-default',
    newSecret: '',
    secretPolicy: 'block',
    identityPolicy: 'redact',
  });
  const noKeyAcct = TM.getState().serverAccounts.find((a) => a.name === 'No-Key Account');
  assert.strictEqual(noKeyAcct.hasCredential, false);

  const beforeUp = TM.getState().metrics.gatewayUpstreamResponses;
  TM.actions.openAccountTestDrawer(noKeyAcct.id);
  h.flushTimers();
  const d = TM.getState().drawer;
  assert.strictEqual(d.catalogStatus, 'local_error');
  assert.strictEqual(d.catalogHttp, null);
  assert.strictEqual(d.catalogMs, null);
  assert.strictEqual(d.catalogUpstreamCalls, 0);

  TM.actions.runServerAccountTest(noKeyAcct.id, 'M2', 'ping');
  assert.strictEqual(d.result.localError, true);
  assert.strictEqual(d.result.http, null, 'HTTP must be null when stopped before send');
  assert.strictEqual(d.result.ms, null, 'ms must be null when stopped before send');
  assert.strictEqual(d.result.upstreamCalls, 0, 'upstream calls must be 0');
  assert.strictEqual(TM.getState().metrics.gatewayUpstreamResponses, beforeUp, 'global upstream count unchanged');
  assert.strictEqual(noKeyAcct.lastTest.http, null);
});

test('5C. Valid credential + upstream 401 records 1 send & HTTP 401; catalog 200 + M2 generate 404 displays two distinct results', () => {
  const h = createHarness();
  const { TM } = h.ctx;

  // Upstream rejects credential with 401
  TM.actions.setScenario('providerTestMode', 'auth-401');
  TM.actions.openAccountTestDrawer('acct-a');
  h.flushTimers();
  const beforeUp = TM.getState().metrics.gatewayUpstreamResponses;
  TM.actions.runServerAccountTest('acct-a', 'gpt-5.2-codex', 'ping');
  const d401 = TM.getState().drawer;
  assert.strictEqual(d401.result.localError, false);
  assert.strictEqual(d401.result.http, 401);
  assert.strictEqual(d401.result.upstreamCalls, 1);
  assert.strictEqual(TM.getState().metrics.gatewayUpstreamResponses, beforeUp + 1);

  // Catalog succeeds (200) while M2 generate returns 404 (distinct!)
  TM.actions.setScenario('providerTestMode', 'm2-404');
  TM.actions.openAccountTestDrawer('acct-c');
  h.flushTimers();
  const d404 = TM.getState().drawer;
  assert.strictEqual(d404.catalogStatus, 'ok');
  assert.strictEqual(d404.catalogHttp, 200);
  assert.ok(d404.catalog.length > 0);
  TM.actions.runServerAccountTest('acct-c', 'M2-nonexistent', 'ping');
  assert.strictEqual(d404.result.http, 404);
  assert.strictEqual(d404.result.reqPath, '/v1beta/models/M2-nonexistent:generateContent');
  assert.strictEqual(d404.catalogStatus, 'ok', 'catalog status remains distinct & ok alongside 404 generate result');
});

// Verify views render cleanly without exceptions across all tabs!
test('6. Client & Server views render without runtime exceptions across all states', () => {
  const { ctx } = createHarness();
  const { TM, TMClientViews, TMServiceViews } = ctx;
  for (const cnav of ['tools', 'sessions', 'skills', 'settings']) {
    TM.actions.setClientNav(cnav, cnav === 'settings' ? 'device' : undefined);
    const html = TMClientViews.render(TM.getState());
    assert.ok(html.length > 200);
  }
  for (const snav of ['providers', 'gateway', 'clients', 'settings']) {
    TM.actions.setServerNav(snav, snav === 'settings' ? 'backup' : undefined);
    const html = TMServiceViews.render(TM.getState());
    assert.ok(html.length > 200);
  }
});

// =========================================================================
// RENEWAL WINDOW BLOCKING FIX (clients.py:rotate lines 136-153)
// =========================================================================
test('7A. Newly activated device at 604800s & 86401s rejects rotation with 409 rotation_unavailable, 0 pending gens, 0 CLI writes; +1s to 86400s enables & issues Gen-2', () => {
  const sharedStore = new Map();
  const h1 = createHarness(sharedStore);
  const { TM, TMClientViews } = h1.ctx;

  // Create & activate brand-new device (7 days = 604800s validity)
  TM.actions.createClientDevice('Renewal Window Mac', ['acct-a', 'acct-c']);
  const newDev = TM.getState().clients[0];
  const code = newDev.activationCode;
  TM.actions.activateMiniDevice(code);
  assert.strictEqual(TM.getState().miniClientId, newDev.id);
  assert.strictEqual(newDev.currentGen, 1);

  // Bind Codex & Gemini to managed routes on this newly activated device
  TM.actions.applyRouteSwitch('codex', 'rt-codex-managed');
  TM.actions.applyRouteSwitch('gemini', 'rt-gemini-managed');
  const codexRevBefore = TM.getState().tools.codex.configRevision;
  const geminiRevBefore = TM.getState().tools.gemini.configRevision;

  // Immediately after activation (604800s left): MUST be ineligible & disabled in UI
  let elig = TM.getRotationEligibility(newDev, { expectedGen: 1 });
  assert.strictEqual(elig.eligible, false);
  assert.strictEqual(elig.status, 409);
  assert.strictEqual(elig.code, 'rotation_unavailable');
  assert.strictEqual(elig.remainingSec, 604800);

  // Jump clock to exact boundary - 1s: remaining 86401s
  TM.actions.jumpClockToRenewalRemainingSec(86401);
  elig = TM.getRotationEligibility(newDev, { expectedGen: 1 });
  assert.strictEqual(elig.eligible, false);
  assert.strictEqual(elig.remainingSec, 86401);
  TM.actions.setClientNav('settings', 'device');
  const html86401 = TMClientViews.render(TM.getState());
  assert.ok(html86401.includes('data-act="rot-start"'), 'start button present');
  assert.ok(/data-act="rot-start"[^>]*disabled/.test(html86401), 'start button MUST be disabled at 86401s');
  assert.ok(html86401.includes('86401 s'), 'remaining 86401s displayed');
  assert.ok(html86401.includes(h1.ctx.TMFormatTime(elig.earliestRenewAtMs)), 'earliest renewal time displayed');

  // Direct call at 86401s -> MUST return 409 rotation_unavailable, 0 pending gens, ZERO CLI config writes!
  const res86401 = TM.actions.startRotation(newDev.id, { operation: 'op-early-86401', expectedGen: 1 });
  assert.strictEqual(res86401.ok, false);
  assert.strictEqual(res86401.status, 409);
  assert.strictEqual(res86401.code, 'rotation_unavailable');
  assert.strictEqual(newDev.pendingGen, null);
  assert.strictEqual(newDev.generations.filter((g) => g.status === 'pending').length, 0);
  assert.strictEqual(TM.getState().tools.codex.configRevision, codexRevBefore, 'codex disk untouched');
  assert.strictEqual(TM.getState().tools.gemini.configRevision, geminiRevBefore, 'gemini disk untouched');

  // Advance +1 second -> remaining 86400s!
  TM.actions.advanceSimClockMs(1000);
  elig = TM.getRotationEligibility(newDev, { expectedGen: 1 });
  assert.strictEqual(elig.eligible, true);
  assert.strictEqual(elig.remainingSec, 86400);
  const html86400 = TMClientViews.render(TM.getState());
  assert.strictEqual(/data-act="rot-start"[^>]*disabled/.test(html86400), false, 'start button MUST be enabled at 86400s');

  // Wrong expectedGen at 86400s -> 409 rotation_unavailable!
  const resBadGen = TM.actions.startRotation(newDev.id, { operation: 'op-bad-gen', expectedGen: 99 });
  assert.strictEqual(resBadGen.ok, false);
  assert.strictEqual(resBadGen.status, 409);
  assert.strictEqual(resBadGen.code, 'rotation_unavailable');
  assert.strictEqual(newDev.pendingGen, null);

  // Set Codex busy so we also verify busy-tool deferral + reload continuation!
  TM.actions.setScenario('rotationBusyTool', 'codex');

  // Valid call at 86400s -> creates exactly 1 pending Gen-2, Gen-1 remains active!
  const resOk = TM.actions.startRotation(newDev.id, { operation: 'op-win-1', expectedGen: 1 });
  assert.strictEqual(resOk.ok, true);
  assert.strictEqual(resOk.status, 200);
  assert.strictEqual(resOk.idempotent, false);
  assert.strictEqual(resOk.generation, 2);
  assert.strictEqual(newDev.currentGen, 1, 'old Gen-1 stays active');
  assert.strictEqual(newDev.pendingGen, 2);
  assert.strictEqual(newDev.generations.filter((g) => g.status === 'pending').length, 1);
  assert.strictEqual(newDev.toolRotations.codex.stage, 'deferred_busy');
  assert.strictEqual(newDev.toolRotations.gemini.stage, 'written');

  // Retry SAME operation 'op-win-1' -> idempotent return same Gen-2!
  const resRetry = TM.actions.startRotation(newDev.id, { operation: 'op-win-1', expectedGen: 1 });
  assert.strictEqual(resRetry.ok, true);
  assert.strictEqual(resRetry.status, 200);
  assert.strictEqual(resRetry.idempotent, true);
  assert.strictEqual(resRetry.generation, 2);
  assert.strictEqual(newDev.generations.filter((g) => g.status === 'pending').length, 1);

  // Start DIFFERENT operation 'op-win-2' while pending exists -> 409 rotation_pending!
  const resConflict = TM.actions.startRotation(newDev.id, { operation: 'op-win-2', expectedGen: 1 });
  assert.strictEqual(resConflict.ok, false);
  assert.strictEqual(resConflict.status, 409);
  assert.strictEqual(resConflict.code, 'rotation_pending');
  assert.strictEqual(newDev.generations.filter((g) => g.status === 'pending').length, 1);

  // Simulate full browser reload -> same retry still idempotent & rotation can finish cleanly!
  const h2 = createHarness(sharedStore);
  const TM2 = h2.ctx.TM;
  const dev2 = TM2.getState().clients.find((c) => c.id === newDev.id);
  assert.strictEqual(dev2.pendingGen, 2);
  assert.strictEqual(dev2.pendingOpId, 'op-win-1');
  assert.strictEqual(dev2.toolRotations.codex.stage, 'deferred_busy');

  const resRetryAfterReload = TM2.actions.startRotation(dev2.id, { operation: 'op-win-1', expectedGen: 1 });
  assert.strictEqual(resRetryAfterReload.ok, true);
  assert.strictEqual(resRetryAfterReload.idempotent, true);
  assert.strictEqual(resRetryAfterReload.generation, 2);

  // Cannot retire while codex is still deferred_busy AND deferred_busy MUST NOT be clobbered!
  TM2.actions.rotationVerifyToolCli(dev2.id, 'gemini');
  TM2.actions.rotationConfirmToolAudit(dev2.id, 'gemini');
  TM2.actions.rotationRetireOldGen(dev2.id);
  assert.strictEqual(dev2.currentGen, 1, 'old Gen-1 stays active while codex deferred_busy');
  assert.strictEqual(dev2.toolRotations.codex.stage, 'deferred_busy', 'deferred_busy MUST remain intact after premature retire attempt');

  // Apply codex after idle, verify CLI + confirm audit -> now retire succeeds!
  TM2.actions.rotationApplyToolAfterIdle(dev2.id, 'codex');
  TM2.actions.rotationVerifyToolCli(dev2.id, 'codex');
  TM2.actions.rotationConfirmToolAudit(dev2.id, 'codex');
  TM2.actions.rotationRetireOldGen(dev2.id);
  assert.strictEqual(dev2.currentGen, 2);
  assert.strictEqual(dev2.pendingGen, null);
  assert.strictEqual(dev2.generations.find((g) => g.gen === 1).status, 'retired');
  assert.strictEqual(dev2.generations.find((g) => g.gen === 2).status, 'active');
});

test('8. Daily-UI defaults: mixed Providers (healthy/failed/untested), failed retry with non-default M2 turns pass, 2 same-named Mac mini devices isolated, Skill summaries present', () => {
  const h = createHarness();
  const { TM, TMClientViews, TMServiceViews } = h.ctx;
  const st = TM.getState();

  // Mixed Providers: pass + fail + untested out of the box!
  assert.ok(st.serverAccounts.some((a) => a.lastTest && a.lastTest.status === 'pass'), 'has healthy account');
  assert.ok(st.serverAccounts.some((a) => a.lastTest && a.lastTest.status === 'fail'), 'has failed account');
  assert.ok(st.serverAccounts.some((a) => a.lastTest === null), 'has untested account');

  // Retry failed account (acct-d) with broken default fails 404; with non-default catalog model succeeds 200 and clears fail state!
  TM.actions.openAccountTestDrawer('acct-d');
  h.flushTimers();
  TM.actions.runServerAccountTest('acct-d', 'claude-3-9-preview', 'ping');
  assert.strictEqual(st.drawer.result.http, 404);
  TM.actions.runServerAccountTest('acct-d', 'claude-3-5-haiku', 'ping');
  assert.strictEqual(st.drawer.result.http, 200);
  assert.strictEqual(st.serverAccounts.find((a) => a.id === 'acct-d').lastTest.status, 'pass');

  // Two same-named Mac mini devices with distinct IDs & scopes; revoking dev-0002 does NOT alter dev-0003!
  const minis = st.clients.filter((c) => c.name === 'Mac mini');
  assert.strictEqual(minis.length, 2, '2 same-named Mac mini devices');
  assert.notStrictEqual(minis[0].id, minis[1].id);
  assert.strictEqual(minis[1].authorizedAccounts.length, 0, 'dev-0003 has 0 grants');
  TM.actions.revokeClientDevice('dev-0002');
  assert.strictEqual(st.clients.find((c) => c.id === 'dev-0002').status, 'revoked');
  assert.strictEqual(st.clients.find((c) => c.id === 'dev-0003').status, 'pending', 'sibling Mac mini untouched');

  // Skill summaries & synced session quiet bar
  assert.ok(st.skills.every((s) => typeof s.summary === 'string' && s.summary.length > 5));
  const sessHtml = TMClientViews.render({ ...st, clientNav: 'sessions' });
  assert.ok(sessHtml.includes('已同步'), 'synced session shows quiet synced status');
  assert.strictEqual(sessHtml.includes('open-restore-sess'), false, 'version restore buttons hidden until expanded or conflict');
  const provHtml = TMServiceViews.render({ ...st, serverNav: 'providers' });
  assert.ok(provHtml.length > 300);
});

// =========================================================================
// v0.0.1-r2 UPGRADES: Unified Single Pairing, Auto-Provisioning, Sync Isolation,
// Audit Fixes, Auto-Backup Engine, Canonical Git Workspaces & Sliding Session Refresh
// =========================================================================
test('9A. Unified single activation atomically issues Gateway + Sync scopes (zero plaintext persisted), auto-provisions routes, and supports 1-click applyAllManagedRoutes', () => {
  const sharedStore = new Map();
  const h1 = createHarness(sharedStore);
  const { TM } = h1.ctx;

  TM.actions.createClientDevice('MacBook Pro M4', ['acct-a', 'acct-b', 'acct-c'], { syncEnabled: true });
  const created = TM.getState().clients[0];
  const rawCode = created.activationCode;
  TM.actions.activateMiniDevice(rawCode);

  const st = TM.getState();
  assert.strictEqual(st.miniClientId, created.id);
  assert.strictEqual(created.status, 'active');
  assert.strictEqual(created.syncStatus, 'active', 'sync scope auto-activated in single step');
  assert.ok(created.syncTokenHash && created.syncTokenHash.length === 64, 'sync token SHA-256 digest stored');
  assert.ok(created.syncTokenMasked && /^tmsync_(g\d+_)?\*\*\*\*/.test(created.syncTokenMasked), 'masked sync preview stored');
  assert.strictEqual(st.backupPairing.miniPaired, true, 'backup sync immediately paired without second manual pairing');

  // Verify NO plaintext activation code or raw sync token leaked into localStorage!
  const rawJson = sharedStore.get('tracemason_v001_clean_state_v4');
  assert.strictEqual(rawJson.includes(rawCode), false, 'raw activation code absent from localStorage');
  assert.strictEqual(/tmsync_[A-Za-z0-9_-]{12,}/.test(rawJson), false, 'raw sync token absent from localStorage');

  // Verify assigned Provider accounts auto-provisioned into managed CLI routes!
  for (const [tid, acctId] of [['codex', 'acct-a'], ['claude', 'acct-b'], ['gemini', 'acct-c']]) {
    const rt = st.tools[tid].routes.find((r) => r.mode === 'managed' && r.accountId === acctId);
    assert.ok(rt && rt.autoProvisioned === true, `${tid} auto-provisioned route for ${acctId}`);
    assert.strictEqual(rt.deviceId, created.id);
    assert.strictEqual(rt.gatewayKeyGen, 1);
  }

  // One-click apply all managed routes across installed CLIs!
  const applied = TM.actions.applyAllManagedRoutes();
  assert.strictEqual(applied, 3, 'all 3 installed CLIs switched to managed routes in 1 click');
  assert.strictEqual(JSON.stringify(TM.getManagedToolIds(created.id).sort()), JSON.stringify(['claude', 'codex', 'gemini']));

  // Removing acct-b grant flags claude managed route without silently deleting it
  TM.actions.updateClientAccounts(created.id, ['acct-a', 'acct-c']);
  const claudeManaged = st.tools.claude.routes.find((r) => r.mode === 'managed' && r.accountId === 'acct-b');
  assert.strictEqual(claudeManaged.revokedGrant, true, 'removed grant clearly flagged on managed route');
});

test('9B. Independent Sync Scope revocation blocks backup sync WITHOUT breaking active CLI gateway forwarding', () => {
  const { ctx } = createHarness();
  const { TM } = ctx;

  TM.actions.createClientDevice('Split Scope Mac', ['acct-a'], { syncEnabled: true });
  const dev = TM.getState().clients[0];
  TM.actions.activateMiniDevice(dev.activationCode);
  TM.actions.applyAllManagedRoutes();
  assert.strictEqual(TM.getState().backupPairing.miniPaired, true);

  // Independently revoke ONLY sync scope!
  TM.actions.revokeClientSyncScope(dev.id);
  assert.strictEqual(dev.status, 'active', 'device stays active');
  assert.strictEqual(dev.syncStatus, 'revoked', 'sync scope revoked');
  assert.strictEqual(TM.getState().backupPairing.miniPaired, false, 'backup sync blocked');

  // Auto-backup now refuses to run
  const abRes = TM.actions.runAutoBackupNow();
  assert.strictEqual(abRes.ok, false);
  assert.strictEqual(abRes.reason, 'unpaired');

  // Active 7-day gateway key CLI forwarding MUST STILL SUCCEED!
  const beforeUp = TM.getState().metrics.gatewayUpstreamResponses;
  TM.actions.runCliVerify('codex', 'normal');
  assert.strictEqual(TM.getState().tools.codex.lastVerify.ok, true);
  assert.strictEqual(TM.getState().metrics.gatewayUpstreamResponses, beforeUp + 1);
});

test('9C. Audit fixes: Provider refCount excludes revoked devices, Client status filter works, Gateway separates Proxy vs Provider Test KPI', () => {
  const { ctx } = createHarness();
  const { TM, TMServiceViews } = ctx;
  const st = TM.getState();

  // Seeded dev-0004 is revoked with ['acct-a', 'acct-b']; active dev-0001 has ['acct-a', 'acct-b', 'acct-c']
  const revokedDev = st.clients.find((c) => c.id === 'dev-0004');
  assert.strictEqual(revokedDev.status, 'revoked');
  const provHtml = TMServiceViews.render({ ...st, serverNav: 'providers' });
  // acct-a is referenced by dev-0001 (active) + dev-0004 (revoked) => MUST display 引用设备：1 (NOT 2!)
  const acctASection = provHtml.slice(provHtml.indexOf('OpenAI 生产账号'), provHtml.indexOf('Anthropic 预发账号'));
  assert.ok(acctASection.includes('引用设备：1'), 'Provider refCount MUST exclude revoked devices');

  // Client status filter works
  TM.actions.setClientFilterStatus('revoked');
  const revokedOnlyHtml = TMServiceViews.render({ ...TM.getState(), serverNav: 'clients' });
  assert.ok(revokedOnlyHtml.includes('dev-0004'));
  assert.strictEqual(revokedOnlyHtml.includes('dev-0001'), false);

  // Gateway KPI splits Proxy Forwarded vs Provider Test Calls
  const testsBefore = st.metrics.providerTestCalls;
  TM.actions.openAccountTestDrawer('acct-a');
  TM.actions.runServerAccountTest('acct-a', 'gpt-5.2-codex', 'ping');
  assert.strictEqual(st.metrics.providerTestCalls, testsBefore + 1);
  const gwHtml = TMServiceViews.render({ ...st, serverNav: 'gateway' });
  assert.ok(gwHtml.includes('Provider 账号测试（独立口径）'));
});

test('9D. Configurable Auto-Backup Engine respects workspace exclusions, skips conflicted skills, and preserves local branch on HTTP 409', () => {
  const { ctx } = createHarness();
  const { TM } = ctx;

  // Grant sync scope over active 8769 session (no manual token copy needed!)
  const grant = TM.actions.grantDeviceSyncScope('dev-0001');
  assert.strictEqual(grant.ok, true);
  assert.strictEqual(TM.getState().backupPairing.miniPaired, true);

  // Exclude TraceMason-App workspace so sess-claude-01 (unsaved local) is skipped
  TM.actions.toggleExcludedWorkspace('ws-tm-app');

  // Create a concurrent peer commit on sess-codex-01 AND a local edit so auto-backup hits HTTP 409!
  TM.actions.simulateOtherDeviceSessionBackup('sess-codex-01');
  TM.actions.appendSessionMessage('sess-codex-01');

  const res = TM.actions.runAutoBackupNow();
  assert.strictEqual(res.ok, true);
  assert.ok(res.syncedSessions >= 1, 'eligible unsaved local sessions backed up');
  assert.strictEqual(res.conflicts, 1, 'peer-conflicted session flagged HTTP 409 without overwriting');
  assert.strictEqual(res.syncedSkills, 1, 'non-conflicted skill-verify-gate synced');
  assert.strictEqual(res.skippedConflictedSkills, 1, 'nameConflict skill-config-safe skipped safely');

  const excludedSess = TM.getState().sessions.find((s) => s.id === 'sess-claude-01');
  assert.strictEqual(excludedSess.hasUnsavedLocalChanges, true, 'excluded workspace session untouched');
  const conflictedSess = TM.getState().sessions.find((s) => s.id === 'sess-codex-01');
  assert.ok(conflictedSess.lastBackupConflict, '409 conflict recorded on local session');
});

test('9E. Canonical Git Workspaces & Local Path Mapping normalize all sessions cleanly', () => {
  const { ctx } = createHarness();
  const { TM } = ctx;
  const st = TM.getState();

  assert.ok(st.sessions.every((s) => s.workspaceId && s.workspaceName && s.gitRemote), 'every session carries canonical Git workspace metadata');
  TM.actions.updateWorkspaceLocalPath('ws-pay-core', '~/Work/acme/pay-core');
  const paySessions = st.sessions.filter((s) => s.workspaceId === 'ws-pay-core');
  assert.ok(paySessions.length >= 1);
  assert.ok(paySessions.every((s) => s.dir === '~/Work/acme/pay-core'), 'workspace path mapping applied across matching sessions');
});

test('9F. 30-day sliding session refresh extends expiry without interrupting active 7-day gateway key', () => {
  const { ctx } = createHarness();
  const { TM } = ctx;
  const dev = TM.getState().clients.find((c) => c.id === 'dev-0001');
  const oldExp = dev.sessionExpiresAtMs;

  // Advance clock 25 days (session still valid with 5 days left)
  TM.actions.advanceSimClockMs(25 * 86400 * 1000);
  const res = TM.actions.refreshDeviceSession('dev-0001');
  assert.strictEqual(res.ok, true);
  assert.ok(dev.sessionExpiresAtMs > oldExp, 'session expiry extended by 30d from current sim clock');
  assert.strictEqual(dev.currentGen, 1, 'active gateway key generation undisturbed');

  // Expired session MUST reject sliding refresh
  TM.actions.triggerSessionOnlyExpired();
  const resExp = TM.actions.refreshDeviceSession('dev-0001');
  assert.strictEqual(resExp.ok, false);
  assert.strictEqual(resExp.code, '401');
});

// =========================================================================
// v0.0.1-r3 CONVERGENCE: Single Port 8769 + Admin Auth/CIDR, Global Paired Indicators,
// Mini Local Bridge + Silent Dual Rotation, E2EE + Pre-Upload Privacy Scan,
// Monorepo Subpath Workspaces + Unified Skill baseRev, Legacy Static Pairing Retired
// =========================================================================
test('10A. Single port 8769 retires 8766/8768, enforces mandatory Admin Auth gate & configurable /admin/* CIDR allowlist', () => {
  const { ctx } = createHarness();
  const { TM, TMServiceViews } = ctx;
  const st = TM.getState();

  // Render Server Settings -> info: single port 8769 active, no active 127.0.0.1:8766 listener!
  const srvInfoHtml = TMServiceViews.render({ ...st, serverNav: 'settings', serverSettingsSub: 'info' });
  assert.ok(srvInfoHtml.includes('https://0.0.0.0:8769'), 'single port 8769 displayed');
  assert.strictEqual(srvInfoHtml.includes('127.0.0.1:8766'), false, 'retired 8766 MUST NOT appear as active listener');
  assert.ok(srvInfoHtml.includes('管理员已登录'));

  // Toggle CIDR allowlist to LAN/Tailscale
  TM.actions.setAdminCidrMode('lan_vpn');
  assert.strictEqual(TM.getState().serverAuth.adminCidrMode, 'lan_vpn');
  assert.ok(TM.getState().serverAuth.allowedCidrs.some((c) => c.includes('Tailscale')));

  // Lock admin session -> Server renders auth gate!
  TM.actions.toggleAdminSessionLock();
  const lockedHtml = TMServiceViews.render({ ...TM.getState(), serverNav: 'providers' });
  assert.ok(lockedHtml.includes('管理员鉴权门禁'));
  assert.strictEqual(lockedHtml.includes('新增上游账号'), false, 'admin controls hidden while locked');
  TM.actions.toggleAdminSessionLock();
  assert.strictEqual(TM.getState().serverAuth.sessionLocked, false);
});

test('10B. Dual-surface global Paired status badges update dynamically (paired / unpaired / offline / revoked) + heartbeat sync', () => {
  const { ctx } = createHarness();
  const { TM, TMClientViews, TMServiceViews } = ctx;

  // Initial active paired state
  const pairedClientHtml = TMClientViews.render(TM.getState());
  assert.ok(pairedClientHtml.includes('已配对 · MacBook Pro（本机） (dev-0001)'), 'global paired badge rendered on Client Mini');
  const srvHtml = TMServiceViews.render(TM.getState());
  assert.ok(srvHtml.includes('1 台设备已配对'), 'global paired counter rendered on Server');

  // Heartbeat updates timestamp
  TM.actions.advanceSimClockMs(60 * 1000);
  const hb = TM.actions.sendDeviceHeartbeat('dev-0001');
  assert.strictEqual(hb.ok, true);
  assert.strictEqual(hb.lastHeartbeatAtMs, TM.getSimNowMs());

  // Offline state
  TM.actions.toggleOffline();
  assert.strictEqual(TM.getClientPairingStatus().state, 'offline');
  TM.actions.toggleOffline();

  // Unbind -> MUST immediately show 未配对 (never hardcoded MacBook Pro!)
  TM.actions.unbindMiniDevice();
  assert.strictEqual(TM.getClientPairingStatus().state, 'unpaired');
  const unpairedHtml = TMClientViews.render(TM.getState());
  assert.ok(unpairedHtml.includes('未配对'), 'unpaired badge shown globally after unbind');
  assert.strictEqual(unpairedHtml.includes('已配对 · MacBook Pro'), false);
});

test('10C. Mini Local Bridge mode performs silent dual-scope 7d rotation (tmk_ + tmsync_) with 0 CLI disk writes', () => {
  const { ctx } = createHarness();
  const { TM } = ctx;
  TM.actions.grantDeviceSyncScope('dev-0001');
  TM.actions.applyRouteSwitch('codex', 'rt-codex-managed');

  const dev = TM.getState().clients.find((c) => c.id === 'dev-0001');
  const revBefore = TM.getState().tools.codex.configRevision;
  assert.strictEqual(TM.getState().bridgeConfig.mode, 'local_bridge');
  assert.strictEqual(dev.currentGen, 1);
  assert.strictEqual(dev.syncGen, 1);
  assert.ok(dev.syncExpiresAtMs > TM.getSimNowMs(), 'sync credential has 7-day expiry matching gateway key');

  const rot = TM.actions.runSilentBridgeRotation('dev-0001');
  assert.strictEqual(rot.ok, true);
  assert.strictEqual(rot.gatewayGen, 2);
  assert.strictEqual(rot.syncGen, 2);
  assert.strictEqual(rot.diskWrites, 0);
  assert.strictEqual(dev.currentGen, 2);
  assert.strictEqual(dev.syncGen, 2);
  assert.strictEqual(TM.getState().tools.codex.configRevision, revBefore, 'bridge hot-swap MUST NOT rewrite CLI disk files');

  // Verify live forwarding works immediately with Gen-2
  TM.actions.runCliVerify('codex', 'normal');
  assert.strictEqual(TM.getState().tools.codex.lastVerify.ok, true);
  assert.strictEqual(TM.getState().tools.codex.lastVerify.keyGen, 2);
});

test('10D. Client E2EE default ON + pre-upload local privacy scan blocks secret-bearing sessions while encrypting clean ones', () => {
  const { ctx } = createHarness();
  const { TM } = ctx;
  TM.actions.grantDeviceSyncScope('dev-0001');

  // Inject raw secret into sess-codex-01 -> pre-upload local privacy scan MUST hold it!
  TM.actions.simulateSecretInSelectedSession();
  const res = TM.actions.runAutoBackupNow();
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.e2ee, true, 'auto-backup encrypted client-side with E2EE');
  assert.strictEqual(res.privacyBlocked, 1, 'secret-bearing session held before upload');

  const heldSess = TM.getState().sessions.find((s) => s.id === 'sess-codex-01');
  assert.strictEqual(heldSess.privacyScanBlocked, true);
  assert.strictEqual(heldSess.hasUnsavedLocalChanges, true, 'held session NOT uploaded');

  const cleanSess = TM.getState().sessions.find((s) => s.id === 'sess-claude-01');
  assert.strictEqual(cleanSess.e2eeEncrypted, true, 'clean session uploaded as E2EE blind ciphertext');
  assert.strictEqual(cleanSess.hasUnsavedLocalChanges, false);
});

test('10E. Monorepo subpath workspaces isolate subpackages & Skill baseRev optimistic lock distinguishes fast-forward vs 409 divergence', () => {
  const { ctx } = createHarness();
  const { TM } = ctx;
  const st = TM.getState();

  const payWs = st.workspaces.find((w) => w.id === 'ws-pay-core');
  const atlasWs = st.workspaces.find((w) => w.id === 'ws-atlas-api');
  assert.strictEqual(payWs.gitRemote, atlasWs.gitRemote, 'shared monorepo remote');
  assert.notStrictEqual(payWs.subpath, atlasWs.subpath, 'distinct monorepo subpath isolates workspaces');

  TM.actions.grantDeviceSyncScope('dev-0001');
  const res = TM.actions.runAutoBackupNow();
  assert.strictEqual(res.syncedSkills, 1, 'fast-forward skill-verify-gate (baseRev===remoteRev) synced');
  assert.strictEqual(res.skippedConflictedSkills, 1, 'diverged skill-config-safe (baseRev!==remoteRev) skipped');
  const vGate = st.skills.find((s) => s.id === 'skill-verify-gate');
  assert.strictEqual(vGate.remoteRev, 2);
  assert.strictEqual(vGate.baseRev, 2);
  const cfgSafe = st.skills.find((s) => s.id === 'skill-config-safe');
  assert.strictEqual(cfgSafe.lastSyncConflict.status, 409);
});

test('10F. Legacy static global backup pairing token is retired from v0.0.1-r3 main UI on both Client Mini and Server', () => {
  const { ctx } = createHarness();
  const { TM, TMClientViews, TMServiceViews } = ctx;
  const st = TM.getState();

  const clientDeviceHtml = TMClientViews.render({ ...st, clientNav: 'settings', clientSettingsSub: 'device' });
  const srvBackupHtml = TMServiceViews.render({ ...st, serverNav: 'settings', serverSettingsSub: 'backup' });
  assert.strictEqual(clientDeviceHtml.includes('mini-bkp-token'), false, 'legacy static backup token input retired from Client UI');
  assert.strictEqual(srvBackupHtml.includes('BKP-PAIR-9104-TM'), false, 'legacy static global pairing token retired from Server UI');
  assert.ok(srvBackupHtml.includes('零知识 E2EE 盲存加密已生效'), 'Server sync tab clearly documents zero-knowledge E2EE');
});

console.log(`\nALL ${passed} AUTOMATED REPAIR VERIFICATION TESTS PASSED!`);
