import { createDefaultSession, repairSessionState, SESSION_VERSION } from './session-model.js';

const STORAGE_PREFIX = 'gfxStudio:graphics-session:';
const FLUSH_DELAY_MS = 75;
const POLL_INTERVAL_MS = 1500;

export function createSessionStore(sessionId) {
  const clientId = createClientId();
  const listeners = new Set();

  let state = loadCachedSession(sessionId);
  let currentRevision = 0;
  let flushTimer = null;
  let pollTimer = null;
  let eventSource = null;

  function notify() {
    listeners.forEach((listener) => listener(state));
  }

  function cacheState() {
    localStorage.setItem(getSessionStorageKey(sessionId), JSON.stringify(state));
  }

  function clearCache() {
    localStorage.removeItem(getSessionStorageKey(sessionId));
  }

  function applyRemoteSnapshot(nextState, revision) {
    if (typeof revision === 'number' && revision < currentRevision) return;
    state = repairSessionState(nextState, sessionId);
    currentRevision = Math.max(currentRevision, revision || 0);
    cacheState();
    notify();
  }

  async function hydrateFromServer() {
    try {
      const response = await fetch(sessionUrl(sessionId), { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`Session fetch failed with ${response.status}`);
      const payload = await response.json();
      applyRemoteSnapshot(payload.state, payload.revision);
    } catch (error) {
      console.error(error);
    }
  }

  async function flushToServer() {
    flushTimer = null;

    try {
      const response = await fetch(statePatchUrl(sessionId), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          clientId,
          revision: currentRevision,
          state
        })
      });

      if (response.status === 409) {
        const payload = await response.json();
        applyRemoteSnapshot(payload.state, payload.revision);
        return;
      }

      if (!response.ok) throw new Error(`Session write failed with ${response.status}`);

      const payload = await response.json();
      applyRemoteSnapshot(payload.state, payload.revision);
    } catch (error) {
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
    state = repairSessionState(draft, sessionId);
    state.meta.updatedAt = Date.now();
    cacheState();
    notify();
    scheduleFlush();
  }

  function replaceSessionSeed(sessionSeed) {
    state = repairSessionState({
      ...sessionSeed,
      operatorPreviewGraphic: null,
      programGraphic: null,
      selectedOperatorRundownItemId: null,
      lastLoadedPreviewRundownItemId: null,
      lastTakenProgramRundownItemId: null
    }, sessionId);
    state.meta.updatedAt = Date.now();
    cacheState();
    notify();
    scheduleFlush();
    return true;
  }

  async function dispatchAction(action) {
    try {
      const response = await fetch(actionsUrl(sessionId), {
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

      if (!response.ok) throw new Error(`Action failed with ${response.status}`);

      const payload = await response.json();
      applyRemoteSnapshot(payload.state, payload.revision);
      return true;
    } catch (error) {
      console.error(error);
      await hydrateFromServer();
      return false;
    }
  }

  async function resetSession() {
    clearCache();

    try {
      const response = await fetch(resetUrl(sessionId), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({ clientId })
      });

      if (!response.ok) throw new Error(`Session reset failed with ${response.status}`);

      const payload = await response.json();
      applyRemoteSnapshot(payload.state, payload.revision);
      return true;
    } catch (error) {
      console.error(error);
      state = createDefaultSession(sessionId);
      currentRevision = 0;
      cacheState();
      notify();
      await hydrateFromServer();
      return false;
    }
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
    eventSource.addEventListener('session', (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.clientId === clientId) return;
        applyRemoteSnapshot(payload.state, payload.revision);
      } catch (error) {
        console.error(error);
      }
    });

    eventSource.addEventListener('error', () => startPolling());
  }

  hydrateFromServer();
  startEventStream();

  return {
    getState: () => state,
    getRevision: () => currentRevision,
    hasLocalCache: () => localStorage.getItem(getSessionStorageKey(sessionId)) !== null,
    update,
    replaceSessionSeed,
    dispatchAction,
    resetSession,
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

function actionsUrl(sessionId) {
  return `${sessionUrl(sessionId)}/actions`;
}

function resetUrl(sessionId) {
  return `${sessionUrl(sessionId)}/reset`;
}

function statePatchUrl(sessionId) {
  return `${sessionUrl(sessionId)}/state`;
}

function createClientId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `client-${Math.random().toString(36).slice(2, 10)}`;
}
