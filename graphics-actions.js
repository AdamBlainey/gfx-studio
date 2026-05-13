import {
  createDefaultTextLayer,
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

    clearPreview() {
      return store.dispatchAction({ type: 'clearPreview' });
    },

    loadGraphicToPreview(graphicId) {
      return store.dispatchAction({ type: 'loadGraphicToPreview', graphicId });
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
        sourceGraphicId: preview.sourceGraphicId
      });
      touch(session);
      return true;
    }
    case 'clearPreview': {
      session.operatorPreviewGraphic = null;
      touch(session);
      return true;
    }
    case 'clearProgram': {
      session.programGraphic = null;
      touch(session);
      return true;
    }
    case 'loadGraphicToPreview':
    case 'setPreviewGraphic': {
      const graphic = getGraphicById(session, action.graphicId);
      if (!graphic) return false;
      session.operatorPreviewGraphic = createOperatorPreviewSnapshot(graphic);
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

function sanitizeLayerProperties(properties) {
  if (!properties || typeof properties !== 'object') return {};

  const patch = {};
  if ('text' in properties) patch.text = String(properties.text ?? '');
  if ('color' in properties) patch.color = String(properties.color || '#ffffff');
  if ('x' in properties && Number.isFinite(Number(properties.x))) patch.x = Number(properties.x);
  if ('y' in properties && Number.isFinite(Number(properties.y))) patch.y = Number(properties.y);
  if ('fontSize' in properties) {
    const fontSize = parseInt(properties.fontSize, 10);
    if (Number.isFinite(fontSize) && fontSize > 0) patch.fontSize = fontSize;
  }

  return patch;
}
