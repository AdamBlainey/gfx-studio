import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { request as httpRequest } from 'node:http';

import {
  AUTHORITY_DIAGNOSTICS_SCHEMA_VERSION,
  createAuthorityDiagnostics,
  describeAuthorityProperties,
  getAuthorityDiagnosticHeaders,
  initializeAuthorityDiagnostics,
  isAuthorityDiagnosticsEnabled,
  isLoopbackAuthorityDiagnosticsRequest,
  reportAccountMenuStructure,
  sanitizeAuthorityDiagnosticDetail,
  sanitizeRuntimeError
} from '../authority-diagnostics.js';
import { applyGraphicsAction } from '../graphics-actions.js';
import { createProjectApiClient } from '../project-api-client.js';
import {
  SESSION_AUTHORITY_MODES,
  createSessionStore,
  getRemoteSnapshotAdoptionResult,
  getSessionAuthorityMode
} from '../session-store.js';
import { createDefaultSession, getGraphicById } from '../session-model.js';

const REPOSITORY_ROOT = fileURLToPath(new URL('..', import.meta.url));

test('authority diagnostics require the explicit query on an exact loopback hostname', () => {
  assert.equal(isAuthorityDiagnosticsEnabled(new URL('http://localhost:8000/?diagnostics=authority')), true);
  assert.equal(isAuthorityDiagnosticsEnabled(new URL('http://127.0.0.1:8000/?diagnostics=authority')), true);
  assert.equal(isAuthorityDiagnosticsEnabled(new URL('http://localhost:8000/')), false);
  assert.equal(isAuthorityDiagnosticsEnabled(new URL('https://gfxstudio.mixup.live/?diagnostics=authority')), false);
  assert.equal(isAuthorityDiagnosticsEnabled(new URL('http://localhost.example/?diagnostics=authority')), false);
});

test('server diagnostic authorization requires loopback host, peer and marker', () => {
  const request = {
    socket: { remoteAddress: '::ffff:127.0.0.1' },
    headers: {}
  };
  assert.equal(isLoopbackAuthorityDiagnosticsRequest(
    request,
    new URL('http://localhost:8000/api/local-authority-diagnostics?diagnostics=authority')
  ), true);
  assert.equal(isLoopbackAuthorityDiagnosticsRequest(
    request,
    new URL('http://localhost:8000/api/local-authority-diagnostics')
  ), false);
  assert.equal(isLoopbackAuthorityDiagnosticsRequest(
    request,
    new URL('https://gfxstudio.mixup.live/api/local-authority-diagnostics?diagnostics=authority')
  ), false);
  assert.equal(isLoopbackAuthorityDiagnosticsRequest(
    { ...request, socket: { remoteAddress: '203.0.113.9' } },
    new URL('http://localhost:8000/api/local-authority-diagnostics?diagnostics=authority')
  ), false);
  assert.equal(isLoopbackAuthorityDiagnosticsRequest(
    {
      ...request,
      socket: { remoteAddress: '203.0.113.9' },
      headers: { 'x-gfx-authority-diagnostics': 'authority-v1' }
    },
    new URL('http://localhost:8000/api/sessions/test/actions')
  ), false);
  assert.equal(isLoopbackAuthorityDiagnosticsRequest(
    { ...request, headers: { 'x-gfx-authority-diagnostics': 'authority-v1' } },
    new URL('https://gfxstudio.mixup.live/api/sessions/test/actions')
  ), false);
});

test('diagnostic sanitization keeps safe authority metadata and removes sensitive values', () => {
  const secretText = 'Super Secret Lower Third';
  const secretToken = 'eyJ.private.token';
  const secretId = '9a512d7b-complete-project-id';
  const safe = sanitizeAuthorityDiagnosticDetail({
    source: 'inspector',
    propertyNames: ['x', 'text', 'password'],
    properties: describeAuthorityProperties(
      { x: 10, text: 'old private text' },
      { x: 42, text: secretText },
      { x: 42, text: secretText }
    ),
    authenticated: true,
    email: 'person@example.com',
    name: 'Private Person',
    accessToken: secretToken,
    authorization: `Bearer ${secretToken}`,
    projectId: secretId,
    sessionId: 'complete-session-id',
    projectDocument: { savedGraphics: [{ text: secretText }] },
    requestBody: { text: secretText },
    cookie: 'secret-cookie'
  });

  assert.deepEqual(safe.propertyNames, ['x', 'text']);
  assert.deepEqual(safe.properties, [
    { property: 'x', previousValue: 10, intendedValue: 42, authoritativeValue: 42 },
    {
      property: 'text',
      previousLength: 16,
      intendedLength: secretText.length,
      authoritativeLength: secretText.length
    }
  ]);
  const output = JSON.stringify(safe);
  for (const forbidden of [secretText, secretToken, secretId, 'person@example.com', 'Private Person', 'complete-session-id', 'secret-cookie']) {
    assert.equal(output.includes(forbidden), false);
  }
});

