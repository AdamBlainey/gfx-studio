import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { applyGraphicsAction } from '../graphics-actions.js';
import { createDefaultSession, getGraphicById } from '../session-model.js';
import {
  SESSION_AUTHORITY_MODES,
  createSessionStore,
  getSessionStorageKey,
  getTemporarySessionStorageKey
} from '../session-store.js';
import { savePersistedProjectFromControls } from '../view-controller.js';
import { mountDesignerView, mountOperatorView } from '../views.js';

const REPOSITORY_ROOT = fileURLToPath(new URL('..', import.meta.url));

test('public startup withholds account cache, seeds compatible temporary cache, and adopts one action', {
  timeout: 30000
}, async (t) => {
  const server = await startTestServer(t);
  const sessionId = 'public-startup-authority';
  const accountCache = createDefaultSession(sessionId);
  accountCache.meta.persistedProjectId = 'account-project-that-must-be-withheld';
  accountCache.meta.persistedProjectMode = 'account';
  accountCache.graphics[0].layers[0].x = 811;
  const temporaryCache = createDefaultSession(sessionId);
  temporaryCache.graphics[0].layers[0].x = 322;
  const browser = installBrowserSessionEnvironment(server.origin, new Map([
    [getSessionStorageKey(sessionId), JSON.stringify(accountCache)],
    [getTemporarySessionStorageKey(sessionId), JSON.stringify(temporaryCache)]
  ]));
  t.after(browser.restore);

  const store = createSessionStore(sessionId, {
    authorityMode: 'public-temporary',
    deferRemoteHydration: true
  });
  assert.equal(store.getState().meta.persistedProjectId || '', '');
  assert.equal(store.getState().graphics[0].layers[0].x, 322);
  assert.equal(await store.startRemoteSync(), true);
  assert.equal(store.getRevision(), 1);

  const graphic = getGraphicById(store.getState(), store.getState().activeDesignGraphicId);
  const layer = graphic.layers[0];
  const action = {
    type: 'updateLayerProperties',
    graphicId: graphic.id,
    layerId: layer.id,
    properties: { x: 477 }
  };
  assert.equal(await store.dispatchAction(action), true);
  assert.equal(store.getRevision(), 2);
  assert.equal(browser.actionRequests.length, 1);
  assert.equal(applyGraphicsAction(browser.expectedActionState, action), true);

  const authoritativeResponse = await browser.fetchOriginal(`${server.origin}/api/sessions/${sessionId}`);
  const authoritative = await authoritativeResponse.json();
  assert.equal(authoritative.revision, 2);
  assert.equal(authoritative.state.graphics[0].layers[0].x, 477);

  let projectPutCount = 0;
  const saveResult = await savePersistedProjectFromControls(createSaveRefs(), store, {
    getSession: () => store.getState(),
    commitPendingEdit: async () => true,
    projectApi: { async saveProject() { projectPutCount += 1; return { ok: true }; } }
  });
  assert.equal(saveResult.code, 'project_save_unavailable');
  assert.notEqual(saveResult.code, 'pending_designer_edit_failed');
  assert.equal(projectPutCount, 0);
  assert.equal(browser.values.get(getSessionStorageKey(sessionId)), JSON.stringify(accountCache));
  assert.deepEqual(store.getStartupAuthorityStatus(), {
    authorityMode: SESSION_AUTHORITY_MODES.publicTemporary,
    compatibleCacheExisted: true,
    incompatibleAccountCacheWithheld: true,
    startupReconciliationSource: 'temporary_cache_seed',
    seedResult: 'accepted',
    authoringInteractive: true
  });
});

test('public startup withholds an account cache when no temporary cache exists', (t) => {
  const sessionId = 'withhold-account-only';
  const accountCache = createDefaultSession(sessionId);
  accountCache.meta.persistedProjectId = 'private-account-project';
  accountCache.meta.persistedProjectMode = 'account';
  const browser = installBrowserSessionEnvironment('http://127.0.0.1:1', new Map([
    [getSessionStorageKey(sessionId), JSON.stringify(accountCache)]
  ]), sessionId);
  t.after(browser.restore);

  const store = createSessionStore(sessionId, {
    authorityMode: SESSION_AUTHORITY_MODES.publicTemporary,
    deferRemoteHydration: true
  });
  assert.equal(store.getState().meta.persistedProjectId || '', '');
  assert.equal(store.getStartupAuthorityStatus().compatibleCacheExisted, false);
  assert.equal(store.getStartupAuthorityStatus().incompatibleAccountCacheWithheld, true);
  assert.equal(browser.values.get(getSessionStorageKey(sessionId)), JSON.stringify(accountCache));
});

test('Output ignores browser authoring caches and only adopts the remote runtime', {
  timeout: 30000
}, async (t) => {
  const server = await startTestServer(t);
  const sessionId = 'output-remote-authority';
  const cached = createDefaultSession(sessionId);
  cached.graphics[0].layers[0].x = 909;
  const browser = installBrowserSessionEnvironment(server.origin, new Map([
    [getTemporarySessionStorageKey(sessionId), JSON.stringify(cached)]
  ]), sessionId);
  t.after(browser.restore);

  const store = createSessionStore(sessionId, {
    authorityMode: SESSION_AUTHORITY_MODES.output,
    deferRemoteHydration: true
  });
  assert.notEqual(store.getState().graphics[0].layers[0].x, 909);
  assert.equal(await store.startRemoteSync(), true);
  assert.equal(browser.requests.filter((request) => request.method === 'PATCH').length, 0);
  const outputStateBefore = structuredClone(store.getState());
  assert.equal(store.update((state) => { state.meta.projectName = 'Forbidden Output mutation'; }), false);
  assert.equal(await store.dispatchAction({ type: 'clearProgram' }), false);
  assert.equal(await store.resetSession(), false);
  assert.deepEqual(store.getState(), outputStateBefore);
  assert.equal(browser.requests.filter((request) => request.method !== 'GET').length, 0);
  assert.equal(store.getStartupAuthorityStatus().startupReconciliationSource, 'remote_runtime');
  assert.equal(store.getStartupAuthorityStatus().authoringInteractive, false);
});

