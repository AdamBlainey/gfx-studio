import { DEKORUM_TELEMETRY_RELEASE } from './telemetry-release.js';

export const DEKORUM_TELEMETRY_ENDPOINT = 'https://telemetry.dekorum.mixup.live/v1/reopen';
export const DEKORUM_TELEMETRY_TIMEOUT_MS = 3000;
export const DEKORUM_TELEMETRY_STORAGE_KEYS = Object.freeze({
  consent: 'dekorumTelemetry:consent',
  promptDismissed: 'dekorumTelemetry:promptDismissed',
  installationId: 'dekorumTelemetry:installationId'
});
export const DEKORUM_TELEMETRY_PROMPT = 'Dekorum is an early preview. We’d really appreciate you sharing anonymous usage data to help us improve the app experience.';
export const DEKORUM_TELEMETRY_DISCLOSURE = 'Shares only an anonymous installation ID, app version, build, and free tier. It does not share your identity, Shows, graphics, Projects, sessions, or Output activity.';

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const AUTHORING_SURFACES = new Set(['gateway', 'designer', 'operator']);

export function isValidTelemetryInstallationId(value) {
  return typeof value === 'string' && UUID_V4_PATTERN.test(value);
}

export function isEligibleTelemetryRuntime(context = {}) {
  return context.protocol === 'https:'
    && context.hostname === 'dekorum.mixup.live'
    && context.topLevel === true
    && context.authenticated === true
    && context.appAvailable === true
    && AUTHORING_SURFACES.has(context.surface);
}

export function createTelemetryPayload(installationId) {
  if (!isValidTelemetryInstallationId(installationId)) return null;
  return {
    installation_id: installationId.toLowerCase(),
    app_version: DEKORUM_TELEMETRY_RELEASE.app_version,
    build: DEKORUM_TELEMETRY_RELEASE.build,
    tier: DEKORUM_TELEMETRY_RELEASE.tier
  };
}

export function readTelemetryPreference(storage) {
  const consent = safeStorageGet(storage, DEKORUM_TELEMETRY_STORAGE_KEYS.consent);
  const promptDismissed = safeStorageGet(storage, DEKORUM_TELEMETRY_STORAGE_KEYS.promptDismissed) === 'true';
  const storedId = safeStorageGet(storage, DEKORUM_TELEMETRY_STORAGE_KEYS.installationId);
  const installationId = isValidTelemetryInstallationId(storedId) ? storedId.toLowerCase() : null;
  if (storedId && !installationId) safeStorageRemove(storage, DEKORUM_TELEMETRY_STORAGE_KEYS.installationId);
  return {
    enabled: consent === 'enabled' && Boolean(installationId),
    decisionMade: consent === 'enabled' || consent === 'disabled',
    promptDismissed,
    installationId
  };
}

export function enableTelemetryPreference(storage, cryptoLike = globalThis.crypto) {
  const current = readTelemetryPreference(storage);
  const installationId = current.installationId || createInstallationId(cryptoLike);
  if (!installationId) return { ...current, enabled: false };
  safeStorageSet(storage, DEKORUM_TELEMETRY_STORAGE_KEYS.consent, 'enabled');
  safeStorageSet(storage, DEKORUM_TELEMETRY_STORAGE_KEYS.promptDismissed, 'true');
  safeStorageSet(storage, DEKORUM_TELEMETRY_STORAGE_KEYS.installationId, installationId);
  return readTelemetryPreference(storage);
}

export function disableTelemetryPreference(storage) {
  safeStorageSet(storage, DEKORUM_TELEMETRY_STORAGE_KEYS.consent, 'disabled');
  safeStorageSet(storage, DEKORUM_TELEMETRY_STORAGE_KEYS.promptDismissed, 'true');
  safeStorageRemove(storage, DEKORUM_TELEMETRY_STORAGE_KEYS.installationId);
  return readTelemetryPreference(storage);
}

