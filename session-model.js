export const SESSION_VERSION = 2;
export const DEFAULT_PROJECT_NAME = 'GFX Studio Demo';

export function createDefaultSession(sessionId = 'demo') {
  const demoGraphic = createDemoGraphic();

  return {
    version: SESSION_VERSION,
    id: sanitizeSessionId(sessionId),
    meta: {
      projectName: DEFAULT_PROJECT_NAME,
      createdAt: Date.now(),
      updatedAt: Date.now()
    },
    graphics: [demoGraphic],
    assets: [],
    brandSettings: getDefaultBrandSettings(),
    activeDesignGraphicId: 'lower-third-demo',
    operatorRundownItems: [],
    selectedOperatorRundownItemId: null,
    lastLoadedPreviewRundownItemId: null,
    lastTakenProgramRundownItemId: null,
    operatorPreviewGraphic: null,
    programGraphic: null
  };
}

export function repairSessionState(raw, sessionId = 'demo') {
  const defaults = createDefaultSession(sessionId);
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.graphics)) {
    return defaults;
  }

  const {
    previewGraphicId: legacyPreviewGraphicId,
    activeDesignGraphicId: rawActiveDesignGraphicId,
    operatorPreviewGraphicId: rawOperatorPreviewGraphicId,
    operatorPreviewGraphic: rawOperatorPreviewGraphic,
    programGraphicId: legacyProgramGraphicId,
    programGraphic: rawProgramGraphic,
    operatorRundownItems: rawOperatorRundownItems,
    selectedOperatorRundownItemId: rawSelectedOperatorRundownItemId,
    lastLoadedPreviewRundownItemId: rawLastLoadedPreviewRundownItemId,
    lastTakenProgramRundownItemId: rawLastTakenProgramRundownItemId,
    ...rawSession
  } = raw;
  const graphics = raw.graphics
    .map((graphic, index) => normalizeGraphic(graphic, defaults.graphics[index] || defaults.graphics[0]))
    .filter(Boolean);
  const assets = Array.isArray(raw.assets)
    ? raw.assets.map(normalizeAsset).filter(Boolean)
    : [];
  const safeGraphics = graphics.length ? graphics : defaults.graphics;
  const graphicIds = new Set(safeGraphics.map((graphic) => graphic.id));
  const fallbackGraphicId = safeGraphics[0]?.id || null;
  const activeDesignGraphicId = normalizeGraphicReference(
    rawActiveDesignGraphicId === undefined ? legacyPreviewGraphicId : rawActiveDesignGraphicId,
    graphicIds,
    fallbackGraphicId,
    { allowNull: false }
  );
  const legacyOperatorPreviewId = rawOperatorPreviewGraphicId === undefined
    ? legacyPreviewGraphicId
    : rawOperatorPreviewGraphicId;
  const operatorPreviewGraphic = rawOperatorPreviewGraphic === null
    ? null
    : normalizeOperatorPreviewGraphic(rawOperatorPreviewGraphic)
      || migrateLegacyOperatorPreviewGraphic(legacyOperatorPreviewId, safeGraphics, assets);
  const programGraphic = rawProgramGraphic === null
    ? null
    : normalizeProgramGraphic(rawProgramGraphic)
      || migrateLegacyProgramGraphic(legacyProgramGraphicId, safeGraphics, assets);
  const operatorRundownItems = normalizeRundownItems(rawOperatorRundownItems, safeGraphics, []);
  const rundownItemIds = new Set(operatorRundownItems.map((item) => item.id));
  const fallbackRundownItemId = operatorRundownItems[0]?.id || null;
  const selectedOperatorRundownItemId = normalizeRundownItemReference(
    rawSelectedOperatorRundownItemId,
    rundownItemIds,
    fallbackRundownItemId
  );
  const lastLoadedPreviewRundownItemId = normalizeRundownItemReference(
    rawLastLoadedPreviewRundownItemId,
    rundownItemIds,
    null
  );
  const lastTakenProgramRundownItemId = normalizeRundownItemReference(
    rawLastTakenProgramRundownItemId,
    rundownItemIds,
    null
  );

  return {
    ...defaults,
    ...rawSession,
    version: SESSION_VERSION,
    id: sanitizeSessionId(sessionId || raw.id || defaults.id),
    meta: {
      ...defaults.meta,
      ...(raw.meta || {}),
      projectName: normalizeProjectName(raw.meta?.projectName || rawSession.name || raw.name, defaults.meta.projectName)
    },
    graphics: safeGraphics,
    assets,
    brandSettings: repairBrandSettings(rawSession.brandSettings || raw.brandSettings),
    activeDesignGraphicId,
    operatorRundownItems,
    selectedOperatorRundownItemId,
    lastLoadedPreviewRundownItemId,
    lastTakenProgramRundownItemId,
    operatorPreviewGraphic,
    programGraphic
  };
}