test('diagnostic event retention is bounded and copied output is sanitized', () => {
  let tick = 0;
  const diagnostics = createAuthorityDiagnostics({
    enabled: true,
    maxEvents: 3,
    now: () => `2026-09-10T00:00:0${tick++}.000Z`
  });
  for (let index = 0; index < 5; index += 1) {
    diagnostics.record('mutation', {
      actionDispatchCount: index,
      email: 'hidden@example.com',
      projectId: `private-project-${index}`,
      textValue: 'Never copy this graphic text'
    });
  }
  assert.deepEqual(diagnostics.getEvents().map((event) => event.sequence), [3, 4, 5]);
  const copied = diagnostics.getCopyText();
  assert.match(copied, /Local Authority Diagnostics/);
  assert.equal(copied.includes('hidden@example.com'), false);
  assert.equal(copied.includes('private-project-'), false);
  assert.equal(copied.includes('Never copy this graphic text'), false);
  diagnostics.clear();
  assert.deepEqual(diagnostics.getEvents(), []);
});

test('runtime errors expose category, safe code, filename and line without message or payload', () => {
  const safe = sanitizeRuntimeError({
    name: 'TypeError',
    code: 'account_menu_failure',
    message: 'User person@example.com token eyJ.secret',
    filename: 'https://localhost/private/path/app.js?token=secret',
    lineno: 419
  });
  assert.deepEqual(safe, {
    errorCategory: 'TypeError',
    safeCode: 'account_menu_failure',
    sourceFilename: 'app.js',
    lineNumber: 419
  });
  assert.equal(JSON.stringify(safe).includes('person@example.com'), false);
});

test('snapshot adoption diagnostics preserve every existing rejection reason', () => {
  const current = createDefaultSession('diagnostic-adoption');
  current.meta.persistedProjectId = 'project-one';
  const matching = structuredClone(current);
  const different = structuredClone(current);
  different.meta.persistedProjectId = 'project-two';

  assert.equal(getRemoteSnapshotAdoptionResult(current, null, 4, 5).reason, 'invalid_snapshot');
  assert.equal(getRemoteSnapshotAdoptionResult(current, matching, 4, 5, { hasPendingLocalState: true }).reason, 'pending_local_state');
  assert.equal(getRemoteSnapshotAdoptionResult(current, matching, 4, 3).reason, 'stale_revision');
  assert.equal(getRemoteSnapshotAdoptionResult(current, different, 4, 5).reason, 'project_mismatch');
  assert.equal(getRemoteSnapshotAdoptionResult(current, different, 4, 5, {
    authorityMode: SESSION_AUTHORITY_MODES.authenticatedProject
  }).reason, 'project_mismatch');
  assert.equal(getRemoteSnapshotAdoptionResult(createDefaultSession('diagnostic-adoption'), different, 0, 5, {
    authorityMode: SESSION_AUTHORITY_MODES.publicTemporary
  }).reason, 'account_state_in_public_mode');
  assert.deepEqual(getRemoteSnapshotAdoptionResult(current, matching, 4, 5), { adopted: true, reason: 'accepted' });
});

test('route and authentication facts select explicit session authority modes', () => {
  assert.equal(getSessionAuthorityMode('designer', false), SESSION_AUTHORITY_MODES.publicTemporary);
  assert.equal(getSessionAuthorityMode('gateway', true), SESSION_AUTHORITY_MODES.authenticatedProject);
  assert.equal(getSessionAuthorityMode('operator', true), SESSION_AUTHORITY_MODES.authenticatedProject);
  assert.equal(getSessionAuthorityMode('output', true), SESSION_AUTHORITY_MODES.output);
});

