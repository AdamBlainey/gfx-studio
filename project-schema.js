import {
  getDefaultBrandSettings,
  repairBrandSettings as repairSessionBrandSettings
} from './session-model.js';

export const PROJECT_SCHEMA_VERSION = 1;

const DEFAULT_CANVAS = {
  width: 1920,
  height: 1080,
  background: 'transparent'
};

const SUPPORTED_LAYER_TYPES = new Set(['text', 'rectangle', 'image', 'star']);
const SUPPORTED_STAR_POINTS = new Set([3, 4, 5, 6]);

// Pass 10B defines this durable Project boundary. Pass 10C adds repair helpers only;
// storage, persistence, and app-state migration are intentionally deferred.

export function createProjectId(prefix = 'project') {
  return `${sanitizeId(prefix || 'project')}-${Date.now()}`;
}

export function normalizeProjectId(value, fallback = createProjectId()) {
  return sanitizeId(value || fallback);
}

export function createDefaultProject(overrides = {}) {
  const now = normalizeTimestamp(overrides.createdAt || overrides.updatedAt);
  const defaultCanvas = repairCanvas(overrides.defaultCanvas || overrides.dimensions);
  const assets = repairAssetMap(overrides.assets);

  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    id: normalizeProjectId(overrides.id, createProjectId()),
    name: normalizeString(overrides.name, 'Untitled Project'),
    createdAt: now,
    updatedAt: normalizeTimestamp(overrides.updatedAt, now),
    defaultCanvas,
    brandSettings: repairBrandSettings(overrides.brandSettings),
    savedGraphics: Array.isArray(overrides.savedGraphics)
      ? overrides.savedGraphics.map((graphic, index) => repairSavedGraphic(graphic, defaultCanvas, index))
      : [],
    assetOrder: repairAssetOrder(overrides.assetOrder, assets),
    assets,
    elements: Array.isArray(overrides.elements) ? overrides.elements.filter(isObject).map(cloneJson) : [],
    widgets: Array.isArray(overrides.widgets) ? overrides.widgets.filter(isObject).map(cloneJson) : [],
    operatorSequences: Array.isArray(overrides.operatorSequences)
      ? overrides.operatorSequences.map((sequence, index) => repairOperatorSequence(sequence, index))
      : [],
    projectSettings: isObject(overrides.projectSettings) ? { ...overrides.projectSettings } : {},
    metadata: isObject(overrides.metadata) ? { ...overrides.metadata } : {}
  };
}

export function repairProject(input) {
  const raw = isObject(input) ? input : {};
  const defaultProject = createDefaultProject({
    id: raw.id,
    name: raw.name,
    defaultCanvas: raw.defaultCanvas || raw.dimensions,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    brandSettings: raw.brandSettings,
    projectSettings: raw.projectSettings,
    metadata: raw.metadata
  });
  const defaultCanvas = repairCanvas(raw.defaultCanvas || raw.dimensions || defaultProject.defaultCanvas);
  const assets = repairAssetMap(raw.assets);
  const assetOrder = repairAssetOrder(raw.assetOrder, assets);

  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    id: normalizeProjectId(raw.id, defaultProject.id),
    name: normalizeString(raw.name, defaultProject.name),
    createdAt: normalizeTimestamp(raw.createdAt, defaultProject.createdAt),
    updatedAt: normalizeTimestamp(raw.updatedAt, defaultProject.updatedAt),
    defaultCanvas,
    brandSettings: repairBrandSettings(raw.brandSettings),
    savedGraphics: Array.isArray(raw.savedGraphics)
      ? raw.savedGraphics.map((graphic, index) => repairSavedGraphic(graphic, defaultCanvas, index))
      : [],
    assetOrder,
    assets,
    elements: Array.isArray(raw.elements) ? raw.elements.filter(isObject).map(cloneJson) : [],
    widgets: Array.isArray(raw.widgets) ? raw.widgets.filter(isObject).map(cloneJson) : [],
    operatorSequences: Array.isArray(raw.operatorSequences)
      ? raw.operatorSequences.map((sequence, index) => repairOperatorSequence(sequence, index))
      : [],
    projectSettings: isObject(raw.projectSettings) ? { ...raw.projectSettings } : {},
    metadata: isObject(raw.metadata) ? { ...raw.metadata } : {}
  };
}

