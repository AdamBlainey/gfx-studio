import { getDefaultFontKeyForPreset } from './font-library.js';
import { recordDebugEvent } from './debug-runtime.js';

const COMMON_WIDGETS = [
  createWidgetBlueprint({ id: 'awayTeam', name: 'Away Team', role: 'awayTeam', x: 250, y: 44, w: 240, h: 76, z: 1, style: { backgroundColor: 'rgba(22,22,22,0.92)', fontSize: 34, fontWeight: 700, paddingX: 16, paddingY: 10 } }),
  createWidgetBlueprint({ id: 'awayScore', name: 'Away Score', role: 'awayScore', x: 500, y: 44, w: 110, h: 76, z: 2, style: { backgroundColor: 'rgba(10,10,10,0.96)', fontSize: 48, fontWeight: 700, paddingX: 12, paddingY: 8 } }),
  createWidgetBlueprint({ id: 'period', name: 'Period', role: 'period', x: 620, y: 44, w: 110, h: 76, z: 3, style: { backgroundColor: 'rgba(22,22,22,0.92)', fontSize: 28, fontWeight: 600, paddingX: 10, paddingY: 8 } }),
  createWidgetBlueprint({ id: 'clock', name: 'Clock', role: 'clock', x: 740, y: 44, w: 220, h: 76, z: 4, style: { backgroundColor: 'rgba(22,22,22,0.92)', fontSize: 42, fontWeight: 700, paddingX: 14, paddingY: 8 } }),
  createWidgetBlueprint({ id: 'homeScore', name: 'Home Score', role: 'homeScore', x: 970, y: 44, w: 110, h: 76, z: 5, style: { backgroundColor: 'rgba(10,10,10,0.96)', fontSize: 48, fontWeight: 700, paddingX: 12, paddingY: 8 } }),
  createWidgetBlueprint({ id: 'homeTeam', name: 'Home Team', role: 'homeTeam', x: 1090, y: 44, w: 240, h: 76, z: 6, style: { backgroundColor: 'rgba(22,22,22,0.92)', fontSize: 34, fontWeight: 700, paddingX: 16, paddingY: 10 } })
];

