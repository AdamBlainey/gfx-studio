import { isSupportedApplicationOrigin } from './origin-policy.js';

export const AUTH_CONFIG_TIMEOUT_MS = 8000;

const AUTH_CONFIG_STATUSES = new Set([
  'public-preview',
  'auth-required',
  'auth-required-unconfigured'
]);

export function validatePublicAuthConfig(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  if (typeof payload.authConfigured !== 'boolean') return null;
  if (typeof payload.authRequired !== 'boolean') return null;
  if (typeof payload.betaInviteRequired !== 'boolean') return null;
  if (!AUTH_CONFIG_STATUSES.has(payload.status)) return null;
  if (typeof payload.publicAppEnv !== 'string' || !payload.publicAppEnv.trim()) return null;
  if (typeof payload.publicAppBaseUrl !== 'string' || !isSupportedApplicationOrigin(payload.publicAppBaseUrl)) return null;
  if (payload.betaInviteRequired && !payload.authRequired) return null;

  const expectedStatus = payload.authRequired
    ? (payload.authConfigured ? 'auth-required' : 'auth-required-unconfigured')
    : 'public-preview';
  if (payload.status !== expectedStatus) return null;

  if (payload.authConfigured) {
    if (typeof payload.publicSupabaseUrl !== 'string' || !payload.publicSupabaseUrl.trim()) return null;
    if (typeof payload.publicSupabaseKey !== 'string' || !payload.publicSupabaseKey.trim()) return null;
  }

  return payload;
}

export async function resolveAuthConfiguration(loadConfig, options = {}) {
  if (typeof loadConfig !== 'function') return createUnavailableResult();

  const timeoutMs = Number.isFinite(options.timeoutMs)
    ? Math.max(1, options.timeoutMs)
    : AUTH_CONFIG_TIMEOUT_MS;
  const AbortControllerImpl = options.AbortControllerImpl || globalThis.AbortController;
  const controller = typeof AbortControllerImpl === 'function' ? new AbortControllerImpl() : null;
  let timeoutId;

  try {
    const timeout = new Promise((_, reject) => {
      timeoutId = setTimeout(() => {
        controller?.abort();
        reject(new Error('auth_config_timeout'));
      }, timeoutMs);
    });
    const payload = await Promise.race([
      Promise.resolve().then(() => loadConfig({ signal: controller?.signal })),
      timeout
    ]);
    const config = validatePublicAuthConfig(payload);
    return config ? { ok: true, config } : createUnavailableResult();
  } catch {
    return createUnavailableResult();
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export function getAuthBootstrapDecision(isPublicOutput, configResult) {
  if (isPublicOutput) return 'public-output';
  if (!configResult?.ok || !configResult.config) return 'config-unavailable';
  return configResult.config.authRequired ? 'auth-required' : 'public-authoring';
}

export async function runAuthBootstrap(options = {}) {
  if (options.isPublicOutput === true) {
    await options.onPublicOutput?.();
    return { state: 'public-output', config: null };
  }

  options.onPending?.();
  const configResult = await resolveAuthConfiguration(options.loadConfig, {
    timeoutMs: options.timeoutMs,
    AbortControllerImpl: options.AbortControllerImpl
  });
  const state = getAuthBootstrapDecision(false, configResult);

  if (state === 'config-unavailable') {
    await options.onUnavailable?.();
    return { state, config: null };
  }

  if (state === 'auth-required') {
    await options.onAuthRequired?.(configResult.config);
  } else {
    await options.onPublicAuthoring?.(configResult.config);
  }

  return { state, config: configResult.config };
}

export function renderAuthConfigurationStateMarkup(state = 'pending') {
  const unavailable = state === 'unavailable';
  return `
    <main class="auth-shell" ${unavailable ? 'data-auth-config-unavailable' : 'data-auth-config-pending'}>
      <section class="auth-card">
        <div class="brand">Dekorum</div>
        <div class="surface-label">Private Preview</div>
        <h1>${unavailable ? 'Studio unavailable' : 'Checking studio access'}</h1>
        <p class="auth-note">${unavailable
          ? 'Dekorum could not confirm its access configuration. Try again shortly.'
          : 'Confirming access before loading the Studio.'}</p>
        ${unavailable ? '<button class="tool-btn primary" type="button" data-auth-config-retry>Try again</button>' : ''}
        <p class="auth-status" role="status" aria-live="polite">${unavailable
          ? 'Access configuration is unavailable.'
          : 'Checking access configuration...'}</p>
      </section>
    </main>
  `;
}

function createUnavailableResult() {
  return {
    ok: false,
    config: null,
    code: 'auth_config_unavailable'
  };
}