export function renderTelemetryConsentMarkup() {
  return `
    <section class="telemetry-consent-toast" role="region" aria-label="Anonymous usage data choice" data-telemetry-consent-toast>
      <p class="telemetry-consent-message">${DEKORUM_TELEMETRY_PROMPT}</p>
      <p class="telemetry-disclosure">${DEKORUM_TELEMETRY_DISCLOSURE}</p>
      <div class="telemetry-consent-actions">
        <button class="tool-btn primary" type="button" aria-label="Share anonymous usage data with Dekorum" data-telemetry-consent-enable>Share anonymous usage</button>
        <button class="tool-btn secondary" type="button" aria-label="Do not share anonymous usage data" data-telemetry-consent-decline>Not now</button>
      </div>
    </section>
  `;
}

export function renderTelemetrySettingsMarkup(preference, panelOpen = false) {
  const enabled = preference?.enabled === true;
  return `
    <div class="telemetry-settings" data-telemetry-settings>
      <button class="tool-btn secondary telemetry-settings-trigger" type="button" aria-label="Open privacy settings" aria-controls="telemetry-settings-panel" aria-expanded="${panelOpen}" data-telemetry-settings-trigger>Privacy settings</button>
      <section id="telemetry-settings-panel" class="telemetry-settings-panel" aria-label="Privacy settings" data-telemetry-settings-panel${panelOpen ? '' : ' hidden'}>
        <div class="telemetry-settings-heading">
          <strong>Privacy</strong>
          <button class="telemetry-settings-close" type="button" aria-label="Close privacy settings" data-telemetry-settings-close>×</button>
        </div>
        <button class="telemetry-settings-switch" type="button" role="switch" aria-checked="${enabled}" aria-label="Share anonymous usage data" data-telemetry-settings-switch>
          <span>Share anonymous usage data</span>
          <span class="telemetry-settings-state">${enabled ? 'On' : 'Off'}</span>
        </button>
        <p class="telemetry-disclosure">${DEKORUM_TELEMETRY_DISCLOSURE}</p>
        <p class="telemetry-settings-note">Turning sharing off removes this browser’s local telemetry installation ID. It does not delete previously aggregated server data.</p>
      </section>
    </div>
  `;
}

