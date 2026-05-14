import { getGraphicById } from './session-model.js';

const stageScaleBindings = new WeakMap();

export function renderGraphic(root, graphic, options = {}) {
  const settings = {
    selectedLayerId: null,
    interactive: false,
    onLayerPointerDown: null,
    onResizeHandlePointerDown: null,
    ...options
  };

  if (!root) return;
  resetStageScale(root);
  root.innerHTML = '';
  if (!graphic) return;

  const viewport = document.createElement('div');
  viewport.className = 'stage-viewport';

  const stage = document.createElement('div');
  stage.className = 'graphic-stage';
  stage.style.width = `${graphic.width}px`;
  stage.style.height = `${graphic.height}px`;
  stage.style.background = graphic.background === 'transparent' ? 'transparent' : graphic.background;

  graphic.layers.forEach((layer) => {
    if (layer.type === 'text') {
      stage.appendChild(renderTextLayer(layer, settings));
      return;
    }
    if (layer.type === 'rectangle') {
      stage.appendChild(renderRectangleLayer(layer, settings));
    }
  });

  viewport.appendChild(stage);
  root.appendChild(viewport);
  bindStageScale(root, stage, graphic);
}

export function renderGraphicById(root, session, graphicId, options = {}) {
  renderGraphic(root, getGraphicById(session, graphicId), options);
}

function renderTextLayer(layer, settings) {
  const node = document.createElement('div');
  node.className = 'graphic-layer graphic-layer--text';
  node.dataset.layerId = layer.id;
  node.style.left = `${layer.x}px`;
  node.style.top = `${layer.y}px`;
  node.style.width = `${layer.width}px`;
  node.style.height = `${layer.height}px`;

  const content = document.createElement('div');
  content.className = 'graphic-text-content';
  content.textContent = layer.text;
  content.style.fontSize = `${layer.fontSize}px`;
  content.style.fontFamily = layer.fontFamily;
  content.style.fontWeight = layer.fontWeight || '700';
  content.style.fontStyle = layer.fontStyle || 'normal';
  content.style.textAlign = layer.textAlign || 'left';
  content.style.color = layer.color;
  node.appendChild(content);

  node.classList.toggle('is-interactive', settings.interactive);
  node.classList.toggle('is-selected', layer.id === settings.selectedLayerId);

  if (settings.interactive && typeof settings.onLayerPointerDown === 'function') {
    node.addEventListener('pointerdown', (event) => settings.onLayerPointerDown(event, layer.id));
  }

  appendResizeHandles(node, layer, settings);

  return node;
}

function renderRectangleLayer(layer, settings) {
  const node = document.createElement('div');
  node.className = 'graphic-layer graphic-layer--rectangle';
  node.dataset.layerId = layer.id;
  node.style.left = `${layer.x}px`;
  node.style.top = `${layer.y}px`;
  node.style.width = `${layer.width}px`;
  node.style.height = `${layer.height}px`;
  node.style.background = layer.fill;
  node.style.opacity = String(layer.opacity);
  node.style.borderRadius = `${layer.borderRadius || 0}px`;
  node.classList.toggle('is-interactive', settings.interactive);
  node.classList.toggle('is-selected', layer.id === settings.selectedLayerId);

  if (settings.interactive && typeof settings.onLayerPointerDown === 'function') {
    node.addEventListener('pointerdown', (event) => settings.onLayerPointerDown(event, layer.id));
  }

  appendResizeHandles(node, layer, settings);

  return node;
}

function appendResizeHandles(node, layer, settings) {
  if (!settings.interactive || layer.id !== settings.selectedLayerId) return;
  if (!['text', 'rectangle'].includes(layer.type)) return;

  ['top-left', 'top-right', 'bottom-left', 'bottom-right'].forEach((handle) => {
    const button = document.createElement('button');
    button.className = `resize-handle resize-handle--${handle}`;
    button.type = 'button';
    button.dataset.resizeHandle = handle;
    button.setAttribute('aria-label', `Resize ${handle}`);
    if (typeof settings.onResizeHandlePointerDown === 'function') {
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        event.stopPropagation();
        settings.onResizeHandlePointerDown(event, layer.id, handle);
      });
    }
    node.appendChild(button);
  });
}

function bindStageScale(root, stage, graphic) {
  const updateScale = () => {
    const bounds = root.getBoundingClientRect();
    const scale = Math.min(
      bounds.width / graphic.width,
      bounds.height / graphic.height
    );
    stage.style.transform = `scale(${Number.isFinite(scale) && scale > 0 ? scale : 1})`;
  };

  updateScale();
  window.requestAnimationFrame(updateScale);

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(updateScale);
    observer.observe(root);
    stageScaleBindings.set(root, { observer });
    return;
  }

  window.addEventListener('resize', updateScale);
  stageScaleBindings.set(root, { cleanup: () => window.removeEventListener('resize', updateScale) });
}

function resetStageScale(root) {
  const binding = stageScaleBindings.get(root);
  if (!binding) return;
  binding.observer?.disconnect();
  binding.cleanup?.();
  stageScaleBindings.delete(root);
}
