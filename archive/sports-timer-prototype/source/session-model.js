import { applySportPreset, createDefaultWidgetsForPreset, createSportState, normalizeSportState } from './sport-modules.js';

export const SESSION_VERSION = 1;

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
        startSeconds: 720,
        remainingSeconds: 720,
        running: false,
        startedAtMs: null
      },
      period: {
        label: 'Q',
        current: 1,
        max: 4
      },
      sport: createSportState('basketball')
    },
    layout: {
      canvas: {
        width: 1920,
        height: 1080,
        showGuides: true
      },
      widgets: createDefaultWidgets('basketball')
    },
    ui: {
      selectedWidgetId: 'clock'
    }
  };
}

export function createDefaultSessionForPreset(sessionId, preset) {
  const session = createDefaultSession(sessionId);
  const safePreset = typeof preset === 'string' && preset ? preset : session.game.preset;
  applySportPreset(session, safePreset);

  return repairSessionState(session, sessionId);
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
      widgets: normalizeWidgetsForPreset(
        migrated.game?.preset || defaults.game.preset,
        migrated.layout?.widgets,
        defaults.layout.widgets
      )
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
  session.game.sport = normalizeSportState(session.game.preset, session.game.sport);
  session.ui.selectedWidgetId = session.layout.widgets.some((widget) => widget.id === session.ui.selectedWidgetId)
    ? session.ui.selectedWidgetId
    : session.layout.widgets[0]?.id || null;

  return session;
}

function createDefaultWidgets(preset) {
  return createDefaultWidgetsForPreset(preset);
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

function normalizeWidgetsForPreset(preset, widgets, fallbacks) {
  const defaults = createDefaultWidgets(preset);

  if (!Array.isArray(widgets) || !widgets.length) {
    return defaults;
  }

  const fallbackById = Object.fromEntries(
    [...defaults, ...(fallbacks || [])].map((widget) => [widget.id, widget])
  );

  const normalized = widgets.map((widget, index) => normalizeWidget(widget, fallbackById[widget.id] || defaults[index] || defaults[0]));

  defaults.forEach((widget) => {
    if (!normalized.some((item) => item.id === widget.id)) {
      normalized.push(widget);
    }
  });

  return normalized;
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
        },
        sport: createSportState(raw.game.preset || 'basketball')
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
