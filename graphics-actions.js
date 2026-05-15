import {
  cloneGraphic,
  createDefaultGraphic,
  createDefaultImageLayer,
  createDefaultRectangleLayer,
  createDefaultTextLayer,
  createImageAsset,
  createOperatorPreviewSnapshot,
  createProgramSnapshot,
  getGraphicById
} from './session-model.js';

export function createGraphicsActions(store) {
  return {
    takePreview() {
      return store.dispatchAction({ type: 'takePreview' });
    },

    clearProgram() {
      return store.dispatchAction({ type: 'clearProgram' });
    },

    clearProgramGraphic() {
      return store.dispatchAction({ type: 'clearProgramGraphic' });
    },

    clearPreview() {
      return store.dispatchAction({ type: 'clearPreview' });
    },

    clearPreviewGraphic() {
      return store.dispatchAction({ type: 'clearPreviewGraphic' });
    },

    loadGraphicToPreview(graphicId) {
      return store.dispatchAction({ type: 'loadGraphicToPreview', graphicId });
    },

    createGraphic(graphic) {
      return store.dispatchAction({ type: 'createGraphic', graphic });
    },

    renameGraphic(graphicId, name) {
      return store.dispatchAction({ type: 'renameGraphic', graphicId, name });
    },

    duplicateGraphic(graphicId) {
      return store.dispatchAction({ type: 'duplicateGraphic', graphicId });
    },

    deleteGraphic(graphicId) {
      return store.dispatchAction({ type: 'deleteGraphic', graphicId });
    },

    setActiveDesignGraphic(graphicId) {
      return store.dispatchAction({ type: 'setActiveDesignGraphic', graphicId });
    },

    updateLayerProperties(graphicId, layerId, properties) {
      return store.dispatchAction({
        type: 'updateLayerProperties',
        graphicId,
        layerId,
        properties
      });
    },

    addTextLayer(graphicId, layer) {
      return store.dispatchAction({
        type: 'addTextLayer',
        graphicId,
        layer
      });
    },

    addRectangleLayer(graphicId, layer) {
      return store.dispatchAction({
        type: 'addRectangleLayer',
        graphicId,
        layer
      });
    },

    addImageAssetAndLayer(graphicId, asset, layer) {
      return store.dispatchAction({
        type: 'addImageAssetAndLayer',
        graphicId,
        asset,
        layer
      });
    },

    reorderLayer(graphicId, layerId, direction) {
      return store.dispatchAction({
        type: 'reorderLayer',
        graphicId,
        layerId,
        direction
      });
    }
  };
}

export function applyGraphicsAction(session, action) {
  if (!action || typeof action !== 'object') return false;

  switch (action.type) {
    case 'takePreview': {
      const preview = session.operatorPreviewGraphic;
      if (!preview?.graphic) return true;
      session.programGraphic = createProgramSnapshot(preview.graphic, {
        sourceGraphicId: preview.sourceGraphicId,
        assets: preview.assets
      });
      touch(session);
      return true;
    }
    case 'clearPreview':
    case 'clearPreviewGraphic': {
      session.operatorPreviewGraphic = null;
      touch(session);
      return true;
    }
    case 'clearProgram':
    case 'clearProgramGraphic': {
      session.programGraphic = null;
      touch(session);
      return true;
    }
    case 'loadGraphicToPreview':
    case 'setPreviewGraphic': {
      const graphic = getGraphicById(session, action.graphicId);
      if (!graphic) return true;
      session.operatorPreviewGraphic = createOperatorPreviewSnapshot(graphic, {
        assets: session.assets || []
      });
      touch(session);
      return true;
    }
    case 'createGraphic': {
      session.graphics = Array.isArray(session.graphics) ? session.graphics : [];
      const graphic = createDefaultGraphic({
        ...action.graphic,
        id: getUniqueGraphicId(session, action.graphic?.id || 'graphic')
      }, session.graphics.length);

      session.graphics.push(graphic);
      session.activeDesignGraphicId = graphic.id;
      touch(session);
      return true;
    }
    case 'renameGraphic': {
      const graphic = getGraphicById(session, action.graphicId);
      if (!graphic) return false;
      const name = String(action.name || '').trim();
      if (!name) return false;

      graphic.name = name;
      touch(session);
      return true;
    }
    case 'duplicateGraphic': {
      const source = getGraphicById(session, action.graphicId);
      if (!source) return false;

      const copy = cloneGraphic(source);
      copy.id = getUniqueGraphicId(session, `${source.id}-copy`);
      copy.name = getDuplicateGraphicName(session, source.name);
      session.graphics.push(copy);
      session.activeDesignGraphicId = copy.id;
      touch(session);
      return true;
    }
    case 'deleteGraphic': {
      const graphics = Array.isArray(session.graphics) ? session.graphics : [];
      const index = graphics.findIndex((graphic) => graphic.id === action.graphicId);
      if (index < 0 || graphics.length <= 1) return false;

      const [deleted] = graphics.splice(index, 1);
      if (session.activeDesignGraphicId === deleted.id) {
        session.activeDesignGraphicId = graphics[Math.min(index, graphics.length - 1)]?.id || graphics[0]?.id || null;
      }
      touch(session);
      return true;
    }
    case 'setActiveDesignGraphic': {
      const graphic = getGraphicById(session, action.graphicId);
      if (!graphic) return false;
      if (session.activeDesignGraphicId === graphic.id) return true;

      session.activeDesignGraphicId = graphic.id;
      touch(session);
      return true;
    }
    case 'updateLayerProperties': {
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;
      const layer = graphic.layers.find((item) => item.id === action.layerId);
      if (!layer) return false;

      const patch = sanitizeLayerProperties(action.properties);
      if (!Object.keys(patch).length) return false;

      Object.assign(layer, patch);
      touch(session);
      return true;
    }
    case 'addTextLayer': {
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;

      graphic.layers.push(createDefaultTextLayer(action.layer, graphic.layers.length));
      touch(session);
      return true;
    }
    case 'addRectangleLayer': {
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;

      graphic.layers.push(createDefaultRectangleLayer(action.layer, graphic.layers.length));
      touch(session);
      return true;
    }
    case 'addImageAssetAndLayer': {
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;

      const asset = createImageAsset(action.asset);
      if (!asset) return false;
      const layer = createDefaultImageLayer({
        ...action.layer,
        assetId: asset.id
      }, graphic.layers.length);
      if (!layer.assetId || layer.assetId !== asset.id) return false;

      session.assets = Array.isArray(session.assets) ? session.assets : [];
      const existingIndex = session.assets.findIndex((item) => item.id === asset.id);
      if (existingIndex >= 0) session.assets[existingIndex] = asset;
      else session.assets.push(asset);
      graphic.layers.push(layer);
      touch(session);
      return true;
    }
    case 'reorderLayer': {
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;
      const layerIndex = graphic.layers.findIndex((item) => item.id === action.layerId);
      if (layerIndex < 0) return false;
      const targetIndex = getReorderTargetIndex(layerIndex, graphic.layers.length, action.direction);
      if (targetIndex === null) return false;
      if (targetIndex === layerIndex) return true;

      const [layer] = graphic.layers.splice(layerIndex, 1);
      graphic.layers.splice(targetIndex, 0, layer);
      touch(session);
      return true;
    }
    default:
      return false;
  }
}