export function normalizeProjectName(value, fallback = DEFAULT_PROJECT_NAME) {
  const name = String(value || '').trim().replace(/\s+/g, ' ');
  return name || fallback;
}

export function getDefaultBrandSettings() {
  return {
    typography: {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: 64,
      fontWeight: '800',
      fontStyle: 'normal'
    },
    elementDefaults: {
      text: {
        color: '#ffffff'
      },
      rectangle: {
        fill: '#0f766e'
      },
      accentStrip: {
        fill: '#14b8a6'
      },
      pill: {
        fill: '#2563eb'
      },
      badge: {
        fill: '#f59e0b'
      },
      star: {
        fill: '#eab308'
      }
    },
    colors: {
      white: '#ffffff',
      black: '#000000',
      custom1: '#14b8a6',
      custom2: '#f59e0b'
    }
  };
}

export function repairBrandSettings(raw = {}) {
  const defaults = getDefaultBrandSettings();
  const typography = raw?.typography || {};
  const colors = raw?.colors || {};
  const elementDefaults = raw?.elementDefaults || {};

  return {
    typography: {
      fontFamily: normalizeFontFamily(typography.fontFamily, defaults.typography.fontFamily),
      fontSize: clampPositiveInt(typography.fontSize, defaults.typography.fontSize),
      fontWeight: normalizeFontWeight(typography.fontWeight, defaults.typography.fontWeight),
      fontStyle: normalizeFontStyle(typography.fontStyle, defaults.typography.fontStyle)
    },
    elementDefaults: {
      text: {
        color: normalizeHexColor(
          elementDefaults.text?.color,
          normalizeHexColor(colors.white, defaults.elementDefaults.text.color)
        )
      },
      rectangle: {
        fill: normalizeHexColor(elementDefaults.rectangle?.fill, defaults.elementDefaults.rectangle.fill)
      },
      accentStrip: {
        fill: normalizeHexColor(
          elementDefaults.accentStrip?.fill,
          normalizeHexColor(colors.custom1, defaults.elementDefaults.accentStrip.fill)
        )
      },
      pill: {
        fill: normalizeHexColor(elementDefaults.pill?.fill, defaults.elementDefaults.pill.fill)
      },
      badge: {
        fill: normalizeHexColor(
          elementDefaults.badge?.fill,
          normalizeHexColor(colors.custom2, defaults.elementDefaults.badge.fill)
        )
      },
      star: {
        fill: normalizeHexColor(elementDefaults.star?.fill, defaults.elementDefaults.star.fill)
      }
    },
    colors: {
      white: defaults.colors.white,
      black: defaults.colors.black,
      custom1: normalizeHexColor(colors.custom1, defaults.colors.custom1),
      custom2: normalizeHexColor(colors.custom2, defaults.colors.custom2)
    }
  };
}

export function getBrandTextDefaults(brandSettings) {
  const brand = repairBrandSettings(brandSettings);
  return {
    fontFamily: brand.typography.fontFamily,
    fontSize: brand.typography.fontSize,
    fontWeight: brand.typography.fontWeight,
    fontStyle: brand.typography.fontStyle,
    color: brand.elementDefaults.text.color
  };
}

