import { getGraphicById } from './session-model.js';

export function renderGraphic(root, graphic, options = {}) {
  const settings = {
    selectedLayerId: null,
    interactive: false,
    onLayerPointerDown: null,
    ...options
  };

  if (!root) return;
  root.innerHTML = '';
  if (!graphic) return;

  const stage = document.createElement('div');
  stage.className = 'graphic-stage';
  stage.style.width = `${graphic.width}px`;
  stage.style.height = `${graphic.height}px`;
  stage.style.background = graphic.background === 'transparent' ? 'transparent' : graphic.background;

  graphic.layers.forEach((layer) => {
    if (layer.type !== 'text') return;
    stage.appendChild(renderTextLayer(layer, settings));
  });

  root.appendChild(stage);
}

export function renderGraphicById(root, session, graphicId, options = {}) {
  renderGraphic(root, getGraphicById(session, graphicId), options);
}

function renderTextLayer(layer, settings) {
  const node = document.createElement('div');
  node.className = 'graphic-layer graphic-layer--text';
  node.dataset.layerId = layer.id;
  node.textContent = layer.text;
  node.style.left = `${layer.x}px`;
  node.style.top = `${layer.y}px`;
  node.style.width = `${layer.width}px`;
  node.style.height = `${layer.height}px`;
  node.style.fontSize = `${layer.fontSize}px`;
  node.style.fontFamily = layer.fontFamily;
  node.style.color = layer.color;
  node.classList.toggle('is-interactive', settings.interactive);
  node.classList.toggle('is-selected', layer.id === settings.selectedLayerId);

  if (settings.interactive && typeof settings.onLayerPointerDown === 'function') {
    node.addEventListener('pointerdown', (event) => settings.onLayerPointerDown(event, layer.id));
  }

  return node;
}
