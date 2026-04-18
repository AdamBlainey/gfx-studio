import { recordDebugEvent, updateDebugState } from './debug-runtime.js';
import { createDefaultSessionForPreset } from './session-model.js';
import { applySportPreset } from './sport-modules.js';

export function createGameActions(store) {
  const trace = (channel, action) => {
    console.log('[gfx-trace][game-actions]', { channel, action });
    updateDebugState({
      lastDispatchedAction: {
        at: Date.now(),
        channel,
        action
      }
    });
    recordDebugEvent('action dispatched', { source: 'game-actions', channel, action });
  };

  return {
    applyPreset(preset) {
      const action = {
        type: 'applyPreset',
        preset
      };
      trace('game', action);
      store.dispatchGameAction(action);
    },

    setTeamName(side, value) {
      const action = {
        type: 'setTeamName',
        side,
        value
      };
      trace('game', action);
      store.dispatchGameAction(action);
    },

    setScore(side, value) {
      const action = {
        type: 'setScore',
        side,
        value
      };
      trace('game', action);
      store.dispatchGameAction(action);
    },

    adjustScore(side, delta) {
      const action = {
        type: 'adjustScore',
        side,
        delta
      };
      trace('game', action);
      store.dispatchGameAction(action);
    },

    setClockFromString(value) {
      const action = {
        type: 'setClockFromString',
        value
      };
      trace('game', action);
      store.dispatchGameAction(action);
    },

    startClock() {
      const action = {
        type: 'startClock'
      };
      trace('game', action);
      store.dispatchGameAction(action);
    },

    pauseClock() {
      const action = {
        type: 'pauseClock'
      };
      trace('game', action);
      store.dispatchGameAction(action);
    },

    toggleClock() {
      const session = store.getState();
      if (session.game.clock.running) {
        this.pauseClock();
      } else {
        this.startClock();
      }
    },

    resetClock() {
      const action = {
        type: 'resetClock'
      };
      trace('game', action);
      store.dispatchGameAction(action);
    },

    nextPeriod() {
      const action = {
        type: 'nextPeriod'
      };
      trace('game', action);
      store.dispatchGameAction(action);
    },

    setPeriodLabel(value) {
      const action = {
        type: 'setPeriodLabel',
        value
      };
      trace('game', action);
      store.dispatchGameAction(action);
    },

    setCurrentPeriod(value) {
      const action = {
        type: 'setCurrentPeriod',
        value
      };
      trace('game', action);
      store.dispatchGameAction(action);
    },

    setMaxPeriods(value) {
      const action = {
        type: 'setMaxPeriods',
        value
      };
      trace('game', action);
      store.dispatchGameAction(action);
    },

    restoreDefaultSession() {
      const action = {
        type: 'restoreDefaultSession'
      };
      trace('game', action);
      store.dispatchGameAction(action);
    },

    setShotClockFromString(value) {
      const action = {
        type: 'setShotClockFromString',
        value
      };
      trace('sport', action);
      store.dispatchSportAction(action);
    },

    startShotClock() {
      const action = {
        type: 'startShotClock'
      };
      trace('sport', action);
      store.dispatchSportAction(action);
    },

    pauseShotClock() {
      const action = {
        type: 'pauseShotClock'
      };
      trace('sport', action);
      store.dispatchSportAction(action);
    },

    toggleShotClock() {
      const session = store.getState();
      if (!session.game.sport?.shotClock) return;
      if (session.game.sport.shotClock.running) {
        this.pauseShotClock();
      } else {
        this.startShotClock();
      }
    },

    resetShotClock() {
      const action = {
        type: 'resetShotClock'
      };
      trace('sport', action);
      store.dispatchSportAction(action);
    },

    setTeamFouls(side, value) {
      const action = {
        type: 'setTeamFouls',
        side,
        value
      };
      trace('sport', action);
      store.dispatchSportAction(action);
    },

    adjustTeamFouls(side, delta) {
      const action = {
        type: 'adjustTeamFouls',
        side,
        delta
      };
      trace('sport', action);
      store.dispatchSportAction(action);
    },

    setPossession(side) {
      const action = {
        type: 'setPossession',
        side
      };
      trace('sport', action);
      store.dispatchSportAction(action);
    },

    toggleBonus(side) {
      const action = {
        type: 'toggleBonus',
        side
      };
      trace('sport', action);
      store.dispatchSportAction(action);
    }
  };
}

