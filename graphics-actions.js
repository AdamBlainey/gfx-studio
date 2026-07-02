import {
  cloneGraphic,
  createDefaultGraphic,
  createDefaultImageLayer,
  createDefaultRectangleLayer,
  createDefaultStarLayer,
  createDefaultTextLayer,
  createImageAsset,
  createOperatorPreviewSnapshot,
  createProgramSnapshot,
  createRundownItem,
  getBrandColor,
  getBrandElementDefaults,
  getBrandTextDefaults,
  getGraphicById,
  normalizeProjectName,
  repairBrandSettings
} from './session-model.js';

export function createGraphicsActions(store) {
  return {
    takePreview() {
      return store.dispatchAction({ type: 'takePreview' });
    },

    swapPreviewProgram() {
      return store.dispatchAction({ type: 'swapPreviewProgram' });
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

    clearBoth() {
      return store.dispatchAction({ type: 'clearBoth' });
    },

    loadGraphicToPreview(graphicId) {
      return store.dispatchAction({ type: 'loadGraphicToPreview', graphicId });
    },

    setProjectName(name) {
      return store.dispatchAction({ type: 'setProjectName', name });
    },

    createGraphic(graphic) {
      return store.dispatchAction({ type: 'createGraphic', graphic });
    },

    renameGraphic(graphicId, name) {
      return store.dispatchAction({ type: 'renameGraphic', graphicId, name });
    },

    setGraphicIncludeInShow(graphicId, includeInShow) {
      return store.dispatchAction({ type: 'setGraphicIncludeInShow', graphicId, includeInShow });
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

    restoreDesignerGraphic(graphic, activeDesignGraphicId) {
      return store.dispatchAction({
        type: 'restoreDesignerGraphic',
        graphic,
        activeDesignGraphicId
      });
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

    updateBrandTypography(properties) {
      return store.dispatchAction({
        type: 'updateBrandTypography',
        properties
      });
    },

    updateBrandCustomColor(colorKey, color) {
      return store.dispatchAction({
        type: 'updateBrandCustomColor',
        colorKey,
        color
      });
    },

    updateBrandElementDefault(elementType, color) {
      return store.dispatchAction({
        type: 'updateBrandElementDefault',
        elementType,
        color
      });
    },

    applyBrandColorToSelectedLayer(graphicId, layerId, colorKey) {
      return store.dispatchAction({
        type: 'applyBrandColorToSelectedLayer',
        graphicId,
        layerId,
        colorKey
      });
    },

    addRectangleLayer(graphicId, layer) {
      return store.dispatchAction({
        type: 'addRectangleLayer',
        graphicId,
        layer
      });
    },

    addStarLayer(graphicId, layer) {
      return store.dispatchAction({
        type: 'addStarLayer',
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

    addImageLayerFromAsset(graphicId, assetId, layer) {
      return store.dispatchAction({
        type: 'addImageLayerFromAsset',
        graphicId,
        assetId,
        layer
      });
    },

    pasteCopiedLayer(graphicId, layer) {
      return store.dispatchAction({
        type: 'pasteCopiedLayer',
        graphicId,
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
    },

    reorderLayerRelative(graphicId, layerId, targetLayerId, placement) {
      return store.dispatchAction({
        type: 'reorderLayerRelative',
        graphicId,
        layerId,
        targetLayerId,
        placement
      });
    },

    deleteLayer(graphicId, layerId) {
      return store.dispatchAction({
        type: 'deleteLayer',
        graphicId,
        layerId
      });
    },

    createRundownFromSavedGraphics() {
      return store.dispatchAction({ type: 'createRundownFromSavedGraphics' });
    },

    addGraphicToRundown(graphicId, item) {
      return store.dispatchAction({ type: 'addGraphicToRundown', graphicId, item });
    },

    removeRundownItem(rundownItemId) {
      return store.dispatchAction({ type: 'removeRundownItem', rundownItemId });
    },

    duplicateRundownItem(rundownItemId) {
      return store.dispatchAction({ type: 'duplicateRundownItem', rundownItemId });
    },

    reorderRundownItem(rundownItemId, direction) {
      return store.dispatchAction({ type: 'reorderRundownItem', rundownItemId, direction });
    },

    selectRundownItem(rundownItemId) {
      return store.dispatchAction({ type: 'selectRundownItem', rundownItemId });
    },

    loadRundownItemToPreview(rundownItemId) {
      return store.dispatchAction({ type: 'loadRundownItemToPreview', rundownItemId });
    },

    readNextRundownItemToPreview() {
      return store.dispatchAction({ type: 'readNextRundownItemToPreview' });
    }
  };
}

export function applyGraphicsAction(session, action) {
  if (!action || typeof action !== 'object') return false;

  switch (action.type) {
    case 'takePreview': {
      const preview = session.operatorPreviewGraphic;
      if (!preview?.graphic) return true;
      const sourceRundownItemId = preview.sourceRundownItemId || session.lastLoadedPreviewRundownItemId || null;
      session.programGraphic = createProgramSnapshot(preview.graphic, {
        sourceGraphicId: preview.sourceGraphicId,
        sourceRundownItemId,
        assets: preview.assets
      });
      session.lastTakenProgramRundownItemId = sourceRundownItemId;
      touch(session);
      return true;
    }
    case 'swapPreviewProgram':
    case 'swapPreviewAndProgram': {
      const preview = session.operatorPreviewGraphic;
      const program = session.programGraphic;
      session.operatorPreviewGraphic = program?.graphic
        ? createOperatorPreviewSnapshot(program.graphic, {
          sourceGraphicId: program.sourceGraphicId,
          sourceRundownItemId: program.sourceRundownItemId,
          assets: program.assets
        })
        : null;
      session.programGraphic = preview?.graphic
        ? createProgramSnapshot(preview.graphic, {
          sourceGraphicId: preview.sourceGraphicId,
          sourceRundownItemId: preview.sourceRundownItemId,
          assets: preview.assets
        })
        : null;
      session.lastLoadedPreviewRundownItemId = session.operatorPreviewGraphic?.sourceRundownItemId || null;
      session.lastTakenProgramRundownItemId = session.programGraphic?.sourceRundownItemId || null;
      touch(session);
      return true;
    }
    case 'clearPreview':
    case 'clearPreviewGraphic': {
      session.operatorPreviewGraphic = null;
      session.lastLoadedPreviewRundownItemId = null;
      touch(session);
      return true;
    }
    case 'clearProgram':
    case 'clearProgramGraphic': {
      session.programGraphic = null;
      session.lastTakenProgramRundownItemId = null;
      touch(session);
      return true;
    }
    case 'clearBoth': {
      session.operatorPreviewGraphic = null;
      session.programGraphic = null;
      session.lastLoadedPreviewRundownItemId = null;
      session.lastTakenProgramRundownItemId = null;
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
      session.lastLoadedPreviewRundownItemId = null;
      touch(session);
      return true;
    }
    case 'setProjectName': {
      const currentName = normalizeProjectName(session.meta?.projectName || session.name);
      const nextName = normalizeProjectName(action.name, currentName);
      if (nextName === currentName) return true;

      session.meta = {
        ...(session.meta || {}),
        projectName: nextName
      };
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
    case 'setGraphicIncludeInShow': {
      const graphic = getGraphicById(session, action.graphicId);
      if (!graphic) return false;
      const includeInShow = action.includeInShow === true;
      if (graphic.includeInShow === includeInShow) return true;

      graphic.includeInShow = includeInShow;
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
    case 'restoreDesignerGraphic': {
      const graphics = Array.isArray(session.graphics) ? session.graphics : [];
      const snapshot = action.graphic && typeof action.graphic === 'object' ? cloneGraphic(action.graphic) : null;
      if (!snapshot?.id) return false;

      const index = graphics.findIndex((graphic) => graphic.id === snapshot.id);
      if (index < 0) return false;

      graphics[index] = snapshot;
      if (action.activeDesignGraphicId && getGraphicById(session, action.activeDesignGraphicId)) {
        session.activeDesignGraphicId = action.activeDesignGraphicId;
      } else {
        session.activeDesignGraphicId = snapshot.id;
      }
      touch(session);
      return true;
    }
    case 'createRundownFromSavedGraphics': {
      const graphics = Array.isArray(session.graphics) ? session.graphics : [];
      session.operatorRundownItems = graphics.map((graphic) => createRundownItem(graphic, {
        id: getUniqueRundownItemId(session, `rundown-item-${graphic.id}`)
      }));
      session.selectedOperatorRundownItemId = session.operatorRundownItems[0]?.id || null;
      session.lastLoadedPreviewRundownItemId = null;
      session.lastTakenProgramRundownItemId = null;
      touch(session);
      return true;
    }
    case 'addGraphicToRundown': {
      const graphic = getGraphicById(session, action.graphicId);
      if (!graphic) return false;
      session.operatorRundownItems = Array.isArray(session.operatorRundownItems) ? session.operatorRundownItems : [];
      const item = createRundownItem(graphic, {
        ...action.item,
        id: getUniqueRundownItemId(session, action.item?.id || `rundown-item-${graphic.id}`),
        sourceGraphicId: graphic.id
      });

      session.operatorRundownItems.push(item);
      session.selectedOperatorRundownItemId = item.id;
      touch(session);
      return true;
    }
    case 'removeRundownItem': {
      const items = Array.isArray(session.operatorRundownItems) ? session.operatorRundownItems : [];
      const index = items.findIndex((item) => item.id === action.rundownItemId);
      if (index < 0) return false;

      const [removed] = items.splice(index, 1);
      if (session.selectedOperatorRundownItemId === removed.id) {
        session.selectedOperatorRundownItemId = items[Math.min(index, items.length - 1)]?.id || items[0]?.id || null;
      }
      if (session.lastLoadedPreviewRundownItemId === removed.id) session.lastLoadedPreviewRundownItemId = null;
      if (session.lastTakenProgramRundownItemId === removed.id) session.lastTakenProgramRundownItemId = null;
      touch(session);
      return true;
    }
    case 'duplicateRundownItem': {
      const items = Array.isArray(session.operatorRundownItems) ? session.operatorRundownItems : [];
      const index = items.findIndex((item) => item.id === action.rundownItemId);
      if (index < 0) return false;
      const source = items[index];
      const graphic = getGraphicById(session, source.sourceGraphicId);
      const copy = {
        ...source,
        id: getUniqueRundownItemId(session, `${source.id}-copy`),
        label: getDuplicateRundownLabel(session, source.label),
        missingSource: !graphic
      };

      items.splice(index + 1, 0, copy);
      session.selectedOperatorRundownItemId = copy.id;
      touch(session);
      return true;
    }
    case 'reorderRundownItem': {
      const items = Array.isArray(session.operatorRundownItems) ? session.operatorRundownItems : [];
      const itemIndex = items.findIndex((item) => item.id === action.rundownItemId);
      if (itemIndex < 0) return false;
      const targetIndex = getReorderTargetIndex(itemIndex, items.length, action.direction);
      if (targetIndex === null) return false;
      if (targetIndex === itemIndex) return true;

      const [item] = items.splice(itemIndex, 1);
      items.splice(targetIndex, 0, item);
      touch(session);
      return true;
    }
    case 'selectRundownItem': {
      const item = getRundownItem(session, action.rundownItemId);
      if (!item) return false;
      if (session.selectedOperatorRundownItemId === item.id) return true;

      session.selectedOperatorRundownItemId = item.id;
      touch(session);
      return true;
    }
    case 'loadRundownItemToPreview': {
      const item = getRundownItem(session, action.rundownItemId);
      if (!item) return true;
      const graphic = getGraphicById(session, item.sourceGraphicId);
      if (!graphic) return true;

      session.operatorPreviewGraphic = createOperatorPreviewSnapshot(graphic, {
        sourceRundownItemId: item.id,
        assets: session.assets || []
      });
      session.selectedOperatorRundownItemId = item.id;
      session.lastLoadedPreviewRundownItemId = item.id;
      touch(session);
      return true;
    }
    case 'readNextRundownItemToPreview': {
      const item = getReadNextRundownItem(session);
      if (!item) return true;
      const graphic = getGraphicById(session, item.sourceGraphicId);
      if (!graphic) return true;

      session.operatorPreviewGraphic = createOperatorPreviewSnapshot(graphic, {
        sourceRundownItemId: item.id,
        assets: session.assets || []
      });
      session.selectedOperatorRundownItemId = item.id;
      session.lastLoadedPreviewRundownItemId = item.id;
      touch(session);
      return true;
    }
    case 'updateLayerProperties': {
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;
      const layer = graphic.layers.find((item) => item.id === action.layerId);
      if (!layer) return false;

      const patch = sanitizeLayerProperties(action.properties, layer);
      if (!Object.keys(patch).length) return false;

      Object.assign(layer, patch);
      touch(session);
      return true;
    }
    case 'addTextLayer': {
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;

      graphic.layers.push(createDefaultTextLayer({
        ...getBrandTextDefaults(session.brandSettings),
        ...action.layer
      }, graphic.layers.length));
      touch(session);
      return true;
    }
    case 'updateBrandTypography': {
      const nextBrand = {
        ...(session.brandSettings || {}),
        typography: {
          ...(session.brandSettings?.typography || {}),
          ...(action.properties || {})
        }
      };
      session.brandSettings = repairBrandSettings(nextBrand);
      touch(session);
      return true;
    }
    case 'updateBrandCustomColor': {
      if (!['custom1', 'custom2'].includes(action.colorKey)) return false;
      const color = normalizeBrandColor(action.color);
      if (!color) return false;
      session.brandSettings = repairBrandSettings({
        ...(session.brandSettings || {}),
        colors: {
          ...(session.brandSettings?.colors || {}),
          [action.colorKey]: color
        }
      });
      touch(session);
      return true;
    }
    case 'updateBrandElementDefault': {
      if (!['text', 'rectangle', 'accentStrip', 'pill', 'badge', 'star'].includes(action.elementType)) return false;
      const color = normalizeBrandColor(action.color);
      if (!color) return false;
      const currentBrand = repairBrandSettings(session.brandSettings);
      const currentElementDefaults = currentBrand.elementDefaults[action.elementType] || {};
      const property = action.elementType === 'text' ? 'color' : 'fill';
      session.brandSettings = repairBrandSettings({
        ...currentBrand,
        elementDefaults: {
          ...currentBrand.elementDefaults,
          [action.elementType]: {
            ...currentElementDefaults,
            [property]: color
          }
        }
      });
      touch(session);
      return true;
    }
    case 'applyBrandColorToSelectedLayer': {
      const color = getBrandColor(session.brandSettings, action.colorKey);
      if (!color) return false;
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;
      const layer = graphic.layers.find((item) => item.id === action.layerId);
      if (!layer) return false;
      if (layer.type === 'image') return true;
      if (!isBrandElementCompatibleWithLayer(action.colorKey, layer)) return true;

      if (layer.type === 'rectangle' || layer.type === 'star') {
        if (layer.fill === color) return true;
        layer.fill = color;
        touch(session);
        return true;
      }

      if (layer.color === color) return true;
      layer.color = color;
      touch(session);
      return true;
    }
    case 'addRectangleLayer': {
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;

      graphic.layers.push(createDefaultRectangleLayer({
        ...getBrandElementDefaults(session.brandSettings, 'rectangle'),
        ...action.layer
      }, graphic.layers.length));
      touch(session);
      return true;
    }
    case 'addStarLayer': {
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;

      graphic.layers.push(createDefaultStarLayer({
        ...getBrandElementDefaults(session.brandSettings, 'star'),
        ...action.layer
      }, graphic.layers.length));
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
    case 'addImageLayerFromAsset': {
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;

      const assets = Array.isArray(session.assets) ? session.assets : [];
      const asset = assets.find((item) => item?.id === action.assetId && item.type === 'image');
      if (!asset) return false;

      const layer = createDefaultImageLayer({
        ...action.layer,
        assetId: asset.id
      }, graphic.layers.length);
      if (!layer.assetId || layer.assetId !== asset.id) return false;

      graphic.layers.push(layer);
      touch(session);
      return true;
    }
    case 'pasteCopiedLayer': {
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;

      const layer = createPastedLayer(action.layer, graphic.layers.length, graphic);
      if (!layer) return false;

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
    case 'reorderLayerRelative': {
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;
      const layerIndex = graphic.layers.findIndex((item) => item.id === action.layerId);
      const targetIndex = graphic.layers.findIndex((item) => item.id === action.targetLayerId);
      if (layerIndex < 0 || targetIndex < 0) return false;
      const nextIndex = getRelativeReorderTargetIndex(layerIndex, targetIndex, action.placement);
      if (nextIndex === null) return false;
      if (nextIndex === layerIndex) return true;

      const [layer] = graphic.layers.splice(layerIndex, 1);
      const adjustedTargetIndex = layerIndex < nextIndex ? nextIndex - 1 : nextIndex;
      graphic.layers.splice(adjustedTargetIndex, 0, layer);
      touch(session);
      return true;
    }
    case 'deleteLayer': {
      const graphic = session.graphics.find((item) => item.id === action.graphicId);
      if (!graphic) return false;
      const layerIndex = graphic.layers.findIndex((item) => item.id === action.layerId);
      if (layerIndex < 0) return false;

      graphic.layers.splice(layerIndex, 1);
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

function getUniqueRundownItemId(session, baseId) {
  const existingIds = new Set((session.operatorRundownItems || []).map((item) => item.id));
  const safeBase = sanitizeActionId(baseId || 'rundown-item');
  if (!existingIds.has(safeBase)) return safeBase;

  let index = 2;
  let candidate = `${safeBase}-${index}`;
  while (existingIds.has(candidate)) {
    index += 1;
    candidate = `${safeBase}-${index}`;
  }
  return candidate;
}

function getDuplicateRundownLabel(session, sourceLabel) {
  const existingLabels = new Set((session.operatorRundownItems || []).map((item) => item.label));
  const baseLabel = `${String(sourceLabel || 'Untitled Rundown Item')} Copy`;
  if (!existingLabels.has(baseLabel)) return baseLabel;

  let index = 2;
  let candidate = `${baseLabel} ${index}`;
  while (existingLabels.has(candidate)) {
    index += 1;
    candidate = `${baseLabel} ${index}`;
  }
  return candidate;
}

function getRundownItem(session, rundownItemId) {
  return (session.operatorRundownItems || []).find((item) => item.id === rundownItemId) || null;
}

function getReadNextRundownItem(session) {
  const items = Array.isArray(session.operatorRundownItems) ? session.operatorRundownItems : [];
  if (!items.length) return null;

  const selectedIndex = items.findIndex((item) => item.id === session.selectedOperatorRundownItemId);
  if (selectedIndex < 0) {
    return items.find((item) => getGraphicById(session, item.sourceGraphicId)) || null;
  }

  const nextItem = items[selectedIndex + 1] || null;
  if (!nextItem) return null;
  if (!getGraphicById(session, nextItem.sourceGraphicId)) return null;
  return nextItem;
}

function sanitizeActionId(raw) {
  return String(raw || 'item').trim().replace(/[^a-zA-Z0-9_-]/g, '-') || 'item';
}

function sanitizeLayerProperties(properties, layer = null) {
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
  if ('strokeColor' in properties) {
    const strokeColor = normalizeBrandColor(properties.strokeColor);
    if (strokeColor) patch.strokeColor = strokeColor;
  }
  if ('strokeWidth' in properties) {
    const strokeWidth = parseInt(properties.strokeWidth, 10);
    if (Number.isFinite(strokeWidth) && strokeWidth >= 0) patch.strokeWidth = strokeWidth;
  }
  if ('rotation' in properties) {
    const rotation = Number(properties.rotation);
    if (Number.isFinite(rotation)) patch.rotation = rotation;
  }
  if (isSkewSupportedLayer(layer)) {
    if ('skewX' in properties) {
      const skewX = clampSkewDegrees(properties.skewX);
      if (skewX !== null) patch.skewX = skewX;
    }
    if ('skewY' in properties) {
      const skewY = clampSkewDegrees(properties.skewY);
      if (skewY !== null) patch.skewY = skewY;
    }
  }
  if ('points' in properties) {
    const points = Number(properties.points);
    if ([3, 4, 5, 6].includes(points)) patch.points = points;
  }
  if ('fontSize' in properties) {
    const fontSize = parseInt(properties.fontSize, 10);
    if (Number.isFinite(fontSize) && fontSize > 0) patch.fontSize = fontSize;
  }

  return patch;
}

function isSkewSupportedLayer(layer) {
  return layer?.type === 'rectangle' || layer?.type === 'star';
}

function createPastedLayer(layer, index, graphic) {
  if (!layer || typeof layer !== 'object') return null;
  let pasted = null;
  if (layer.type === 'text') pasted = createDefaultTextLayer(layer, index);
  if (layer.type === 'rectangle') pasted = createDefaultRectangleLayer(layer, index);
  if (layer.type === 'image') pasted = createDefaultImageLayer(layer, index);
  if (layer.type === 'star') pasted = createDefaultStarLayer(layer, index);
  if (!pasted) return null;

  pasted.id = getUniqueLayerId(pasted.id, graphic);
  return pasted;
}

function getUniqueLayerId(layerId, graphic) {
  const usedIds = new Set((graphic?.layers || []).map((layer) => layer.id));
  if (!usedIds.has(layerId)) return layerId;

  let index = 2;
  let candidate = `${layerId}-${index}`;
  while (usedIds.has(candidate)) {
    index += 1;
    candidate = `${layerId}-${index}`;
  }
  return candidate;
}

function clampSkewDegrees(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return Math.min(30, Math.max(-30, parsed));
}

function normalizeBrandColor(value) {
  const color = String(value || '').trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(color) ? color : null;
}

function isBrandElementCompatibleWithLayer(elementType, layer) {
  if (elementType === 'text') return layer?.type === 'text';
  if (elementType === 'star') return layer?.type === 'star';
  if (!['rectangle', 'accentStrip', 'pill', 'badge'].includes(elementType)) return false;
  if (layer?.type !== 'rectangle') return false;
  return getBrandLayerElementType(layer) === elementType;
}

function getBrandLayerElementType(layer) {
  const width = Number(layer?.width) || 0;
  const height = Number(layer?.height) || 0;
  const borderRadius = Number(layer?.borderRadius) || 0;
  if (borderRadius >= 999 && Math.abs(width - height) <= 4) return 'badge';
  if (borderRadius >= 999 && height <= 44) return 'accentStrip';
  if (borderRadius >= 999) return 'pill';
  return 'rectangle';
}

function getRelativeReorderTargetIndex(layerIndex, targetIndex, placement) {
  if (placement === 'before') return targetIndex;
  if (placement === 'after') return targetIndex + 1;
  return null;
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
