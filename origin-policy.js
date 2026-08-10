export const CANONICAL_BETA_ORIGIN = 'https://gfxstudio.mixup.live';
export const RENDER_INFRASTRUCTURE_ORIGIN = 'https://gfx-studio.onrender.com';
export const LOCAL_DEVELOPMENT_ORIGIN = 'http://localhost:8000';

const HTTP_PROTOCOLS = new Set(['http:', 'https:']);
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);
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

export function isRenderInfrastructureOrigin(value) {
  return normalizeOrigin(value) === RENDER_INFRASTRUCTURE_ORIGIN;
}

export function getConfiguredPublicAppOrigin(config = {}) {
  return normalizeOrigin(config.publicAppBaseUrl || config.appBaseUrl || config.APP_BASE_URL);
}

export function getTrustedAppOrigin(currentHrefOrOrigin, config = {}) {
  const currentOrigin = getOriginFromHref(currentHrefOrOrigin);
  const configuredOrigin = getConfiguredPublicAppOrigin(config);

  if (isLocalDevelopmentOrigin(currentOrigin)) {
    return currentOrigin;
  }

  if (configuredOrigin && !isLocalDevelopmentOrigin(configuredOrigin)) {
    return configuredOrigin;
  }

  if (isCanonicalBetaOrigin(currentOrigin) || isRenderInfrastructureOrigin(currentOrigin)) {
    return currentOrigin;
  }

  return RENDER_INFRASTRUCTURE_ORIGIN;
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
  const relativePath = getSafeRelativeAppPath(currentHref, '/');
  return `${origin}${relativePath}`;
}

export function createTrustedAppUrl(currentHref, config = {}) {
  const origin = getTrustedAppOrigin(currentHref, config);
  const relativePath = getSafeRelativeAppPath(currentHref, '/');
  return `${origin}${relativePath}`;
}