test('authenticated Project mode ignores browser caches and seeds only the opened Project', {
  timeout: 30000
}, async (t) => {
  const server = await startTestServer(t);
  const sessionId = 'authenticated-project-authority';
  const staleCache = createDefaultSession(sessionId);
  staleCache.meta.persistedProjectId = 'stale-cached-project';
  staleCache.meta.persistedProjectMode = 'account';
  staleCache.graphics[0].layers[0].x = 901;
  const browser = installBrowserSessionEnvironment(server.origin, new Map([
    [getSessionStorageKey(sessionId), JSON.stringify(staleCache)],
    [getTemporarySessionStorageKey(sessionId), JSON.stringify(staleCache)]
  ]), sessionId);
  t.after(browser.restore);

  const store = createSessionStore(sessionId, {
    authorityMode: SESSION_AUTHORITY_MODES.authenticatedProject,
    deferRemoteHydration: true
  });
  assert.equal(store.getState().meta.persistedProjectId || '', '');
  assert.notEqual(store.getState().graphics[0].layers[0].x, 901);

  const openedProjectSeed = createDefaultSession(sessionId);
  openedProjectSeed.meta.persistedProjectId = 'opened-project-from-api';
  openedProjectSeed.meta.persistedProjectMode = 'account';
  openedProjectSeed.graphics[0].layers[0].x = 415;
  assert.equal(await store.replaceSessionSeed(openedProjectSeed), true);
  assert.equal(await store.startRemoteSync(), true);
  assert.equal(store.getState().meta.persistedProjectId, 'opened-project-from-api');
  assert.equal(store.getState().graphics[0].layers[0].x, 415);
  assert.equal(browser.requests.filter((request) => request.method === 'PATCH').length, 1);
  assert.equal(browser.values.get(getSessionStorageKey(sessionId)), JSON.stringify(staleCache));
  assert.equal(browser.values.get(getTemporarySessionStorageKey(sessionId)), JSON.stringify(staleCache));
});

test('public topbars omit Account while authenticated topbars retain its trigger and panel', () => {
  for (const mount of [mountDesignerView, mountOperatorView]) {
    const publicRoot = createMarkupRoot();
    const authenticatedRoot = createMarkupRoot();
    mount(publicRoot, { viewLinks: {}, showAccountControl: false });
    mount(authenticatedRoot, { viewLinks: {}, showAccountControl: true });
    assert.doesNotMatch(publicRoot.innerHTML, /data-project-account-menu(?:-trigger|-panel)?/);
    assert.match(authenticatedRoot.innerHTML, /data-project-account-menu-trigger/);
    assert.match(authenticatedRoot.innerHTML, /data-project-account-menu-panel/);
  }
});

test('Gateway rendering cannot reference Designer-controller mutation locals', () => {
  const source = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');
  const gatewayBody = source.slice(
    source.indexOf('function createGatewayController'),
    source.indexOf('function createDesignerController')
  );
  const designerBody = source.slice(source.indexOf('function createDesignerController'));
  assert.doesNotMatch(gatewayBody, /lastDesignerMutation/);
  assert.match(designerBody, /lastDesignerMutation/);
  assert.match(designerBody, /designer_rerender_authority/);
});

function createSaveRefs() {
  return {
    projectNameInput: null,
    projectFileStatus: { textContent: '' },
    projectSaveStatus: { textContent: '', dataset: {} },
    projectSaveButton: { hidden: false, disabled: false }
  };
}

function installBrowserSessionEnvironment(origin, values, sessionId = 'public-startup-authority') {
  const previousWindow = globalThis.window;
  const previousLocalStorage = globalThis.localStorage;
  const previousFetch = globalThis.fetch;
  const actionRequests = [];
  const requests = [];
  const expectedActionState = createDefaultSession(sessionId);
  expectedActionState.graphics[0].layers[0].x = 322;
  globalThis.localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  globalThis.window = {
    location: { href: `${origin}/?view=designer&session=${sessionId}` },
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: () => 1,
    clearInterval() {},
    crypto: globalThis.crypto
  };
  globalThis.fetch = (url, options = {}) => {
    const absolute = new URL(String(url), origin);
    requests.push({ method: options.method || 'GET', pathname: absolute.pathname });
    if (absolute.pathname.endsWith('/actions')) actionRequests.push(JSON.parse(options.body));
    return previousFetch(absolute, options);
  };
  return {
    values,
    actionRequests,
    requests,
    expectedActionState,
    fetchOriginal: previousFetch,
    restore() {
      globalThis.window = previousWindow;
      globalThis.localStorage = previousLocalStorage;
      globalThis.fetch = previousFetch;
    }
  };
}

function createMarkupRoot() {
  return {
    innerHTML: '',
    querySelector() { return null; }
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
  return { origin: `http://127.0.0.1:${port}` };
}