export function getBrandColor(brandSettings, colorKey) {
  const brand = repairBrandSettings(brandSettings);
  return getBrandElementColor(brand, colorKey) || brand.colors[colorKey] || null;
}

export function getBrandElementDefaults(brandSettings, elementType) {
  const brand = repairBrandSettings(brandSettings);
  const defaults = brand.elementDefaults[elementType];
  return defaults ? { ...defaults } : {};
}

export function getBrandElementColor(brandSettings, elementType) {
  const brand = repairBrandSettings(brandSettings);
  const defaults = brand.elementDefaults[elementType];
  return defaults?.color || defaults?.fill || null;
}

export function getGraphicById(session, graphicId) {
  return session?.graphics?.find((graphic) => graphic.id === graphicId) || null;
}

export function getRundownItemById(session, rundownItemId) {
  return session?.operatorRundownItems?.find((item) => item.id === rundownItemId) || null;
}

export function createRundownItem(graphic, overrides = {}, index = 0) {
  const sourceGraphicId = sanitizeId(overrides.sourceGraphicId || graphic?.id || '');
  const fallbackId = sourceGraphicId ? `rundown-item-${sourceGraphicId}` : `rundown-item-${Date.now()}`;

  return {
    id: sanitizeId(overrides.id || fallbackId),
    sourceGraphicId,
    label: String(overrides.label || graphic?.name || 'Untitled Rundown Item'),
    missingSource: overrides.missingSource === true || !graphic
  };
}

export function createDefaultGraphic(overrides = {}, index = 0) {
  const fallbackName = index > 0 ? `Untitled Graphic ${index + 1}` : 'Untitled Graphic';

  return {
    id: sanitizeId(overrides.id || `graphic-${Date.now()}`),
    name: String(overrides.name || fallbackName),
    width: clampPositiveInt(overrides.width, 1920),
    height: clampPositiveInt(overrides.height, 1080),
    background: overrides.background === 'transparent'
      ? 'transparent'
      : String(overrides.background || 'transparent'),
    includeInShow: overrides.includeInShow === true,
    layers: Array.isArray(overrides.layers)
      ? overrides.layers.map((layer) => normalizeLayer(layer, null)).filter(Boolean)
      : []
  };
}

export function createDefaultTextLayer(overrides = {}, index = 0) {
  const offset = Math.min(Math.max(0, index), 4) * 24;

  return {
    id: sanitizeId(overrides.id || `text-${Date.now()}`),
    type: 'text',
    text: String(overrides.text ?? 'Headline'),
    x: clampNumber(overrides.x, 240 + offset),
    y: clampNumber(overrides.y, 760 + offset),
    width: clampPositiveInt(overrides.width, 880),
    height: clampPositiveInt(overrides.height, 96),
    fontSize: clampPositiveInt(overrides.fontSize, 64),
    fontFamily: String(overrides.fontFamily || 'Inter, system-ui, sans-serif'),
    fontWeight: normalizeFontWeight(overrides.fontWeight, '800'),
    fontStyle: normalizeFontStyle(overrides.fontStyle, 'normal'),
    textAlign: normalizeTextAlign(overrides.textAlign, 'left'),
    color: String(overrides.color || '#ffffff'),
    strokeColor: normalizeHexColor(overrides.strokeColor, '#000000'),
    strokeWidth: clampNonNegativeInt(overrides.strokeWidth, 0),
    opacity: clampUnitNumber(overrides.opacity, 1),
    rotation: clampNumber(overrides.rotation, 0)
  };
}

