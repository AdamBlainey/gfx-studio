const STORAGE_PREFIX = 'mvpSportsTimer:session:';
const CHANNEL_NAME = 'mvp_sports_timer_sessions_v1';
const SESSION_VERSION = 1;

const channel = 'BroadcastChannel' in window ? new BroadcastChannel(CHANNEL_NAME) : null;

export function createSessionStore(sessionId) {
  let state = loadSession(sessionId);
  const listeners = new Set();
  let ignoreStorageEcho = false;

  function notify() {
    listeners.forEach((listener) => listener(state));
  }

  function publish(broadcast = true) {
    state.meta.updatedAt = Date.now();
    const payload = JSON.stringify(state);
    ignoreStorageEcho = true;
    localStorage.setItem(storageKey(sessionId), payload);
    setTimeout(() => {
      ignoreStorageEcho = false;
    }, 0);
    if (broadcast && channel) {
      channel.postMessage({ type: 'session-update', sessionId, state });
    }
  }

  function replace(nextState, broadcast = true) {
    state = repairSessionState(nextState, sessionId);
    publish(broadcast);
    notify();
  }

  function update(updater, broadcast = true) {
    const draft = structuredClone(state);
    updater(draft);
    state = repairSessionState(draft, sessionId);
    publish(broadcast);
    notify();
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  if (channel) {
    channel.addEventListener('message', (event) => {
      if (event.data?.type !== 'session-update' || event.data?.sessionId !== sessionId) return;
      state = repairSessionState(event.data.state, sessionId);
      notify();
    });
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey(sessionId) || !event.newValue || ignoreStorageEcho) return;
    try {
      state = repairSessionState(JSON.parse(event.newValue), sessionId);
      notify();
    } catch {
      // ignore malformed external session writes
    }
  });

  return {
    getState: () => state,
    update,
    replace,
    subscribe
  };
}

export function getSessionVersion() {
  return SESSION_VERSION;
}

export function getSessionStorageKey(sessionId) {
  return storageKey(sessionId);
}

function loadSession(sessionId) {
  const raw = localStorage.getItem(storageKey(sessionId));
  if (!raw) {
    const created = createDefaultSession(sessionId);
    localStorage.setItem(storageKey(sessionId), JSON.stringify(created));
    return created;
  }
  try {
    const repaired = repairSessionState(JSON.parse(raw), sessionId);
    localStorage.setItem(storageKey(sessionId), JSON.stringify(repaired));
    return repaired;
  } catch {
    const fallback = createDefaultSession(sessionId);
    localStorage.setItem(storageKey(sessionId), JSON.stringify(fallback));
    return fallback;
  }
}

function storageKey(sessionId) {
  return `${STORAGE_PREFIX}${sessionId}`;
}

export function createDefaultSession(sessionId) {
  return {
    version: SESSION_VERSION,
    sessionId,
    meta: {
      layoutName: 'Default Sports Layout',
      createdAt: Date.now(),
      updatedAt: Date.now()
    },
    game: {
      preset: 'basketball',
      teams: {
        away: { name: 'AWAY', score: 0 },
        home: { name: 'HOME', score: 0 }
      },
      clock: {
        mode: 'countdown',
        startSeconds: 600,
        remainingSeconds: 600,
        running: false,
        startedAtMs: null
      },
      period: {
        label: 'Q',
        current: 1,
        max: 4
      }
    },
    layout: {
      canvas: {
        width: 1920,
        height: 1080,
        showGuides: true
      },
      widgets: createDefaultWidgets()
    },
    ui: {
      selectedWidgetId: 'clock'
    }
  };
}

function createDefaultWidgets() {
  return [
    { id: 'awayTeam', name: 'Away Team', role: 'awayTeam', visible: true, x: 250, y: 44, w: 240, h: 76, z: 1, style: { color: '#ffffff', backgroundColor: 'rgba(22,22,22,0.92)', borderRadius: 12, fontSize: 34, fontWeight: 700, textAlign: 'center', paddingX: 16, paddingY: 10, italic: false } },
    { id: 'awayScore', name: 'Away Score', role: 'awayScore', visible: true, x: 500, y: 44, w: 110, h: 76, z: 2, style: { color: '#ffffff', backgroundColor: 'rgba(10,10,10,0.96)', borderRadius: 12, fontSize: 48, fontWeight: 700, textAlign: 'center', paddingX: 12, paddingY: 8, italic: false } },
    { id: 'period', name: 'Period', role: 'period', visible: true, x: 620, y: 44, w: 110, h: 76, z: 3, style: { color: '#ffffff', backgroundColor: 'rgba(22,22,22,0.92)', borderRadius: 12, fontSize: 28, fontWeight: 600, textAlign: 'center', paddingX: 10, paddingY: 8, italic: false } },
    { id: 'clock', name: 'Clock', role: 'clock', visible: true, x: 740, y: 44, w: 220, h: 76, z: 4, style: { color: '#ffffff', backgroundColor: 'rgba(22,22,22,0.92)', borderRadius: 12, fontSize: 42, fontWeight: 700, textAlign: 'center', paddingX: 14, paddingY: 8, italic: false } },
    { id: 'homeScore', name: 'Home Score', role: 'homeScore', visible: true, x: 970, y: 44, w: 110, h: 76, z: 5, style: { color: '#ffffff', backgroundColor: 'rgba(10,10,10,0.96)', borderRadius: 12, fontSize: 48, fontWeight: 700, textAlign: 'center', paddingX: 12, paddingY: 8, italic: false } },
    { id: 'homeTeam', name: 'Home Team', role: 'homeTeam', visible: true, x: 1090, y: 44, w: 240, h: 76, z: 6, style: { color: '#ffffff', backgroundColor: 'rgba(22,22,22,0.92)', borderRadius: 12, fontSize: 34, fontWeight: 700, textAlign: 'center', paddingX: 16, paddingY: 10, italic: false } }
  ];
}