test('startup authority diagnostics expose only structural mode and reconciliation facts', () => {
  const diagnostics = createAuthorityDiagnostics({ enabled: true });
  diagnostics.record('startup_reconciliation', {
    authorityMode: 'public-temporary',
    compatibleCacheExisted: true,
    incompatibleAccountCacheWithheld: true,
    startupReconciliationSource: 'temporary_cache_seed',
    seedResult: 'accepted',
    finalProjectIdentityEqual: true,
    authoringInteractive: true,
    projectId: 'private-project-id',
    sessionId: 'private-session-id'
  });
  const copied = diagnostics.getCopyText();
  assert.match(copied, /public-temporary/);
  assert.match(copied, /temporary_cache_seed/);
  assert.equal(copied.includes('private-project-id'), false);
  assert.equal(copied.includes('private-session-id'), false);
});

test('account menu reports structure without copying identity text', async () => {
  const identityText = 'private-person@example.com';
  const signOut = { dataset: { accountSignOutBound: 'true' } };
  const identity = {};
  const panel = {
    hidden: false,
    querySelector(selector) {
      if (selector === '.topbar-menu-user') return identity;
      if (selector === '[data-project-account-sign-out]') return signOut;
      return null;
    },
    getBoundingClientRect: () => ({ width: 240, height: 96 }),
    textContent: identityText
  };
  const trigger = { getAttribute: () => 'true' };
  const menu = { querySelector: () => trigger };
  const windowLike = createDiagnosticWindow();
  initializeAuthorityDiagnostics({
    windowLike,
    documentLike: {},
    fetchImpl: async () => new Response(JSON.stringify({
      enabled: true,
      schemaVersion: AUTHORITY_DIAGNOSTICS_SCHEMA_VERSION,
      pid: 123,
      startedAt: '2026-09-10T00:00:00.000Z',
      uptimeSeconds: 7
    }), { status: 200 })
  });
  const report = reportAccountMenuStructure({
    projectAccountMenu: menu,
    projectAccountMenuButton: trigger,
    projectAccountMenuPanel: panel
  }, { user: { email: identityText }, onSignOut() {} }, 'after_hydration');

  assert.equal(report.identityInserted, true);
  assert.equal(report.signOutInserted, true);
  assert.equal(report.handlerBound, true);
  assert.equal(JSON.stringify(report).includes(identityText), false);
  await Promise.resolve();
});

