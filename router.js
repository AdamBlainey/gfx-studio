const VALID_VIEWS = new Set(['editor', 'scorekeeper', 'display']);

export function getRoute() {
  const url = new URL(window.location.href);
  const view = VALID_VIEWS.has(url.searchParams.get('view')) ? url.searchParams.get('view') : 'editor';
  const sessionId = sanitizeSessionId(url.searchParams.get('session') || 'demo');
  return { view, sessionId };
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
