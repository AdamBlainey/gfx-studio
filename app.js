import { getRoute } from './router.js';
import { createSessionStore } from './session-store.js';
import { createGameActions, formatTime, getDisplayClockSeconds } from './game-logic.js';
import { createOverlayRenderer } from './renderer-overlay.js';
import { mountDisplayView, mountEditorView, mountScorekeeperView } from './views.js';
import { bindEditorView } from './editor-bindings.js';

const root = document.getElementById('appRoot');
const route = getRoute();
const store = createSessionStore(route.sessionId);
const actions = createGameActions(store);

document.body.className = `view-${route.view}`;

let viewController = null;

if (route.view === 'editor') {
  const refs = mountEditorView(root);
  wireViewLinks(root, route.sessionId);
  let beginWidgetDrag = null;
  const overlayRenderer = createOverlayRenderer(refs.overlayRoot, {
    interactive: true,
    showSelection: true,
    showLabels: true,
    onWidgetPointerDown: (event, widgetId) => beginWidgetDrag?.(event, widgetId)
  });
  viewController = bindEditorView(refs, store, actions, overlayRenderer);
  beginWidgetDrag = viewController.beginWidgetDrag;
} else if (route.view === 'scorekeeper') {
  const refs = mountScorekeeperView(root);
  wireViewLinks(root, route.sessionId);
  bindScorekeeperEvents(refs, actions);
  viewController = {
    render(session) {
      refs.awayTeamInput.value = session.game.teams.away.name;
      refs.homeTeamInput.value = session.game.teams.home.name;
      refs.awayScoreInput.value = session.game.teams.away.score;
      refs.homeScoreInput.value = session.game.teams.home.score;
      refs.clockInput.value = formatTime(getDisplayClockSeconds(session));
      refs.periodLabelInput.value = session.game.period.label;
      refs.currentPeriodInput.value = session.game.period.current;
      refs.maxPeriodsInput.value = session.game.period.max;
      refs.startPauseBtn.textContent = session.game.clock.running ? 'Pause' : 'Start';
      refs.startPauseBtn.classList.toggle('warn', session.game.clock.running);
    }
  };
} else {
  const refs = mountDisplayView(root);
  const overlayRenderer = createOverlayRenderer(refs.overlayRoot, {
    interactive: false,
    showSelection: false,
    showLabels: false
  });
  viewController = {
    render(session) {
      overlayRenderer.render(session);
    }
  };
}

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

function bindScorekeeperEvents(refs, scoreActions) {
  refs.awayTeamInput.addEventListener('input', (event) => scoreActions.setTeamName('away', event.target.value));
  refs.homeTeamInput.addEventListener('input', (event) => scoreActions.setTeamName('home', event.target.value));
  refs.awayScoreInput.addEventListener('input', (event) => scoreActions.setScore('away', event.target.value));
  refs.homeScoreInput.addEventListener('input', (event) => scoreActions.setScore('home', event.target.value));
  refs.awayMinusBtn.addEventListener('click', () => scoreActions.adjustScore('away', -1));
  refs.awayPlusBtn.addEventListener('click', () => scoreActions.adjustScore('away', 1));
  refs.homeMinusBtn.addEventListener('click', () => scoreActions.adjustScore('home', -1));
  refs.homePlusBtn.addEventListener('click', () => scoreActions.adjustScore('home', 1));
  refs.clockInput.addEventListener('input', (event) => scoreActions.setClockFromString(event.target.value));
  refs.periodLabelInput.addEventListener('input', (event) => scoreActions.setPeriodLabel(event.target.value));
  refs.currentPeriodInput.addEventListener('input', (event) => scoreActions.setCurrentPeriod(event.target.value));
  refs.maxPeriodsInput.addEventListener('input', (event) => scoreActions.setMaxPeriods(event.target.value));
  refs.startPauseBtn.addEventListener('click', () => scoreActions.toggleClock());
  refs.resetClockBtn.addEventListener('click', () => scoreActions.resetClock());
  refs.nextPeriodBtn.addEventListener('click', () => scoreActions.nextPeriod());
}

function wireViewLinks(rootNode, sessionId) {
  rootNode.querySelectorAll('[data-link-view]').forEach((button) => {
    button.addEventListener('click', () => {
      const nextView = button.dataset.linkView;
      const url = new URL(window.location.href);
      url.searchParams.set('view', nextView);
      url.searchParams.set('session', sessionId);
      window.location.href = url.toString();
    });
  });
}