export function repairSessionState(raw, sessionId) {
  const migrated = migrateSessionState(raw, sessionId);
  const defaults = createDefaultSession(sessionId);

  const session = {
    ...defaults,
    ...migrated,
    sessionId,
    version: SESSION_VERSION,
    meta: {
      ...defaults.meta,
      ...(migrated.meta || {})
    },
    game: {
      ...defaults.game,
      ...(migrated.game || {}),
      teams: {
        away: {
          ...defaults.game.teams.away,
          ...(migrated.game?.teams?.away || {})
        },
        home: {
          ...defaults.game.teams.home,
          ...(migrated.game?.teams?.home || {})
        }
      },
      clock: {
        ...defaults.game.clock,
        ...(migrated.game?.clock || {})
      },
      period: {
        ...defaults.game.period,
        ...(migrated.game?.period || {})
      }
    },
    layout: {
      ...defaults.layout,
      ...(migrated.layout || {}),
      canvas: {
        ...defaults.layout.canvas,
        ...(migrated.layout?.canvas || {})
      },
      widgets: Array.isArray(migrated.layout?.widgets) && migrated.layout.widgets.length
        ? migrated.layout.widgets.map((widget, index) => normalizeWidget(widget, defaults.layout.widgets[index] || defaults.layout.widgets[0]))
        : defaults.layout.widgets
    },
    ui: {
      ...defaults.ui,
      ...(migrated.ui || {})
    }
  };

  session.game.teams.away.score = toNonNegativeInt(session.game.teams.away.score);
  session.game.teams.home.score = toNonNegativeInt(session.game.teams.home.score);
  session.game.clock.startSeconds = toNonNegativeInt(session.game.clock.startSeconds);
  session.game.clock.remainingSeconds = toNonNegativeInt(session.game.clock.remainingSeconds);
  session.game.period.current = Math.max(1, toNonNegativeInt(session.game.period.current) || 1);
  session.game.period.max = Math.max(1, toNonNegativeInt(session.game.period.max) || 1);
  session.ui.selectedWidgetId = session.layout.widgets.some((widget) => widget.id === session.ui.selectedWidgetId)
    ? session.ui.selectedWidgetId
    : session.layout.widgets[0]?.id || null;

  return session;
}

function normalizeWidget(widget, fallback) {
  const base = fallback || createDefaultWidgets()[0];
  return {
    ...base,
    ...widget,
    style: {
      ...base.style,
      ...(widget?.style || {})
    }
  };
}

function toNonNegativeInt(value) {
  return Math.max(0, parseInt(value || 0, 10) || 0);
}

function migrateSessionState(raw, sessionId) {
  if (!raw || typeof raw !== 'object') {
    return createDefaultSession(sessionId);
  }

  if (typeof raw.version === 'number' && raw.version === SESSION_VERSION) {
    return raw;
  }

  if (raw.game && raw.layout) {
    return {
      ...raw,
      version: SESSION_VERSION
    };
  }

  if (raw.game && raw.widgets) {
    return {
      version: SESSION_VERSION,
      sessionId,
      meta: {
        layoutName: raw.layoutName || 'Recovered Sports Layout',
        createdAt: raw.lastUpdated || Date.now(),
        updatedAt: raw.lastUpdated || Date.now()
      },
      game: {
        preset: raw.game.preset || 'basketball',
        teams: {
          away: { name: raw.game.awayTeam || 'AWAY', score: raw.game.awayScore || 0 },
          home: { name: raw.game.homeTeam || 'HOME', score: raw.game.homeScore || 0 }
        },
        clock: {
          mode: 'countdown',
          startSeconds: raw.game.startClockSeconds || raw.game.clockSeconds || 600,
          remainingSeconds: raw.game.clockSeconds || raw.game.startClockSeconds || 600,
          running: !!raw.game.running,
          startedAtMs: raw.game.running ? Date.now() : null
        },
        period: {
          label: raw.game.periodLabel || 'Q',
          current: raw.game.currentPeriod || 1,
          max: raw.game.maxPeriods || 4
        }
      },
      layout: {
        canvas: {
          width: raw.canvas?.width || 1920,
          height: raw.canvas?.height || 1080,
          showGuides: raw.canvas?.showGuides ?? true
        },
        widgets: raw.widgets
      },
      ui: {
        selectedWidgetId: raw.selectedWidgetId || 'clock'
      }
    };
  }

  return createDefaultSession(sessionId);
}