export function repairSavedGraphic(input, fallbackCanvas = DEFAULT_CANVAS, index = 0) {
  const raw = isObject(input) ? input : {};
  const canvas = repairCanvas(fallbackCanvas);
  const createdAt = normalizeTimestamp(raw.createdAt);

  return {
    id: sanitizeId(raw.id || `graphic-${index + 1}`),
    name: normalizeString(raw.name, 'Untitled Graphic'),
    width: clampPositiveInt(raw.width, canvas.width),
    height: clampPositiveInt(raw.height, canvas.height),
    background: raw.background === 'transparent'
      ? 'transparent'
      : normalizeString(raw.background, canvas.background),
    includeInShow: raw.includeInShow === true,
    layers: Array.isArray(raw.layers)
      ? raw.layers.map((layer, layerIndex) => repairLayer(layer, layerIndex))
      : [],
    visualSummary: isObject(raw.visualSummary) ? { ...raw.visualSummary } : {},
    createdAt,
    updatedAt: normalizeTimestamp(raw.updatedAt, createdAt),
    thumbnail: raw.thumbnail ?? null,
    templateMetadata: raw.templateMetadata ?? null,
    ografMetadata: raw.ografMetadata ?? null,
    metadata: isObject(raw.metadata) ? { ...raw.metadata } : {}
  };
}

export function repairLayer(input, index = 0) {
  const raw = isObject(input) ? input : {};
  const type = SUPPORTED_LAYER_TYPES.has(raw.type) ? raw.type : 'text';

  if (type === 'image') return repairImageLayer(raw, index);
  if (type === 'rectangle') return repairRectangleLayer(raw, index);
  if (type === 'star') return repairStarLayer(raw, index);
  return repairTextLayer(raw, index);
}

export function repairAsset(input, index = 0) {
  const raw = isObject(input) ? input : {};
  const createdAt = normalizeTimestamp(raw.createdAt);
  const dataUrl = typeof raw.dataUrl === 'string' && raw.dataUrl ? raw.dataUrl : null;

  return {
    id: sanitizeId(raw.id || `asset-${index + 1}`),
    type: normalizeString(raw.type, 'image'),
    fileName: normalizeString(raw.fileName, 'image'),
    mimeType: normalizeString(raw.mimeType, dataUrlMimeType(dataUrl) || 'application/octet-stream'),
    size: clampNonNegativeInt(raw.size, 0),
    storageKind: normalizeString(raw.storageKind, dataUrl ? 'dataUrl' : 'external'),
    dataUrl,
    storageKey: raw.storageKey ?? null,
    url: raw.url ?? null,
    thumbnailUrl: raw.thumbnailUrl ?? null,
    createdAt,
    updatedAt: normalizeTimestamp(raw.updatedAt, createdAt),
    hash: raw.hash ?? null,
    version: clampPositiveInt(raw.version, 1),
    metadata: isObject(raw.metadata) ? { ...raw.metadata } : {}
  };
}

export function repairBrandSettings(input) {
  const repaired = repairSessionBrandSettings(isObject(input) ? input : getDefaultBrandSettings());
  return {
    ...repaired,
    metadata: isObject(input?.metadata) ? { ...input.metadata } : {}
  };
}

