export function createGraphicsActions(store) {
  return {
    takePreview() {
      return store.dispatchAction({ type: 'takePreview' });
    },

    clearProgram() {
      return store.dispatchAction({ type: 'clearProgram' });
    },

    setPreviewGraphic(graphicId) {
      return store.dispatchAction({ type: 'setPreviewGraphic', graphicId });
    }
  };
}

export function applyGraphicsAction(session, action) {
  if (!action || typeof action !== 'object') return false;

  switch (action.type) {
    case 'takePreview': {
      if (!hasGraphic(session, session.previewGraphicId)) return false;
      session.programGraphicId = session.previewGraphicId;
      touch(session);
      return true;
    }
    case 'clearProgram': {
      session.programGraphicId = null;
      touch(session);
      return true;
    }
    case 'setPreviewGraphic': {
      if (!hasGraphic(session, action.graphicId)) return false;
      session.previewGraphicId = action.graphicId;
      touch(session);
      return true;
    }
    default:
      return false;
  }
}

function hasGraphic(session, graphicId) {
  return !!session?.graphics?.some((graphic) => graphic.id === graphicId);
}

function touch(session) {
  session.meta = {
    ...(session.meta || {}),
    updatedAt: Date.now()
  };
}
