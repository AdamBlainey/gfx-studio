import test from 'node:test';
import assert from 'node:assert/strict';

import { applyGameAction, getDisplayClockSeconds } from '../game-logic.js';
import { createDefaultSession } from '../session-model.js';
import { applySportAction, getBasketballShotClockSeconds } from '../sport-modules.js';

test('applyGameAction starts and pauses the canonical game clock', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGameAction(session, { type: 'startClock' }, 1000), true);
  assert.equal(session.game.clock.running, true);
  assert.equal(session.game.clock.startedAtMs, 1000);

  assert.equal(getDisplayClockSeconds(session, 6000), 715);

  assert.equal(applyGameAction(session, { type: 'pauseClock' }, 6000), true);
  assert.equal(session.game.clock.running, false);
  assert.equal(session.game.clock.startedAtMs, null);
  assert.equal(session.game.clock.remainingSeconds, 715);
});

test('applyGameAction updates scores and period fields', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGameAction(session, { type: 'setScore', side: 'away', value: '12' }), true);
  assert.equal(applyGameAction(session, { type: 'adjustScore', side: 'away', delta: 3 }), true);
  assert.equal(session.game.teams.away.score, 15);

  assert.equal(applyGameAction(session, { type: 'setPeriodLabel', value: 'OT' }), true);
  assert.equal(applyGameAction(session, { type: 'setCurrentPeriod', value: 2 }), true);
  assert.equal(applyGameAction(session, { type: 'setMaxPeriods', value: 3 }), true);
  assert.equal(session.game.period.label, 'OT');
  assert.equal(session.game.period.current, 2);
  assert.equal(session.game.period.max, 3);
});

test('applySportAction updates basketball fouls, possession, and bonus', () => {
  const session = createDefaultSession('demo');

  assert.equal(applySportAction(session, { type: 'setTeamFouls', side: 'away', value: '4' }), true);
  assert.equal(applySportAction(session, { type: 'adjustTeamFouls', side: 'away', delta: 1 }), true);
  assert.equal(session.game.sport.fouls.away, 5);

  assert.equal(applySportAction(session, { type: 'setPossession', side: 'home' }), true);
  assert.equal(session.game.sport.possession, 'home');

  assert.equal(applySportAction(session, { type: 'toggleBonus', side: 'home' }), true);
  assert.equal(session.game.sport.bonus.home, true);
});

test('applySportAction starts and pauses the basketball shot clock from shared state', () => {
  const session = createDefaultSession('demo');

  assert.equal(applySportAction(session, { type: 'startShotClock' }, 2000), true);
  assert.equal(session.game.sport.shotClock.running, true);
  assert.equal(session.game.sport.shotClock.startedAtMs, 2000);
  assert.equal(getBasketballShotClockSeconds(session, 7000), 19);

  assert.equal(applySportAction(session, { type: 'pauseShotClock' }, 7000), true);
  assert.equal(session.game.sport.shotClock.running, false);
  assert.equal(session.game.sport.shotClock.startedAtMs, null);
  assert.equal(session.game.sport.shotClock.remainingSeconds, 19);
});

test('restoreDefaultSession resets live data and layout to the active preset defaults', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGameAction(session, { type: 'setScore', side: 'away', value: '12' }), true);
  assert.equal(applyGameAction(session, { type: 'setClockFromString', value: '5:32' }), true);
  assert.equal(applySportAction(session, { type: 'setTeamFouls', side: 'home', value: '5' }), true);
  assert.equal(applySportAction(session, { type: 'setPossession', side: 'away' }), true);
  session.layout.widgets[0].x = 999;
  session.layout.widgets[0].style.color = '#00ff00';
  session.layout.widgets[0].style.backgroundEnabled = false;

  assert.equal(applyGameAction(session, { type: 'restoreDefaultSession' }), true);

  assert.equal(session.game.preset, 'basketball');
  assert.equal(session.game.teams.away.score, 0);
  assert.equal(session.game.clock.remainingSeconds, 720);
  assert.equal(session.game.clock.running, false);
  assert.equal(session.game.sport.fouls.home, 0);
  assert.equal(session.game.sport.possession, null);
  assert.equal(session.layout.widgets[0].x, 250);
  assert.equal(session.layout.widgets[0].style.color, '#ffffff');
  assert.equal(session.layout.widgets[0].style.backgroundEnabled, true);
});
