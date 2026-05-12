import { createGraphicsActions } from './graphics-actions.js';
import { getRoute, removeResetParam } from './router.js';
import { createSessionStore } from './session-store.js';
import { createViewController } from './view-controller.js';

const root = document.getElementById('appRoot');
const route = getRoute();
const store = createSessionStore(route.sessionId);
const actions = createGraphicsActions(store);
const viewController = createViewController({ root, route, store, actions });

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
