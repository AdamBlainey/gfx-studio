import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_JSON_REQUEST_MAX_BYTES,
  PROJECT_DOCUMENT_MAX_BYTES,
  PROJECT_REQUEST_ENVELOPE_BYTES,
  PROJECT_REQUEST_MAX_BYTES,
  SESSION_SEED_REQUEST_ENVELOPE_BYTES,
  SESSION_SEED_REQUEST_MAX_BYTES
} from '../request-limits.js';
import { createDefaultSession } from '../session-model.js';
import { createSessionStore } from '../session-store.js';

const REPOSITORY_ROOT = fileURLToPath(new URL('..', import.meta.url));

test('central request limits match the pre-beta boundary contract exactly', () => {
  assert.equal(PROJECT_DOCUMENT_MAX_BYTES, 5_242_880);
  assert.equal(PROJECT_REQUEST_ENVELOPE_BYTES, 65_536);
  assert.equal(PROJECT_REQUEST_MAX_BYTES, 5_308_416);
  assert.equal(SESSION_SEED_REQUEST_ENVELOPE_BYTES, 262_144);
  assert.equal(SESSION_SEED_REQUEST_MAX_BYTES, 5_505_024);
  assert.equal(DEFAULT_JSON_REQUEST_MAX_BYTES, 1_048_576);
});

test('session request limits accept valid persisted seeds and reject bad bodies without stopping the server', {
  timeout: 30000
}, async (t) => {
  const server = await startTestServer(t);
  const sessionId = 'request-boundary';

  await assertHealthy(server.origin);

  const storeSessionId = 'large-persisted-hydration';
  const largeSeed = createDefaultSession(storeSessionId);
  largeSeed.meta.persistedProjectId = 'project-large-hydration';
  largeSeed.meta.persistedProjectName = 'Large Hydration';
  largeSeed.meta.persistedProjectMode = 'account';
  largeSeed.requestBoundaryPadding = 'x'.repeat(DEFAULT_JSON_REQUEST_MAX_BYTES + 128 * 1024);
  const browserGlobals = installRealServerSessionStore(server.origin);
  t.after(browserGlobals.restore);
  const store = createSessionStore(storeSessionId, {
    authorityMode: 'authenticated-project',
    deferRemoteHydration: true
  });
  assert.equal(await store.replaceSessionSeed(largeSeed), true);
  assert.equal(store.getState().meta.persistedProjectId, 'project-large-hydration');
  assert.equal(store.getState().activeDesignGraphicId, 'lower-third-demo');
  await assertHealthy(server.origin);

  const aboveLegacyLimit = createSizedSessionPatch(
    sessionId,
    0,
    DEFAULT_JSON_REQUEST_MAX_BYTES + 128 * 1024
  );
  const acceptedLegacyBoundary = await fetch(`${server.origin}/api/sessions/${sessionId}/state`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: aboveLegacyLimit
  });
  assert.equal(acceptedLegacyBoundary.status, 200);
  const acceptedLegacyPayload = await acceptedLegacyBoundary.json();
  assert.equal(acceptedLegacyPayload.revision, 1);
  assert.equal(acceptedLegacyPayload.state.meta.persistedProjectId, `project-${sessionId}`);
  assert.equal(acceptedLegacyPayload.state.activeDesignGraphicId, 'lower-third-demo');
  await assertHealthy(server.origin);

  const maximumSeed = createSizedSessionPatch(sessionId, 1, SESSION_SEED_REQUEST_MAX_BYTES);
  assert.equal(Buffer.byteLength(maximumSeed), SESSION_SEED_REQUEST_MAX_BYTES);
  const acceptedMaximum = await fetch(`${server.origin}/api/sessions/${sessionId}/state`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: maximumSeed
  });
  assert.equal(acceptedMaximum.status, 200);
  const acceptedMaximumPayload = await acceptedMaximum.json();
  assert.equal(acceptedMaximumPayload.revision, 2);
  assert.equal(acceptedMaximumPayload.state.meta.persistedProjectId, `project-${sessionId}`);
  assert.equal(acceptedMaximumPayload.state.activeDesignGraphicId, 'lower-third-demo');
  await assertHealthy(server.origin);

  const oversizedSeed = createSizedSessionPatch(sessionId, 2, SESSION_SEED_REQUEST_MAX_BYTES + 1);
  const rejectedOversized = await fetch(`${server.origin}/api/sessions/${sessionId}/state`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: oversizedSeed
  });
  assert.equal(rejectedOversized.status, 413);
  assert.deepEqual(await rejectedOversized.json(), {
    ok: false,
    code: 'request_too_large',
    message: 'Session request is too large.'
  });
  await assertHealthy(server.origin);

  const malformed = await fetch(`${server.origin}/api/sessions/${sessionId}/state`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: '{"revision":2,"state":'
  });
  assert.equal(malformed.status, 400);
  assert.deepEqual(await malformed.json(), {
    ok: false,
    code: 'invalid_request',
    message: 'Session request is invalid.'
  });
  await assertHealthy(server.origin);

  const maximumAction = createSizedActionRequest(DEFAULT_JSON_REQUEST_MAX_BYTES);
  const acceptedAction = await fetch(`${server.origin}/api/sessions/${sessionId}/actions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: maximumAction
  });
  assert.equal(acceptedAction.status, 200);
  assert.equal((await acceptedAction.json()).revision, 3);
  await assertHealthy(server.origin);

  const oversizedAction = createSizedActionRequest(DEFAULT_JSON_REQUEST_MAX_BYTES + 1);
  const rejectedAction = await fetch(`${server.origin}/api/sessions/${sessionId}/actions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: oversizedAction
  });
  assert.equal(rejectedAction.status, 413);
  assert.equal((await rejectedAction.json()).code, 'request_too_large');
  await assertHealthy(server.origin);
});

