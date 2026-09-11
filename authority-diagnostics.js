export const AUTHORITY_DIAGNOSTICS_SCHEMA_VERSION = 1;
export const AUTHORITY_DIAGNOSTICS_MAX_EVENTS = 200;

const SAFE_PROPERTIES = new Set([
  'x', 'y', 'width', 'height', 'rotation', 'fontSize', 'strokeWidth', 'opacity',
  'skewX', 'points', 'text', 'fontFamily', 'fontStyle', 'color', 'strokeColor',
  'fill', 'objectFit'
]);
const BOOLEAN_FIELDS = new Set([
  'enabled', 'authenticated', 'serviceWorkerControlled', 'schemaMatches',
  'graphicExists', 'layerExists', 'hasPendingLocalState', 'reducerContainsIntended',
  'currentProjectMatchesResponse', 'currentSessionMatchesResponse', 'adopted',
  'authoritativeContainsIntended', 'inlineEditActive', 'pendingMutation',
  'mutationFlushResult', 'authoritativeConfirmation', 'serializationBegan',
  'serializedContainsIntended', 'projectPutSent', 'savedBaselineUpdated',
  'sanitizationSucceeded', 'seedAdopted', 'appContextExists', 'onSignOutExists',
  'hydrationRan', 'identityInserted', 'signOutInserted', 'handlerBound', 'hidden',
  'panelReplaced', 'panelCleared', 'compatibleCacheExisted',
  'incompatibleAccountCacheWithheld',
  'finalProjectIdentityEqual', 'authoringInteractive'
]);
const NUMBER_FIELDS = new Set([
  'clientRevisionBefore', 'clientRevisionAfter', 'serverRevisionBefore',
  'serverRevisionAfter', 'responseRevision', 'seedRevision', 'actionDispatchCount',
  'httpStatus', 'putHttpStatus', 'wrapperCount', 'triggerCount', 'panelCount',
  'panelWidth', 'panelHeight', 'cacheStorageEntryCount', 'pid', 'uptimeSeconds',
  'lineNumber', 'previousLength', 'intendedLength', 'authoritativeLength',
  'previousValue', 'intendedValue', 'authoritativeValue'
]);
const ENUM_FIELDS = new Set([
  'source', 'reason', 'finalSaveState', 'requestStatus', 'stage',
  'property', 'ariaExpanded', 'display', 'visibility', 'errorCategory',
  'sourceFilename', 'authorityMode', 'startupReconciliationSource', 'seedResult'
]);

let activeDiagnostics = createDisabledDiagnostics();
let previousAccountPanelRef = null;
let previousAccountHydrated = false;

export function isAuthorityDiagnosticsEnabled(locationLike = globalThis.location) {
  if (!locationLike) return false;
  let hostname = String(locationLike.hostname || '').toLowerCase();
  let search = String(locationLike.search || '');
  if ((!hostname || !search) && locationLike.href) {
    try {
      const url = new URL(locationLike.href);
      hostname = url.hostname.toLowerCase();
      search = url.search;
    } catch {
      return false;
    }
  }
  if (!isLoopbackHostname({ hostname })) return false;
  return new URLSearchParams(search).get('diagnostics') === 'authority';
}

