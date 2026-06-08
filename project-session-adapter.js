import {
  PROJECT_SCHEMA_VERSION,
  createDefaultProject,
  repairProject
} from './project-schema.js';

// Pass 10C added Project schema repair helpers. Pass 10D wires safe conversion
// boundaries only; persistence/save/load remains intentionally deferred.

export function sessionToProject(session) {
  const rawSession = isObject(session) ? session : {};
  const graphics = Array.isArray(rawSession.graphics) ? rawSession.graphics : [];
  const assets = Array.isArray(rawSession.assets) ? rawSession.assets : [];
  const operatorRundownItems = Array.isArray(rawSession.operatorRundownItems)
    ? rawSession.operatorRundownItems
    : [];

  return repairProject({
    schemaVersion: PROJECT_SCHEMA_VERSION,
    id: rawSession.id || 'project',
    name: rawSession.meta?.projectName || rawSession.name || 'Untitled Project',
    createdAt: rawSession.meta?.createdAt,
    updatedAt: rawSession.meta?.updatedAt,
    defaultCanvas: getDefaultCanvasFromGraphics(graphics),
    brandSettings: rawSession.brandSettings,
    savedGraphics: graphics,
    assets,
    assetOrder: assets.map((asset) => asset?.id).filter(Boolean),
    operatorSequences: [{
      id: 'main-sequence',
      name: 'Main Sequence',
      items: operatorRundownItems.map((item) => ({
        id: item.id,
        graphicId: item.sourceGraphicId,
        displayNameSnapshot: item.label,
        metadata: item.missingSource ? { missingSource: true } : {}
      })),
      createdAt: rawSession.meta?.createdAt,
      updatedAt: rawSession.meta?.updatedAt
    }],
    metadata: {
      sourceSessionId: rawSession.id || null
    }
  });
}

export function projectToSessionSeed(projectInput) {
  const project = repairProject(projectInput);
  const graphics = project.savedGraphics.map(projectGraphicToSessionGraphic);
  const assets = project.assetOrder
    .map((assetId) => project.assets[assetId])
    .filter(Boolean)
    .map(projectAssetToSessionAsset);
  const primarySequence = project.operatorSequences[0] || null;

  return {
    id: project.id,
    meta: {
      projectName: project.name,
      createdAt: Date.parse(project.createdAt) || Date.now(),
      updatedAt: Date.parse(project.updatedAt) || Date.now()
    },
    graphics,
    assets,
    brandSettings: stripProjectBrandMetadata(project.brandSettings),
    activeDesignGraphicId: graphics[0]?.id || null,
    operatorRundownItems: primarySequence
      ? primarySequence.items.map(sequenceItemToRundownItem)
      : [],
    selectedOperatorRundownItemId: null,
    lastLoadedPreviewRundownItemId: null,
    lastTakenProgramRundownItemId: null,
    operatorPreviewGraphic: null,
    programGraphic: null
  };
}

export function repairSessionProjectBoundary(input) {
  const project = looksLikeProject(input) ? repairProject(input) : sessionToProject(input);
  return {
    project,
    sessionSeed: projectToSessionSeed(project)
  };
}

function getDefaultCanvasFromGraphics(graphics) {
  const firstGraphic = graphics.find((graphic) => graphic && typeof graphic === 'object');
  return {
    width: firstGraphic?.width || 1920,
    height: firstGraphic?.height || 1080,
    background: firstGraphic?.background || 'transparent'
  };
}

function projectGraphicToSessionGraphic(graphic) {
  const {
    includeInShow,
    visualSummary,
    thumbnail,
    templateMetadata,
    ografMetadata,
    metadata,
    createdAt,
    updatedAt,
    ...sessionGraphic
  } = graphic;
  return sessionGraphic;
}

function projectAssetToSessionAsset(asset) {
  const {
    storageKind,
    storageKey,
    url,
    thumbnailUrl,
    updatedAt,
    hash,
    version,
    metadata,
    size,
    ...sessionAsset
  } = asset;
  return sessionAsset;
}

function sequenceItemToRundownItem(item) {
  return {
    id: item.id,
    sourceGraphicId: item.graphicId,
    label: item.displayNameSnapshot,
    missingSource: item.metadata?.missingSource === true
  };
}

function stripProjectBrandMetadata(brandSettings) {
  const { metadata, ...sessionBrandSettings } = brandSettings || {};
  return sessionBrandSettings;
}

function looksLikeProject(input) {
  return isObject(input)
    && (
      input.schemaVersion !== undefined
      || Array.isArray(input.savedGraphics)
      || Array.isArray(input.operatorSequences)
    );
}

function isObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
