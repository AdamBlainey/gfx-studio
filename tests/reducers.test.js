import test from 'node:test';
import assert from 'node:assert/strict';

import { applyGraphicsAction } from '../graphics-actions.js';
import { getRouteFromUrl, getValidViews, normalizeView } from '../router.js';
import { createDefaultSession, getGraphicById, repairSessionState } from '../session-model.js';

test('default session includes a demo graphic', () => {
  const session = createDefaultSession('demo');

  assert.equal(session.id, 'demo');
  assert.equal(session.graphics.length, 1);
  assert.equal(session.graphics[0].id, 'lower-third-demo');
  assert.equal(session.activeDesignGraphicId, 'lower-third-demo');
  assert.equal(session.operatorPreviewGraphicId, 'lower-third-demo');
  assert.equal(session.programGraphic, null);
});

test('take action creates a Program snapshot from Preview', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.equal(session.programGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(session.programGraphic.graphic.id, 'lower-third-demo');
  assert.equal(session.programGraphic.playback.state, 'static');
});

test('clear action clears Program', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, { type: 'takePreview' });
  assert.equal(applyGraphicsAction(session, { type: 'clearProgram' }), true);
  assert.equal(session.programGraphic, null);
});

test('clearPreview clears Preview without changing Program', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, { type: 'takePreview' });
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(applyGraphicsAction(session, { type: 'clearPreview' }), true);
  assert.equal(session.activeDesignGraphicId, 'lower-third-demo');
  assert.equal(session.operatorPreviewGraphicId, null);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('clearProgram clears Program without changing Preview', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, { type: 'takePreview' });
  assert.equal(applyGraphicsAction(session, { type: 'clearProgram' }), true);
  assert.equal(session.programGraphic, null);
  assert.equal(session.operatorPreviewGraphicId, 'lower-third-demo');
});

test('takePreview with clear Preview leaves Program unchanged', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, { type: 'takePreview' });
  const programBefore = structuredClone(session.programGraphic);
  applyGraphicsAction(session, { type: 'clearPreview' });

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('valid views include the new three surfaces', () => {
  assert.deepEqual(getValidViews(), ['designer', 'operator', 'output']);
});

test('legacy view names map to new surfaces', () => {
  assert.equal(normalizeView('editor'), 'designer');
  assert.equal(normalizeView('scorekeeper'), 'operator');
  assert.equal(normalizeView('display'), 'output');
});

test('route parser detects reset requests', () => {
  const route = getRouteFromUrl('http://localhost:8000/?view=operator&session=Smoke_001&reset=1');

  assert.equal(route.view, 'operator');
  assert.equal(route.sessionId, 'smoke_001');
  assert.equal(route.reset, true);
});

test('updateLayerProperties changes text', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { text: 'GFX Studio LIVE' }
  }), true);

  assert.equal(getGraphicById(session, 'lower-third-demo').layers[0].text, 'GFX Studio LIVE');
});

test('updateLayerProperties changes font size and color', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { fontSize: 72, color: '#ff3366' }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers[0];
  assert.equal(layer.fontSize, 72);
  assert.equal(layer.color, '#ff3366');
});

test('updateLayerProperties changes x and y', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { x: 240, y: 760 }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers[0];
  assert.equal(layer.x, 240);
  assert.equal(layer.y, 760);
});

test('updateLayerProperties does not mutate unrelated layers or protected fields', () => {
  const session = createDefaultSession('demo');
  const otherLayerBefore = structuredClone(getGraphicById(session, 'lower-third-demo').layers[1]);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: {
      id: 'changed-id',
      type: 'shape',
      text: 'Updated'
    }
  }), true);

  const graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(graphic.layers[0].id, 'text-1');
  assert.equal(graphic.layers[0].type, 'text');
  assert.deepEqual(graphic.layers[1], otherLayerBefore);
});

test('updateLayerProperties rejects invalid graphic or layer ids cleanly', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'missing',
    layerId: 'text-1',
    properties: { text: 'Nope' }
  }), false);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'missing',
    properties: { text: 'Nope' }
  }), false);
});

test('addTextLayer adds a text layer with default properties', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'text-new' }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers.at(-1);
  assert.equal(layer.id, 'text-new');
  assert.equal(layer.type, 'text');
  assert.equal(layer.text, 'New Text');
  assert.equal(layer.x, 240);
  assert.equal(layer.y, 240);
  assert.equal(layer.width, 700);
  assert.equal(layer.height, 90);
  assert.equal(layer.fontSize, 56);
  assert.equal(layer.fontFamily, 'Inter, system-ui, sans-serif');
  assert.equal(layer.color, '#ffffff');
});

