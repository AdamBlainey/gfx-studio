const MAX_DEBUG_EVENTS = 40;
const listeners = new Set();

const state = {
  pendingGameActionCount: 0,
  pendingSportActionCount: 0,
  lastDispatchedAction: null,
  lastFetchStatus: null,
  lastFetchError: null,
  sseConnected: false,
  lastSseEventAt: null,
  events: []
};

export function recordDebugEvent(type, detail = {}) {
  state.events = [
    {
      id: `${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
      type,
      at: Date.now(),
      detail
    },
    ...state.events
  ].slice(0, MAX_DEBUG_EVENTS);
  notify();
}

export function updateDebugState(patch) {
  Object.assign(state, patch);
  notify();
}

export function getDebugState() {
  return {
    ...state,
    events: [...state.events]
  };
}

export function subscribeDebugState(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  const snapshot = getDebugState();
  listeners.forEach((listener) => {
    try {
      listener(snapshot);
    } catch (error) {
      console.error('[gfx-trace][debug-runtime] subscriber error', error);
    }
  });
}