export function repairOperatorSequence(input, index = 0) {
  const raw = isObject(input) ? input : {};
  const createdAt = normalizeTimestamp(raw.createdAt);

  return {
    id: sanitizeId(raw.id || `sequence-${index + 1}`),
    name: normalizeString(raw.name, index === 0 ? 'Main Sequence' : `Sequence ${index + 1}`),
    items: Array.isArray(raw.items)
      ? raw.items.map((item, itemIndex) => repairSequenceItem(item, itemIndex))
      : [],
    createdAt,
    updatedAt: normalizeTimestamp(raw.updatedAt, createdAt),
    transitionDefaults: raw.transitionDefaults ?? null,
    animationDefaults: raw.animationDefaults ?? null,
    metadata: isObject(raw.metadata) ? { ...raw.metadata } : {}
  };
}

export function repairSequenceItem(input, index = 0) {
  const raw = isObject(input) ? input : {};

  return {
    id: sanitizeId(raw.id || `sequence-item-${index + 1}`),
    graphicId: sanitizeId(raw.graphicId || ''),
    displayNameSnapshot: normalizeString(raw.displayNameSnapshot || raw.label, 'Untitled Graphic'),
    notes: normalizeString(raw.notes, ''),
    templateFieldValues: isObject(raw.templateFieldValues) ? { ...raw.templateFieldValues } : {},
    transitionOverride: raw.transitionOverride ?? null,
    animationOverride: raw.animationOverride ?? null,
    widgetRuntimeOverrides: isObject(raw.widgetRuntimeOverrides) ? { ...raw.widgetRuntimeOverrides } : {},
    metadata: isObject(raw.metadata) ? { ...raw.metadata } : {}
  };
}

function repairTextLayer(raw, index) {
  return {
    id: sanitizeId(raw.id || `text-${index + 1}`),
    type: 'text',
    text: normalizeString(raw.text, ''),
    x: clampNumber(raw.x, 0),
    y: clampNumber(raw.y, 0),
    width: clampPositiveInt(raw.width, 100),
    height: clampPositiveInt(raw.height, 40),
    opacity: clampUnitNumber(raw.opacity, 1),
    rotation: clampNumber(raw.rotation, 0),
    fontFamily: normalizeString(raw.fontFamily, 'Inter, system-ui, sans-serif'),
    fontSize: clampPositiveInt(raw.fontSize, 32),
    fontWeight: normalizeFontWeight(raw.fontWeight, '700'),
    fontStyle: ['normal', 'italic'].includes(raw.fontStyle) ? raw.fontStyle : 'normal',
    textAlign: ['left', 'center', 'right'].includes(raw.textAlign) ? raw.textAlign : 'left',
    color: normalizeString(raw.color, '#ffffff'),
    strokeColor: normalizeHexColor(raw.strokeColor, '#000000'),
    strokeWidth: clampNonNegativeInt(raw.strokeWidth, 0),
    metadata: isObject(raw.metadata) ? { ...raw.metadata } : {}
  };
}

function repairImageLayer(raw, index) {
  return {
    id: sanitizeId(raw.id || `image-layer-${index + 1}`),
    type: 'image',
    assetId: sanitizeId(raw.assetId || ''),
    x: clampNumber(raw.x, 0),
    y: clampNumber(raw.y, 0),
    width: clampPositiveInt(raw.width, 100),
    height: clampPositiveInt(raw.height, 100),
    opacity: clampUnitNumber(raw.opacity, 1),
    rotation: clampNumber(raw.rotation, 0),
    objectFit: ['contain', 'cover', 'fill'].includes(raw.objectFit) ? raw.objectFit : 'contain',
    preserveAspectRatio: raw.preserveAspectRatio !== false,
    metadata: isObject(raw.metadata) ? { ...raw.metadata } : {}
  };
}