export function createDefaultRectangleLayer(overrides = {}, index = 0) {
  const offset = Math.min(Math.max(0, index), 4) * 20;

  return {
    id: sanitizeId(overrides.id || `rect-${Date.now()}`),
    type: 'rectangle',
    x: clampNumber(overrides.x, 200 + offset),
    y: clampNumber(overrides.y, 784 + offset),
    width: clampPositiveInt(overrides.width, 980),
    height: clampPositiveInt(overrides.height, 132),
    fill: String(overrides.fill || '#0f766e'),
    opacity: clampUnitNumber(overrides.opacity, 1),
    borderRadius: clampNonNegativeInt(overrides.borderRadius, 0),
    strokeColor: normalizeHexColor(overrides.strokeColor, '#ffffff'),
    strokeWidth: clampNonNegativeInt(overrides.strokeWidth, 0),
    rotation: clampNumber(overrides.rotation, 0),
    skewX: clampSkewDegrees(overrides.skewX, 0),
    skewY: clampSkewDegrees(overrides.skewY, 0)
  };
}

export function createDefaultAccentStripLayer(overrides = {}, index = 0) {
  const offset = Math.min(Math.max(0, index), 4) * 18;

  return createDefaultRectangleLayer({
    id: overrides.id || `strip-${Date.now()}`,
    x: 260 + offset,
    y: 708 + offset,
    width: 760,
    height: 32,
    fill: '#14b8a6',
    opacity: 1,
    borderRadius: 999,
    ...overrides
  }, 0);
}

export function createDefaultPillLayer(overrides = {}, index = 0) {
  const offset = Math.min(Math.max(0, index), 4) * 20;

  return createDefaultRectangleLayer({
    id: overrides.id || `pill-${Date.now()}`,
    x: 260 + offset,
    y: 780 + offset,
    width: 460,
    height: 78,
    fill: '#2563eb',
    opacity: 1,
    borderRadius: 999,
    ...overrides
  }, 0);
}

export function createDefaultBadgeLayer(overrides = {}, index = 0) {
  const offset = Math.min(Math.max(0, index), 4) * 18;

  return createDefaultRectangleLayer({
    id: overrides.id || `badge-${Date.now()}`,
    x: 1480 + offset,
    y: 132 + offset,
    width: 156,
    height: 156,
    fill: '#f59e0b',
    opacity: 1,
    borderRadius: 999,
    ...overrides
  }, 0);
}

export function createDefaultStarLayer(overrides = {}, index = 0) {
  const offset = Math.min(Math.max(0, index), 4) * 18;

  return {
    id: sanitizeId(overrides.id || `star-${Date.now()}`),
    type: 'star',
    x: clampNumber(overrides.x, 1320 + offset),
    y: clampNumber(overrides.y, 144 + offset),
    width: clampPositiveInt(overrides.width, 180),
    height: clampPositiveInt(overrides.height, 180),
    fill: String(overrides.fill || '#eab308'),
    opacity: clampUnitNumber(overrides.opacity, 1),
    strokeColor: normalizeHexColor(overrides.strokeColor, '#ffffff'),
    strokeWidth: clampNonNegativeInt(overrides.strokeWidth, 0),
    points: normalizeStarPoints(overrides.points, 5),
    rotation: clampNumber(overrides.rotation, 0),
    skewX: clampSkewDegrees(overrides.skewX, 0),
    skewY: clampSkewDegrees(overrides.skewY, 0)
  };
}

export function createDefaultImageLayer(overrides = {}, index = 0) {
  const offset = Math.max(0, index) * 32;

  return {
    id: sanitizeId(overrides.id || `image-layer-${Date.now()}`),
    type: 'image',
    assetId: sanitizeId(overrides.assetId || ''),
    x: clampNumber(overrides.x, 160 + offset),
    y: clampNumber(overrides.y, 160 + offset),
    width: clampPositiveInt(overrides.width, 600),
    height: clampPositiveInt(overrides.height, 300),
    opacity: clampUnitNumber(overrides.opacity, 1),
    objectFit: normalizeObjectFit(overrides.objectFit, 'contain'),
    preserveAspectRatio: overrides.preserveAspectRatio !== false,
    rotation: clampNumber(overrides.rotation, 0)
  };
}

