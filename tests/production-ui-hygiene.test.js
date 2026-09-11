import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  getAuthenticatedAuthoringRouteDecision,
  getRouteFromUrl,
  normalizeAuthenticatedAuthoringRoute
} from '../router.js';
import {
  isLoopbackHostname,
  isLoopbackRequest
} from '../authority-diagnostics.js';
import { createDefaultSession } from '../session-model.js';
import {
  SESSION_AUTHORITY_MODES,
  createSessionStore,
  getSessionStorageKey,
  getTemporarySessionStorageKey
} from '../session-store.js';
import { mountDesignerView, mountGatewayView, mountOperatorView, mountOutputView } from '../views.js';

test('authenticated projectless Designer and Operator routes resolve to canonical Home', () => {
  for (const view of ['designer', 'operator']) {
    const route = getRouteFromUrl(`https://gfxstudio.mixup.live/?view=${view}&session=deep-link`);
    const unresolved = getAuthenticatedAuthoringRouteDecision(route, {
      projectAuthorityState: 'unresolved'
    });
    const projectless = getAuthenticatedAuthoringRouteDecision(route, {
      projectAuthorityState: 'projectless'
    });

    assert.equal(unresolved.route.view, 'gateway');
    assert.equal(unresolved.normalizeUrl, true);
    assert.equal(projectless.route.view, 'gateway');
    assert.equal(projectless.normalizeUrl, true);
    assert.equal(projectless.route.sessionId, 'deep-link');

    const historyCalls = [];
    const normalized = normalizeAuthenticatedAuthoringRoute(route, {
      projectAuthorityState: 'projectless',
      baseHref: `https://gfxstudio.mixup.live/?view=${view}&session=deep-link&reset=1`,
      historyLike: {
        replaceState(...args) { historyCalls.push(args); }
      }
    });
    const normalizedUrl = new URL(normalized.normalizedUrl);
    assert.equal(normalized.route.view, 'gateway');
    assert.equal(normalizedUrl.searchParams.get('view'), 'gateway');
    assert.equal(normalizedUrl.searchParams.get('session'), 'deep-link');
    assert.equal(normalizedUrl.searchParams.has('reset'), false);
    assert.equal(historyCalls.length, 1);
  }
});

test('authenticated authoring requires both opened-project readiness and Project identity', () => {
  for (const view of ['designer', 'operator']) {
    const route = getRouteFromUrl(`https://studio.example.test/?view=${view}&session=opened`);
    const missingIdentity = getAuthenticatedAuthoringRouteDecision(route, {
      projectAuthorityState: 'ready',
      persistedProjectId: ''
    });
    const opened = getAuthenticatedAuthoringRouteDecision(route, {
      projectAuthorityState: 'ready',
      persistedProjectId: 'opened-project'
    });

    assert.equal(missingIdentity.route.view, 'gateway');
    assert.equal(opened.route.view, view);
    assert.equal(opened.normalizeUrl, false);
    assert.equal(opened.persistedProjectId, 'opened-project');
  }
});

test('authenticated route guard leaves Gateway and Output outside Project selection', () => {
  for (const view of ['gateway', 'output']) {
    const route = getRouteFromUrl(`https://studio.example.test/?view=${view}&session=boundary`);
    const decision = getAuthenticatedAuthoringRouteDecision(route, {
      projectAuthorityState: 'unresolved'
    });
    assert.equal(decision.route.view, view);
    assert.equal(decision.normalizeUrl, false);
  }
});

test('projectless authenticated lifecycle mounts Gateway without a temporary authoring surface', () => {
  for (const requestedView of ['designer', 'operator']) {
    const route = getRouteFromUrl(`https://studio.example.test/?view=${requestedView}&session=mount`);
    const decision = getAuthenticatedAuthoringRouteDecision(route, {
      projectAuthorityState: 'unresolved'
    });
    const root = createMarkupRoot();
    mountGatewayView(root, { persistedLoading: true });

    assert.equal(decision.route.view, 'gateway');
    assert.match(root.innerHTML, /data-gateway-root/);
    assert.match(root.innerHTML, /Loading saved Shows/);
    assert.doesNotMatch(root.innerHTML, /designer-shell|operator-shell|Temporary — export to keep/);
  }
});

