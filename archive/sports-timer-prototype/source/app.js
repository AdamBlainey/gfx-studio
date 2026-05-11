import { getRoute, isDebugUiAvailable } from './router.js';
import { getDebugState, recordDebugEvent, subscribeDebugState } from './debug-runtime.js';
import { createSessionStore } from './session-store.js';
import { createGameActions, getDisplayClockSeconds } from './game-logic.js';
import { getBasketballShotClockSeconds } from './sport-modules.js';
import { createViewController } from './view-controller.js';

const root = document.getElementById('appRoot');
const route = getRoute();
route.debugEnabled = isDebugUiAvailable(route);
const store = createSessionStore(route.sessionId);
const actions = createGameActions(store);
const debugPanel = route.debugEnabled ? createDebugPanel({ open: route.debug }) : null;
let latestDebugState = getDebugState();

document.body.className = `view-${route.view}`;

const viewController = createViewController({ root, route, store, actions });

store.subscribe((session) => {
  viewController.render(session);
  renderDebugPanel(debugPanel, route, store, session, latestDebugState, actions);
});

subscribeDebugState((debugState) => {
  latestDebugState = debugState;
  renderDebugPanel(debugPanel, route, store, store.getState(), debugState, actions);
});

viewController.render(store.getState());
renderDebugPanel(debugPanel, route, store, store.getState(), latestDebugState, actions);

root.addEventListener('click', (event) => {
  if (!event.target.closest('[data-debug-toggle]')) return;
  toggleDebugPanel(debugPanel);
});

window.setInterval(() => {
  const session = store.getState();
  const hasLiveClock = session.game.clock.running || session.game.sport?.shotClock?.running;
  if (!hasLiveClock) return;
  viewController.render(session);
  renderDebugPanel(debugPanel, route, store, session, latestDebugState, actions);
}, 250);

if (debugPanel) {
  window.setInterval(() => {
    renderDebugPanel(debugPanel, route, store, store.getState(), latestDebugState, actions);
  }, 500);
}

function createDebugPanel(options = {}) {
  const panel = document.createElement('aside');
  panel.className = 'debug-panel';
  panel.classList.toggle('is-hidden', !options.open);
  panel.innerHTML = `
    <div class="debug-panel__title">Developer Panel</div>
    <div class="debug-panel__toolbar">
      <button class="debug-panel__button" type="button" data-debug-reset>Reset Session</button>
      <button class="debug-panel__button" type="button" data-debug-copy>Copy Session JSON</button>
      <button class="debug-panel__button" type="button" data-debug-close>Close</button>
    </div>
    <div class="debug-panel__body"></div>
  `;

  panel.querySelector('[data-debug-close]')?.addEventListener('click', () => toggleDebugPanel(panel, false));
  panel.querySelector('[data-debug-reset]')?.addEventListener('click', () => {
    const confirmed = window.confirm('Reset this session to the active preset defaults?');
    recordDebugEvent('debug control', { control: 'reset-session', confirmed });
    if (!confirmed) return;
    actions.restoreDefaultSession();
  });
  panel.querySelector('[data-debug-copy]')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(store.getState(), null, 2));
      recordDebugEvent('debug control', { control: 'copy-session-json', ok: true });
    } catch (error) {
      recordDebugEvent('debug control', {
        control: 'copy-session-json',
        ok: false,
        error: error?.message || String(error)
      });
    }
  });

  document.body.appendChild(panel);
  return panel;
}

function toggleDebugPanel(panel, forceOpen) {
  if (!panel) return;
  const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : panel.classList.contains('is-hidden');
  panel.classList.toggle('is-hidden', !nextOpen);
}

function renderDebugPanel(panel, route, store, session, debugState) {
  if (!panel) return;
  const body = panel.querySelector('.debug-panel__body');
  if (!body) return;

  const now = Date.now();
  const gameClockSeconds = getDisplayClockSeconds(session, now);
  const shotClockSeconds = getBasketballShotClockSeconds(session, now);
  const revisionDiagnostics = store.getRevisionDiagnostics();

  body.innerHTML = `
    ${renderSection('Session', {
      sessionId: session.sessionId,
      view: route.view,
      revision: store.getRevision(),
      lastAppliedRevision: revisionDiagnostics.lastAppliedRevision,
      lastAppliedRevisionSource: revisionDiagnostics.lastAppliedRevisionSource,
      msSinceLastAppliedUpdate: revisionDiagnostics.lastAppliedRevisionAt
        ? Math.max(0, now - revisionDiagnostics.lastAppliedRevisionAt)
        : null
    })}
    ${renderSection('Main Clock', {
      running: session.game.clock.running,
      startSeconds: session.game.clock.startSeconds,
      displaySeconds: session.game.clock.remainingSeconds,
      startedAtMs: session.game.clock.startedAtMs,
      derivedCurrentSeconds: gameClockSeconds
    })}
    ${renderSection('Sport', {
      preset: session.game.preset,
      shotClockDerived: session.game.preset === 'basketball'
        ? {
            running: !!session.game.sport?.shotClock?.running,
            startSeconds: session.game.sport?.shotClock?.startSeconds ?? null,
            displaySeconds: session.game.sport?.shotClock?.remainingSeconds ?? null,
            startedAtMs: session.game.sport?.shotClock?.startedAtMs ?? null,
            derivedCurrentSeconds: shotClockSeconds
          }
        : null,
      rawSportState: session.game.sport
    })}
    ${renderSection('Action / Transport', {
      pendingGameActionCount: debugState.pendingGameActionCount,
      pendingSportActionCount: debugState.pendingSportActionCount,
      lastDispatchedAction: debugState.lastDispatchedAction,
      lastFetchStatus: debugState.lastFetchStatus,
      lastFetchError: debugState.lastFetchError,
      sseConnected: debugState.sseConnected,
      lastSseEventAt: debugState.lastSseEventAt
    })}
    <section class="debug-panel__section">
      <div class="debug-panel__section-title">Recent Events</div>
      <div class="debug-panel__log">
        ${debugState.events.map((event) => `
          <div class="debug-panel__log-entry">
            <div class="debug-panel__log-meta">${new Date(event.at).toLocaleTimeString()} · ${event.type}</div>
            <pre class="debug-panel__code">${escapeHtml(JSON.stringify(event.detail, null, 2))}</pre>
          </div>
        `).join('') || '<div class="debug-panel__empty">No debug events yet.</div>'}
      </div>
    </section>
  `;
}

function renderSection(title, data) {
  return `
    <section class="debug-panel__section">
      <div class="debug-panel__section-title">${title}</div>
      <pre class="debug-panel__code">${escapeHtml(JSON.stringify(data, null, 2))}</pre>
    </section>
  `;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}