export function createImageAsset(overrides = {}) {
  return normalizeAsset({
    id: overrides.id || `asset-${Date.now()}`,
    type: 'image',
    fileName: overrides.fileName || 'image',
    mimeType: overrides.mimeType,
    dataUrl: overrides.dataUrl,
    width: overrides.width,
    height: overrides.height,
    createdAt: overrides.createdAt || new Date().toISOString()
  });
}

export function cloneGraphic(graphic) {
  if (!graphic) return null;
  if (typeof structuredClone === 'function') return structuredClone(graphic);
  return JSON.parse(JSON.stringify(graphic));
}

export function createOperatorPreviewSnapshot(graphic, options = {}) {
  if (!graphic) return null;

  const loadedAt = options.loadedAt || new Date().toISOString();
  return {
    id: options.id || `operator-preview-${graphic.id}`,
    sourceGraphicId: options.sourceGraphicId || graphic.id,
    sourceRundownItemId: options.sourceRundownItemId || null,
    loadedAt,
    graphic: cloneGraphic(graphic),
    assets: cloneAssetBundle(options.assets || [], graphic),
    playback: {
      state: 'preview'
    }
  };
}

export function createProgramSnapshot(graphic, options = {}) {
  if (!graphic) return null;

  const takenAt = options.takenAt || new Date().toISOString();
  return {
    id: options.id || `program-snapshot-${graphic.id}`,
    sourceGraphicId: options.sourceGraphicId || graphic.id,
    sourceRundownItemId: options.sourceRundownItemId || null,
    takenAt,
    graphic: cloneGraphic(graphic),
    assets: cloneAssetBundle(options.assets || {}, graphic),
    playback: {
      state: 'static'
    }
  };
}

export function cloneAssetBundle(assets, graphic) {
  const assetList = Array.isArray(assets) ? assets : Object.values(assets || {});
  const assetMap = new Map(assetList.filter(Boolean).map((asset) => [asset.id, asset]));
  const bundle = {};

  getUsedAssetIds(graphic).forEach((assetId) => {
    const asset = assetMap.get(assetId);
    if (asset) bundle[assetId] = cloneGraphic(asset);
  });

  return bundle;
}

function getUsedAssetIds(graphic) {
  return new Set(
    (graphic?.layers || [])
      .filter((layer) => layer.type === 'image' && layer.assetId)
      .map((layer) => layer.assetId)
  );
}

function createDemoGraphic() {
  return {
    id: 'lower-third-demo',
    name: 'Demo Lower Third',
    width: 1920,
    height: 1080,
    background: 'transparent',
    includeInShow: false,
    layers: [
      {
        id: 'text-1',
        type: 'text',
        text: 'GFX Studio',
        x: 120,
        y: 820,
        width: 700,
        height: 90,
        fontSize: 64,
        fontFamily: 'Inter, system-ui, sans-serif',
        fontWeight: '700',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#ffffff',
        rotation: 0
      },
      {
        id: 'text-2',
        type: 'text',
        text: 'Broadcast graphics skeleton',
        x: 124,
        y: 900,
        width: 900,
        height: 50,
        fontSize: 34,
        fontFamily: 'Inter, system-ui, sans-serif',
        fontWeight: '700',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#b8c7ff',
        rotation: 0
      }
    ]
  };
}

function normalizeGraphic(graphic, fallback) {
  if (!graphic || typeof graphic !== 'object') return fallback || null;
  const safeId = sanitizeId(graphic.id || fallback?.id || 'graphic');
  return {
    ...fallback,
    ...graphic,
    id: safeId,
    name: String(graphic.name || fallback?.name || 'Untitled Graphic'),
    width: clampPositiveInt(graphic.width, fallback?.width || 1920),
    height: clampPositiveInt(graphic.height, fallback?.height || 1080),
    background: graphic.background === 'transparent' ? 'transparent' : String(graphic.background || fallback?.background || 'transparent'),
    includeInShow: graphic.includeInShow === true,
    layers: Array.isArray(graphic.layers)
      ? graphic.layers.map((layer, index) => normalizeLayer(layer, fallback?.layers?.[index])).filter(Boolean)
      : fallback?.layers || []
  };
}

