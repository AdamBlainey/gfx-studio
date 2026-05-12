import test from 'node:test';
import assert from 'node:assert/strict';

import { applyGraphicsAction } from '../graphics-actions.js';
import { getValidViews, normalizeView } from '../router.js';
import { createDefaultSession } from '../session-model.js';

test('default session includes a demo graphic', () => {
  const session = createDefaultSession('demo');

  assert.equal(session.id, 'demo');
  assert.equal(session.graphics.length, 1);
  assert.equal(session.graphics[0].id, 'lower-third-demo');
  assert.equal(session.previewGraphicId, 'lower-third-demo');
  assert.equal(session.programGraphicId, null);
});

test('take action sets Program from Preview', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.equal(session.programGraphicId, 'lower-third-demo');
});

test('clear action clears Program', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, { type: 'takePreview' });
  assert.equal(applyGraphicsAction(session, { type: 'clearProgram' }), true);
  assert.equal(session.programGraphicId, null);
});

test('valid views include the new three surfaces', () => {
  assert.deepEqual(getValidViews(), ['designer', 'operator', 'output']);
});

test('legacy view names map to new surfaces', () => {
  assert.equal(normalizeView('editor'), 'designer');
  assert.equal(normalizeView('scorekeeper'), 'operator');
  assert.equal(normalizeView('display'), 'output');
});
