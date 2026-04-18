import { buildViewUrl, getViewLinks } from './router.js';
import { recordDebugEvent } from './debug-runtime.js';
import { formatTime, getDisplayClockSeconds } from './game-logic.js';
import { createOverlayRenderer } from './renderer-overlay.js';
import {
  bindSportScorekeeperControls,
  getSportDisplayWidgets,
  getSportLayoutTemplate,
  getSportModule,
  getSportScorekeeperControls,
  renderSportScorekeeperControls
} from './sport-modules.js';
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
    viewLinks: getViewLinks(route.sessionId),
    showDebugButton: route.debugEnabled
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
    viewLinks: getViewLinks(route.sessionId),
    showDebugButton: route.debugEnabled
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
      renderSportScorekeeperControls(refs, session);
      bindSportScorekeeperControls(refs, session, actions);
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
  const trace = (type, detail) => {
    console.log('[gfx-trace][scorekeeper-bindings]', type, detail);
    recordDebugEvent(type, { source: 'scorekeeper-bindings', ...detail });
  };

  refs.awayTeamInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'awayTeamInput', value: event.target.value });
    scoreActions.setTeamName('away', event.target.value);
  });
  refs.homeTeamInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'homeTeamInput', value: event.target.value });
    scoreActions.setTeamName('home', event.target.value);
  });
  refs.awayScoreInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'awayScoreInput', value: event.target.value });
    scoreActions.setScore('away', event.target.value);
  });
  refs.homeScoreInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'homeScoreInput', value: event.target.value });
    scoreActions.setScore('home', event.target.value);
  });
  refs.awayMinusBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'awayMinusBtn' });
    scoreActions.adjustScore('away', -1);
  });
  refs.awayPlusBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'awayPlusBtn' });
    scoreActions.adjustScore('away', 1);
  });
  refs.homeMinusBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'homeMinusBtn' });
    scoreActions.adjustScore('home', -1);
  });
  refs.homePlusBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'homePlusBtn' });
    scoreActions.adjustScore('home', 1);
  });
  refs.clockInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'clockInput', value: event.target.value });
    scoreActions.setClockFromString(event.target.value);
  });
  refs.periodLabelInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'periodLabelInput', value: event.target.value });
    scoreActions.setPeriodLabel(event.target.value);
  });
  refs.currentPeriodInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'currentPeriodInput', value: event.target.value });
    scoreActions.setCurrentPeriod(event.target.value);
  });
  refs.maxPeriodsInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'maxPeriodsInput', value: event.target.value });
    scoreActions.setMaxPeriods(event.target.value);
  });
  refs.startPauseBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'startPauseBtn' });
    scoreActions.toggleClock();
  });
  refs.resetClockBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'resetClockBtn' });
    scoreActions.resetClock();
  });
  refs.nextPeriodBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'nextPeriodBtn' });
    scoreActions.nextPeriod();
  });
}