function normalizeLayer(layer, fallback) {
  if (!layer || typeof layer !== 'object') return fallback || null;
  const type = ['rectangle', 'image', 'star'].includes(layer.type) ? layer.type : 'text';
  if (type === 'rectangle') return normalizeRectangleLayer(layer, fallback);
  if (type === 'image') return normalizeImageLayer(layer, fallback);
  if (type === 'star') return normalizeStarLayer(layer, fallback);

  return {
    ...fallback,
    ...layer,
    id: sanitizeId(layer.id || fallback?.id || 'layer'),
    type,
    text: String(layer.text ?? fallback?.text ?? ''),
    x: clampNumber(layer.x, fallback?.x || 0),
    y: clampNumber(layer.y, fallback?.y || 0),
    width: clampPositiveInt(layer.width, fallback?.width || 100),
    height: clampPositiveInt(layer.height, fallback?.height || 40),
    fontSize: clampPositiveInt(layer.fontSize, fallback?.fontSize || 32),
    fontFamily: normalizeFontFamily(layer.fontFamily, fallback?.fontFamily || 'Inter, system-ui, sans-serif'),
    fontWeight: normalizeFontWeight(layer.fontWeight, fallback?.fontWeight || '700'),
    fontStyle: normalizeFontStyle(layer.fontStyle, fallback?.fontStyle || 'normal'),
    textAlign: normalizeTextAlign(layer.textAlign, fallback?.textAlign || 'left'),
    color: String(layer.color || fallback?.color || '#ffffff'),
    strokeColor: normalizeHexColor(layer.strokeColor, fallback?.strokeColor || '#000000'),
    strokeWidth: clampNonNegativeInt(layer.strokeWidth, fallback?.strokeWidth || 0),
    opacity: clampUnitNumber(layer.opacity, fallback?.opacity ?? 1),
    rotation: clampNumber(layer.rotation, fallback?.rotation || 0)
  };
}

function normalizeAsset(asset) {
  if (!asset || typeof asset !== 'object') return null;
  if (asset.type !== 'image') return null;
  const mimeType = String(asset.mimeType || '');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) return null;
  const dataUrl = String(asset.dataUrl || '');
  if (!dataUrl.startsWith(`data:${mimeType};`)) return null;

  return {
    id: sanitizeId(asset.id || 'asset'),
    type: 'image',
    fileName: String(asset.fileName || 'image'),
    mimeType,
    dataUrl,
    width: clampPositiveInt(asset.width, 1),
    height: clampPositiveInt(asset.height, 1),
    createdAt: String(asset.createdAt || new Date().toISOString())
  };
}

function normalizeImageLayer(layer, fallback) {
  return {
    ...fallback,
    ...layer,
    id: sanitizeId(layer.id || fallback?.id || 'image-layer'),
    type: 'image',
    assetId: sanitizeId(layer.assetId || fallback?.assetId || ''),
    x: clampNumber(layer.x, fallback?.x || 0),
    y: clampNumber(layer.y, fallback?.y || 0),
    width: clampPositiveInt(layer.width, fallback?.width || 100),
    height: clampPositiveInt(layer.height, fallback?.height || 100),
    opacity: clampUnitNumber(layer.opacity, fallback?.opacity ?? 1),
    objectFit: normalizeObjectFit(layer.objectFit, fallback?.objectFit || 'contain'),
    preserveAspectRatio: layer.preserveAspectRatio !== false,
    rotation: clampNumber(layer.rotation, fallback?.rotation || 0)
  };
}

