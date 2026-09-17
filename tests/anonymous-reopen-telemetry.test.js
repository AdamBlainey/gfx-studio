import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  DEKORUM_TELEMETRY_DISCLOSURE,
  DEKORUM_TELEMETRY_ENDPOINT,
  DEKORUM_TELEMETRY_PROMPT,
  DEKORUM_TELEMETRY_STORAGE_KEYS,
  createAnonymousReopenTelemetry,
  createTelemetryPayload,
  disableTelemetryPreference,
  enableTelemetryPreference,
  isEligibleTelemetryRuntime,
  isValidTelemetryInstallationId,
  readTelemetryPreference,
  renderTelemetryConsentMarkup,
  renderTelemetrySettingsMarkup
} from '../anonymous-reopen-telemetry.js';
import { DEKORUM_TELEMETRY_RELEASE } from '../telemetry-release.js';

const FIRST_UUID = '00000000-0000-4000-8000-000000000001';
const SECOND_UUID = '00000000-0000-4000-8000-000000000002';

class MemoryStorage {
  constructor(entries = {}) { this.values = new Map(Object.entries(entries)); }
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

class FakeControl {
  constructor() { this.listeners = {}; this.focused = false; }
  addEventListener(type, listener) { this.listeners[type] = listener; }
  async click() { return this.listeners.click?.({ currentTarget: this }); }
  focus() { this.focused = true; }
}

class FakeHost {
  constructor() { this.dataset = {}; this.controls = {}; this.removed = false; this._innerHTML = ''; }
  set innerHTML(value) {
    this._innerHTML = value;
    this.controls = {};
    for (const selector of [
      '[data-telemetry-settings-trigger]', '[data-telemetry-settings-close]',
      '[data-telemetry-settings-switch]', '[data-telemetry-consent-enable]',
      '[data-telemetry-consent-decline]'
    ]) {
      if (value.includes(selector.slice(1, -1))) this.controls[selector] = new FakeControl();
    }
  }
  get innerHTML() { return this._innerHTML; }
  querySelector(selector) { return this.controls[selector] || null; }
  remove() { this.removed = true; }
}

class FakeDocument {
  constructor() {
    this.hosts = [];
    this.body = { appendChild: (host) => { this.hosts.push(host); } };
  }
  createElement() { return new FakeHost(); }
  get currentHost() { return this.hosts.at(-1); }
}

function canonicalContext(surface = 'gateway') {
  return {
    protocol: 'https:',
    hostname: 'dekorum.mixup.live',
    topLevel: true,
    authenticated: true,
    appAvailable: true,
    surface
  };
}

function uuidCrypto(values = [FIRST_UUID]) {
  let index = 0;
  return { randomUUID: () => values[Math.min(index++, values.length - 1)] };
}

function enabledStorage(id = FIRST_UUID) {
  return new MemoryStorage({
    [DEKORUM_TELEMETRY_STORAGE_KEYS.consent]: 'enabled',
    [DEKORUM_TELEMETRY_STORAGE_KEYS.promptDismissed]: 'true',
    [DEKORUM_TELEMETRY_STORAGE_KEYS.installationId]: id
  });
}

test('release metadata and transmitted payload are the exact four locked strings', () => {
  assert.deepEqual(DEKORUM_TELEMETRY_RELEASE, { app_version: '0.1.0', build: '1', tier: 'free' });
  assert.deepEqual(createTelemetryPayload(FIRST_UUID), {
    installation_id: FIRST_UUID,
    app_version: '0.1.0',
    build: '1',
    tier: 'free'
  });
  assert.equal(createTelemetryPayload('invalid'), null);
});

test('telemetry preference is off by default and creates no UUID before explicit opt in', () => {
  const storage = new MemoryStorage();
  assert.deepEqual(readTelemetryPreference(storage), {
    enabled: false,
    decisionMade: false,
    promptDismissed: false,
    installationId: null
  });
  assert.equal(storage.getItem(DEKORUM_TELEMETRY_STORAGE_KEYS.installationId), null);
});

test('opt in creates a valid UUID while opt out deletes it and re-enable creates a new one', () => {
  const storage = new MemoryStorage();
  const cryptoLike = uuidCrypto([FIRST_UUID, SECOND_UUID]);
  assert.equal(enableTelemetryPreference(storage, cryptoLike).installationId, FIRST_UUID);
  assert.equal(disableTelemetryPreference(storage).installationId, null);
  assert.equal(storage.getItem(DEKORUM_TELEMETRY_STORAGE_KEYS.installationId), null);
  assert.equal(enableTelemetryPreference(storage, cryptoLike).installationId, SECOND_UUID);
  assert.equal(isValidTelemetryInstallationId(SECOND_UUID), true);
});

test('malformed stored UUID is removed and replaced only on a later explicit enable', () => {
  const storage = enabledStorage('malformed');
  assert.deepEqual(readTelemetryPreference(storage), {
    enabled: false,
    decisionMade: true,
    promptDismissed: true,
    installationId: null
  });
  assert.equal(storage.getItem(DEKORUM_TELEMETRY_STORAGE_KEYS.installationId), null);
  assert.equal(enableTelemetryPreference(storage, uuidCrypto()).installationId, FIRST_UUID);
});

test('consent and settings markup contains exact copy, balanced actions, and accessible controls', () => {
  const consent = renderTelemetryConsentMarkup();
  assert.match(consent, new RegExp(DEKORUM_TELEMETRY_PROMPT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(consent, new RegExp(DEKORUM_TELEMETRY_DISCLOSURE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(consent, />Share anonymous usage</);
  assert.match(consent, />Not now</);
  assert.match(consent, /aria-label="Share anonymous usage data with Dekorum"/);
  assert.match(consent, /aria-label="Do not share anonymous usage data"/);
  assert.doesNotMatch(consent, /type="checkbox"|checked|countdown|dialog/i);

  const settings = renderTelemetrySettingsMarkup({ enabled: false }, true);
  assert.match(settings, /role="switch" aria-checked="false"/);
  assert.match(settings, /Share anonymous usage data/);
  assert.match(settings, /Previously aggregated server data/i);
});

test('first eligible Home renders toast and Settings; Not now dismisses once without reporting', async () => {
  const storage = new MemoryStorage();
  const documentLike = new FakeDocument();
  let requests = 0;
  const telemetry = createAnonymousReopenTelemetry({
    storage,
    documentLike,
    cryptoLike: uuidCrypto(),
    fetchImpl: async () => { requests += 1; return new Response(null, { status: 204 }); }
  });
  await telemetry.sync(canonicalContext());
  assert.match(documentLike.currentHost.innerHTML, /data-telemetry-consent-toast/);
  assert.match(documentLike.currentHost.innerHTML, /data-telemetry-settings/);
  await documentLike.currentHost.querySelector('[data-telemetry-consent-decline]').click();
  assert.doesNotMatch(documentLike.currentHost.innerHTML, /data-telemetry-consent-toast/);
  assert.equal(telemetry.getPreference().enabled, false);
  assert.equal(telemetry.getPreference().promptDismissed, true);
  assert.equal(requests, 0);
  await telemetry.sync(canonicalContext('designer'));
  await telemetry.sync(canonicalContext());
  assert.doesNotMatch(documentLike.currentHost.innerHTML, /data-telemetry-consent-toast/);
});

test('persistent Settings switch enables after Not now, disables with UUID deletion, and remains available', async () => {
  const storage = new MemoryStorage();
  const documentLike = new FakeDocument();
  let requests = 0;
  const telemetry = createAnonymousReopenTelemetry({
    storage,
    documentLike,
    cryptoLike: uuidCrypto([FIRST_UUID, SECOND_UUID]),
    fetchImpl: async () => { requests += 1; return new Response(null, { status: 204 }); }
  });
  await telemetry.sync(canonicalContext());
  await documentLike.currentHost.querySelector('[data-telemetry-consent-decline]').click();
  await documentLike.currentHost.querySelector('[data-telemetry-settings-trigger]').click();
  assert.match(documentLike.currentHost.innerHTML, /role="switch" aria-checked="false"/);
  await documentLike.currentHost.querySelector('[data-telemetry-settings-switch]').click();
  assert.equal(requests, 1);
  assert.equal(telemetry.getPreference().installationId, FIRST_UUID);
  assert.match(documentLike.currentHost.innerHTML, /role="switch" aria-checked="true"/);
  await documentLike.currentHost.querySelector('[data-telemetry-settings-switch]').click();
  assert.equal(telemetry.getPreference().installationId, null);
  assert.match(documentLike.currentHost.innerHTML, /role="switch" aria-checked="false"/);
  await documentLike.currentHost.querySelector('[data-telemetry-settings-switch]').click();
  assert.equal(telemetry.getPreference().installationId, SECOND_UUID);
  assert.equal(requests, 1);
  assert.doesNotMatch(documentLike.currentHost.innerHTML, /data-telemetry-consent-toast/);
});

test('Settings can enable later, report immediately once, disable, and avoid a same-document re-enable report', async () => {
  const storage = new MemoryStorage({
    [DEKORUM_TELEMETRY_STORAGE_KEYS.consent]: 'disabled',
    [DEKORUM_TELEMETRY_STORAGE_KEYS.promptDismissed]: 'true'
  });
  const requests = [];
  const telemetry = createAnonymousReopenTelemetry({
    storage,
    cryptoLike: uuidCrypto([FIRST_UUID, SECOND_UUID]),
    fetchImpl: async (url, options) => {
      requests.push({ url, options });
      return new Response(null, { status: 204 });
    }
  });
  await telemetry.sync(canonicalContext());
  assert.equal(await telemetry.enable(), true);
  assert.equal(requests.length, 1);
  telemetry.disable();
  assert.equal(storage.getItem(DEKORUM_TELEMETRY_STORAGE_KEYS.installationId), null);
  assert.equal(await telemetry.enable(), false);
  assert.equal(requests.length, 1);
  assert.equal(telemetry.getPreference().installationId, SECOND_UUID);
});

test('eligible consented document sends one exact privacy-bounded request across rerenders and route changes', async () => {
  const calls = [];
  const telemetry = createAnonymousReopenTelemetry({
    storage: enabledStorage(),
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return new Response(null, { status: 204 });
    }
  });
  assert.equal(await telemetry.sync(canonicalContext()), true);
  for (const surface of ['gateway', 'designer', 'operator', 'gateway']) {
    assert.equal(await telemetry.sync(canonicalContext(surface)), false);
  }
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, DEKORUM_TELEMETRY_ENDPOINT);
  assert.deepEqual(JSON.parse(calls[0].options.body), createTelemetryPayload(FIRST_UUID));
  assert.deepEqual(calls[0].options.headers, { 'Content-Type': 'application/json' });
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.credentials, 'omit');
  assert.equal(calls[0].options.cache, 'no-store');
  assert.equal(calls[0].options.referrerPolicy, 'no-referrer');
  assert.equal(calls[0].options.redirect, 'error');
});

test('each new document controller attempts once while focus visibility and BFCache have no hooks', async () => {
  let requests = 0;
  const options = {
    storage: enabledStorage(),
    fetchImpl: async () => { requests += 1; return new Response(null, { status: 204 }); }
  };
  await createAnonymousReopenTelemetry(options).sync(canonicalContext());
  await createAnonymousReopenTelemetry(options).sync(canonicalContext());
  assert.equal(requests, 2);
  const source = readFileSync(new URL('../anonymous-reopen-telemetry.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /visibilitychange|pageshow|pagehide|beforeunload|sendBeacon|focus\s*\(/);
});

test('forbidden hosts, protocols, frames, auth states, app states, and Output never report or mount UI', async () => {
  const contexts = [
    { ...canonicalContext(), hostname: 'gfxstudio.mixup.live' },
    { ...canonicalContext(), hostname: 'gfx-studio.onrender.com' },
    { ...canonicalContext(), hostname: 'localhost', protocol: 'http:' },
    { ...canonicalContext(), hostname: '127.0.0.1', protocol: 'http:' },
    { ...canonicalContext(), hostname: 'preview.example.pages.dev' },
    { ...canonicalContext(), protocol: 'http:' },
    { ...canonicalContext(), topLevel: false },
    { ...canonicalContext(), authenticated: false },
    { ...canonicalContext(), appAvailable: false },
    { ...canonicalContext(), surface: 'output' },
    { ...canonicalContext(), surface: 'auth' },
    { ...canonicalContext(), surface: 'request-access' }
  ];
  for (const context of contexts) assert.equal(isEligibleTelemetryRuntime(context), false);
  const documentLike = new FakeDocument();
  let requests = 0;
  const telemetry = createAnonymousReopenTelemetry({
    storage: enabledStorage(),
    documentLike,
    fetchImpl: async () => { requests += 1; return new Response(null, { status: 204 }); }
  });
  for (const context of contexts) await telemetry.sync(context);
  assert.equal(requests, 0);
  assert.equal(documentLike.hosts.length, 0);
});

test('three-second abort and every non-empty/non-204 outcome fail silently without retry', async () => {
  const timeoutValues = [];
  let requests = 0;
  const telemetry = createAnonymousReopenTelemetry({
    storage: enabledStorage(),
    setTimeoutImpl(callback, value) { timeoutValues.push(value); callback(); return 1; },
    clearTimeoutImpl() {},
    fetchImpl: async (_url, options) => {
      requests += 1;
      assert.equal(options.signal.aborted, true);
      return new Response('unexpected', { status: 200 });
    }
  });
  assert.equal(await telemetry.sync(canonicalContext()), false);
  assert.deepEqual(timeoutValues, [3000]);
  assert.equal(requests, 1);
  assert.equal(await telemetry.sync(canonicalContext()), false);
  assert.equal(requests, 1);
});

test('a redirected or non-empty 204-like response is not accepted as confirmed ingestion', async () => {
  for (const response of [
    { status: 204, redirected: true, text: async () => '' },
    { status: 204, redirected: false, text: async () => 'unexpected' }
  ]) {
    const telemetry = createAnonymousReopenTelemetry({
      storage: enabledStorage(),
      fetchImpl: async () => response
    });
    assert.equal(await telemetry.sync(canonicalContext()), false);
  }
});

test('application integration never passes identity or reports into authority diagnostics', () => {
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const telemetrySource = readFileSync(new URL('../anonymous-reopen-telemetry.js', import.meta.url), 'utf8');
  assert.match(appSource, /createAnonymousReopenTelemetry/);
  assert.match(appSource, /authenticated: Boolean\(authenticatedAppContext\?\.user && authenticatedAppContext\?\.projectApi\)/);
  assert.doesNotMatch(telemetrySource, /getAuthorityDiagnostics|authorityDiagnostics\.record|sessionId|projectId|user\.email|accessToken/);
});