function repairRectangleLayer(raw, index) {
  return {
    id: sanitizeId(raw.id || `rect-${index + 1}`),
    type: 'rectangle',
    x: clampNumber(raw.x, 0),
    y: clampNumber(raw.y, 0),
    width: clampPositiveInt(raw.width, 100),
    height: clampPositiveInt(raw.height, 100),
    opacity: clampUnitNumber(raw.opacity, 1),
    rotation: clampNumber(raw.rotation, 0),
    fill: normalizeString(raw.fill, '#1d4ed8'),
    strokeColor: normalizeHexColor(raw.strokeColor, '#ffffff'),
    strokeWidth: clampNonNegativeInt(raw.strokeWidth, 0),
    borderRadius: clampNonNegativeInt(raw.borderRadius, 0),
    skewX: clampSkewDegrees(raw.skewX, 0),
    skewY: clampSkewDegrees(raw.skewY, 0),
    metadata: isObject(raw.metadata) ? { ...raw.metadata } : {}
  };
}

function repairStarLayer(raw, index) {
  return {
    id: sanitizeId(raw.id || `star-${index + 1}`),
    type: 'star',
    x: clampNumber(raw.x, 0),
    y: clampNumber(raw.y, 0),
    width: clampPositiveInt(raw.width, 120),
    height: clampPositiveInt(raw.height, 120),
    opacity: clampUnitNumber(raw.opacity, 1),
    rotation: clampNumber(raw.rotation, 0),
    fill: normalizeString(raw.fill, '#eab308'),
    strokeColor: normalizeHexColor(raw.strokeColor, '#ffffff'),
    strokeWidth: clampNonNegativeInt(raw.strokeWidth, 0),
    skewX: clampSkewDegrees(raw.skewX, 0),
    skewY: clampSkewDegrees(raw.skewY, 0),
    points: SUPPORTED_STAR_POINTS.has(Number(raw.points)) ? Number(raw.points) : 5,
    metadata: isObject(raw.metadata) ? { ...raw.metadata } : {}
  };
}

function repairCanvas(input) {
  const raw = isObject(input) ? input : {};
  return {
    width: clampPositiveInt(raw.width, DEFAULT_CANVAS.width),
    height: clampPositiveInt(raw.height, DEFAULT_CANVAS.height),
    background: raw.background === 'transparent'
      ? 'transparent'
      : normalizeString(raw.background, DEFAULT_CANVAS.background)
  };
}

function repairAssetMap(input) {
  const entries = Array.isArray(input)
    ? input
    : Object.values(isObject(input) ? input : {});
  const repaired = {};

  entries.forEach((asset, index) => {
    const safeAsset = repairAsset(asset, index);
    repaired[safeAsset.id] = safeAsset;
  });

  return repaired;
}

function repairAssetOrder(input, assets) {
  const ids = new Set(Object.keys(assets));
  const ordered = Array.isArray(input)
    ? input.map((id) => sanitizeId(id)).filter((id) => ids.has(id))
    : [];

  Object.keys(assets).forEach((id) => {
    if (!ordered.includes(id)) ordered.push(id);
  });

  return ordered;
}

function isObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function sanitizeId(raw) {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    || 'id';
}

function normalizeString(value, fallback) {
  if (value === undefined || value === null) return fallback;
  const text = String(value);
  return text.length ? text : fallback;
}

function normalizeTimestamp(value, fallback = null) {
  const raw = typeof value === 'number'
    ? new Date(value).toISOString()
    : String(value || '');
  const timestamp = Date.parse(raw);
  if (!Number.isNaN(timestamp)) return new Date(timestamp).toISOString();
  if (fallback) return fallback;
  return new Date().toISOString();
}

function clampNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function clampPositiveInt(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : fallback;
}

function clampNonNegativeInt(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.round(number) : fallback;
}

function clampUnitNumber(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(1, Math.max(0, number));
}

function clampSkewDegrees(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(30, Math.max(-30, number));
}

function normalizeHexColor(value, fallback) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function normalizeFontWeight(value, fallback) {
  const weight = String(value || '');
  return ['400', '500', '600', '700', '800', '900'].includes(weight) ? weight : fallback;
}

function dataUrlMimeType(dataUrl) {
  if (!dataUrl) return null;
  const match = /^data:([^;,]+)[;,]/.exec(dataUrl);
  return match?.[1] || null;
}