export function getDisplayClockSeconds(session, now = Date.now()) {
  const clock = session.game.clock;
  if (!clock.running || !clock.startedAtMs) return clock.remainingSeconds;
  const elapsed = Math.floor((now - clock.startedAtMs) / 1000);
  return Math.max(0, clock.remainingSeconds - elapsed);
}

export function applyGameAction(session, action, now = Date.now()) {
  if (!action || typeof action !== 'object') return false;

  switch (action.type) {
    case 'applyPreset': {
      applySportPreset(session, String(action.preset || 'custom'));
      return true;
    }
    case 'restoreDefaultSession': {
      const resetSession = createDefaultSessionForPreset(session.sessionId, session.game.preset);
      session.meta = resetSession.meta;
      session.game = resetSession.game;
      session.layout = resetSession.layout;
      session.ui = resetSession.ui;
      return true;
    }
    case 'setTeamName': {
      if (!isTeamSide(action.side)) return false;
      session.game.teams[action.side].name = String(action.value || '');
      return true;
    }
    case 'setScore': {
      if (!isTeamSide(action.side)) return false;
      session.game.teams[action.side].score = clampNonNegativeInt(action.value);
      return true;
    }
    case 'adjustScore': {
      if (!isTeamSide(action.side)) return false;
      session.game.teams[action.side].score = Math.max(0, clampNonNegativeInt(session.game.teams[action.side].score) + clampSignedInt(action.delta));
      return true;
    }
    case 'setClockFromString': {
      const seconds = parseTimeString(action.value);
      session.game.clock.remainingSeconds = seconds;
      session.game.clock.startSeconds = seconds;
      session.game.clock.running = false;
      session.game.clock.startedAtMs = null;
      return true;
    }
    case 'startClock': {
      if (session.game.clock.running) return false;
      session.game.clock.startedAtMs = now;
      session.game.clock.running = true;
      return true;
    }
    case 'pauseClock': {
      if (!session.game.clock.running) return false;
      session.game.clock.remainingSeconds = getDisplayClockSeconds(session, now);
      session.game.clock.running = false;
      session.game.clock.startedAtMs = null;
      return true;
    }
    case 'resetClock': {
      session.game.clock.remainingSeconds = session.game.clock.startSeconds;
      session.game.clock.running = false;
      session.game.clock.startedAtMs = null;
      return true;
    }
    case 'nextPeriod': {
      session.game.period.current = Math.min(session.game.period.max, session.game.period.current + 1);
      session.game.clock.remainingSeconds = session.game.clock.startSeconds;
      session.game.clock.running = false;
      session.game.clock.startedAtMs = null;
      return true;
    }
    case 'setPeriodLabel': {
      session.game.period.label = String(action.value || '');
      return true;
    }
    case 'setCurrentPeriod': {
      session.game.period.current = Math.max(1, clampNonNegativeInt(action.value) || 1);
      return true;
    }
    case 'setMaxPeriods': {
      session.game.period.max = Math.max(1, clampNonNegativeInt(action.value) || 1);
      session.game.period.current = Math.min(session.game.period.current, session.game.period.max);
      return true;
    }
    default:
      return false;
  }
}

export function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function parseTimeString(value) {
  const parts = String(value || '').trim().split(':');
  const minutes = parseInt(parts[0], 10) || 0;
  const seconds = parseInt(parts[1], 10) || 0;
  return Math.max(0, (minutes * 60) + seconds);
}

function clampNonNegativeInt(value) {
  return Math.max(0, parseInt(value || 0, 10) || 0);
}

function clampSignedInt(value) {
  return parseInt(value || 0, 10) || 0;
}

function isTeamSide(side) {
  return side === 'away' || side === 'home';
}
