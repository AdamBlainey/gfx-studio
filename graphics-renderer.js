import { getGraphicById } from './session-model.js';

export function renderGraphic(root, graphic) {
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
    stage.appendChild(renderTextLayer(layer));
  });

  root.appendChild(stage);
}

export function renderGraphicById(root, session, graphicId) {
  renderGraphic(root, getGraphicById(session, graphicId));
}

function renderTextLayer(layer) {
  const node = document.createElement('div');
  node.className = 'graphic-layer graphic-layer--text';
  node.textContent = layer.text;
  node.style.left = `${layer.x}px`;
  node.style.top = `${layer.y}px`;
  node.style.width = `${layer.width}px`;
  node.style.height = `${layer.height}px`;
  node.style.fontSize = `${layer.fontSize}px`;
  node.style.fontFamily = layer.fontFamily;
  node.style.color = layer.color;
  return node;
}
