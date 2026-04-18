const VALID_VIEWS = new Set(['editor', 'scorekeeper', 'display']);

export function getRoute() {
  const url = new URL(window.location.href);
  const view = VALID_VIEWS.has(url.searchParams.get('view')) ? url.searchParams.get('view') : 'editor';
  const sessionId = sanitizeSessionId(url.searchParams.get('session') || 'demo');
  const debug = url.searchParams.get('debug') === '1';
  return { view, sessionId, debug };
}

export function isDebugUiAvailable(route = getRoute(), href = window.location.href) {
  const url = new URL(href);
  const host = url.hostname;
  return route.debug || host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

export function buildViewUrl(view, sessionId, baseHref = window.location.href) {
  const safeView = VALID_VIEWS.has(view) ? view : 'editor';
  const safeSessionId = sanitizeSessionId(sessionId || 'demo');
  const url = new URL(baseHref);
  url.searchParams.set('view', safeView);
  url.searchParams.set('session', safeSessionId);
  return url.toString();
}

export function getViewLinks(sessionId, baseHref = window.location.href) {
  return {
    editor: buildViewUrl('editor', sessionId, baseHref),
    scorekeeper: buildViewUrl('scorekeeper', sessionId, baseHref),
    display: buildViewUrl('display', sessionId, baseHref)
  };
}

function sanitizeSessionId(raw) {
  return String(raw).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'demo';
}
