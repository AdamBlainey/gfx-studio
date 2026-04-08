import { getDefaultFontKeyForPreset } from './font-library.js';

const COMMON_WIDGETS = [
  { role: 'awayTeam', label: 'Away Team' },
  { role: 'awayScore', label: 'Away Score' },
  { role: 'period', label: 'Period' },
  { role: 'clock', label: 'Clock' },
  { role: 'homeScore', label: 'Home Score' },
  { role: 'homeTeam', label: 'Home Team' }
];

const MODULES = {
  basketball: createModule({
    id: 'basketball',
    label: 'Basketball',
    clock: { startSeconds: 720, periodLabel: 'Q', maxPeriods: 4 },
    scorekeeperControls: [
      { key: 'shotClock', label: 'Shot Clock', status: 'planned' },
      { key: 'fouls', label: 'Team Fouls', status: 'planned' },
      { key: 'possession', label: 'Possession', status: 'planned' },
      { key: 'bonus', label: 'Bonus', status: 'planned' }
    ],
    displayWidgets: [
      { role: 'shotClock', label: 'Shot Clock', status: 'planned' },
      { role: 'possession', label: 'Possession', status: 'planned' },
      { role: 'bonus', label: 'Bonus', status: 'planned' }
    ],
    createSportState() {
      return {
        shotClock: {
          startSeconds: 24,
          remainingSeconds: 24,
          running: false,
          startedAtMs: null
        },
        fouls: {
          away: 0,
          home: 0
        },
        possession: null,
        bonus: {
          away: false,
          home: false
        }
      };
    }
  }),
  hockey: createModule({
    id: 'hockey',
    label: 'Hockey',
    clock: { startSeconds: 1200, periodLabel: 'P', maxPeriods: 3 },
    scorekeeperControls: [
      { key: 'penaltyTimer', label: 'Penalty Timer', status: 'planned' },
      { key: 'powerPlay', label: 'Power Play', status: 'planned' },
      { key: 'shotsOnGoal', label: 'Shots On Goal', status: 'planned' }
    ],
    displayWidgets: [
      { role: 'powerPlay', label: 'Power Play', status: 'planned' },
      { role: 'shotsOnGoal', label: 'Shots On Goal', status: 'planned' }
    ],
    createSportState() {
      return {
        penalties: [],
        powerPlay: null,
        shotsOnGoal: {
          away: 0,
          home: 0
        }
      };
    }
  }),
  football: createModule({
    id: 'football',
    label: 'Football',
    clock: { startSeconds: 900, periodLabel: 'Q', maxPeriods: 4 },
    scorekeeperControls: [
      { key: 'down', label: 'Down', status: 'planned' },
      { key: 'distance', label: 'Distance', status: 'planned' },
      { key: 'possession', label: 'Possession', status: 'planned' },
      { key: 'ballOn', label: 'Ball On', status: 'planned' }
    ],
    displayWidgets: [
      { role: 'downDistance', label: 'Down & Distance', status: 'planned' },
      { role: 'ballOn', label: 'Ball On', status: 'planned' }
    ],
    createSportState() {
      return {
        down: 1,
        distance: 10,
        possession: null,
        ballOn: 35
      };
    }
  }),
  baseball: createModule({
    id: 'baseball',
    label: 'Baseball',
    clock: { startSeconds: 0, periodLabel: 'INN ', maxPeriods: 9 },
    scorekeeperControls: [
      { key: 'balls', label: 'Balls', status: 'planned' },
      { key: 'strikes', label: 'Strikes', status: 'planned' },
      { key: 'outs', label: 'Outs', status: 'planned' },
      { key: 'inningHalf', label: 'Top/Bottom Inning', status: 'planned' }
    ],
    displayWidgets: [
      { role: 'count', label: 'Count', status: 'planned' },
      { role: 'outs', label: 'Outs', status: 'planned' },
      { role: 'inningHalf', label: 'Top/Bottom Inning', status: 'planned' }
    ],
    createSportState() {
      return {
        balls: 0,
        strikes: 0,
        outs: 0,
        inningHalf: 'top'
      };
    }
  }),
  custom: createModule({
    id: 'custom',
    label: 'Custom',
    clock: { startSeconds: 600, periodLabel: 'Q', maxPeriods: 4 },
    scorekeeperControls: [],
    displayWidgets: [],
    createSportState() {
      return {};
    }
  })
};

export function getSportModule(preset) {
  return MODULES[preset] || MODULES.custom;
}

export function getSportModules() {
  return Object.values(MODULES);
}

export function createSportState(preset) {
  return structuredClone(getSportModule(preset).createSportState());
}

export function normalizeSportState(preset, rawState) {
  return deepMerge(createSportState(preset), rawState || {});
}

export function applySportPreset(session, preset) {
  const module = getSportModule(preset);
  const defaultFontKey = getDefaultFontKeyForPreset(preset);

  session.game.preset = preset;
  session.game.clock.startSeconds = module.clock.startSeconds;
  session.game.clock.remainingSeconds = module.clock.startSeconds;
  session.game.clock.running = false;
  session.game.clock.startedAtMs = null;
  session.game.period.label = module.clock.periodLabel;
  session.game.period.current = 1;
  session.game.period.max = module.clock.maxPeriods;
  session.game.sport = createSportState(preset);
  session.layout.widgets.forEach((widget) => {
    widget.style.fontKey = defaultFontKey;
  });
}

export function getSportScorekeeperControls(preset) {
  return getSportModule(preset).scorekeeperControls;
}

export function getSportDisplayWidgets(preset) {
  return getSportModule(preset).displayWidgets;
}

export function getSportLayoutTemplate(preset) {
  return getSportModule(preset).layoutTemplate;
}

export function resolveSportWidgetText(role, session, helpers) {
  const resolver = getSportModule(session.game.preset).resolveWidgetText;
  return resolver(role, session, helpers);
}

function createModule(definition) {
  return {
    ...definition,
    commonWidgets: COMMON_WIDGETS,
    layoutTemplate: {
      name: `${definition.label} Core Layout`,
      widgetRoles: [...COMMON_WIDGETS.map((widget) => widget.role), ...definition.displayWidgets.map((widget) => widget.role)]
    },
    resolveWidgetText(role, session, helpers) {
      const common = resolveCommonWidgetText(role, session, helpers);
      if (common !== null) return common;
      return role;
    }
  };
}

function resolveCommonWidgetText(role, session, helpers) {
  if (role === 'awayTeam') return session.game.teams.away.name || 'AWAY';
  if (role === 'awayScore') return String(session.game.teams.away.score);
  if (role === 'period') return `${session.game.period.label}${session.game.period.current}`;
  if (role === 'clock') return helpers.formatTime(helpers.getDisplayClockSeconds(session));
  if (role === 'homeScore') return String(session.game.teams.home.score);
  if (role === 'homeTeam') return session.game.teams.home.name || 'HOME';
  return null;
}

function deepMerge(base, incoming) {
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    return base;
  }

  const merged = { ...base };

  Object.entries(incoming).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      merged[key] = value;
      return;
    }

    if (value && typeof value === 'object') {
      merged[key] = deepMerge(base[key] && typeof base[key] === 'object' ? base[key] : {}, value);
      return;
    }

    merged[key] = value;
  });

  return merged;
}
