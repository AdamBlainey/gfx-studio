import { renderGraphic, renderGraphicById } from './graphics-renderer.js';
import { createDefaultRectangleLayer, createDefaultTextLayer, getGraphicById } from './session-model.js';
import { getViewLinks } from './router.js';
import { mountDesignerView, mountOperatorView, mountOutputView } from './views.js';

const FONT_FAMILY_OPTIONS = [
  ['Inter, system-ui, sans-serif', 'Inter / System'],
  ['Arial, Helvetica, sans-serif', 'Arial'],
  ['Georgia, serif', 'Georgia'],
  ['Times New Roman, Times, serif', 'Times New Roman'],
  ['Courier New, monospace', 'Courier New'],
  ['Verdana, Geneva, sans-serif', 'Verdana'],
  ['Impact, Haettenschweiler, Arial Narrow Bold, sans-serif', 'Impact']
];

const FONT_WEIGHT_OPTIONS = [
  ['400', '400 Regular'],
  ['500', '500 Medium'],
  ['600', '600 Semi Bold'],
  ['700', '700 Bold'],
  ['800', '800 Extra Bold']
];

const FONT_STYLE_OPTIONS = [
  ['normal', 'Normal'],
  ['italic', 'Italic']
];

const TEXT_ALIGN_OPTIONS = [
  ['left', 'Left'],
  ['center', 'Center'],
  ['right', 'Right']
];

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
  let resizeState = null;

  function selectLayer(layerId) {
    selectedLayerId = layerId;
    controller.render(latestSession);
  }

  function beginLayerDrag(event, layerId) {
    if (resizeState) return;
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

  function beginLayerResize(event, layerId, handle) {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    const layer = graphic?.layers.find((item) => item.id === layerId);
    const stage = refs.previewRoot.querySelector('.graphic-stage');
    if (!graphic || !layer || !stage || !canResizeLayer(layer)) return;

    event.preventDefault();
    selectedLayerId = layerId;
    const stageRect = stage.getBoundingClientRect();
    if (!stageRect.width || !stageRect.height) return;

    resizeState = {
      graphicId: graphic.id,
      layerId,
      handle,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: layer.x,
      startY: layer.y,
      startWidth: layer.width,
      startHeight: layer.height,
      scaleX: graphic.width / stageRect.width,
      scaleY: graphic.height / stageRect.height,
      x: layer.x,
      y: layer.y,
      width: layer.width,
      height: layer.height
    };
    root.classList.add('is-resizing-layer');
    controller.render(latestSession);
  }

  function handlePointerMove(event) {
    if (resizeState) {
      updateResizeDraft(event);
      return;
    }
    if (!dragState) return;

    dragState.x = Math.round(dragState.startX + ((event.clientX - dragState.startClientX) * dragState.scaleX));
    dragState.y = Math.round(dragState.startY + ((event.clientY - dragState.startClientY) * dragState.scaleY));

    const node = refs.previewRoot.querySelector(`[data-layer-id="${dragState.layerId}"]`);
    if (!node) return;
    node.style.left = `${dragState.x}px`;
    node.style.top = `${dragState.y}px`;
  }

  function updateResizeDraft(event) {
    if (!resizeState) return;

    const dx = (event.clientX - resizeState.startClientX) * resizeState.scaleX;
    const dy = (event.clientY - resizeState.startClientY) * resizeState.scaleY;
    const draft = getResizeDraft(resizeState, dx, dy);
    Object.assign(resizeState, draft);

    const node = refs.previewRoot.querySelector(`[data-layer-id="${resizeState.layerId}"]`);
    if (!node) return;
    node.style.left = `${resizeState.x}px`;
    node.style.top = `${resizeState.y}px`;
    node.style.width = `${resizeState.width}px`;
    node.style.height = `${resizeState.height}px`;
  }

  function endLayerDrag() {
    if (resizeState) {
      endLayerResize();
      return;
    }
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

  function endLayerResize() {
    if (!resizeState) return;

    const finalBounds = {
      x: resizeState.x,
      y: resizeState.y,
      width: resizeState.width,
      height: resizeState.height
    };
    const { graphicId, layerId } = resizeState;
    resizeState = null;
    root.classList.remove('is-resizing-layer');
    actions.updateLayerProperties(graphicId, layerId, finalBounds);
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
  refs.addRectangleButton.addEventListener('click', async () => {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    if (!graphic) return;

    const layer = createDefaultRectangleLayer({ id: createLayerId('rect') }, graphic.layers.length);
    const added = await actions.addRectangleLayer(graphic.id, layer);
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
      refs.addRectangleButton.disabled = !graphic;

      renderDesignerLayerList(refs.layerList, graphic, selectedLayerId, selectLayer);
      renderLayerInspector(refs.layerInspector, graphic, selectedLayer, actions);
      renderSessionDiagnostics(refs.diagnostics, session, route, store);
      if (graphic) {
        renderGraphicById(refs.previewRoot, session, session.activeDesignGraphicId, {
          interactive: true,
          selectedLayerId,
          onLayerPointerDown: beginLayerDrag,
          onResizeHandlePointerDown: beginLayerResize
        });
      } else {
        renderGraphicOrEmpty(refs.previewRoot, null, 'No design graphic selected.');
      }
    }
  };

  return controller;
}

function canResizeLayer(layer) {
  return layer?.type === 'text' || layer?.type === 'rectangle';
}

function getResizeDraft(state, dx, dy) {
  const minWidth = 20;
  const minHeight = 20;
  const right = state.startX + state.startWidth;
  const bottom = state.startY + state.startHeight;
  let x = state.startX;
  let y = state.startY;
  let width = state.startWidth;
  let height = state.startHeight;

  if (state.handle.includes('left')) {
    x = Math.min(state.startX + dx, right - minWidth);
    width = right - x;
  }

  if (state.handle.includes('right')) {
    width = Math.max(minWidth, state.startWidth + dx);
  }

  if (state.handle.includes('top')) {
    y = Math.min(state.startY + dy, bottom - minHeight);
    height = bottom - y;
  }

  if (state.handle.includes('bottom')) {
    height = Math.max(minHeight, state.startHeight + dy);
  }

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height)
  };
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
    button.textContent = getLayerLabel(layer);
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

  if (layer.type === 'rectangle') {
    renderRectangleInspector(root, graphic, layer, actions);
    return;
  }

  renderTextInspector(root, graphic, layer, actions);
}