function createSizedActionRequest(targetBytes) {
  const payload = {
    clientId: 'boundary-test',
    action: {
      type: 'updateLayerProperties',
      graphicId: 'lower-third-demo',
      layerId: 'text-1',
      properties: { x: 300 },
      padding: ''
    }
  };
  const paddingBytes = targetBytes - Buffer.byteLength(JSON.stringify(payload));
  assert.ok(paddingBytes >= 0);
  payload.action.padding = 'x'.repeat(paddingBytes);
  const body = JSON.stringify(payload);
  assert.equal(Buffer.byteLength(body), targetBytes);
  return body;
}

function createSizedSessionPatch(sessionId, revision, targetBytes) {
  const state = createDefaultSession(sessionId);
  state.meta.persistedProjectId = `project-${sessionId}`;
  state.meta.persistedProjectName = 'Boundary Project';
  state.meta.persistedProjectMode = 'account';
  state.requestBoundaryPadding = '';
  const payload = {
    clientId: 'request-boundary-test',
    revision,
    state
  };
  const base = JSON.stringify(payload);
  const paddingBytes = targetBytes - Buffer.byteLength(base);
  assert.ok(paddingBytes >= 0, 'target request size must fit the base session payload');
  state.requestBoundaryPadding = 'x'.repeat(paddingBytes);
  const body = JSON.stringify(payload);
  assert.equal(Buffer.byteLength(body), targetBytes);
  return body;
}

async function assertHealthy(origin) {
  const response = await fetch(`${origin}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
}

function installRealServerSessionStore(origin) {
  const originalWindow = globalThis.window;
  const originalLocalStorage = globalThis.localStorage;
  const originalFetch = globalThis.fetch;
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  globalThis.window = {
    location: { href: `${origin}/?view=gateway&session=large-persisted-hydration` },
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    crypto: globalThis.crypto
  };
  globalThis.fetch = (url, options) => originalFetch(new URL(String(url), origin), options);

  return {
    restore() {
      globalThis.window = originalWindow;
      globalThis.localStorage = originalLocalStorage;
      globalThis.fetch = originalFetch;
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

  return { child, origin: `http://127.0.0.1:${port}` };
}
