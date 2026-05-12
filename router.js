const VALID_VIEWS = new Set(['designer', 'operator', 'output']);
const LEGACY_VIEW_MAP = {
  editor: 'designer',
  scorekeeper: 'operator',
  display: 'output'
};

export function getRoute() {
  const url = new URL(window.location.href);
  const requestedView = url.searchParams.get('view') || 'designer';
  const view = normalizeView(requestedView);
  const sessionId = sanitizeSessionId(url.searchParams.get('session') || 'demo');
  return { view, sessionId };
}

export function buildViewUrl(view, sessionId, baseHref = window.location.href) {
  const safeView = normalizeView(view);
  const safeSessionId = sanitizeSessionId(sessionId || 'demo');
  const url = new URL(baseHref);
  url.searchParams.set('view', safeView);
  url.searchParams.set('session', safeSessionId);
  return url.toString();
}

export function getViewLinks(sessionId, baseHref = window.location.href) {
  return {
    designer: buildViewUrl('designer', sessionId, baseHref),
    operator: buildViewUrl('operator', sessionId, baseHref),
    output: buildViewUrl('output', sessionId, baseHref)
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

function sanitizeSessionId(raw) {
  return String(raw).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'demo';
}
