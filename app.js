import { createGraphicsActions } from './graphics-actions.js';
import { buildViewUrl, getRoute, getRouteFromUrl, removeResetParam } from './router.js';
import { createSessionStore } from './session-store.js';
import { createViewController } from './view-controller.js';

const root = document.getElementById('appRoot');
let route = getRoute();
const store = createSessionStore(route.sessionId);
const actions = createGraphicsActions(store);
let viewController = createRouteController(route);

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

root.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link || link.target === '_blank') return;

  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin) return;
  if (!url.searchParams.has('view')) return;
  if ((url.searchParams.get('session') || route.sessionId) !== route.sessionId) return;

  event.preventDefault();
  window.history.pushState({}, '', url.toString());
  renderRoute(getRouteFromUrl(url.toString()));
});

window.addEventListener('popstate', () => {
  const nextRoute = getRoute();
  if (nextRoute.sessionId !== route.sessionId) {
    window.location.reload();
    return;
  }
  renderRoute(nextRoute);
});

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
