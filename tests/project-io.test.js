import test from 'node:test';
import assert from 'node:assert/strict';

import { applyGraphicsAction } from '../graphics-actions.js';
import {
  PROJECT_EXPORT_FILE_EXTENSION,
  PROJECT_EXPORT_FORMAT_VERSION,
  exportProjectFromSession,
  importProjectToSessionSeed,
  parseProjectJson,
  serializeProject
} from '../project-io.js';
import { PROJECT_SCHEMA_VERSION } from '../project-schema.js';
import {
  createDefaultSession,
  createImageAsset
} from '../session-model.js';

function createExportSession() {
  const session = createDefaultSession('export-session');
  const asset = createImageAsset({
    id: 'asset-logo',
    fileName: 'logo.png',
    mimeType: 'image/png',
    dataUrl: 'data:image/png;base64,abc123',
    width: 800,
    height: 450,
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
        x: 24,
        y: 32,
        width: 320,
        height: 90,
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
  session.clipboard = { layer: { id: 'copy-layer' } };
  session.hoverState = { row: 'item-two' };
  session.outputRenderState = { graphic: session.programGraphic };

  return session;
}

test('exportProjectFromSession returns schemaVersion and durable project data', () => {
  const project = exportProjectFromSession(createExportSession());

  assert.equal(PROJECT_EXPORT_FORMAT_VERSION, 1);
  assert.equal(PROJECT_EXPORT_FILE_EXTENSION, '.gfxproject.json');
  assert.equal(project.schemaVersion, PROJECT_SCHEMA_VERSION);
  assert.deepEqual(project.savedGraphics.map((graphic) => graphic.id), ['lower-third-demo', 'second-graphic']);
  assert.deepEqual(project.savedGraphics.map((graphic) => graphic.includeInShow), [false, true]);
  assert.equal(project.assets['asset-logo'].dataUrl, 'data:image/png;base64,abc123');
  assert.deepEqual(project.operatorSequences[0].items.map((item) => item.id), ['item-one', 'item-two']);
});

test('exportProjectFromSession excludes Preview Program Output and runtime fields', () => {
  const project = exportProjectFromSession(createExportSession());

  assert.equal('operatorPreviewGraphic' in project, false);
  assert.equal('programGraphic' in project, false);
  assert.equal('outputRenderState' in project, false);
  assert.equal('selectedLayerId' in project, false);
  assert.equal('activeTextEditLayerId' in project, false);
  assert.equal('clipboard' in project, false);
  assert.equal('hoverState' in project, false);
});

test('serializeProject returns pretty JSON with repaired durable fields', () => {
  const json = serializeProject({
    schemaVersion: 'bad',
    id: 'serialize-project',
    metadata: { safe: true },
    savedGraphics: [{ id: 'graphic-a', name: 'Graphic A' }],
    assets: {
      logo: {
        id: 'asset-logo',
        fileName: 'logo.png',
        dataUrl: 'data:image/png;base64,abc'
      }
    },
    operatorSequences: [{
      id: 'sequence-a',
      items: [{ id: 'item-a', graphicId: 'graphic-a', displayNameSnapshot: 'Graphic A' }]
    }],
    operatorPreviewGraphic: { id: 'preview' }
  });
  const parsed = JSON.parse(json);

  assert.equal(json.endsWith('\n'), true);
  assert.match(json, /\n  "schemaVersion": 1,/);
  assert.equal(parsed.schemaVersion, 1);
  assert.equal(parsed.metadata.safe, true);
  assert.equal(parsed.savedGraphics[0].id, 'graphic-a');
  assert.equal(parsed.assets['asset-logo'].storageKind, 'dataUrl');
  assert.equal(parsed.operatorSequences[0].items[0].graphicId, 'graphic-a');
  assert.equal('operatorPreviewGraphic' in parsed, false);
});

test('serializeProject supports compact output', () => {
  const json = serializeProject({ id: 'compact-project' }, {
    pretty: false,
    trailingNewline: false
  });

  assert.equal(json.includes('\n'), false);
  assert.equal(JSON.parse(json).id, 'compact-project');
});

test('parseProjectJson accepts valid exported JSON and repairs incomplete project object JSON', () => {
  const exportedJson = serializeProject(exportProjectFromSession(createExportSession()));
  const exportedResult = parseProjectJson(exportedJson);
  const incompleteResult = parseProjectJson('{"id":"incomplete-project","savedGraphics":[{"id":"g"}]}');

  assert.equal(exportedResult.ok, true);
  assert.equal(exportedResult.project.schemaVersion, 1);
  assert.equal(exportedResult.project.savedGraphics.length, 2);
  assert.equal(incompleteResult.ok, true);
  assert.equal(incompleteResult.project.id, 'incomplete-project');
  assert.equal(incompleteResult.project.savedGraphics[0].id, 'g');
  assert.equal(incompleteResult.project.defaultCanvas.width, 1920);
});

test('parseProjectJson rejects malformed and non-object JSON', () => {
  const malformed = parseProjectJson('{bad json');
  const arrayJson = parseProjectJson('[]');
  const nullJson = parseProjectJson('null');
  const nonString = parseProjectJson({ id: 'not-json' });

  assert.equal(malformed.ok, false);
  assert.equal(malformed.project, null);
  assert.equal(malformed.error, 'Invalid project JSON.');
  assert.equal(arrayJson.ok, false);
  assert.equal(arrayJson.error, 'Project JSON must contain an object.');
  assert.equal(nullJson.ok, false);
  assert.equal(nonString.ok, false);
});

test('importProjectToSessionSeed returns safe seed for valid JSON', () => {
  const json = serializeProject(exportProjectFromSession(createExportSession()));
  const result = importProjectToSessionSeed(json);

  assert.equal(result.ok, true);
  assert.equal(result.project.schemaVersion, 1);
  assert.deepEqual(result.sessionSeed.graphics.map((graphic) => graphic.id), ['lower-third-demo', 'second-graphic']);
  assert.deepEqual(result.sessionSeed.graphics.map((graphic) => graphic.includeInShow), [false, true]);
  assert.deepEqual(result.sessionSeed.operatorRundownItems.map((item) => item.id), ['item-one', 'item-two']);
  assert.equal(result.sessionSeed.assets[0].id, 'asset-logo');
  assert.equal(result.sessionSeed.graphics[1].layers.find((layer) => layer.type === 'image').assetId, 'asset-logo');
});

test('importProjectToSessionSeed keeps Preview Program Output and runtime fields out of session seed', () => {
  const result = importProjectToSessionSeed({
    id: 'import-object',
    savedGraphics: [{ id: 'graphic-a' }],
    operatorPreviewGraphic: { id: 'preview' },
    programGraphic: { id: 'program' },
    outputRenderState: { graphic: {} },
    selectedLayerId: 'layer-a',
    activeTextEditLayerId: 'layer-a',
    clipboard: { layer: {} },
    hoverState: { row: 'x' }
  });

  assert.equal(result.ok, true);
  assert.equal(result.sessionSeed.operatorPreviewGraphic, null);
  assert.equal(result.sessionSeed.programGraphic, null);
  assert.equal('outputRenderState' in result.sessionSeed, false);
  assert.equal('selectedLayerId' in result.sessionSeed, false);
  assert.equal('activeTextEditLayerId' in result.sessionSeed, false);
  assert.equal('clipboard' in result.sessionSeed, false);
  assert.equal('hoverState' in result.sessionSeed, false);
});

test('importProjectToSessionSeed returns ok false for malformed input', () => {
  const malformed = importProjectToSessionSeed('{bad json');
  const nonObject = importProjectToSessionSeed('[]');

  assert.equal(malformed.ok, false);
  assert.equal(malformed.project, null);
  assert.equal(malformed.sessionSeed, null);
  assert.equal(malformed.error, 'Invalid project JSON.');
  assert.equal(nonObject.ok, false);
  assert.equal(nonObject.error, 'Project JSON must contain an object.');
});

test('unknown safe metadata survives export parse import round trip', () => {
  const json = serializeProject({
    id: 'metadata-project',
    metadata: { source: 'test', vendor: { name: 'future' } },
    savedGraphics: [{
      id: 'graphic-a',
      metadata: { folder: 'lower-thirds' },
      layers: [{ id: 'text-a', type: 'text', metadata: { role: 'name' } }]
    }],
    assets: {
      logo: {
        id: 'asset-logo',
        dataUrl: 'data:image/png;base64,abc',
        metadata: { license: 'internal' }
      }
    },
    operatorSequences: [{
      id: 'sequence-a',
      metadata: { run: 'show' },
      items: [{
        id: 'item-a',
        graphicId: 'graphic-a',
        metadata: { page: 1 }
      }]
    }]
  });
  const parsed = parseProjectJson(json);
  const imported = importProjectToSessionSeed(json);

  assert.equal(parsed.ok, true);
  assert.equal(parsed.project.metadata.vendor.name, 'future');
  assert.equal(parsed.project.savedGraphics[0].metadata.folder, 'lower-thirds');
  assert.equal(parsed.project.savedGraphics[0].layers[0].metadata.role, 'name');
  assert.equal(parsed.project.assets['asset-logo'].metadata.license, 'internal');
  assert.equal(parsed.project.operatorSequences[0].metadata.run, 'show');
  assert.equal(parsed.project.operatorSequences[0].items[0].metadata.page, 1);
  assert.equal(imported.ok, true);
  assert.equal(imported.project.metadata.source, 'test');
});

test('serialized export import preserves saved graphic order sequence order and asset references', () => {
  const session = createExportSession();
  const json = serializeProject(exportProjectFromSession(session));
  const result = importProjectToSessionSeed(json);

  assert.equal(result.ok, true);
  assert.deepEqual(result.project.savedGraphics.map((graphic) => graphic.id), ['lower-third-demo', 'second-graphic']);
  assert.deepEqual(result.project.operatorSequences[0].items.map((item) => item.id), ['item-one', 'item-two']);
  assert.deepEqual(result.project.assetOrder, ['asset-logo']);
  assert.equal(result.sessionSeed.graphics[1].layers.find((layer) => layer.type === 'image').assetId, 'asset-logo');
});