function normalizeRectangleLayer(layer, fallback) {
  return {
    ...fallback,
    ...layer,
    id: sanitizeId(layer.id || fallback?.id || 'rect'),
    type: 'rectangle',
    x: clampNumber(layer.x, fallback?.x || 0),
    y: clampNumber(layer.y, fallback?.y || 0),
    width: clampPositiveInt(layer.width, fallback?.width || 100),
    height: clampPositiveInt(layer.height, fallback?.height || 100),
    fill: String(layer.fill || fallback?.fill || '#1d4ed8'),
    opacity: clampUnitNumber(layer.opacity, fallback?.opacity ?? 1),
    borderRadius: clampNonNegativeInt(layer.borderRadius, fallback?.borderRadius || 0),
    strokeColor: normalizeHexColor(layer.strokeColor, fallback?.strokeColor || '#ffffff'),
    strokeWidth: clampNonNegativeInt(layer.strokeWidth, fallback?.strokeWidth || 0),
    rotation: clampNumber(layer.rotation, fallback?.rotation || 0),
    skewX: clampSkewDegrees(layer.skewX, fallback?.skewX || 0),
    skewY: clampSkewDegrees(layer.skewY, fallback?.skewY || 0)
  };
}

function normalizeStarLayer(layer, fallback) {
  return {
    ...fallback,
    ...layer,
    id: sanitizeId(layer.id || fallback?.id || 'star'),
    type: 'star',
    x: clampNumber(layer.x, fallback?.x || 0),
    y: clampNumber(layer.y, fallback?.y || 0),
    width: clampPositiveInt(layer.width, fallback?.width || 100),
    height: clampPositiveInt(layer.height, fallback?.height || 100),
    fill: String(layer.fill || fallback?.fill || '#eab308'),
    opacity: clampUnitNumber(layer.opacity, fallback?.opacity ?? 1),
    strokeColor: normalizeHexColor(layer.strokeColor, fallback?.strokeColor || '#ffffff'),
    strokeWidth: clampNonNegativeInt(layer.strokeWidth, fallback?.strokeWidth || 0),
    points: normalizeStarPoints(layer.points, fallback?.points || 5),
    rotation: clampNumber(layer.rotation, fallback?.rotation || 0),
    skewX: clampSkewDegrees(layer.skewX, fallback?.skewX || 0),
    skewY: clampSkewDegrees(layer.skewY, fallback?.skewY || 0)
  };
}

function normalizeProgramGraphic(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  const graphic = normalizeGraphic(snapshot.graphic, null);
  if (!graphic) return null;

  return {
    id: sanitizeId(snapshot.id || `program-snapshot-${graphic.id}`),
    sourceGraphicId: sanitizeId(snapshot.sourceGraphicId || graphic.id),
    sourceRundownItemId: snapshot.sourceRundownItemId ? sanitizeId(snapshot.sourceRundownItemId) : null,
    takenAt: String(snapshot.takenAt || new Date().toISOString()),
    graphic,
    assets: normalizeAssetBundle(snapshot.assets, graphic),
    playback: {
      state: snapshot.playback?.state === 'static' ? 'static' : 'static'
    }
  };
}

function normalizeOperatorPreviewGraphic(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  const graphic = normalizeGraphic(snapshot.graphic, null);
  if (!graphic) return null;

  return {
    id: sanitizeId(snapshot.id || `operator-preview-${graphic.id}`),
    sourceGraphicId: sanitizeId(snapshot.sourceGraphicId || graphic.id),
    sourceRundownItemId: snapshot.sourceRundownItemId ? sanitizeId(snapshot.sourceRundownItemId) : null,
    loadedAt: String(snapshot.loadedAt || new Date().toISOString()),
    graphic,
    assets: normalizeAssetBundle(snapshot.assets, graphic),
    playback: {
      state: snapshot.playback?.state === 'preview' ? 'preview' : 'preview'
    }
  };
}

function normalizeRundownItems(items, graphics, fallbackItems = []) {
  const sourceItems = Array.isArray(items) ? items : fallbackItems;
  const graphicsById = new Map((graphics || []).map((graphic) => [graphic.id, graphic]));
  const usedIds = new Set();

  return sourceItems
    .map((item, index) => normalizeRundownItem(item, graphicsById, usedIds, index))
    .filter(Boolean);
}