test('addTextLayer does not mutate unrelated graphics', () => {
  const session = createDefaultSession('demo');
  const secondGraphic = {
    ...structuredClone(session.graphics[0]),
    id: 'second-graphic',
    name: 'Second Graphic'
  };
  session.graphics.push(secondGraphic);
  const secondBefore = structuredClone(secondGraphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'text-new' }
  }), true);

  assert.equal(getGraphicById(session, 'lower-third-demo').layers.length, 3);
  assert.deepEqual(getGraphicById(session, 'second-graphic'), secondBefore);
});

test('addTextLayer rejects invalid graphic ids cleanly', () => {
  const session = createDefaultSession('demo');
  const before = structuredClone(session);

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'missing',
    layer: { id: 'text-new' }
  }), false);
  assert.deepEqual(session, before);
});

test('take after editing keeps the edited graphic available as Program', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { text: 'GFX Studio LIVE' }
  });
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  assert.equal(session.programGraphic.graphic.layers[0].text, 'GFX Studio LIVE');
});

test('take includes newly added text layers in Program snapshot', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'text-new', text: 'New Layer Test' }
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  assert.equal(session.programGraphic.graphic.layers.at(-1).id, 'text-new');
  assert.equal(session.programGraphic.graphic.layers.at(-1).text, 'New Layer Test');
});

test('Program snapshot is isolated from later Preview edits', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { text: 'Edited After Take' }
  }), true);

  assert.equal(getGraphicById(session, 'lower-third-demo').layers[0].text, 'Edited After Take');
  assert.equal(session.programGraphic.graphic.layers[0].text, 'GFX Studio');
});

test('Program snapshot is isolated from text layers added after Take', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'text-after-take', text: 'After Take' }
  }), true);

  assert.equal(getGraphicById(session, 'lower-third-demo').layers.length, 3);
  assert.equal(session.programGraphic.graphic.layers.length, 2);
});

test('default session recreation clears Program and restores default graphics', () => {
  const dirtySession = createDefaultSession('smoke-reset');

  applyGraphicsAction(dirtySession, { type: 'takePreview' });
  applyGraphicsAction(dirtySession, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { text: 'Dirty State', x: 900, y: 100 }
  });

  const resetSession = createDefaultSession('smoke-reset');

  assert.equal(resetSession.id, 'smoke-reset');
  assert.equal(resetSession.activeDesignGraphicId, 'lower-third-demo');
  assert.equal(resetSession.operatorPreviewGraphicId, 'lower-third-demo');
  assert.equal(resetSession.programGraphic, null);
  assert.equal(resetSession.graphics.length, 1);
  assert.equal(resetSession.graphics[0].layers[0].text, 'GFX Studio');
  assert.equal(resetSession.graphics[0].layers[0].x, 120);
  assert.equal(resetSession.graphics[0].layers[0].y, 820);
});

test('repairSessionState allows explicit clear Operator Preview', () => {
  const raw = createDefaultSession('clear-preview');
  raw.operatorPreviewGraphicId = null;

  const repaired = repairSessionState(raw, 'clear-preview');

  assert.equal(repaired.activeDesignGraphicId, 'lower-third-demo');
  assert.equal(repaired.operatorPreviewGraphicId, null);
  assert.equal(repaired.graphics.length, 1);
});

test('legacy previewGraphicId migrates to Design and Operator Preview', () => {
  const legacy = createDefaultSession('legacy-preview');
  legacy.previewGraphicId = 'lower-third-demo';
  delete legacy.activeDesignGraphicId;
  delete legacy.operatorPreviewGraphicId;

  const repaired = repairSessionState(legacy, 'legacy-preview');

  assert.equal(repaired.activeDesignGraphicId, 'lower-third-demo');
  assert.equal(repaired.operatorPreviewGraphicId, 'lower-third-demo');
  assert.equal('previewGraphicId' in repaired, false);
});

test('legacy programGraphicId migrates to a Program snapshot', () => {
  const legacy = createDefaultSession('legacy');
  legacy.programGraphicId = 'lower-third-demo';

  const repaired = repairSessionState(legacy, 'legacy');

  assert.equal(repaired.programGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(repaired.programGraphic.graphic.layers[0].text, 'GFX Studio');
  assert.equal('programGraphicId' in repaired, false);
});

test('invalid legacy programGraphicId becomes an empty Program', () => {
  const legacy = createDefaultSession('legacy');
  legacy.programGraphicId = 'missing';

  const repaired = repairSessionState(legacy, 'legacy');

  assert.equal(repaired.programGraphic, null);
  assert.equal('programGraphicId' in repaired, false);
});
