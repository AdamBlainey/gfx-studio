export function createGameActions(store) {
  return {
    applyPreset(preset) {
      store.update((session) => {
        session.game.preset = preset;
        if (preset === 'basketball') {
          setClockShape(session, 600, 'Q', 4);
        } else if (preset === 'hockey') {
          setClockShape(session, 1200, 'P', 3);
        } else if (preset === 'football') {
          setClockShape(session, 900, 'Q', 4);
        } else if (preset === 'baseball') {
          setClockShape(session, 0, 'INN ', 9);
        }
      });
    },

    setTeamName(side, value) {
      store.update((session) => {
        session.game.teams[side].name = String(value || '').toUpperCase();
      });
    },

    setScore(side, value) {
      store.update((session) => {
        session.game.teams[side].score = Math.max(0, parseInt(value || 0, 10) || 0);
      });
    },

    adjustScore(side, delta) {
      store.update((session) => {
        session.game.teams[side].score = Math.max(0, session.game.teams[side].score + delta);
      });
    },

    setClockFromString(value) {
      store.update((session) => {
        const seconds = parseTimeString(value);
        session.game.clock.remainingSeconds = seconds;
        session.game.clock.startSeconds = seconds;
        session.game.clock.running = false;
        session.game.clock.startedAtMs = null;
      });
    },

    startClock() {
      store.update((session) => {
        if (session.game.clock.running) return;
        session.game.clock.startedAtMs = Date.now();
        session.game.clock.running = true;
      });
    },

    pauseClock() {
      store.update((session) => {
        if (!session.game.clock.running) return;
        session.game.clock.remainingSeconds = getDisplayClockSeconds(session);
        session.game.clock.running = false;
        session.game.clock.startedAtMs = null;
      });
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
      store.update((session) => {
        session.game.clock.remainingSeconds = session.game.clock.startSeconds;
        session.game.clock.running = false;
        session.game.clock.startedAtMs = null;
      });
    },

    nextPeriod() {
      store.update((session) => {
        session.game.period.current = Math.min(session.game.period.max, session.game.period.current + 1);
        session.game.clock.remainingSeconds = session.game.clock.startSeconds;
        session.game.clock.running = false;
        session.game.clock.startedAtMs = null;
      });
    },

    setPeriodLabel(value) {
      store.update((session) => {
        session.game.period.label = String(value || '');
      });
    },

    setCurrentPeriod(value) {
      store.update((session) => {
        session.game.period.current = Math.max(1, parseInt(value || 1, 10) || 1);
      });
    },

    setMaxPeriods(value) {
      store.update((session) => {
        session.game.period.max = Math.max(1, parseInt(value || 1, 10) || 1);
        session.game.period.current = Math.min(session.game.period.current, session.game.period.max);
      });
    }
  };
}

function setClockShape(session, startSeconds, label, maxPeriods) {
  session.game.clock.startSeconds = startSeconds;
  session.game.clock.remainingSeconds = startSeconds;
  session.game.clock.running = false;
  session.game.clock.startedAtMs = null;
  session.game.period.label = label;
  session.game.period.current = 1;
  session.game.period.max = maxPeriods;
}

export function getDisplayClockSeconds(session, now = Date.now()) {
  const clock = session.game.clock;
  if (!clock.running || !clock.startedAtMs) return clock.remainingSeconds;
  const elapsed = Math.floor((now - clock.startedAtMs) / 1000);
  return Math.max(0, clock.remainingSeconds - elapsed);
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
