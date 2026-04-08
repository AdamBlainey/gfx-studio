import { buildViewUrl, getViewLinks } from './router.js';
import { formatTime, getDisplayClockSeconds } from './game-logic.js';
import { createOverlayRenderer } from './renderer-overlay.js';
import { getSportDisplayWidgets, getSportLayoutTemplate, getSportModule, getSportScorekeeperControls } from './sport-modules.js';
import { mountDisplayView, mountEditorView, mountScorekeeperView } from './views.js';
import { bindEditorView } from './editor-bindings.js';

export function createViewController({ root, route, store, actions }) {
  if (route.view === 'editor') {
    return createEditorController({ root, route, store, actions });
  }

  if (route.view === 'scorekeeper') {
    return createScorekeeperController({ root, route, actions });
  }

  return createDisplayController({ root, store });
}

function createEditorController({ root, route, store, actions }) {
  const refs = mountEditorView(root, {
    sessionId: route.sessionId,
    viewLinks: getViewLinks(route.sessionId)
  });
  let beginWidgetDrag = null;
  const overlayRenderer = createOverlayRenderer(refs.overlayRoot, {
    interactive: true,
    showSelection: true,
    showLabels: true,
    onWidgetPointerDown: (event, widgetId) => beginWidgetDrag?.(event, widgetId)
  });

  const controller = bindEditorView(refs, store, actions, overlayRenderer);
  beginWidgetDrag = controller.beginWidgetDrag;
  return {
    ...controller,
    render(session) {
      root.dataset.sportModule = session.game.preset;
      root.dataset.sportLayoutTemplate = getSportLayoutTemplate(session.game.preset).name;
      controller.render(session);
    }
  };
}

function createScorekeeperController({ root, route, actions }) {
  const refs = mountScorekeeperView(root, {
    sessionId: route.sessionId,
    viewLinks: getViewLinks(route.sessionId)
  });

  bindScorekeeperEvents(refs, actions);

  return {
    render(session) {
      root.dataset.sportModule = session.game.preset;
      root.dataset.sportControlCount = String(getSportScorekeeperControls(session.game.preset).length);
      refs.sessionId.textContent = session.sessionId;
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
}

function createDisplayController({ root, store }) {
  const refs = mountDisplayView(root);
  const overlayRenderer = createOverlayRenderer(refs.overlayRoot, {
    interactive: false,
    showSelection: false,
    showLabels: false
  });

  root.setAttribute('data-display-url', buildViewUrl('display', store.getState().sessionId));

  return {
    render(session) {
      root.dataset.sportModule = session.game.preset;
      root.dataset.sportDisplayWidgetCount = String(getSportDisplayWidgets(session.game.preset).length);
      root.dataset.sportModuleLabel = getSportModule(session.game.preset).label;
      overlayRenderer.render(session);
    }
  };
}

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