function renderTextInspector(root, graphic, layer, actions) {
  root.innerHTML = `
    ${renderLayerOrderControls()}
    <div class="field">
      <label for="layerTextInput">Text</label>
      <input id="layerTextInput" type="text" value="${escapeAttribute(layer.text)}" data-layer-field="text" />
    </div>
    <div class="field-grid inspector-grid">
      <div class="field">
        <label for="layerFontFamilyInput">Font</label>
        <select id="layerFontFamilyInput" data-layer-field="fontFamily">
          ${renderSelectOptions(FONT_FAMILY_OPTIONS, layer.fontFamily)}
        </select>
      </div>
      <div class="field">
        <label for="layerFontWeightInput">Weight</label>
        <select id="layerFontWeightInput" data-layer-field="fontWeight">
          ${renderSelectOptions(FONT_WEIGHT_OPTIONS, layer.fontWeight || '700')}
        </select>
      </div>
      <div class="field">
        <label for="layerFontStyleInput">Style</label>
        <select id="layerFontStyleInput" data-layer-field="fontStyle">
          ${renderSelectOptions(FONT_STYLE_OPTIONS, layer.fontStyle || 'normal')}
        </select>
      </div>
      <div class="field">
        <label for="layerTextAlignInput">Align</label>
        <select id="layerTextAlignInput" data-layer-field="textAlign">
          ${renderSelectOptions(TEXT_ALIGN_OPTIONS, layer.textAlign || 'left')}
        </select>
      </div>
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
      <div class="field">
        <label for="layerWidthInput">Width</label>
        <input id="layerWidthInput" type="text" inputmode="numeric" value="${layer.width}" data-layer-field="width" />
      </div>
      <div class="field">
        <label for="layerHeightInput">Height</label>
        <input id="layerHeightInput" type="text" inputmode="numeric" value="${layer.height}" data-layer-field="height" />
      </div>
    </div>
  `;

  bindLayerOrderControls(root, graphic, layer, actions);
  bindInspectorInputs(root, graphic, layer, actions);
}

