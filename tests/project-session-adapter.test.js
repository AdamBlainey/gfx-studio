import test from 'node:test';
import assert from 'node:assert/strict';

import { applyGraphicsAction } from '../graphics-actions.js';
import { PROJECT_SCHEMA_VERSION } from '../project-schema.js';
import {
  projectToSessionSeed,
  repairSessionProjectBoundary,
  sessionToProject
} from '../project-session-adapter.js';
import {
  createDefaultSession,
  createImageAsset
} from '../session-model.js';

function createSessionWithDurableState() {
  const session = createDefaultSession('adapter-session');
  const asset = createImageAsset({
    id: 'asset-logo',
    fileName: 'logo.png',
    mimeType: 'image/png',
    dataUrl: 'data:image/png;base64,abc123',
    width: 640,
    height: 360,
    createdAt: '2026-06-08T00:00:00.000Z'
  });

  applyGraphicsAction(session, {
    type: 'createGraphic',
    graphic: {
      id: 'second-graphic',
      name: 'Second Graphic',
      layers: [{
        id: 'second-text',
        type: 'text',
        text: 'Second',
        x: 10,
        y: 20,
        width: 300,
        height: 80,
        color: '#ffffff'
      }]
    }
  });
  applyGraphicsAction(session, {
    type: 'addImageAssetAndLayer',
    graphicId: 'second-graphic',
    asset,
    layer: {
      id: 'image-layer-logo',
      assetId: 'asset-logo',
      x: 100,
      y: 100,
      width: 400,
      height: 200
    }
  });
  applyGraphicsAction(session, {
    type: 'setGraphicIncludeInShow',
    graphicId: 'second-graphic',
    includeInShow: true
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'lower-third-demo',
    item: { id: 'item-one', label: 'First' }
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'item-two', label: 'Second' }
  });
  applyGraphicsAction(session, {
    type: 'loadRundownItemToPreview',
    rundownItemId: 'item-two'
  });
  applyGraphicsAction(session, { type: 'takePreview' });

  session.selectedLayerId = 'second-text';
  session.activeTextEditLayerId = 'second-text';
  session.clipboard = { layer: { id: 'copy' } };
  session.hoverState = { row: 'item-two' };
  session.outputRenderState = { graphic: session.programGraphic };

  return session;
}

test('sessionToProject returns Project schema version and durable saved graphics', () => {
  const session = createSessionWithDurableState();
  const project = sessionToProject(session);

  assert.equal(project.schemaVersion, PROJECT_SCHEMA_VERSION);
  assert.equal(project.id, 'adapter-session');
  assert.equal(project.name, 'GFX Studio Demo');
  assert.deepEqual(project.savedGraphics.map((graphic) => graphic.id), ['lower-third-demo', 'second-graphic']);
  assert.deepEqual(project.savedGraphics.map((graphic) => graphic.includeInShow), [false, true]);
  assert.equal(project.savedGraphics[1].layers.some((layer) => layer.type === 'image'), true);
});

test('sessionToProject includes assets brand settings and Operator Sequence data', () => {
  const session = createSessionWithDurableState();
  const project = sessionToProject(session);

  assert.deepEqual(project.assetOrder, ['asset-logo']);
  assert.equal(project.assets['asset-logo'].dataUrl, 'data:image/png;base64,abc123');
  assert.equal(project.brandSettings.elementDefaults.star.fill, session.brandSettings.elementDefaults.star.fill);
  assert.equal(project.operatorSequences.length, 1);
  assert.deepEqual(project.operatorSequences[0].items.map((item) => item.id), ['item-one', 'item-two']);
  assert.deepEqual(project.operatorSequences[0].items.map((item) => item.graphicId), ['lower-third-demo', 'second-graphic']);
});

test('sessionToProject excludes Preview Program Output and transient runtime state', () => {
  const session = createSessionWithDurableState();
  const project = sessionToProject(session);

  assert.equal('operatorPreviewGraphic' in project, false);
  assert.equal('programGraphic' in project, false);
  assert.equal('outputRenderState' in project, false);
  assert.equal('selectedLayerId' in project, false);
  assert.equal('activeTextEditLayerId' in project, false);
  assert.equal('clipboard' in project, false);
  assert.equal('hoverState' in project, false);
});

test('projectToSessionSeed repairs malformed project input without live state', () => {
  const seed = projectToSessionSeed({
    id: 'project-seed',
    name: 'Seed Project',
    savedGraphics: [{
      id: 'graphic-a',
      name: 'Graphic A',
      layers: [{ id: 'layer-a', type: 'text', text: 'A' }]
    }],
    operatorSequences: [{
      id: 'sequence-a',
      items: [{ id: 'item-a', graphicId: 'graphic-a', displayNameSnapshot: 'Graphic A' }]
    }],
    operatorPreviewGraphic: { id: 'preview' },
    programGraphic: { id: 'program' },
    outputRenderState: { graphic: {} }
  });

  assert.equal(seed.id, 'project-seed');
  assert.equal(seed.meta.projectName, 'Seed Project');
  assert.deepEqual(seed.graphics.map((graphic) => graphic.id), ['graphic-a']);
  assert.equal(seed.graphics[0].includeInShow, false);
  assert.deepEqual(seed.operatorRundownItems.map((item) => item.id), ['item-a']);
  assert.equal(seed.operatorPreviewGraphic, null);
  assert.equal(seed.programGraphic, null);
  assert.equal('outputRenderState' in seed, false);
});

test('projectToSessionSeed preserves saved graphic sequence order and asset references', () => {
  const session = createSessionWithDurableState();
  const project = sessionToProject(session);
  const seed = projectToSessionSeed(project);

  assert.deepEqual(seed.graphics.map((graphic) => graphic.id), ['lower-third-demo', 'second-graphic']);
  assert.deepEqual(seed.graphics.map((graphic) => graphic.includeInShow), [false, true]);
  assert.deepEqual(seed.operatorRundownItems.map((item) => item.id), ['item-one', 'item-two']);
  assert.equal(seed.assets[0].id, 'asset-logo');
  assert.equal(seed.graphics[1].layers.find((layer) => layer.type === 'image').assetId, 'asset-logo');
});

test('repairSessionProjectBoundary handles session and project-ish input', () => {
  const session = createSessionWithDurableState();
  const fromSession = repairSessionProjectBoundary(session);
  const fromProject = repairSessionProjectBoundary({
    schemaVersion: 1,
    id: 'project-ish',
    savedGraphics: [{ id: 'graphic-ish' }]
  });

  assert.equal(fromSession.project.id, 'adapter-session');
  assert.equal(fromSession.sessionSeed.operatorPreviewGraphic, null);
  assert.equal(fromSession.sessionSeed.programGraphic, null);
  assert.equal(fromProject.project.id, 'project-ish');
  assert.deepEqual(fromProject.sessionSeed.graphics.map((graphic) => graphic.id), ['graphic-ish']);
});

test('session and project boundary helpers tolerate malformed input', () => {
  assert.doesNotThrow(() => sessionToProject(null));
  assert.doesNotThrow(() => projectToSessionSeed(null));
  assert.doesNotThrow(() => repairSessionProjectBoundary(null));

  const project = sessionToProject({ graphics: 'bad', assets: 'bad', operatorRundownItems: 'bad' });
  const seed = projectToSessionSeed({ savedGraphics: 'bad', operatorSequences: 'bad' });

  assert.equal(project.schemaVersion, PROJECT_SCHEMA_VERSION);
  assert.deepEqual(seed.graphics, []);
  assert.deepEqual(seed.operatorRundownItems, []);
});
