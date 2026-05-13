import { renderGraphic, renderGraphicById } from './graphics-renderer.js';
import { createDefaultTextLayer, getGraphicById } from './session-model.js';
import { getViewLinks } from './router.js';
import { mountDesignerView, mountOperatorView, mountOutputView } from './views.js';

export function createViewController({ root, route, store, actions }) {
  if (route.view === 'operator') {
    return createOperatorController({ root, route, store, actions });
  }

  if (route.view === 'output') {
    return createOutputController({ root });
  }

  return createDesignerController({ root, route, store, actions });
}

function createDesignerController({ root, route, store, actions }) {
  const refs = mountDesignerView(root, {
    viewLinks: getViewLinks(route.sessionId)
  });
  let selectedLayerId = null;
  let latestSession = store.getState();
  let dragState = null;

  function selectLayer(layerId) {
    selectedLayerId = layerId;
    controller.render(latestSession);
  }

  function beginLayerDrag(event, layerId) {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    const layer = graphic?.layers.find((item) => item.id === layerId);
    const stage = refs.previewRoot.querySelector('.graphic-stage');
    if (!graphic || !layer || !stage) return;

    event.preventDefault();
    selectedLayerId = layerId;
    const stageRect = stage.getBoundingClientRect();
    if (!stageRect.width || !stageRect.height) return;

    dragState = {
      graphicId: graphic.id,
      layerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: layer.x,
      startY: layer.y,
      scaleX: graphic.width / stageRect.width,
      scaleY: graphic.height / stageRect.height,
      x: layer.x,
      y: layer.y
    };
    root.classList.add('is-dragging-layer');
    controller.render(latestSession);
  }

  function handlePointerMove(event) {
    if (!dragState) return;

    dragState.x = Math.round(dragState.startX + ((event.clientX - dragState.startClientX) * dragState.scaleX));
    dragState.y = Math.round(dragState.startY + ((event.clientY - dragState.startClientY) * dragState.scaleY));

    const node = refs.previewRoot.querySelector(`[data-layer-id="${dragState.layerId}"]`);
    if (!node) return;
    node.style.left = `${dragState.x}px`;
    node.style.top = `${dragState.y}px`;
  }

  function endLayerDrag() {
    if (!dragState) return;

    const finalPosition = {
      x: dragState.x,
      y: dragState.y
    };
    const { graphicId, layerId } = dragState;
    dragState = null;
    root.classList.remove('is-dragging-layer');
    actions.updateLayerProperties(graphicId, layerId, finalPosition);
  }

  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', endLayerDrag);
  refs.resetButton.addEventListener('click', () => store.resetSession());
  refs.addTextButton.addEventListener('click', async () => {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    if (!graphic) return;

    const layer = createDefaultTextLayer({ id: createLayerId() }, graphic.layers.length);
    const added = await actions.addTextLayer(graphic.id, layer);
    if (!added) return;

    selectedLayerId = layer.id;
    controller.render(latestSession);
  });

  const controller = {
    render(session) {
      latestSession = session;
      const graphic = getGraphicById(session, session.activeDesignGraphicId);
      const selectedLayer = graphic?.layers.find((layer) => layer.id === selectedLayerId) || null;
      if (selectedLayerId && !selectedLayer) selectedLayerId = null;
      refs.addTextButton.disabled = !graphic;

      renderDesignerLayerList(refs.layerList, graphic, selectedLayerId, selectLayer);
      renderLayerInspector(refs.layerInspector, graphic, selectedLayer, actions);
      renderSessionDiagnostics(refs.diagnostics, session, route, store);
      if (graphic) {
        renderGraphicById(refs.previewRoot, session, session.activeDesignGraphicId, {
          interactive: true,
          selectedLayerId,
          onLayerPointerDown: beginLayerDrag
        });
      } else {
        renderGraphicOrEmpty(refs.previewRoot, null, 'No design graphic selected.');
      }
    }
  };

  return controller;
}

function createOperatorController({ root, route, store, actions }) {
  const refs = mountOperatorView(root, {
    viewLinks: getViewLinks(route.sessionId)
  });

  refs.takeButton.addEventListener('click', () => actions.takePreview());
  refs.clearPreviewButton.addEventListener('click', () => actions.clearPreview());
  refs.clearProgramButton.addEventListener('click', () => actions.clearProgram());
  refs.resetButton.addEventListener('click', () => store.resetSession());
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      actions.takePreview();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      actions.clearProgram();
    }
  });

  return {
    render(session) {
      renderGraphicBin(refs.graphicBin, session, actions);
      renderSessionDiagnostics(refs.diagnostics, session, route, store);
      renderGraphicOrEmpty(refs.previewRoot, session.operatorPreviewGraphic?.graphic, 'Preview is clear.');
      renderGraphicOrEmpty(refs.programRoot, session.programGraphic?.graphic, 'Program is clear.');
    }
  };
}

function createOutputController({ root }) {
  const refs = mountOutputView(root);

  return {
    render(session) {
      renderGraphic(refs.outputRoot, session.programGraphic?.graphic);
    }
  };
}

