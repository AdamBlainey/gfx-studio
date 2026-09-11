export const CANONICAL_BETA_ORIGIN = 'https://gfxstudio.mixup.live';
export const PLANNED_DEKORUM_ORIGIN = 'https://dekorum.mixup.live';
export const RENDER_INFRASTRUCTURE_ORIGIN = 'https://gfx-studio.onrender.com';
export const LOCAL_DEVELOPMENT_ORIGIN = 'http://localhost:8000';

const HTTP_PROTOCOLS = new Set(['http:', 'https:']);
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const PRODUCTION_ORIGINS = new Set([
  CANONICAL_BETA_ORIGIN,
  PLANNED_DEKORUM_ORIGIN
]);
const UNSAFE_RETURN_PARAMS = [
  'returnTo',
  'return_to',
  'redirect',
  'redirectTo',
  'redirect_to',
  'next',
  'access_token',
  'refresh_token',
  'provider_token',
  'provider_refresh_token'
];

export function normalizeOrigin(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';

  try {
    const url = new URL(raw);
    if (!HTTP_PROTOCOLS.has(url.protocol)) return '';
    return url.origin;
  } catch {
    return '';
  }
}

export function getOriginFromHref(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';

  try {
    const url = new URL(raw);
    if (!HTTP_PROTOCOLS.has(url.protocol)) return '';
    return url.origin;
  } catch {
    return normalizeOrigin(raw);
  }
}

export function isLocalDevelopmentOrigin(value) {
  const origin = normalizeOrigin(value);
  if (!origin) return false;

  try {
    return LOCAL_HOSTNAMES.has(new URL(origin).hostname);
  } catch {
    return false;
  }
}

export function isCanonicalBetaOrigin(value) {
  return normalizeOrigin(value) === CANONICAL_BETA_ORIGIN;
}

export function isPlannedDekorumOrigin(value) {
  return normalizeOrigin(value) === PLANNED_DEKORUM_ORIGIN;
}

export function isRenderInfrastructureOrigin(value) {
  return normalizeOrigin(value) === RENDER_INFRASTRUCTURE_ORIGIN;
}

export function getExactOrigin(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';

  try {
    const url = new URL(raw);
    if (!HTTP_PROTOCOLS.has(url.protocol)) return '';
    if (url.username || url.password || url.search || url.hash) return '';
    if (url.pathname && url.pathname !== '/') return '';
    return url.origin;
  } catch {
    return '';
  }
}

export function getSupportedApplicationOrigin(value) {
  const origin = getExactOrigin(value);
  if (!origin) return '';
  if (PRODUCTION_ORIGINS.has(origin) || origin === RENDER_INFRASTRUCTURE_ORIGIN) return origin;
  return isLocalDevelopmentOrigin(origin) ? origin : '';
}

export function isSupportedApplicationOrigin(value) {
  return Boolean(getSupportedApplicationOrigin(value));
}

export function getConfiguredPublicAppOrigin(config = {}) {
  return getSupportedApplicationOrigin(getConfiguredPublicAppValue(config));
}

export function getTrustedAppOrigin(currentHrefOrOrigin, config = {}) {
  const currentOrigin = getOriginFromHref(currentHrefOrOrigin);
  const configuredValue = getConfiguredPublicAppValue(config);
  const configuredOrigin = getConfiguredPublicAppOrigin(config);

  if (isLocalDevelopmentOrigin(currentOrigin)) {
    return configuredValue && !configuredOrigin ? '' : currentOrigin;
  }

  if (configuredValue) {
    return configuredOrigin;
  }

  return getSupportedApplicationOrigin(currentOrigin);
}

export function getSafeRelativeAppPath(currentHref, fallbackPath = '/') {
  try {
    const url = new URL(String(currentHref || ''));
    const path = url.pathname || '/';
    UNSAFE_RETURN_PARAMS.forEach((param) => url.searchParams.delete(param));
    return `${path}${url.search || ''}`;
  } catch {
    return fallbackPath;
  }
}

export function createAuthRedirectUrl(currentHref, config = {}) {
  const origin = getTrustedAppOrigin(currentHref, config);
  if (!origin) return '';
  const relativePath = getSafeRelativeAppPath(currentHref, '/');
  return `${origin}${relativePath}`;
}

export function createTrustedAppUrl(currentHref, config = {}) {
  const origin = getTrustedAppOrigin(currentHref, config);
  if (!origin) return '';
  const relativePath = getSafeRelativeAppPath(currentHref, '/');
  return `${origin}${relativePath}`;
}

function getConfiguredPublicAppValue(config = {}) {
  for (const key of ['publicAppBaseUrl', 'appBaseUrl', 'APP_BASE_URL']) {
    if (Object.hasOwn(config, key)) return String(config[key] || '').trim();
  }
  return '';
}
