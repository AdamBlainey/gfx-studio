const VALID_VIEWS = new Set(['editor', 'scorekeeper', 'display']);

export function getRoute() {
  const url = new URL(window.location.href);
  const view = VALID_VIEWS.has(url.searchParams.get('view')) ? url.searchParams.get('view') : 'editor';
  const sessionId = sanitizeSessionId(url.searchParams.get('session') || 'demo');
  return { view, sessionId };
}

function sanitizeSessionId(raw) {
  return String(raw).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'demo';
}
