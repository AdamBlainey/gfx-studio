import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PROJECT_SCHEMA_VERSION,
  createDefaultProject,
  repairAsset,
  repairBrandSettings,
  repairLayer,
  repairOperatorSequence,
  repairProject,
  repairSavedGraphic,
  repairSequenceItem
} from '../project-schema.js';

test('createDefaultProject returns schemaVersion 1 and required top-level keys', () => {
  const project = createDefaultProject({
    id: 'test-project',
    name: 'Test Project',
    createdAt: '2026-06-08T00:00:00.000Z'
  });

  assert.equal(PROJECT_SCHEMA_VERSION, 1);
  assert.equal(project.schemaVersion, 1);
  assert.equal(project.id, 'test-project');
  assert.equal(project.name, 'Test Project');
  assert.deepEqual(Object.keys(project).sort(), [
    'assetOrder',
    'assets',
    'brandSettings',
    'createdAt',
    'defaultCanvas',
    'elements',
    'id',
    'metadata',
    'name',
    'operatorSequences',
    'projectSettings',
    'savedGraphics',
    'schemaVersion',
    'updatedAt',
    'widgets'
  ]);
  assert.deepEqual(project.defaultCanvas, {
    width: 1920,
    height: 1080,
    background: 'transparent'
  });
});

test('repairProject handles null safely and repairs missing top-level fields', () => {
  const project = repairProject(null);

  assert.equal(project.schemaVersion, PROJECT_SCHEMA_VERSION);
  assert.equal(project.name, 'Untitled Project');
  assert.equal(project.defaultCanvas.width, 1920);
  assert.deepEqual(project.savedGraphics, []);
  assert.deepEqual(project.assets, {});
  assert.deepEqual(project.operatorSequences, []);
});

test('repairProject does not retain Preview Program or Output runtime fields', () => {
  const project = repairProject({
    id: 'runtime-test',
    operatorPreviewGraphic: { id: 'preview' },
    programGraphic: { id: 'program' },
    outputRenderState: { graphic: {} },
    selectedLayerId: 'layer-1',
    activeTextEditLayerId: 'text-1',
    clipboard: { layer: {} },
    hoverState: { row: 'x' },
    metadata: { source: 'safe' }
  });

  assert.equal(project.metadata.source, 'safe');
  assert.equal('operatorPreviewGraphic' in project, false);
  assert.equal('programGraphic' in project, false);
  assert.equal('outputRenderState' in project, false);
  assert.equal('selectedLayerId' in project, false);
  assert.equal('activeTextEditLayerId' in project, false);
  assert.equal('clipboard' in project, false);
  assert.equal('hoverState' in project, false);
});

test('repairProject repairs savedGraphics array and asset keyed object', () => {
  const project = repairProject({
    id: 'project-assets',
    savedGraphics: [{
      id: 'graphic-one',
      layers: [{ id: 'text-one', type: 'text', text: 'Hello' }]
    }],
    assets: {
      logo: {
        id: 'asset-logo',
        fileName: 'logo.png',
        mimeType: 'image/png',
        dataUrl: 'data:image/png;base64,abc',
        metadata: { license: 'test' }
      }
    },
    assetOrder: ['missing-asset', 'asset-logo']
  });

  assert.equal(project.savedGraphics.length, 1);
  assert.equal(project.savedGraphics[0].id, 'graphic-one');
  assert.equal(project.savedGraphics[0].layers[0].text, 'Hello');
  assert.deepEqual(project.assetOrder, ['asset-logo']);
  assert.equal(project.assets['asset-logo'].dataUrl, 'data:image/png;base64,abc');
  assert.equal(project.assets['asset-logo'].metadata.license, 'test');
});

test('repairSavedGraphic repairs includeInShow fields and preserves layer order', () => {
  const graphic = repairSavedGraphic({
    id: 'lower-third',
    includeInShow: 'yes',
    layers: [
      { id: 'second', type: 'rectangle' },
      { id: 'first', type: 'text' }
    ],
    metadata: { folder: 'show' }
  });

  assert.equal(graphic.includeInShow, false);
  assert.equal(graphic.thumbnail, null);
  assert.equal(graphic.templateMetadata, null);
  assert.equal(graphic.ografMetadata, null);
  assert.deepEqual(graphic.layers.map((layer) => layer.id), ['second', 'first']);
  assert.equal(graphic.metadata.folder, 'show');
});

test('repairLayer repairs text layer missing fields', () => {
  const layer = repairLayer({
    id: 'headline',
    type: 'text',
    text: 'Headline',
    opacity: 2,
    metadata: { role: 'title' }
  });

  assert.equal(layer.type, 'text');
  assert.equal(layer.text, 'Headline');
  assert.equal(layer.opacity, 1);
  assert.equal(layer.rotation, 0);
  assert.equal(layer.fontFamily, 'Inter, system-ui, sans-serif');
  assert.equal(layer.strokeWidth, 0);
  assert.equal(layer.metadata.role, 'title');
});