const MODULES = {
  basketball: createModule({
    id: 'basketball',
    label: 'Basketball',
    clock: { startSeconds: 720, periodLabel: 'Q', maxPeriods: 4 },
    scorekeeperControls: [
      { key: 'shotClock', label: 'Shot Clock', status: 'active' },
      { key: 'fouls', label: 'Team Fouls', status: 'active' },
      { key: 'possession', label: 'Possession', status: 'active' },
      { key: 'bonus', label: 'Bonus', status: 'active' }
    ],
    displayWidgets: [
      { role: 'shotClock', label: 'Shot Clock', status: 'active' },
      { role: 'awayFouls', label: 'Away Fouls', status: 'active' },
      { role: 'homeFouls', label: 'Home Fouls', status: 'active' },
      { role: 'possession', label: 'Possession', status: 'active' },
      { role: 'awayBonus', label: 'Away Bonus', status: 'active' },
      { role: 'homeBonus', label: 'Home Bonus', status: 'active' }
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
    },
    createExtraWidgets(defaultFontKey) {
      return [
        createWidgetBlueprint({ id: 'shotClock', name: 'Shot Clock', role: 'shotClock', x: 790, y: 130, w: 120, h: 52, z: 7, style: { backgroundColor: 'rgba(12,12,12,0.9)', fontSize: 30, fontWeight: 700, paddingX: 10, paddingY: 6, fontKey: defaultFontKey } }),
        createWidgetBlueprint({ id: 'awayFouls', name: 'Away Fouls', role: 'awayFouls', x: 250, y: 130, w: 140, h: 44, z: 8, style: { backgroundColor: 'rgba(22,22,22,0.88)', fontSize: 22, fontWeight: 600, paddingX: 10, paddingY: 6, fontKey: defaultFontKey } }),
        createWidgetBlueprint({ id: 'homeFouls', name: 'Home Fouls', role: 'homeFouls', x: 1190, y: 130, w: 140, h: 44, z: 9, style: { backgroundColor: 'rgba(22,22,22,0.88)', fontSize: 22, fontWeight: 600, paddingX: 10, paddingY: 6, fontKey: defaultFontKey } }),
        createWidgetBlueprint({ id: 'possession', name: 'Possession', role: 'possession', x: 670, y: 130, w: 110, h: 44, z: 10, style: { backgroundColor: 'rgba(22,22,22,0.88)', fontSize: 20, fontWeight: 700, paddingX: 10, paddingY: 6, fontKey: defaultFontKey } }),
        createWidgetBlueprint({ id: 'awayBonus', name: 'Away Bonus', role: 'awayBonus', x: 400, y: 130, w: 100, h: 44, z: 11, style: { backgroundColor: 'rgba(22,22,22,0.88)', fontSize: 20, fontWeight: 700, paddingX: 10, paddingY: 6, fontKey: defaultFontKey } }),
        createWidgetBlueprint({ id: 'homeBonus', name: 'Home Bonus', role: 'homeBonus', x: 1080, y: 130, w: 100, h: 44, z: 12, style: { backgroundColor: 'rgba(22,22,22,0.88)', fontSize: 20, fontWeight: 700, paddingX: 10, paddingY: 6, fontKey: defaultFontKey } })
      ];
    },
    resolveWidgetText(role, session, helpers) {
      const common = resolveCommonWidgetText(role, session, helpers);
      if (common !== null) return common;
      if (role === 'shotClock') return helpers.formatTime(getBasketballShotClockSeconds(session, helpers.now));
      if (role === 'awayFouls') return `FOULS ${session.game.sport.fouls.away}`;
      if (role === 'homeFouls') return `FOULS ${session.game.sport.fouls.home}`;
      if (role === 'possession') return session.game.sport.possession ? `${session.game.sport.possession.toUpperCase()} POSS` : '';
      if (role === 'awayBonus') return session.game.sport.bonus.away ? 'BONUS' : '';
      if (role === 'homeBonus') return session.game.sport.bonus.home ? 'BONUS' : '';
      return role;
    },
    renderEditorControls(refs, session) {
      if (!refs.editorSportControls) return;
      refs.editorSportControls.innerHTML = renderBasketballControlCard(session, {
        containerClass: 'editor-sport-card',
        title: 'Basketball Module',
        prefix: 'ed',
        layoutClass: 'editor-sport-grid',
        foulGridClass: 'editor-basketball-foul-grid',
        teamControlClass: 'editor-basketball-team-control',
        toggleRowClass: 'editor-basketball-toggle-row',
        controlLabelClass: 'editor-basketball-control-label'
      });
    },
    renderScorekeeperControls(refs, session) {
      if (!refs.sportControls) return;
      refs.sportControls.innerHTML = renderBasketballControlCard(session, {
        containerClass: 'scorekeeper-card',
        title: 'Basketball Controls',
        prefix: 'sk',
        layoutClass: 'basketball-module-grid',
        foulGridClass: 'basketball-foul-grid',
        teamControlClass: 'basketball-team-control',
        toggleRowClass: 'basketball-toggle-row',
        controlLabelClass: 'basketball-control-label'
      });
    },
    bindEditorControls(refs, _session, actions) {
      bindBasketballControlEvents(refs.editorSportControls, 'ed', actions);
    },
    bindScorekeeperControls(refs, _session, actions) {
      bindBasketballControlEvents(refs.sportControls, 'sk', actions);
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

const ADVANCED_SPORT_ROLES = new Set(
  Object.values(MODULES)
    .flatMap((module) => module.displayWidgets.map((widget) => widget.role))
);

export function getSportModule(preset) {
  return MODULES[preset] || MODULES.custom;
}

export function createSportState(preset) {
  return structuredClone(getSportModule(preset).createSportState());
}

export function normalizeSportState(preset, rawState) {
  return deepMerge(createSportState(preset), rawState || {});
}

export function createDefaultWidgetsForPreset(preset) {
  const module = getSportModule(preset);
  const fontKey = getDefaultFontKeyForPreset(preset);
  return [
    ...COMMON_WIDGETS.map((widget) => applyFontKey(widget, fontKey)),
    ...module.createExtraWidgets(fontKey)
  ];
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
  session.layout.widgets = syncSportWidgets(session.layout.widgets, preset, defaultFontKey);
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
  return resolver(role, session, { ...helpers, now: helpers.now || Date.now() });
}

export function renderSportScorekeeperControls(refs, session) {
  getSportModule(session.game.preset).renderScorekeeperControls(refs, session);
}

export function renderSportEditorControls(refs, session) {
  getSportModule(session.game.preset).renderEditorControls(refs, session);
}

export function bindSportScorekeeperControls(refs, session, actions) {
  getSportModule(session.game.preset).bindScorekeeperControls(refs, session, actions);
}

export function bindSportEditorControls(refs, session, actions) {
  getSportModule(session.game.preset).bindEditorControls(refs, session, actions);
}

export function getBasketballShotClockSeconds(session, now = Date.now()) {
  const shotClock = session.game.sport?.shotClock;
  if (!shotClock) return 0;
  if (!shotClock.running || !shotClock.startedAtMs) return shotClock.remainingSeconds;
  const elapsed = Math.floor((now - shotClock.startedAtMs) / 1000);
  return Math.max(0, shotClock.remainingSeconds - elapsed);
}

export function applySportAction(session, action, now = Date.now()) {
  if (!action || typeof action !== 'object') return false;
  if (session.game.preset !== 'basketball') return false;

  const sport = session.game.sport;
  if (!sport) return false;

  switch (action.type) {
    case 'setShotClockFromString': {
      if (!sport.shotClock) return false;
      const seconds = parseClockString(action.value);
      sport.shotClock.remainingSeconds = seconds;
      sport.shotClock.startSeconds = seconds;
      sport.shotClock.running = false;
      sport.shotClock.startedAtMs = null;
      return true;
    }
    case 'startShotClock': {
      if (!sport.shotClock || sport.shotClock.running) return false;
      sport.shotClock.startedAtMs = now;
      sport.shotClock.running = true;
      return true;
    }
    case 'pauseShotClock': {
      if (!sport.shotClock || !sport.shotClock.running) return false;
      sport.shotClock.remainingSeconds = getBasketballShotClockSeconds(session, now);
      sport.shotClock.running = false;
      sport.shotClock.startedAtMs = null;
      return true;
    }
    case 'resetShotClock': {
      if (!sport.shotClock) return false;
      sport.shotClock.remainingSeconds = sport.shotClock.startSeconds;
      sport.shotClock.running = false;
      sport.shotClock.startedAtMs = null;
      return true;
    }
    case 'setTeamFouls': {
      if (!sport.fouls || !isTeamSide(action.side)) return false;
      sport.fouls[action.side] = clampNonNegativeInt(action.value);
      return true;
    }
    case 'adjustTeamFouls': {
      if (!sport.fouls || !isTeamSide(action.side)) return false;
      sport.fouls[action.side] = Math.max(0, clampNonNegativeInt(sport.fouls[action.side]) + clampSignedInt(action.delta));
      return true;
    }
    case 'setPossession': {
      if (!('possession' in sport)) return false;
      sport.possession = normalizePossession(action.side);
      return true;
    }
    case 'toggleBonus': {
      if (!sport.bonus || !isTeamSide(action.side)) return false;
      sport.bonus[action.side] = !sport.bonus[action.side];
      return true;
    }
    default:
      return false;
  }
}

function createModule(definition) {
  return {
    ...definition,
    commonWidgets: COMMON_WIDGETS.map((widget) => ({ role: widget.role, label: widget.name })),
    createExtraWidgets: definition.createExtraWidgets || (() => []),
    layoutTemplate: {
      name: `${definition.label} Core Layout`,
      widgetRoles: [...COMMON_WIDGETS.map((widget) => widget.role), ...definition.displayWidgets.map((widget) => widget.role)]
    },
    resolveWidgetText: definition.resolveWidgetText || ((role, session, helpers) => resolveCommonWidgetText(role, session, helpers) ?? role),
    renderEditorControls: definition.renderEditorControls || ((refs) => {
      if (refs.editorSportControls) refs.editorSportControls.innerHTML = '';
    }),
    renderScorekeeperControls: definition.renderScorekeeperControls || ((refs) => {
      if (refs.sportControls) refs.sportControls.innerHTML = '';
    }),
    bindEditorControls: definition.bindEditorControls || (() => {}),
    bindScorekeeperControls: definition.bindScorekeeperControls || (() => {})
  };
}

function createWidgetBlueprint({ id, name, role, x, y, w, h, z, style = {} }) {
  return {
    id,
    name,
    role,
    visible: true,
    x,
    y,
    w,
    h,
    z,
    style: {
      color: '#ffffff',
      fontKey: 'inter-tight',
      backgroundEnabled: true,
      backgroundColor: 'rgba(22,22,22,0.92)',
      borderRadius: 12,
      fontSize: 28,
      fontWeight: 600,
      textAlign: 'center',
      paddingX: 10,
      paddingY: 8,
      italic: false,
      ...style
    }
  };
}

function applyFontKey(widget, fontKey) {
  return {
    ...widget,
    style: {
      ...widget.style,
      fontKey
    }
  };
}

function syncSportWidgets(existingWidgets, preset, fontKey) {
  const desiredExtras = getSportModule(preset).createExtraWidgets(fontKey);
  const desiredExtraIds = new Set(desiredExtras.map((widget) => widget.id));
  const desiredExtraRoles = new Set(desiredExtras.map((widget) => widget.role));

  const baseWidgets = existingWidgets
    .filter((widget) => !ADVANCED_SPORT_ROLES.has(widget.role) || desiredExtraRoles.has(widget.role))
    .map((widget) => ({
      ...widget,
      style: {
        ...widget.style,
        fontKey
      }
    }));

  desiredExtras.forEach((widget) => {
    if (!baseWidgets.some((existing) => existing.id === widget.id)) {
      baseWidgets.push(widget);
    }
  });

  return baseWidgets.filter((widget) => !ADVANCED_SPORT_ROLES.has(widget.role) || desiredExtraIds.has(widget.id));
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

function clampNonNegativeInt(value) {
  return Math.max(0, parseInt(value || 0, 10) || 0);
}

function clampSignedInt(value) {
  return parseInt(value || 0, 10) || 0;
}

function parseClockString(value) {
  const parts = String(value || '').trim().split(':');
  const minutes = parseInt(parts[0], 10) || 0;
  const seconds = parseInt(parts[1], 10) || 0;
  return Math.max(0, (minutes * 60) + seconds);
}

function isTeamSide(side) {
  return side === 'away' || side === 'home';
}

function normalizePossession(side) {
  return isTeamSide(side) ? side : null;
}

function formatSeconds(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function renderBasketballControlCard(session, config) {
  const prefix = config.prefix;

  return `
    <section class="${config.containerClass}">
      <h3>${config.title}</h3>
      <div class="${config.layoutClass}">
        <div class="field">
          <label for="${prefix}ShotClock">Shot Clock</label>
          <input id="${prefix}ShotClock" type="text" value="${formatSeconds(getBasketballShotClockSeconds(session))}" />
        </div>
        <div class="tool-row basketball-shot-actions">
          <button class="tool-btn success" id="${prefix}ShotClockToggle">${session.game.sport.shotClock.running ? 'Pause' : 'Start'}</button>
          <button class="tool-btn" id="${prefix}ShotClockReset">Reset</button>
        </div>
      </div>

      <div class="${config.foulGridClass}">
        <div class="${config.teamControlClass}">
          <div class="field">
            <label for="${prefix}AwayFouls">Away Fouls</label>
            <input id="${prefix}AwayFouls" type="number" min="0" value="${session.game.sport.fouls.away}" />
          </div>
          <div class="scorekeeper-score-actions">
            <button class="tool-btn" id="${prefix}AwayFoulsMinus">-</button>
            <button class="tool-btn" id="${prefix}AwayFoulsPlus">+</button>
          </div>
        </div>
        <div class="${config.teamControlClass}">
          <div class="field">
            <label for="${prefix}HomeFouls">Home Fouls</label>
            <input id="${prefix}HomeFouls" type="number" min="0" value="${session.game.sport.fouls.home}" />
          </div>
          <div class="scorekeeper-score-actions">
            <button class="tool-btn" id="${prefix}HomeFoulsMinus">-</button>
            <button class="tool-btn" id="${prefix}HomeFoulsPlus">+</button>
          </div>
        </div>
      </div>

      <div class="${config.toggleRowClass}">
        <div class="basketball-toggle-group">
          <div class="${config.controlLabelClass}">Possession</div>
          <div class="tool-row">
            <button class="tool-btn ${session.game.sport.possession === 'away' ? 'primary' : ''}" id="${prefix}PossessionAway">Away</button>
            <button class="tool-btn ${session.game.sport.possession === 'home' ? 'primary' : ''}" id="${prefix}PossessionHome">Home</button>
            <button class="tool-btn" id="${prefix}PossessionClear">Clear</button>
          </div>
        </div>
        <div class="basketball-toggle-group">
          <div class="${config.controlLabelClass}">Bonus</div>
          <div class="tool-row">
            <button class="tool-btn ${session.game.sport.bonus.away ? 'primary' : ''}" id="${prefix}BonusAway">Away</button>
            <button class="tool-btn ${session.game.sport.bonus.home ? 'primary' : ''}" id="${prefix}BonusHome">Home</button>
          </div>
        </div>
      </div>
      <div class="tiny-note">Shot clock is currently controlled independently while basketball timing logic is being stabilized.</div>
    </section>
  `;
}

function bindBasketballControlEvents(root, prefix, actions) {
  if (!root) return;
  const trace = (type, detail) => {
    console.log('[gfx-trace][sport-bindings]', type, detail);
    recordDebugEvent(type, { source: 'sport-bindings', ...detail });
  };

  root.querySelector(`#${prefix}ShotClock`)?.addEventListener('input', (event) => {
    trace('handler fired', { control: `${prefix}ShotClock`, value: event.target.value });
    actions.setShotClockFromString(event.target.value);
  });
  root.querySelector(`#${prefix}ShotClockToggle`)?.addEventListener('click', () => {
    trace('handler fired', { control: `${prefix}ShotClockToggle` });
    actions.toggleShotClock();
  });
  root.querySelector(`#${prefix}ShotClockReset`)?.addEventListener('click', () => {
    trace('handler fired', { control: `${prefix}ShotClockReset` });
    actions.resetShotClock();
  });
  root.querySelector(`#${prefix}AwayFouls`)?.addEventListener('input', (event) => {
    trace('handler fired', { control: `${prefix}AwayFouls`, value: event.target.value });
    actions.setTeamFouls('away', event.target.value);
  });
  root.querySelector(`#${prefix}HomeFouls`)?.addEventListener('input', (event) => {
    trace('handler fired', { control: `${prefix}HomeFouls`, value: event.target.value });
    actions.setTeamFouls('home', event.target.value);
  });
  root.querySelector(`#${prefix}AwayFoulsMinus`)?.addEventListener('click', () => {
    trace('handler fired', { control: `${prefix}AwayFoulsMinus` });
    actions.adjustTeamFouls('away', -1);
  });
  root.querySelector(`#${prefix}AwayFoulsPlus`)?.addEventListener('click', () => {
    trace('handler fired', { control: `${prefix}AwayFoulsPlus` });
    actions.adjustTeamFouls('away', 1);
  });
  root.querySelector(`#${prefix}HomeFoulsMinus`)?.addEventListener('click', () => {
    trace('handler fired', { control: `${prefix}HomeFoulsMinus` });
    actions.adjustTeamFouls('home', -1);
  });
  root.querySelector(`#${prefix}HomeFoulsPlus`)?.addEventListener('click', () => {
    trace('handler fired', { control: `${prefix}HomeFoulsPlus` });
    actions.adjustTeamFouls('home', 1);
  });
  root.querySelector(`#${prefix}PossessionAway`)?.addEventListener('click', () => {
    trace('handler fired', { control: `${prefix}PossessionAway` });
    actions.setPossession('away');
  });
  root.querySelector(`#${prefix}PossessionHome`)?.addEventListener('click', () => {
    trace('handler fired', { control: `${prefix}PossessionHome` });
    actions.setPossession('home');
  });
  root.querySelector(`#${prefix}PossessionClear`)?.addEventListener('click', () => {
    trace('handler fired', { control: `${prefix}PossessionClear` });
    actions.setPossession(null);
  });
  root.querySelector(`#${prefix}BonusAway`)?.addEventListener('click', () => {
    trace('handler fired', { control: `${prefix}BonusAway` });
    actions.toggleBonus('away');
  });
  root.querySelector(`#${prefix}BonusHome`)?.addEventListener('click', () => {
    trace('handler fired', { control: `${prefix}BonusHome` });
    actions.toggleBonus('home');
  });
}