function renderRectangleInspector(root, graphic, layer, actions) {
  root.innerHTML = `
    ${renderLayerOrderControls()}
    <div class="field-grid inspector-grid">
      <div class="field">
        <label for="rectXInput">X</label>
        <input id="rectXInput" type="text" inputmode="numeric" value="${layer.x}" data-layer-field="x" />
      </div>
      <div class="field">
        <label for="rectYInput">Y</label>
        <input id="rectYInput" type="text" inputmode="numeric" value="${layer.y}" data-layer-field="y" />
      </div>
      <div class="field">
        <label for="rectWidthInput">Width</label>
        <input id="rectWidthInput" type="text" inputmode="numeric" value="${layer.width}" data-layer-field="width" />
      </div>
      <div class="field">
        <label for="rectHeightInput">Height</label>
        <input id="rectHeightInput" type="text" inputmode="numeric" value="${layer.height}" data-layer-field="height" />
      </div>
      <div class="field">
        <label for="rectFillInput">Fill</label>
        <input id="rectFillInput" type="color" value="${toColorInputValue(layer.fill)}" data-layer-field="fill" />
      </div>
      <div class="field">
        <label for="rectOpacityInput">Opacity</label>
        <input id="rectOpacityInput" type="text" inputmode="decimal" value="${layer.opacity}" data-layer-field="opacity" />
      </div>
      <div class="field">
        <label for="rectBorderRadiusInput">Radius</label>
        <input id="rectBorderRadiusInput" type="text" inputmode="numeric" value="${layer.borderRadius || 0}" data-layer-field="borderRadius" />
      </div>
    </div>
  `;

  bindLayerOrderControls(root, graphic, layer, actions);
  bindInspectorInputs(root, graphic, layer, actions);
}

function renderLayerOrderControls() {
  return `
    <section class="inspector-section">
      <h3>Layer Order</h3>
      <div class="layer-order-controls">
        <button class="tool-btn" type="button" data-layer-order="back">Send to Back</button>
        <button class="tool-btn" type="button" data-layer-order="backward">Send Backward</button>
        <button class="tool-btn" type="button" data-layer-order="forward">Bring Forward</button>
        <button class="tool-btn" type="button" data-layer-order="front">Bring to Front</button>
      </div>
    </section>
  `;
}

function bindLayerOrderControls(root, graphic, layer, actions) {
  root.querySelectorAll('[data-layer-order]').forEach((button) => {
    button.addEventListener('click', () => {
      actions.reorderLayer(graphic.id, layer.id, button.dataset.layerOrder);
    });
  });
}

function bindInspectorInputs(root, graphic, layer, actions) {
  root.querySelectorAll('[data-layer-field]').forEach((input) => {
    if (
      input.tagName === 'SELECT'
      || input.dataset.layerField === 'color'
      || input.dataset.layerField === 'fill'
    ) {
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
  if (
    input.dataset.layerField === 'text'
    || input.dataset.layerField === 'color'
    || input.dataset.layerField === 'fill'
    || input.dataset.layerField === 'fontFamily'
    || input.dataset.layerField === 'fontWeight'
    || input.dataset.layerField === 'fontStyle'
    || input.dataset.layerField === 'textAlign'
  ) {
    return input.value;
  }

  const value = Number(input.value);
  if (!Number.isFinite(value)) return null;
  if (input.dataset.layerField === 'fontSize' && value <= 0) return null;
  if ((input.dataset.layerField === 'width' || input.dataset.layerField === 'height') && value <= 0) return null;
  if (input.dataset.layerField === 'opacity') return Math.min(1, Math.max(0, value));
  if (input.dataset.layerField === 'borderRadius' && value < 0) return null;
  return value;
}

function getLayerLabel(layer) {
  if (layer.type === 'rectangle') return `rectangle: ${layer.width}x${layer.height}`;
  return `${layer.type}: ${layer.text || layer.id}`;
}

function createLayerId(prefix = 'text') {
  if (window.crypto?.randomUUID) return `${prefix}-${window.crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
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

function renderSelectOptions(options, selectedValue) {
  return options.map(([value, label]) => `
    <option value="${escapeAttribute(value)}"${value === selectedValue ? ' selected' : ''}>${escapeHtml(label)}</option>
  `).join('');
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
