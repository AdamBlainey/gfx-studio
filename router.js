import { createTrustedAppUrl } from './origin-policy.js';

const VALID_VIEWS = new Set(['gateway', 'designer', 'operator', 'output']);
const LEGACY_VIEW_MAP = {
  home: 'gateway',
  editor: 'designer',
  scorekeeper: 'operator',
  display: 'output'
};

export function getRoute() {
  return getRouteFromUrl(window.location.href);
}

export function getRouteFromUrl(href) {
  const url = new URL(href);
  const requestedView = url.searchParams.get('view') || 'designer';
  const view = normalizeView(requestedView);
  const sessionId = sanitizeSessionId(url.searchParams.get('session') || 'demo');
  const reset = url.searchParams.get('reset') === '1';
  return { view, sessionId, reset };
}

export function buildViewUrl(view, sessionId, baseHref = window.location.href, options = {}) {
  const safeView = normalizeView(view);
  const safeSessionId = sanitizeSessionId(sessionId || 'demo');
  const url = new URL(createTrustedAppUrl(baseHref, options));
  url.searchParams.set('view', safeView);
  url.searchParams.set('session', safeSessionId);
  url.searchParams.delete('reset');
  return url.toString();
}

export function getViewLinks(sessionId, baseHref = window.location.href, options = {}) {
  return {
    gateway: buildViewUrl('gateway', sessionId, baseHref, options),
    designer: buildViewUrl('designer', sessionId, baseHref, options),
    operator: buildViewUrl('operator', sessionId, baseHref, options),
    output: buildViewUrl('output', sessionId, baseHref, options)
  };
}

export function normalizeView(view) {
  const raw = String(view || '').trim().toLowerCase();
  const mapped = LEGACY_VIEW_MAP[raw] || raw;
  return VALID_VIEWS.has(mapped) ? mapped : 'designer';
}

export function getValidViews() {
  return [...VALID_VIEWS];
}

export function removeResetParam(baseHref = window.location.href) {
  const url = new URL(baseHref);
  url.searchParams.delete('reset');
  return url.toString();
}

export function shouldHandleInternalNavigationEvent(event) {
  return !event?.defaultPrevented;
}

function sanitizeSessionId(raw) {
  return String(raw).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'demo';
}