export function isLoopbackHostname(locationLike = globalThis.location) {
  if (!locationLike) return false;
  let hostname = String(locationLike.hostname || '').toLowerCase();
  if (!hostname && locationLike.href) {
    try {
      hostname = new URL(locationLike.href).hostname.toLowerCase();
    } catch {
      return false;
    }
  }
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

export function isLoopbackRequest(request, url) {
  const remoteAddress = String(request?.socket?.remoteAddress || '');
  const isLoopbackPeer = remoteAddress === '127.0.0.1'
    || remoteAddress === '::1'
    || remoteAddress === '::ffff:127.0.0.1';
  return isLoopbackHostname(url) && isLoopbackPeer;
}

export function isLoopbackAuthorityDiagnosticsRequest(request, url) {
  const requested = url?.searchParams?.get('diagnostics') === 'authority'
    || request?.headers?.['x-gfx-authority-diagnostics'] === 'authority-v1';
  return isLoopbackRequest(request, url) && requested;
}

export function createAuthorityDiagnostics(options = {}) {
  const enabled = options.enabled === true;
  if (!enabled) return createDisabledDiagnostics();
  const maxEvents = Math.max(1, Math.min(
    AUTHORITY_DIAGNOSTICS_MAX_EVENTS,
    Number(options.maxEvents) || AUTHORITY_DIAGNOSTICS_MAX_EVENTS
  ));
  const now = options.now || (() => new Date().toISOString());
  const events = [];
  let sequence = 0;
  let onChange = null;
  let server = null;

  const api = {
    enabled: true,
    schemaVersion: AUTHORITY_DIAGNOSTICS_SCHEMA_VERSION,
    record(type, detail = {}) {
      events.push({
        sequence: ++sequence,
        timestamp: String(now()),
        type: sanitizeEnum(type, 'event'),
        detail: sanitizeAuthorityDiagnosticDetail(detail)
      });
      if (events.length > maxEvents) events.splice(0, events.length - maxEvents);
      onChange?.();
      return events.at(-1);
    },
    clear() {
      events.length = 0;
      onChange?.();
    },
    getEvents: () => structuredClone(events),
    setServerInfo(value) {
      server = sanitizeAuthorityDiagnosticDetail(value || {});
      onChange?.();
    },
    getCopyText() {
      return JSON.stringify({
        label: 'Local Authority Diagnostics',
        schemaVersion: AUTHORITY_DIAGNOSTICS_SCHEMA_VERSION,
        server,
        events
      }, null, 2);
    },
    setChangeHandler(handler) {
      onChange = typeof handler === 'function' ? handler : null;
    }
  };
  return api;
}

export function sanitizeAuthorityDiagnosticDetail(detail = {}) {
  if (!detail || typeof detail !== 'object' || Array.isArray(detail)) return {};
  const safe = {};
  for (const [key, value] of Object.entries(detail)) {
    if (BOOLEAN_FIELDS.has(key) && typeof value === 'boolean') {
      safe[key] = value;
    } else if (NUMBER_FIELDS.has(key) && Number.isFinite(value)) {
      safe[key] = value;
    } else if (key === 'safeCode' && value !== undefined && value !== null) {
      safe[key] = sanitizeSafeCode(value);
    } else if (ENUM_FIELDS.has(key) && value !== undefined && value !== null) {
      safe[key] = key === 'sourceFilename'
        ? sanitizeSourceFilename(value)
        : sanitizeEnum(value, 'unspecified');
    } else if (key === 'propertyNames' && Array.isArray(value)) {
      safe[key] = value.filter((property) => SAFE_PROPERTIES.has(property)).slice(0, 16);
    } else if (key === 'properties' && Array.isArray(value)) {
      safe[key] = value.slice(0, 16).map(sanitizePropertyMetadata).filter(Boolean);
    } else if (key === 'moduleUrls' && Array.isArray(value)) {
      safe[key] = value.slice(0, 64).map(sanitizeModuleUrl).filter(Boolean);
    } else if (key === 'clientSchemaVersion' || key === 'serverSchemaVersion') {
      if (Number.isFinite(value)) safe[key] = value;
    } else if (key === 'schemaVersion') {
      if (Number.isFinite(value)) safe[key] = value;
    } else if (key === 'startedAt' && typeof value === 'string') {
      const timestamp = new Date(value);
      if (!Number.isNaN(timestamp.getTime())) safe[key] = timestamp.toISOString();
    } else if (key === 'hostname' && ['localhost', '127.0.0.1'].includes(String(value).toLowerCase())) {
      safe[key] = String(value).toLowerCase();
    }
  }
  return safe;
}

export function describeAuthorityProperties(previousLayer, intendedProperties, authoritativeLayer) {
  return Object.entries(intendedProperties || {})
    .filter(([property]) => SAFE_PROPERTIES.has(property))
    .slice(0, 16)
    .map(([property, intendedValue]) => {
      const previousValue = previousLayer?.[property];
      const authoritativeValue = authoritativeLayer?.[property];
      if (property === 'text') {
        return {
          property,
          previousLength: String(previousValue || '').length,
          intendedLength: String(intendedValue || '').length,
          authoritativeLength: String(authoritativeValue || '').length
        };
      }
      return {
        property,
        ...(Number.isFinite(Number(previousValue)) ? { previousValue: Number(previousValue) } : {}),
        ...(Number.isFinite(Number(intendedValue)) ? { intendedValue: Number(intendedValue) } : {}),
        ...(Number.isFinite(Number(authoritativeValue)) ? { authoritativeValue: Number(authoritativeValue) } : {})
      };
    });
}

export function getAuthorityDiagnostics() {
  return activeDiagnostics;
}

export function initializeAuthorityDiagnostics(options = {}) {
  const windowLike = options.windowLike || globalThis.window;
  const documentLike = options.documentLike || globalThis.document;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const enabled = isAuthorityDiagnosticsEnabled(windowLike?.location);
  activeDiagnostics = createAuthorityDiagnostics({ enabled });
  previousAccountPanelRef = null;
  previousAccountHydrated = false;
  if (!enabled) return activeDiagnostics;

  mountAuthorityDiagnosticsPanel(activeDiagnostics, documentLike, windowLike);
  activeDiagnostics.record('client_boot', {
    hostname: String(windowLike.location.hostname || '').toLowerCase(),
    enabled: true,
    clientSchemaVersion: AUTHORITY_DIAGNOSTICS_SCHEMA_VERSION,
    serviceWorkerControlled: Boolean(windowLike.navigator?.serviceWorker?.controller),
    moduleUrls: getActiveModuleUrls(windowLike)
  });
  collectCacheStorageCount(activeDiagnostics, windowLike);
  collectServerIdentity(activeDiagnostics, fetchImpl);
  bindSafeRuntimeErrorReporting(activeDiagnostics, windowLike);
  return activeDiagnostics;
}

export function getAuthorityDiagnosticHeaders(diagnostics = activeDiagnostics) {
  return diagnostics?.enabled ? { 'X-GFX-Authority-Diagnostics': 'authority-v1' } : {};
}

export function reportAccountMenuStructure(refs = {}, appContext = {}, stage = 'render') {
  const diagnostics = getAuthorityDiagnostics();
  if (!diagnostics.enabled) return {};
  const menu = refs.projectAccountMenu || null;
  const trigger = refs.projectAccountMenuButton
    || menu?.querySelector?.('[data-project-account-menu-trigger]')
    || null;
  const panel = refs.projectAccountMenuPanel || null;
  const ownerDocument = panel?.ownerDocument || menu?.ownerDocument || globalThis.document;
  const identity = panel?.querySelector?.('.topbar-menu-user') || null;
  const signOut = panel?.querySelector?.('[data-project-account-sign-out]') || null;
  const style = panel && globalThis.getComputedStyle ? globalThis.getComputedStyle(panel) : null;
  const bounds = panel?.getBoundingClientRect?.() || {};
  const previousAccountPanel = previousAccountPanelRef?.deref?.() || null;
  const detail = {
    stage,
    wrapperCount: ownerDocument?.querySelectorAll?.('[data-project-account-menu]')?.length ?? (menu ? 1 : 0),
    triggerCount: ownerDocument?.querySelectorAll?.('[data-project-account-menu-trigger]')?.length ?? (trigger ? 1 : 0),
    panelCount: ownerDocument?.querySelectorAll?.('[data-project-account-menu-panel]')?.length ?? (panel ? 1 : 0),
    appContextExists: Boolean(appContext),
    onSignOutExists: typeof appContext?.onSignOut === 'function',
    hydrationRan: stage !== 'before_hydration',
    identityInserted: Boolean(identity),
    signOutInserted: Boolean(signOut),
    handlerBound: signOut?.dataset?.accountSignOutBound === 'true',
    hidden: Boolean(panel?.hidden),
    ariaExpanded: String(trigger?.getAttribute?.('aria-expanded') || 'missing'),
    display: style?.display || 'unknown',
    visibility: style?.visibility || 'unknown',
    panelWidth: Number(bounds.width) || 0,
    panelHeight: Number(bounds.height) || 0,
    panelReplaced: Boolean(previousAccountPanel && panel && previousAccountPanel !== panel),
    panelCleared: Boolean(previousAccountHydrated && (!panel || !identity || !signOut))
  };
  diagnostics.record('account_menu_structure', detail);
  previousAccountPanelRef = panel && typeof WeakRef === 'function' ? new WeakRef(panel) : null;
  previousAccountHydrated = previousAccountHydrated || (Boolean(identity) && Boolean(signOut));
  return sanitizeAuthorityDiagnosticDetail(detail);
}

function createDisabledDiagnostics() {
  return {
    enabled: false,
    schemaVersion: AUTHORITY_DIAGNOSTICS_SCHEMA_VERSION,
    record: () => null,
    clear: () => {},
    getEvents: () => [],
    setServerInfo: () => {},
    getCopyText: () => '',
    setChangeHandler: () => {}
  };
}

function sanitizePropertyMetadata(value) {
  if (!value || typeof value !== 'object' || !SAFE_PROPERTIES.has(value.property)) return null;
  return sanitizeAuthorityDiagnosticDetail(value);
}

function sanitizeEnum(value, fallback) {
  const safe = String(value || '').split('/').at(-1).replace(/[^a-zA-Z0-9_.:-]/g, '_').slice(0, 80);
  return safe || fallback;
}

function sanitizeSafeCode(value) {
  const code = String(value || '').toLowerCase();
  if (/^http_[1-5]\d{2}$/.test(code)) return code;
  const known = new Set([
    'ok', 'runtime_error', 'request_failed', 'network_error', 'action_rejected',
    'project_api_unavailable', 'project_save_failed', 'project_open_failed',
    'project_write_unconfirmed', 'auth_required', 'persistence_disabled',
    'persistence_unconfigured', 'project_too_large', 'unsupported_asset',
    'request_too_large', 'invalid_request', 'account_menu_failure'
  ]);
  return known.has(code) ? code : 'redacted_error';
}

function sanitizeModuleUrl(value) {
  try {
    const url = new URL(String(value), 'http://localhost');
    if (!/\.(?:js|css|html)$/.test(url.pathname)) return null;
    return url.pathname.slice(0, 160);
  } catch {
    return null;
  }
}

function sanitizeSourceFilename(value) {
  const raw = String(value || '');
  try {
    const url = new URL(raw);
    return sanitizeEnum(url.pathname.split('/').at(-1), 'unknown');
  } catch {
    return sanitizeEnum(raw.split(/[\\/]/).at(-1).split('?')[0].split('#')[0], 'unknown');
  }
}

function getActiveModuleUrls(windowLike) {
  return (windowLike.performance?.getEntriesByType?.('resource') || [])
    .map((entry) => entry?.name)
    .filter(Boolean);
}

async function collectCacheStorageCount(diagnostics, windowLike) {
  let count = 0;
  try {
    count = (await windowLike.caches?.keys?.())?.length || 0;
  } catch {
    count = 0;
  }
  diagnostics.record('cache_storage', { cacheStorageEntryCount: count });
}

async function collectServerIdentity(diagnostics, fetchImpl) {
  try {
    const response = await fetchImpl('/api/local-authority-diagnostics?diagnostics=authority', {
      headers: { Accept: 'application/json' }
    });
    const payload = response.ok ? await response.json() : {};
    diagnostics.setServerInfo(payload);
    diagnostics.record('server_identity', {
      httpStatus: response.status,
      pid: payload.pid,
      startedAt: payload.startedAt,
      uptimeSeconds: payload.uptimeSeconds,
      clientSchemaVersion: AUTHORITY_DIAGNOSTICS_SCHEMA_VERSION,
      serverSchemaVersion: payload.schemaVersion,
      schemaMatches: payload.schemaVersion === AUTHORITY_DIAGNOSTICS_SCHEMA_VERSION
    });
  } catch (error) {
    diagnostics.record('server_identity_error', sanitizeRuntimeError(error));
  }
}

function bindSafeRuntimeErrorReporting(diagnostics, windowLike) {
  windowLike.addEventListener?.('error', (event) => {
    diagnostics.record('runtime_error', sanitizeRuntimeError(event?.error || event));
  });
  windowLike.addEventListener?.('unhandledrejection', (event) => {
    diagnostics.record('unhandled_rejection', sanitizeRuntimeError(event?.reason));
  });
}

export function sanitizeRuntimeError(error) {
  const stackLine = String(error?.stack || '').split('\n').find((line) => /\.js:\d+/.test(line)) || '';
  const match = stackLine.match(/([^/\\\s]+\.js):(\d+)/);
  return sanitizeAuthorityDiagnosticDetail({
    errorCategory: error?.name || 'Error',
    safeCode: error?.code || 'runtime_error',
    sourceFilename: error?.filename || match?.[1] || 'unknown',
    lineNumber: Number(error?.lineno || match?.[2]) || 0
  });
}

function mountAuthorityDiagnosticsPanel(diagnostics, documentLike, windowLike) {
  if (!documentLike?.body || documentLike.querySelector?.('[data-authority-diagnostics]')) return;
  const panel = documentLike.createElement('aside');
  panel.className = 'authority-diagnostics-panel';
  panel.dataset.authorityDiagnostics = '';
  panel.innerHTML = `
    <div class="authority-diagnostics-heading">
      <strong>Local Authority Diagnostics</strong>
      <span data-authority-server-marker>Server pending</span>
      <button type="button" aria-expanded="false" data-authority-toggle>Open diagnostics</button>
    </div>
    <div data-authority-diagnostics-body hidden>
      <div class="authority-diagnostics-actions">
        <button type="button" data-authority-copy>Copy diagnostics</button>
        <button type="button" data-authority-clear>Clear diagnostics</button>
      </div>
      <pre data-authority-events aria-live="polite"></pre>
    </div>
  `;
  documentLike.body.appendChild(panel);
  const render = () => {
    const output = diagnostics.getCopyText();
    const parsed = output ? JSON.parse(output) : {};
    const marker = panel.querySelector('[data-authority-server-marker]');
    if (marker) marker.textContent = parsed.server?.pid
      ? `Server ${parsed.server.pid} · ${parsed.server.startedAt || 'start unknown'}`
      : 'Server pending';
    const events = panel.querySelector('[data-authority-events]');
    if (events) events.textContent = JSON.stringify((parsed.events || []).slice(-12), null, 2);
  };
  panel.querySelector('[data-authority-copy]')?.addEventListener('click', async () => {
    try {
      await windowLike.navigator?.clipboard?.writeText?.(diagnostics.getCopyText());
    } catch (error) {
      diagnostics.record('copy_error', sanitizeRuntimeError(error));
    }
  });
  panel.querySelector('[data-authority-clear]')?.addEventListener('click', () => diagnostics.clear());
  panel.querySelector('[data-authority-toggle]')?.addEventListener('click', (event) => {
    const body = panel.querySelector('[data-authority-diagnostics-body]');
    if (!body) return;
    body.hidden = !body.hidden;
    panel.toggleAttribute('data-expanded', !body.hidden);
    event.currentTarget.setAttribute('aria-expanded', String(!body.hidden));
    event.currentTarget.textContent = body.hidden ? 'Open diagnostics' : 'Collapse diagnostics';
  });
  diagnostics.setChangeHandler(render);
  render();
}
