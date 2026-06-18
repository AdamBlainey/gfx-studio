import { createGraphicsActions } from './graphics-actions.js';
import { buildViewUrl, getRoute, getRouteFromUrl, removeResetParam } from './router.js';
import { createSessionStore } from './session-store.js';
import { createViewController } from './view-controller.js';

const root = document.getElementById('appRoot');
let route = null;
let store = null;
let actions = null;
let viewController = null;

bootApp();

async function bootApp() {
  const authConfig = await fetchAuthConfig();

  if (authConfig.authRequired) {
    renderAuthGate(authConfig);
    return;
  }

  startPublicPreviewApp();
}

function startPublicPreviewApp() {
  route = getRoute();
  store = createSessionStore(route.sessionId);
  actions = createGraphicsActions(store);
  viewController = createRouteController(route);

  document.body.className = `view-${route.view}`;

  if (route.reset) {
    store.resetSession().finally(() => {
      window.history.replaceState({}, '', removeResetParam());
    });
  }

  store.subscribe((session) => {
    viewController.render(session);
  });

  viewController.render(store.getState());

  root.addEventListener('click', handleInternalNavigation);
  window.addEventListener('popstate', handlePopState);
}

async function fetchAuthConfig() {
  try {
    const response = await fetch('/api/auth/config', { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Auth config failed with ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error(error);
    return {
      authConfigured: false,
      authRequired: false,
      betaInviteRequired: false,
      publicAppEnv: 'local',
      status: 'public-preview'
    };
  }
}

function renderAuthGate(authConfig) {
  document.body.className = 'view-auth';
  const configured = authConfig.authConfigured === true;
  const statusText = configured
    ? 'Sign-in is enabled for this environment. Magic-link handling is intentionally deferred in this spike.'
    : 'Authentication is required but Supabase is not configured for this environment.';

  root.innerHTML = `
    <main class="auth-shell" data-auth-shell>
      <section class="auth-card">
        <div class="brand">GFX Studio</div>
        <div class="surface-label">Beta Access</div>
        <h1>Invite-only preview</h1>
        <p>${escapeHtml(statusText)}</p>
        <form class="auth-form" data-auth-form>
          <label>
            <span>Email</span>
            <input type="email" autocomplete="email" placeholder="name@example.com" ${configured ? '' : 'disabled'} />
          </label>
          <button class="tool-btn primary" type="button" disabled>Send magic link</button>
        </form>
        <p class="auth-note">Exported <code>.gfxproject.json</code> files remain the portable keep-work path until authenticated Project saving is explicitly enabled.</p>
      </section>
    </main>
  `;
}

function handleInternalNavigation(event) {
  const link = event.target.closest('a[href]');
  if (!link || link.target === '_blank') return;

  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin) return;
  if (!url.searchParams.has('view')) return;
  if ((url.searchParams.get('session') || route.sessionId) !== route.sessionId) return;

  event.preventDefault();
  window.history.pushState({}, '', url.toString());
  renderRoute(getRouteFromUrl(url.toString()));
}

function handlePopState() {
  const nextRoute = getRoute();
  if (nextRoute.sessionId !== route.sessionId) {
    window.location.reload();
    return;
  }
  renderRoute(nextRoute);
}

function createRouteController(nextRoute) {
  return createViewController({
    root,
    route: nextRoute,
    store,
    actions,
    navigate(view) {
      const href = buildViewUrl(view, nextRoute.sessionId);
      window.history.pushState({}, '', href);
      renderRoute(getRouteFromUrl(href));
    }
  });
}

function renderRoute(nextRoute) {
  viewController.destroy?.();
  route = nextRoute;
  document.body.className = `view-${route.view}`;
  viewController = createRouteController(route);
  viewController.render(store.getState());
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
