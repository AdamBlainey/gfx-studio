import { createDefaultSession, repairSessionState, SESSION_VERSION } from './session-model.js';
import { recordDebugEvent, updateDebugState } from './debug-runtime.js';

const STORAGE_PREFIX = 'gfxStudio:session-cache:';
const FLUSH_DELAY_MS = 75;
const POLL_INTERVAL_MS = 1500;

export function createSessionStore(sessionId) {
  const trace = (...args) => console.log('[gfx-trace][session-store]', ...args);
  const clientId = createClientId();
  const cacheKey = getSessionStorageKey(sessionId);
  const listeners = new Set();

  let state = loadCachedSession(sessionId);
  let currentRevision = 0;
  let flushTimer = null;
  let pollTimer = null;
  let eventSource = null;
  let initialized = false;
  let gameActionChain = Promise.resolve();
  let sportActionChain = Promise.resolve();
  const pendingGameActions = [];
  const pendingSportActions = [];
  let lastAppliedRevisionAt = null;
  let lastAppliedRevisionSource = null;
  let lastAppliedRevision = null;

  function notify() {
    trace('pre-notify', {
      sessionId,
      revision: currentRevision,
      listenerCount: listeners.size
    });
    listeners.forEach((listener, index) => {
      try {
        listener(state);
      } catch (error) {
        trace('notify-listener-threw', {
          sessionId,
          revision: currentRevision,
          listenerIndex: index,
          error: error?.message || String(error)
        });
        throw error;
      }
    });
    trace('post-notify', {
      sessionId,
      revision: currentRevision,
      listenerCount: listeners.size
    });
  }

  function cacheState() {
    localStorage.setItem(cacheKey, JSON.stringify(state));
  }

  function applyRemoteSnapshot(nextState, revision, source = 'remote') {
    trace('applyRemoteSnapshot', {
      sessionId,
      source,
      incomingRevision: revision,
      currentRevision
    });
    if (typeof revision === 'number' && revision < currentRevision) return;
    state = repairSessionState(nextState, sessionId);
    currentRevision = Math.max(currentRevision, revision || 0);
    lastAppliedRevision = currentRevision;
    lastAppliedRevisionAt = Date.now();
    lastAppliedRevisionSource = source;
    recordDebugEvent('snapshot applied', {
      source: 'session-store',
      sessionId,
      revision: currentRevision,
      revisionSource: source
    });
    cacheState();
    notify();
  }

  async function hydrateFromServer() {
    try {
      const response = await fetch(sessionUrl(sessionId), { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`Session fetch failed with ${response.status}`);
      const payload = await response.json();
      applyRemoteSnapshot(payload.state, payload.revision, 'hydrate');
      initialized = true;
    } catch (error) {
      console.error(error);
    }
  }

  async function flushToServer() {
    flushTimer = null;
    const patch = buildLayoutPatch(state);

    try {
      trace('before fetch', {
        sessionId,
        channel: 'layout',
        url: layoutPatchUrl(sessionId),
        revision: currentRevision,
        patch
      });
      const response = await fetch(layoutPatchUrl(sessionId), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          clientId,
          revision: currentRevision,
          patch
        })
      });

      if (response.status === 409) {
        const payload = await response.json();
        trace('response status/body', {
          sessionId,
          channel: 'layout',
          status: response.status,
          body: payload
        });
        updateDebugState({
          lastFetchStatus: {
            at: Date.now(),
            channel: 'layout',
            status: response.status,
            body: payload
          },
          lastFetchError: null
        });
        recordDebugEvent('fetch completed', {
          source: 'session-store',
          channel: 'layout',
          status: response.status
        });
        throw new LayoutPatchConflictError(payload);
      }

      if (!response.ok) throw new Error(`Session write failed with ${response.status}`);

      const payload = await response.json();
      trace('response status/body', {
        sessionId,
        channel: 'layout',
        status: response.status,
        body: payload
      });
      updateDebugState({
        lastFetchStatus: {
          at: Date.now(),
          channel: 'layout',
          status: response.status,
          body: payload
        },
        lastFetchError: null
      });
      recordDebugEvent('fetch completed', {
        source: 'session-store',
        channel: 'layout',
        status: response.status
      });
      applyRemoteSnapshot(payload.state, payload.revision, 'layout-patch');
    } catch (error) {
      trace('catch path', {
        sessionId,
        channel: 'layout',
        error: error?.message || String(error)
      });
      updateDebugState({
        lastFetchError: {
          at: Date.now(),
          channel: 'layout',
          error: error?.message || String(error)
        }
      });
      recordDebugEvent('fetch failed', {
        source: 'session-store',
        channel: 'layout',
        error: error?.message || String(error)
      });
      if (error instanceof LayoutPatchConflictError) {
        if (error.state) {
          applyRemoteSnapshot(error.state, error.revision, 'layout-conflict');
        } else {
          hydrateFromServer();
        }
        return;
      }
      console.error(error);
      scheduleFlush();
    }
  }

  function scheduleFlush() {
    if (flushTimer) return;
    flushTimer = window.setTimeout(flushToServer, FLUSH_DELAY_MS);
  }

  function update(updater) {
    const draft = structuredClone(state);
    updater(draft);
    state = repairSessionState({
      ...state,
      layout: draft.layout,
      ui: draft.ui,
      meta: {
        ...state.meta,
        layoutName: draft.meta?.layoutName || state.meta.layoutName
      }
    }, sessionId);
    state.meta.updatedAt = Date.now();
    cacheState();
    notify();
    scheduleFlush();
  }

  function enqueuePendingAction(queue, channel, action) {
    const pendingAction = {
      id: `${channel}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
      channel,
      type: String(action?.type || 'unknown'),
      action
    };

    queue.push(pendingAction);
    trace('pending action enqueued', {
      sessionId,
      channel,
      pendingActionId: pendingAction.id,
      queueLength: queue.length
    });
    updateDebugState({
      pendingGameActionCount: pendingGameActions.length,
      pendingSportActionCount: pendingSportActions.length
    });
    return pendingAction;
  }

  function clearPendingAction(queue, pendingAction) {
    const index = queue.findIndex((entry) => entry.id === pendingAction.id);
    if (index === -1) return;
    queue.splice(index, 1);
    trace('pending action cleared', {
      sessionId,
      channel: pendingAction.channel,
      pendingActionId: pendingAction.id,
      queueLength: queue.length
    });
    updateDebugState({
      pendingGameActionCount: pendingGameActions.length,
      pendingSportActionCount: pendingSportActions.length
    });
  }

  function dispatchAction(chain, queue, channel, url, action) {
    trace('dispatchAction queued', {
      sessionId,
      channel,
      action
    });
    const pendingAction = enqueuePendingAction(queue, channel, action);

    const nextChain = chain
      .catch(() => {})
      .then(async () => {
        trace('before fetch', {
          sessionId,
          channel,
          url,
          action,
          pendingActionId: pendingAction.id
        });
        updateDebugState({
          lastFetchStatus: {
            at: Date.now(),
            channel,
            status: 'started',
            action
          },
          lastFetchError: null
        });
        recordDebugEvent('fetch started', {
          source: 'session-store',
          channel,
          action
        });
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            clientId,
            action
          })
        });

        if (!response.ok) throw new Error(`${channel} action failed with ${response.status}`);

        const payload = await response.json();
        trace('response status/body', {
          sessionId,
          channel,
          status: response.status,
          body: payload,
          pendingActionId: pendingAction.id
        });
        updateDebugState({
          lastFetchStatus: {
            at: Date.now(),
            channel,
            status: response.status,
            body: payload
          },
          lastFetchError: null
        });
        recordDebugEvent('fetch completed', {
          source: 'session-store',
          channel,
          status: response.status
        });
        applyRemoteSnapshot(payload.state, payload.revision, `${channel}-action`);
        return true;
      })
      .catch(async (error) => {
        trace('catch path', {
          sessionId,
          channel,
          action,
          pendingActionId: pendingAction.id,
          error: error?.message || String(error)
        });
        updateDebugState({
          lastFetchError: {
            at: Date.now(),
            channel,
            error: error?.message || String(error)
          }
        });
        recordDebugEvent('fetch failed', {
          source: 'session-store',
          channel,
          error: error?.message || String(error)
        });
        console.error(error);
        await hydrateFromServer();
        return false;
      })
      .finally(() => {
        clearPendingAction(queue, pendingAction);
      });

    return nextChain;
  }

  function dispatchSportAction(action) {
    sportActionChain = dispatchAction(
      sportActionChain,
      pendingSportActions,
      'sport',
      sportActionsUrl(sessionId),
      action
    );

    return sportActionChain;
  }

  function dispatchGameAction(action) {
    gameActionChain = dispatchAction(
      gameActionChain,
      pendingGameActions,
      'game',
      gameActionsUrl(sessionId),
      action
    );

    return gameActionChain;
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function startPolling() {
    if (pollTimer) return;
    pollTimer = window.setInterval(hydrateFromServer, POLL_INTERVAL_MS);
  }

  function startEventStream() {
    if (!('EventSource' in window)) {
      startPolling();
      return;
    }

    eventSource = new EventSource(eventsUrl(sessionId, clientId));
    updateDebugState({ sseConnected: true });
    recordDebugEvent('sse connected', { source: 'session-store', sessionId });
    eventSource.addEventListener('open', () => {
      updateDebugState({ sseConnected: true });
      recordDebugEvent('sse connected', { source: 'session-store', sessionId });
    });
    eventSource.addEventListener('session', (event) => {
      try {
        const payload = JSON.parse(event.data);
        updateDebugState({ lastSseEventAt: Date.now() });
        recordDebugEvent('sse event', {
          source: 'session-store',
          sessionId,
          revision: payload.revision
        });
        if (payload.clientId === clientId) return;
        applyRemoteSnapshot(payload.state, payload.revision, 'event-stream');
      } catch (error) {
        console.error(error);
      }
    });

    eventSource.addEventListener('error', () => {
      updateDebugState({ sseConnected: false });
      recordDebugEvent('sse disconnected', { source: 'session-store', sessionId });
      startPolling();
    });
  }

  hydrateFromServer();
  startEventStream();

  return {
    getState: () => state,
    getRevision: () => currentRevision,
    getRevisionDiagnostics: () => ({
      lastAppliedRevision,
      lastAppliedRevisionAt,
      lastAppliedRevisionSource
    }),
    isInitialized: () => initialized,
    hasPendingGameAction: (type) => pendingGameActions.some((action) => action.type === type),
    hasPendingSportAction: (type) => pendingSportActions.some((action) => action.type === type),
    getPendingActions: () => ({
      game: pendingGameActions.map(({ id, channel, type, action }) => ({ id, channel, type, action })),
      sport: pendingSportActions.map(({ id, channel, type, action }) => ({ id, channel, type, action }))
    }),
    update,
    dispatchGameAction,
    dispatchSportAction,
    subscribe
  };
}

export function getSessionVersion() {
  return SESSION_VERSION;
}

export function getSessionStorageKey(sessionId) {
  return `${STORAGE_PREFIX}${sessionId}`;
}

function loadCachedSession(sessionId) {
  const raw = localStorage.getItem(getSessionStorageKey(sessionId));
  if (!raw) {
    const created = createDefaultSession(sessionId);
    localStorage.setItem(getSessionStorageKey(sessionId), JSON.stringify(created));
    return created;
  }

  try {
    return repairSessionState(JSON.parse(raw), sessionId);
  } catch {
    const fallback = createDefaultSession(sessionId);
    localStorage.setItem(getSessionStorageKey(sessionId), JSON.stringify(fallback));
    return fallback;
  }
}

function sessionUrl(sessionId) {
  return `/api/sessions/${encodeURIComponent(sessionId)}`;
}

function eventsUrl(sessionId, clientId) {
  const url = new URL(sessionUrl(sessionId) + '/events', window.location.href);
  url.searchParams.set('clientId', clientId);
  return url.toString();
}

function sportActionsUrl(sessionId) {
  return `${sessionUrl(sessionId)}/sport-actions`;
}

function gameActionsUrl(sessionId) {
  return `${sessionUrl(sessionId)}/game-actions`;
}

function layoutPatchUrl(sessionId) {
  return `${sessionUrl(sessionId)}/layout`;
}

function buildLayoutPatch(state) {
  return {
    meta: {
      layoutName: state.meta.layoutName
    },
    layout: structuredClone(state.layout),
    ui: structuredClone(state.ui)
  };
}

function createClientId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `client-${Math.random().toString(36).slice(2, 10)}`;
}

class LayoutPatchConflictError extends Error {
  constructor(payload) {
    super('Layout patch revision mismatch');
    this.name = 'LayoutPatchConflictError';
    this.revision = payload?.revision ?? null;
    this.state = payload?.state ?? null;
  }
}