function renderGraphicBin(root, session, actions) {
  root.innerHTML = '';

  session.graphics.forEach((graphic) => {
    const button = document.createElement('button');
    button.className = 'graphic-bin-item';
    button.type = 'button';
    button.textContent = `Load to Preview: ${graphic.name}`;
    button.classList.toggle('is-selected', graphic.id === session.operatorPreviewGraphic?.sourceGraphicId);
    button.addEventListener('click', () => actions.loadGraphicToPreview(graphic.id));
    root.appendChild(button);
  });
}

function renderSessionDiagnostics(root, session, route, store) {
  if (!root) return;

  const rows = [
    ['Session', route.sessionId],
    ['Revision', String(store.getRevision?.() ?? 'n/a')],
    ['Graphics', String(session.graphics?.length ?? 0)],
    ['Design', session.activeDesignGraphicId || 'none'],
    ['Preview', getSnapshotLabel(session.operatorPreviewGraphic)],
    ['Program', getProgramLabel(session.programGraphic)],
    ['Local cache', store.hasLocalCache?.() ? 'yes' : 'no']
  ];

  root.innerHTML = rows.map(([label, value]) => `
    <div class="diagnostic-row">
      <span>${label}</span>
      <strong>${escapeHtml(value)}</strong>
    </div>
  `).join('');
}

function getProgramLabel(programGraphic) {
  if (!programGraphic) return 'none';
  return `${programGraphic.sourceGraphicId || 'unknown'} snapshot`;
}

function getSnapshotLabel(snapshot) {
  if (!snapshot) return 'none';
  return `${snapshot.sourceGraphicId || 'unknown'} snapshot`;
}

function renderDesignerLayerList(root, graphic, selectedLayerId, selectLayer) {
  root.innerHTML = '';

  if (!graphic) {
    root.innerHTML = '<div class="empty-note">No design graphic selected.</div>';
    return;
  }

  if (!graphic?.layers?.length) {
    root.innerHTML = '<div class="empty-note">No layers in this graphic.</div>';
    return;
  }

  graphic.layers.forEach((layer) => {
    const button = document.createElement('button');
    button.className = 'layer-list-item';
    button.type = 'button';
    button.classList.toggle('is-selected', layer.id === selectedLayerId);
    button.textContent = `${layer.type}: ${layer.text || layer.id}`;
    button.addEventListener('click', () => selectLayer(layer.id));
    root.appendChild(button);
  });
}

function renderLayerInspector(root, graphic, layer, actions) {
  if (!graphic) {
    root.innerHTML = '<div class="empty-note">No design graphic selected.</div>';
    return;
  }

  if (!graphic || !layer) {
    root.innerHTML = '<div class="empty-note">Select a layer to edit its properties.</div>';
    return;
  }

  root.innerHTML = `
    <div class="field">
      <label for="layerTextInput">Text</label>
      <input id="layerTextInput" type="text" value="${escapeAttribute(layer.text)}" data-layer-field="text" />
    </div>
    <div class="field-grid inspector-grid">
      <div class="field">
        <label for="layerFontSizeInput">Font Size</label>
        <input id="layerFontSizeInput" type="text" inputmode="numeric" value="${layer.fontSize}" data-layer-field="fontSize" />
      </div>
      <div class="field">
        <label for="layerColorInput">Color</label>
        <input id="layerColorInput" type="color" value="${toColorInputValue(layer.color)}" data-layer-field="color" />
      </div>
      <div class="field">
        <label for="layerXInput">X</label>
        <input id="layerXInput" type="text" inputmode="numeric" value="${layer.x}" data-layer-field="x" />
      </div>
      <div class="field">
        <label for="layerYInput">Y</label>
        <input id="layerYInput" type="text" inputmode="numeric" value="${layer.y}" data-layer-field="y" />
      </div>
    </div>
  `;

  root.querySelectorAll('[data-layer-field]').forEach((input) => {
    if (input.dataset.layerField === 'color') {
      input.addEventListener('change', () => commitLayerInput(input, graphic, layer, actions));
      return;
    }

    input.addEventListener('blur', () => commitLayerInput(input, graphic, layer, actions));
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      commitLayerInput(input, graphic, layer, actions);
      input.blur();
    });
  });
}

function commitLayerInput(input, graphic, layer, actions) {
  const value = getFieldValue(input);
  if (value === null) return;
  if (String(value) === String(layer[input.dataset.layerField] ?? '')) return;

  actions.updateLayerProperties(graphic.id, layer.id, {
    [input.dataset.layerField]: value
  });
}

function getFieldValue(input) {
  if (input.dataset.layerField === 'text' || input.dataset.layerField === 'color') {
    return input.value;
  }

  const value = Number(input.value);
  if (!Number.isFinite(value)) return null;
  if (input.dataset.layerField === 'fontSize' && value <= 0) return null;
  return value;
}

function createLayerId() {
  if (window.crypto?.randomUUID) return `text-${window.crypto.randomUUID()}`;
  return `text-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function renderGraphicOrEmpty(root, graphic, message) {
  renderGraphic(root, graphic);
  if (graphic || !root) return;

  const note = document.createElement('div');
  note.className = 'stage-empty-note';
  note.textContent = message;
  root.appendChild(note);
}

function toColorInputValue(value) {
  return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? value : '#ffffff';
}

function escapeAttribute(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}