function touch(session) {
  session.meta = {
    ...(session.meta || {}),
    updatedAt: Date.now()
  };
}

function getUniqueGraphicId(session, baseId) {
  const existingIds = new Set((session.graphics || []).map((graphic) => graphic.id));
  const safeBase = sanitizeActionId(baseId || 'graphic');
  if (!existingIds.has(safeBase)) return safeBase;

  let index = 2;
  let candidate = `${safeBase}-${index}`;
  while (existingIds.has(candidate)) {
    index += 1;
    candidate = `${safeBase}-${index}`;
  }
  return candidate;
}

function getDuplicateGraphicName(session, sourceName) {
  const existingNames = new Set((session.graphics || []).map((graphic) => graphic.name));
  const baseName = `${String(sourceName || 'Untitled Graphic')} Copy`;
  if (!existingNames.has(baseName)) return baseName;

  let index = 2;
  let candidate = `${baseName} ${index}`;
  while (existingNames.has(candidate)) {
    index += 1;
    candidate = `${baseName} ${index}`;
  }
  return candidate;
}

function sanitizeActionId(raw) {
  return String(raw || 'item').trim().replace(/[^a-zA-Z0-9_-]/g, '-') || 'item';
}

function sanitizeLayerProperties(properties) {
  if (!properties || typeof properties !== 'object') return {};

  const patch = {};
  if ('text' in properties) patch.text = String(properties.text ?? '');
  if ('color' in properties) patch.color = String(properties.color || '#ffffff');
  if ('fill' in properties) patch.fill = String(properties.fill || '#1d4ed8');
  if ('fontFamily' in properties) patch.fontFamily = String(properties.fontFamily || 'Inter, system-ui, sans-serif');
  if ('fontWeight' in properties) {
    const fontWeight = String(properties.fontWeight || '');
    if (['400', '500', '600', '700', '800'].includes(fontWeight)) patch.fontWeight = fontWeight;
  }
  if ('fontStyle' in properties && ['normal', 'italic'].includes(properties.fontStyle)) {
    patch.fontStyle = properties.fontStyle;
  }
  if ('textAlign' in properties && ['left', 'center', 'right'].includes(properties.textAlign)) {
    patch.textAlign = properties.textAlign;
  }
  if ('objectFit' in properties && ['contain', 'cover', 'fill'].includes(properties.objectFit)) {
    patch.objectFit = properties.objectFit;
  }
  if ('preserveAspectRatio' in properties) {
    patch.preserveAspectRatio = properties.preserveAspectRatio !== false;
  }
  if ('x' in properties && Number.isFinite(Number(properties.x))) patch.x = Number(properties.x);
  if ('y' in properties && Number.isFinite(Number(properties.y))) patch.y = Number(properties.y);
  if ('width' in properties) {
    const width = parseInt(properties.width, 10);
    if (Number.isFinite(width) && width > 0) patch.width = width;
  }
  if ('height' in properties) {
    const height = parseInt(properties.height, 10);
    if (Number.isFinite(height) && height > 0) patch.height = height;
  }
  if ('opacity' in properties) {
    const opacity = Number(properties.opacity);
    if (Number.isFinite(opacity)) patch.opacity = Math.min(1, Math.max(0, opacity));
  }
  if ('borderRadius' in properties) {
    const borderRadius = parseInt(properties.borderRadius, 10);
    if (Number.isFinite(borderRadius) && borderRadius >= 0) patch.borderRadius = borderRadius;
  }
  if ('fontSize' in properties) {
    const fontSize = parseInt(properties.fontSize, 10);
    if (Number.isFinite(fontSize) && fontSize > 0) patch.fontSize = fontSize;
  }

  return patch;
}

function getReorderTargetIndex(index, length, direction) {
  switch (direction) {
    case 'forward':
      return Math.min(length - 1, index + 1);
    case 'backward':
      return Math.max(0, index - 1);
    case 'front':
      return length - 1;
    case 'back':
      return 0;
    default:
      return null;
  }
}