function normalizeRundownItem(item, graphicsById, usedIds, index) {
  if (!item || typeof item !== 'object') return null;

  const sourceGraphicId = sanitizeId(item.sourceGraphicId || item.graphicId || '');
  const sourceGraphic = graphicsById.get(sourceGraphicId) || null;
  const fallbackId = sourceGraphicId ? `rundown-item-${sourceGraphicId}` : `rundown-item-${index + 1}`;
  let id = sanitizeId(item.id || fallbackId);
  if (usedIds.has(id)) {
    let suffix = 2;
    let candidate = `${id}-${suffix}`;
    while (usedIds.has(candidate)) {
      suffix += 1;
      candidate = `${id}-${suffix}`;
    }
    id = candidate;
  }
  usedIds.add(id);

  return {
    id,
    sourceGraphicId,
    label: String(item.label || sourceGraphic?.name || 'Untitled Rundown Item'),
    missingSource: !sourceGraphic
  };
}

function normalizeAssetBundle(assets, graphic) {
  const assetList = Array.isArray(assets) ? assets : Object.values(assets || {});
  return cloneAssetBundle(assetList.map(normalizeAsset).filter(Boolean), graphic);
}

function migrateLegacyOperatorPreviewGraphic(operatorPreviewGraphicId, graphics, assets) {
  const graphic = graphics.find((item) => item.id === operatorPreviewGraphicId);
  return graphic ? createOperatorPreviewSnapshot(graphic, { assets }) : null;
}

function migrateLegacyProgramGraphic(programGraphicId, graphics, assets) {
  const graphic = graphics.find((item) => item.id === programGraphicId);
  return graphic ? createProgramSnapshot(graphic, { assets }) : null;
}

function normalizeGraphicReference(value, graphicIds, fallback, options = {}) {
  if (value === null && options.allowNull) return null;
  if (graphicIds.has(value)) return value;
  return fallback;
}

function normalizeRundownItemReference(value, itemIds, fallback) {
  if (value === null || value === undefined) return fallback;
  return itemIds.has(value) ? value : fallback;
}

function sanitizeSessionId(raw) {
  return String(raw || 'demo').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'demo';
}

function sanitizeId(raw) {
  return String(raw || 'item').trim().replace(/[^a-zA-Z0-9_-]/g, '-') || 'item';
}

function clampNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clampSkewDegrees(value, fallback = 0) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(30, Math.max(-30, parsed));
}

function clampPositiveInt(value, fallback) {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function clampNonNegativeInt(value, fallback) {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function clampUnitNumber(value, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(1, Math.max(0, parsed));
}

function normalizeStarPoints(value, fallback = 5) {
  const points = Number(value);
  return [3, 4, 5, 6].includes(points) ? points : fallback;
}

function normalizeFontWeight(value, fallback = '400') {
  const weight = String(value || fallback);
  return ['400', '500', '600', '700', '800'].includes(weight) ? weight : fallback;
}

function normalizeFontStyle(value, fallback = 'normal') {
  return value === 'italic' ? 'italic' : fallback;
}

function normalizeFontFamily(value, fallback = 'Inter, system-ui, sans-serif') {
  const family = String(value || fallback);
  const allowedFamilies = [
    'Inter, system-ui, sans-serif',
    'Arial, Helvetica, sans-serif',
    'Georgia, serif',
    'Times New Roman, Times, serif',
    'Courier New, monospace',
    'Verdana, Geneva, sans-serif',
    'Impact, Haettenschweiler, Arial Narrow Bold, sans-serif'
  ];
  return allowedFamilies.includes(family) ? family : fallback;
}

function normalizeHexColor(value, fallback = '#ffffff') {
  const color = String(value || fallback).trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(color) ? color : fallback;
}

function normalizeTextAlign(value, fallback = 'left') {
  return ['left', 'center', 'right'].includes(value) ? value : fallback;
}

function normalizeObjectFit(value, fallback = 'contain') {
  return ['contain', 'cover', 'fill'].includes(value) ? value : fallback;
}