test('authenticated projectless startup withholds account and temporary browser caches', (t) => {
  const previousWindow = globalThis.window;
  const previousLocalStorage = globalThis.localStorage;
  const sessionId = 'authenticated-projectless-cache';
  const accountCache = createDefaultSession(sessionId);
  accountCache.meta.persistedProjectId = 'cached-account-project';
  accountCache.meta.persistedProjectMode = 'account';
  accountCache.graphics[0].layers[0].x = 801;
  const temporaryCache = createDefaultSession(sessionId);
  temporaryCache.graphics[0].layers[0].x = 602;
  const values = new Map([
    [getSessionStorageKey(sessionId), JSON.stringify(accountCache)],
    [getTemporarySessionStorageKey(sessionId), JSON.stringify(temporaryCache)]
  ]);
  globalThis.localStorage = {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  globalThis.window = {
    location: { href: `https://studio.example.test/?view=designer&session=${sessionId}` },
    crypto: globalThis.crypto
  };
  t.after(() => {
    globalThis.window = previousWindow;
    globalThis.localStorage = previousLocalStorage;
  });

  const decision = getAuthenticatedAuthoringRouteDecision(
    getRouteFromUrl(globalThis.window.location.href),
    { projectAuthorityState: 'unresolved' }
  );
  const store = createSessionStore(sessionId, {
    authorityMode: SESSION_AUTHORITY_MODES.authenticatedProject,
    deferRemoteHydration: true
  });
  t.after(() => store.destroy());

  assert.equal(decision.route.view, 'gateway');
  assert.equal(store.getState().meta.persistedProjectId || '', '');
  assert.notEqual(store.getState().graphics[0].layers[0].x, 801);
  assert.notEqual(store.getState().graphics[0].layers[0].x, 602);
  assert.equal(values.get(getSessionStorageKey(sessionId)), JSON.stringify(accountCache));
  assert.equal(values.get(getTemporarySessionStorageKey(sessionId)), JSON.stringify(temporaryCache));
});

test('Development Debug is omitted outside loopback and mounted only on supported loopback hosts', () => {
  const hosts = [
    ['https://gfxstudio.mixup.live/', false],
    ['https://dekorum.mixup.live/', false],
    ['https://studio.example.test/', false],
    ['https://future-product.example/', false],
    ['http://localhost:8000/', true],
    ['http://127.0.0.1:8000/', true]
  ];

  for (const [href, expected] of hosts) {
    assert.equal(isLoopbackHostname(new URL(href)), expected, href);
    for (const mount of [mountDesignerView, mountOperatorView]) {
      const root = createMarkupRoot();
      mount(root, { showDevelopmentDebug: isLoopbackHostname(new URL(href)) });
      assert.equal(root.innerHTML.includes('Development Debug'), expected, href);
      assert.equal(root.innerHTML.includes('data-reset-session'), expected, href);
      assert.equal(root.innerHTML.includes('data-session-diagnostics'), expected, href);
    }
  }
});

test('loopback request capability fails closed for non-loopback host or peer', () => {
  assert.equal(isLoopbackRequest(
    { socket: { remoteAddress: '127.0.0.1' } },
    new URL('http://localhost:8000/api/sessions/demo/reset')
  ), true);
  assert.equal(isLoopbackRequest(
    { socket: { remoteAddress: '127.0.0.1' } },
    new URL('https://studio.example.test/api/sessions/demo/reset')
  ), false);
  assert.equal(isLoopbackRequest(
    { socket: { remoteAddress: '203.0.113.4' } },
    new URL('http://localhost:8000/api/sessions/demo/reset')
  ), false);
});

test('public temporary and Output markup remain independent of production debug gating', () => {
  const designerRoot = createMarkupRoot();
  const operatorRoot = createMarkupRoot();
  const outputRoot = createMarkupRoot();
  mountDesignerView(designerRoot, { showDevelopmentDebug: true });
  mountOperatorView(operatorRoot, { showDevelopmentDebug: true });
  mountOutputView(outputRoot);

  assert.match(designerRoot.innerHTML, /Temporary — export to keep/);
  assert.match(operatorRoot.innerHTML, /Temporary — export to keep/);
  assert.match(outputRoot.innerHTML, /data-output-root/);
  assert.doesNotMatch(outputRoot.innerHTML, /Development Debug|data-reset-session|app-topbar/);
});

test('application composition enforces route and Debug boundaries before binding controls', () => {
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const controllerSource = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');
  const serverSource = readFileSync(new URL('../server.js', import.meta.url), 'utf8');

  assert.match(appSource, /route = enforceAuthenticatedAuthoringRoute\(route, \{ startup: true \}\);/);
  assert.match(appSource, /nextRoute = enforceAuthenticatedAuthoringRoute\(nextRoute\);/);
  assert.match(appSource, /if \(isLoopbackHostname\(window\.location\)\) await store\.resetSession\(\);/);
  assert.match(controllerSource, /showDevelopmentDebug: isLoopbackHostname\(window\.location\)/);
  assert.equal((controllerSource.match(/refs\.resetButton\?\.addEventListener/g) || []).length, 2);
  assert.match(serverSource, /if \(!isLoopbackRequest\(request, url\)\) \{[\s\S]*return sendJson\(response, 404, \{ error: 'Not found' \}\);/);
});

function createMarkupRoot() {
  return {
    innerHTML: '',
    querySelector() { return null; }
  };
}