test('repairLayer repairs rectangle layer missing fields and clamps skew', () => {
  const layer = repairLayer({
    id: 'box',
    type: 'rectangle',
    skewX: 200,
    skewY: -200,
    opacity: -1
  });

  assert.equal(layer.type, 'rectangle');
  assert.equal(layer.opacity, 0);
  assert.equal(layer.fill, '#1d4ed8');
  assert.equal(layer.borderRadius, 0);
  assert.equal(layer.skewX, 30);
  assert.equal(layer.skewY, -30);
});

test('repairLayer repairs image layer missing fields', () => {
  const layer = repairLayer({
    id: 'logo-layer',
    type: 'image',
    assetId: 'asset-logo',
    objectFit: 'banana'
  });

  assert.equal(layer.type, 'image');
  assert.equal(layer.assetId, 'asset-logo');
  assert.equal(layer.objectFit, 'contain');
  assert.equal(layer.preserveAspectRatio, true);
  assert.equal(layer.opacity, 1);
});

test('repairLayer repairs star layer and constrains invalid points', () => {
  const layer = repairLayer({
    id: 'burst',
    type: 'star',
    points: 99,
    skewX: 12
  });

  assert.equal(layer.type, 'star');
  assert.equal(layer.points, 5);
  assert.equal(layer.skewX, 12);
  assert.equal(layer.fill, '#eab308');
});

test('repairAsset preserves dataUrl and adds future storage fields', () => {
  const asset = repairAsset({
    id: 'asset-logo',
    fileName: 'logo.png',
    dataUrl: 'data:image/png;base64,abc',
    size: 42,
    metadata: { source: 'upload' }
  });

  assert.equal(asset.id, 'asset-logo');
  assert.equal(asset.mimeType, 'image/png');
  assert.equal(asset.storageKind, 'dataUrl');
  assert.equal(asset.dataUrl, 'data:image/png;base64,abc');
  assert.equal(asset.storageKey, null);
  assert.equal(asset.url, null);
  assert.equal(asset.thumbnailUrl, null);
  assert.equal(asset.version, 1);
  assert.equal(asset.metadata.source, 'upload');
});

test('repairBrandSettings returns usable defaults and preserves metadata', () => {
  const brand = repairBrandSettings({
    typography: { fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 48 },
    elementDefaults: { star: { fill: '#ffcc00' } },
    metadata: { imported: true }
  });

  assert.equal(brand.typography.fontFamily, 'Arial, Helvetica, sans-serif');
  assert.equal(brand.typography.fontSize, 48);
  assert.equal(brand.elementDefaults.star.fill, '#ffcc00');
  assert.equal(brand.elementDefaults.text.color, '#ffffff');
  assert.equal(brand.metadata.imported, true);
});

test('repairOperatorSequence repairs items without persisted collapsed UI state', () => {
  const sequence = repairOperatorSequence({
    id: 'main',
    name: 'Run of Show',
    collapsed: true,
    items: [{ id: 'item-a', graphicId: 'graphic-a', label: 'Old Label' }],
    metadata: { day: 'one' }
  });

  assert.equal(sequence.id, 'main');
  assert.equal(sequence.name, 'Run of Show');
  assert.equal(sequence.items.length, 1);
  assert.equal(sequence.items[0].displayNameSnapshot, 'Old Label');
  assert.equal(sequence.transitionDefaults, null);
  assert.equal(sequence.animationDefaults, null);
  assert.equal(sequence.metadata.day, 'one');
  assert.equal('collapsed' in sequence, false);
});

test('repairSequenceItem repairs missing future fields and preserves metadata', () => {
  const item = repairSequenceItem({
    graphicId: 'graphic-a',
    metadata: { rundown: 3 }
  });

  assert.equal(item.graphicId, 'graphic-a');
  assert.equal(item.displayNameSnapshot, 'Untitled Graphic');
  assert.deepEqual(item.templateFieldValues, {});
  assert.equal(item.transitionOverride, null);
  assert.equal(item.animationOverride, null);
  assert.deepEqual(item.widgetRuntimeOverrides, {});
  assert.equal(item.metadata.rundown, 3);
});

test('malformed arrays and objects do not throw', () => {
  assert.doesNotThrow(() => repairProject({
    savedGraphics: 'nope',
    assets: 'bad',
    assetOrder: 'bad',
    elements: {},
    widgets: null,
    operatorSequences: 'bad'
  }));
  assert.doesNotThrow(() => repairSavedGraphic(null));
  assert.doesNotThrow(() => repairLayer(null));
  assert.doesNotThrow(() => repairAsset(null));
  assert.doesNotThrow(() => repairOperatorSequence(null));
  assert.doesNotThrow(() => repairSequenceItem(null));
});