export function createAnonymousReopenTelemetry(options = {}) {
  const windowLike = options.windowLike || globalThis.window;
  const documentLike = options.documentLike || globalThis.document;
  const storage = options.storage || safeWindowStorage(windowLike);
  const cryptoLike = options.cryptoLike || windowLike?.crypto || globalThis.crypto;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const AbortControllerImpl = options.AbortControllerImpl || globalThis.AbortController;
  const setTimeoutImpl = options.setTimeoutImpl || globalThis.setTimeout;
  const clearTimeoutImpl = options.clearTimeoutImpl || globalThis.clearTimeout;
  const endpoint = options.endpoint || DEKORUM_TELEMETRY_ENDPOINT;
  let attempted = false;
  let panelOpen = false;
  let context = null;
  let host = null;

  function getRuntimeContext(next = {}) {
    return {
      protocol: next.protocol || windowLike?.location?.protocol,
      hostname: next.hostname || windowLike?.location?.hostname,
      topLevel: typeof next.topLevel === 'boolean' ? next.topLevel : isTopLevel(windowLike),
      authenticated: next.authenticated === true,
      appAvailable: next.appAvailable === true,
      surface: next.surface
    };
  }

  async function attemptReport() {
    const preference = readTelemetryPreference(storage);
    if (attempted || !preference.enabled || !preference.installationId || !isEligibleTelemetryRuntime(context)) return false;
    attempted = true;
    const payload = createTelemetryPayload(preference.installationId);
    if (!payload || typeof fetchImpl !== 'function' || typeof AbortControllerImpl !== 'function') return false;
    const controller = new AbortControllerImpl();
    const timeout = setTimeoutImpl(() => controller.abort(), DEKORUM_TELEMETRY_TIMEOUT_MS);
    try {
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'omit',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        redirect: 'error',
        signal: controller.signal
      });
      if (response?.status !== 204 || response.redirected === true) return false;
      return typeof response.text !== 'function' || await response.text() === '';
    } catch {
      return false;
    } finally {
      clearTimeoutImpl(timeout);
    }
  }

  function renderUi(focusSelector = '') {
    if (!documentLike?.body || !isEligibleTelemetryRuntime(context)) {
      removeUi();
      return;
    }
    const preference = readTelemetryPreference(storage);
    if (!host) {
      host = documentLike.createElement('div');
      host.className = 'telemetry-ui-host';
      host.dataset.telemetryUiHost = '';
      documentLike.body.appendChild(host);
    }
    const showPrompt = context.surface === 'gateway' && !preference.decisionMade && !preference.promptDismissed;
    host.innerHTML = `${renderTelemetrySettingsMarkup(preference, panelOpen)}${showPrompt ? renderTelemetryConsentMarkup() : ''}`;
    bindUi();
    if (focusSelector) host.querySelector(focusSelector)?.focus?.();
  }

  function bindUi() {
    host?.querySelector('[data-telemetry-settings-trigger]')?.addEventListener('click', () => {
      panelOpen = !panelOpen;
      renderUi(panelOpen ? '[data-telemetry-settings-switch]' : '[data-telemetry-settings-trigger]');
    });
    host?.querySelector('[data-telemetry-settings-close]')?.addEventListener('click', () => {
      panelOpen = false;
      renderUi('[data-telemetry-settings-trigger]');
    });
    host?.querySelector('[data-telemetry-settings-switch]')?.addEventListener('click', async () => {
      const preference = readTelemetryPreference(storage);
      if (preference.enabled) disableTelemetryPreference(storage);
      else enableTelemetryPreference(storage, cryptoLike);
      renderUi('[data-telemetry-settings-switch]');
      await attemptReport();
    });
    host?.querySelector('[data-telemetry-consent-enable]')?.addEventListener('click', async () => {
      enableTelemetryPreference(storage, cryptoLike);
      renderUi('[data-telemetry-settings-trigger]');
      await attemptReport();
    });
    host?.querySelector('[data-telemetry-consent-decline]')?.addEventListener('click', () => {
      disableTelemetryPreference(storage);
      renderUi('[data-telemetry-settings-trigger]');
    });
  }

  function removeUi() {
    host?.remove?.();
    host = null;
    panelOpen = false;
  }

  async function sync(nextContext = {}) {
    context = getRuntimeContext(nextContext);
    renderUi();
    return attemptReport();
  }

  async function enable() {
    enableTelemetryPreference(storage, cryptoLike);
    renderUi();
    return attemptReport();
  }

  function disable() {
    const result = disableTelemetryPreference(storage);
    renderUi();
    return result;
  }

  return {
    sync,
    enable,
    disable,
    hide: removeUi,
    getPreference: () => readTelemetryPreference(storage),
    hasAttempted: () => attempted
  };
}

function createInstallationId(cryptoLike) {
  if (typeof cryptoLike?.randomUUID !== 'function') return null;
  const value = cryptoLike.randomUUID();
  return isValidTelemetryInstallationId(value) ? value.toLowerCase() : null;
}

function isTopLevel(windowLike) {
  try {
    return Boolean(windowLike && windowLike.self === windowLike.top);
  } catch {
    return false;
  }
}

function safeWindowStorage(windowLike) {
  try {
    return windowLike?.localStorage || null;
  } catch {
    return null;
  }
}

function safeStorageGet(storage, key) {
  try {
    return storage?.getItem?.(key) ?? null;
  } catch {
    return null;
  }
}

function safeStorageSet(storage, key, value) {
  try {
    storage?.setItem?.(key, value);
  } catch {
    // Consent remains off if storage is unavailable.
  }
}

function safeStorageRemove(storage, key) {
  try {
    storage?.removeItem?.(key);
  } catch {
    // Storage failures remain silent and cannot enable reporting.
  }
}
