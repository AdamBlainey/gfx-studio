import { getRoute } from './router.js';
import { createSessionStore } from './session-store.js';
import { createGameActions, getDisplayClockSeconds } from './game-logic.js';
import { createViewController } from './view-controller.js';

const root = document.getElementById('appRoot');
const route = getRoute();
const store = createSessionStore(route.sessionId);
const actions = createGameActions(store);

document.body.className = `view-${route.view}`;

const viewController = createViewController({ root, route, store, actions });

store.subscribe((session) => {
  if (getDisplayClockSeconds(session) === 0 && session.game.clock.running) {
    actions.pauseClock();
    return;
  }
  viewController.render(session);
});

viewController.render(store.getState());

window.setInterval(() => {
  const session = store.getState();
  if (!session.game.clock.running) return;
  viewController.render(session);
  if (getDisplayClockSeconds(session) === 0) {
    actions.pauseClock();
  }
}, 250);