test('enabled instrumentation observes one real action request without changing adoption or retry behavior', async (t) => {
  const sessionId = 'diagnostic-action';
  const browser = installBrowserGlobals();
  t.after(browser.restore);
  const diagnostics = createAuthorityDiagnostics({ enabled: true });
  let requestCount = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    requestCount += 1;
    assert.equal(options.headers['X-GFX-Authority-Diagnostics'], 'authority-v1');
    const body = JSON.parse(options.body);
    const next = structuredClone(store.getState());
    assert.equal(applyGraphicsAction(next, body.action), true);
    return new Response(JSON.stringify({
      revision: 1,
      state: next,
      authorityDiagnostics: {
        serverRevisionBefore: 0,
        serverRevisionAfter: 1,
        reducerContainsIntended: true,
        currentSessionMatchesResponse: true
      }
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const store = createSessionStore(sessionId, { deferRemoteHydration: true, diagnostics });
  const graphic = getGraphicById(store.getState(), store.getState().activeDesignGraphicId);
  const layer = graphic.layers[0];
  const result = await store.dispatchAction({
    type: 'updateLayerProperties',
    graphicId: graphic.id,
    layerId: layer.id,
    properties: { x: 347 }
  });

  assert.equal(result, true);
  assert.equal(requestCount, 1);
  assert.equal(getGraphicById(store.getState(), graphic.id).layers[0].x, 347);
  assert.deepEqual(getAuthorityDiagnosticHeaders(createAuthorityDiagnostics({ enabled: false })), {});
  assert.ok(diagnostics.getEvents().some((event) => event.type === 'snapshot_adoption' && event.detail.reason === 'accepted'));
});

test('enabled project diagnostics do not change Save request count or payload', async () => {
  const diagnostics = createAuthorityDiagnostics({ enabled: true });
  const requests = [];
  const client = createProjectApiClient({
    auth: {
      async getSession() {
        return { data: { session: { access_token: 'private-test-token' } }, error: null };
      }
    }
  }, {
    diagnostics,
    fetchImpl: async (path, options) => {
      requests.push({ path, options });
      return new Response(JSON.stringify({
        ok: true,
        project: { id: 'private-project-id', name: 'Private Project Name' }
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
  });
  const payload = { name: 'Private Project Name', project: { savedGraphics: [] } };
  const result = await client.saveProject('private-project-id', payload);

  assert.equal(result.ok, true);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].path, '/api/projects/private-project-id');
  assert.deepEqual(JSON.parse(requests[0].options.body), payload);
  assert.equal(requests[0].options.headers['X-GFX-Authority-Diagnostics'], 'authority-v1');
  const copied = diagnostics.getCopyText();
  assert.equal(copied.includes('private-project-id'), false);
  assert.equal(copied.includes('Private Project Name'), false);
  assert.equal(copied.includes('private-test-token'), false);
});

test('fresh server exposes identity only through the marked loopback endpoint', { timeout: 30000 }, async (t) => {
  const server = await startTestServer(t);
  const absent = await fetch(`${server.origin}/api/local-authority-diagnostics`);
  assert.equal(absent.status, 404);
  const response = await fetch(`${server.origin}/api/local-authority-diagnostics?diagnostics=authority`);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.enabled, true);
  assert.equal(payload.schemaVersion, AUTHORITY_DIAGNOSTICS_SCHEMA_VERSION);
  assert.equal(Number.isInteger(payload.pid), true);
  assert.equal(typeof payload.startedAt, 'string');
  assert.equal(Number.isInteger(payload.uptimeSeconds), true);

  const sessionResponse = await fetch(`${server.origin}/api/sessions/diagnostic-response-boundary`);
  const session = await sessionResponse.json();
  const graphic = getGraphicById(session.state, session.state.activeDesignGraphicId);
  const actionResponse = await fetch(`${server.origin}/api/sessions/diagnostic-response-boundary/actions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      clientId: 'ordinary-client',
      action: {
        type: 'updateLayerProperties',
        graphicId: graphic.id,
        layerId: graphic.layers[0].id,
        properties: { x: graphic.layers[0].x + 1 }
      }
    })
  });
  const ordinaryPayload = await actionResponse.json();
  assert.equal(actionResponse.status, 200);
  assert.equal(Object.hasOwn(ordinaryPayload, 'authorityDiagnostics'), false);

  const rejectedReset = await requestJson({
    port: server.port,
    hostHeader: 'studio.example.test',
    path: '/api/sessions/non-loopback-reset/reset',
    method: 'POST',
    body: { clientId: 'direct-invocation' }
  });
  assert.equal(rejectedReset.status, 404);
  assert.deepEqual(rejectedReset.body, { error: 'Not found' });
});

function createDiagnosticWindow() {
  return {
    location: new URL('http://localhost:8000/?diagnostics=authority'),
    navigator: { serviceWorker: { controller: null } },
    performance: { getEntriesByType: () => [] },
    caches: { keys: async () => [] },
    addEventListener() {}
  };
}

function installBrowserGlobals() {
  const previousWindow = globalThis.window;
  const previousLocalStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  globalThis.window = {
    location: { href: 'http://localhost:8000/?diagnostics=authority' },
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    crypto: globalThis.crypto
  };
  return {
    restore() {
      globalThis.window = previousWindow;
      globalThis.localStorage = previousLocalStorage;
    }
  };
}

async function startTestServer(t) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: REPOSITORY_ROOT,
    env: {
      PORT: '0',
      AUTH_REQUIRED: 'false',
      BETA_INVITE_REQUIRED: 'false',
      PROJECT_PERSISTENCE_ENABLED: 'false'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  t.after(async () => {
    if (child.exitCode === null) child.kill('SIGTERM');
    await new Promise((resolve) => {
      if (child.exitCode !== null) return resolve();
      child.once('exit', resolve);
    });
  });
  const port = await new Promise((resolve, reject) => {
    let stdout = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
      const match = stdout.match(/localhost:(\d+)/);
      if (match) resolve(Number(match[1]));
    });
    child.once('exit', (code) => reject(new Error(`Test server exited with ${code}: ${stderr}`)));
    child.once('error', reject);
  });
  return { origin: `http://127.0.0.1:${port}`, port };
}

function requestJson({ port, hostHeader, path, method = 'GET', body = null }) {
  return new Promise((resolve, reject) => {
    const payload = body === null ? '' : JSON.stringify(body);
    const request = httpRequest({
      hostname: '127.0.0.1',
      port,
      path,
      method,
      headers: {
        Host: hostHeader,
        Accept: 'application/json',
        ...(payload ? {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload)
        } : {})
      }
    }, (response) => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { text += chunk; });
      response.on('end', () => resolve({
        status: response.statusCode,
        body: JSON.parse(text)
      }));
    });
    request.once('error', reject);
    if (payload) request.write(payload);
    request.end();
  });
}
