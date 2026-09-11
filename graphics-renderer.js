import { getGraphicById } from './session-model.js';

const stageScaleBindings = new WeakMap();

export function renderGraphic(root, graphic, options = {}) {
  const settings = {
    selectedLayerId: null,
    interactive: false,
    assets: null,
    onLayerPointerDown: null,
    onResizeHandlePointerDown: null,
    onRotationHandlePointerDown: null,
    onCanvasPointerDown: null,
    editingTextLayerId: null,
    onTextLayerDoubleClick: null,
    onTextEditInput: null,
    onTextEditExit: null,
    editingTextDraft: null,
    layerDrafts: null,
    showSafeMargins: false,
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
    const layerDraft = settings.layerDrafts?.get?.(layer.id);
    const renderedLayer = layerDraft ? { ...layer, ...layerDraft } : layer;
    if (layer.type === 'text') {
      stage.appendChild(renderTextLayer(renderedLayer, settings));
      return;
    }
    if (layer.type === 'rectangle') {
      stage.appendChild(renderRectangleLayer(renderedLayer, settings));
      return;
    }
    if (layer.type === 'star') {
      stage.appendChild(renderStarLayer(renderedLayer, settings));
      return;
    }
    if (layer.type === 'image') {
      stage.appendChild(renderImageLayer(renderedLayer, settings));
    }
  });

  if (settings.interactive && settings.showSafeMargins) {
    stage.appendChild(renderSafeMarginsOverlay());
  }

  if (settings.interactive && typeof settings.onCanvasPointerDown === 'function') {
    viewport.addEventListener('pointerdown', (event) => {
      if (!isEmptyCanvasPointerTarget(event.target)) return;
      settings.onCanvasPointerDown(event);
    });
  }

  viewport.appendChild(stage);
  root.appendChild(viewport);
  bindStageScale(root, stage, graphic);
}

function renderSafeMarginsOverlay() {
  const overlay = document.createElement('div');
  overlay.className = 'graphic-safe-margins';
  overlay.setAttribute('aria-hidden', 'true');

  const actionSafe = document.createElement('div');
  actionSafe.className = 'graphic-safe-margin graphic-safe-margin--action';
  overlay.appendChild(actionSafe);

  const titleSafe = document.createElement('div');
  titleSafe.className = 'graphic-safe-margin graphic-safe-margin--title';
  overlay.appendChild(titleSafe);

  return overlay;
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
  applyLayerTransform(node, layer);
  node.style.opacity = String(layer.opacity);

  const content = document.createElement('div');
  content.className = 'graphic-text-content';
  content.textContent = layer.text;
  content.style.fontSize = `${layer.fontSize}px`;
  content.style.fontFamily = layer.fontFamily;
  content.style.fontWeight = layer.fontWeight || '700';
  content.style.fontStyle = layer.fontStyle || 'normal';
  content.style.textAlign = layer.textAlign || 'left';
  content.style.color = layer.color;
  content.style.webkitTextStroke = `${Math.max(0, Number(layer.strokeWidth) || 0)}px ${layer.strokeColor || '#000000'}`;
  content.style.textStroke = `${Math.max(0, Number(layer.strokeWidth) || 0)}px ${layer.strokeColor || '#000000'}`;
  node.appendChild(content);

  node.classList.toggle('is-interactive', settings.interactive);
  node.classList.toggle('is-selected', layer.id === settings.selectedLayerId);
  node.classList.toggle('is-editing-text', layer.id === settings.editingTextLayerId);

  if (settings.interactive && typeof settings.onLayerPointerDown === 'function') {
    node.addEventListener('pointerdown', (event) => {
      if (event.detail > 1 && typeof settings.onTextLayerDoubleClick === 'function') {
        event.preventDefault();
        event.stopPropagation();
        settings.onTextLayerDoubleClick(event, layer.id);
        return;
      }
      settings.onLayerPointerDown(event, layer.id);
    });
  }
  if (settings.interactive && typeof settings.onTextLayerDoubleClick === 'function') {
    node.addEventListener('dblclick', (event) => {
      event.preventDefault();
      event.stopPropagation();
      settings.onTextLayerDoubleClick(event, layer.id);
    });
  }

  if (layer.id === settings.editingTextLayerId) {
    const editingLayer = settings.editingTextDraft?.layerId === layer.id
      ? { ...layer, text: settings.editingTextDraft.text }
      : layer;
    node.appendChild(renderTextEditingOverlay(editingLayer, settings));
  } else {
    appendResizeHandles(node, layer, settings);
  }

  return node;
}

function renderTextEditingOverlay(layer, settings) {
  const textarea = document.createElement('textarea');
  textarea.className = 'graphic-text-edit-overlay';
  textarea.dataset.textEditLayer = layer.id;
  textarea.value = layer.text || '';
  textarea.setAttribute('aria-label', 'Edit text layer');
  textarea.spellcheck = false;
  textarea.style.fontSize = `${layer.fontSize}px`;
  textarea.style.fontFamily = layer.fontFamily;
  textarea.style.fontWeight = layer.fontWeight || '700';
  textarea.style.fontStyle = layer.fontStyle || 'normal';
  textarea.style.textAlign = layer.textAlign || 'left';
  textarea.style.color = layer.color;
  textarea.style.webkitTextStroke = `${Math.max(0, Number(layer.strokeWidth) || 0)}px ${layer.strokeColor || '#000000'}`;
  textarea.style.textStroke = `${Math.max(0, Number(layer.strokeWidth) || 0)}px ${layer.strokeColor || '#000000'}`;
  textarea.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
  });
  textarea.addEventListener('dblclick', (event) => {
    event.stopPropagation();
  });
  textarea.addEventListener('input', () => {
    settings.onTextEditInput?.(layer.id, textarea.value);
  });
  textarea.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key !== 'Escape') return;
    event.preventDefault();
    settings.onTextEditExit?.(layer.id, textarea.value);
  });
  textarea.addEventListener('blur', () => {
    settings.onTextEditExit?.(layer.id, textarea.value);
  });

  return textarea;
}

function renderRectangleLayer(layer, settings) {
  const node = document.createElement('div');
  node.className = 'graphic-layer graphic-layer--rectangle';
  node.dataset.layerId = layer.id;
  node.style.left = `${layer.x}px`;
  node.style.top = `${layer.y}px`;
  node.style.width = `${layer.width}px`;
  node.style.height = `${layer.height}px`;
  applyLayerTransform(node, layer);
  node.style.background = layer.fill;
  node.style.opacity = String(layer.opacity);
  node.style.borderRadius = `${layer.borderRadius || 0}px`;
  node.style.border = `${Math.max(0, Number(layer.strokeWidth) || 0)}px solid ${layer.strokeColor || '#ffffff'}`;
  node.style.boxSizing = 'border-box';
  node.classList.toggle('is-interactive', settings.interactive);
  node.classList.toggle('is-selected', layer.id === settings.selectedLayerId);

  if (settings.interactive && typeof settings.onLayerPointerDown === 'function') {
    node.addEventListener('pointerdown', (event) => settings.onLayerPointerDown(event, layer.id));
  }

  appendResizeHandles(node, layer, settings);

  return node;
}

function renderStarLayer(layer, settings) {
  const node = document.createElement('div');
  node.className = 'graphic-layer graphic-layer--star';
  node.dataset.layerId = layer.id;
  node.style.left = `${layer.x}px`;
  node.style.top = `${layer.y}px`;
  node.style.width = `${layer.width}px`;
  node.style.height = `${layer.height}px`;
  applyLayerTransform(node, layer);
  node.style.opacity = String(layer.opacity);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('graphic-star-content');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');

  const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  polygon.setAttribute('points', getStarPolygonPoints(layer.points));
  polygon.setAttribute('fill', layer.fill || '#eab308');
  polygon.setAttribute('stroke', layer.strokeColor || '#ffffff');
  polygon.setAttribute('stroke-width', String(Math.max(0, Number(layer.strokeWidth) || 0)));
  polygon.setAttribute('stroke-linejoin', 'round');
  polygon.setAttribute('vector-effect', 'non-scaling-stroke');
  svg.appendChild(polygon);
  node.appendChild(svg);

  node.classList.toggle('is-interactive', settings.interactive);
  node.classList.toggle('is-selected', layer.id === settings.selectedLayerId);

  if (settings.interactive && typeof settings.onLayerPointerDown === 'function') {
    node.addEventListener('pointerdown', (event) => settings.onLayerPointerDown(event, layer.id));
  }

  appendResizeHandles(node, layer, settings);

  return node;
}

function renderImageLayer(layer, settings) {
  const node = document.createElement('div');
  node.className = 'graphic-layer graphic-layer--image';
  node.dataset.layerId = layer.id;
  node.style.left = `${layer.x}px`;
  node.style.top = `${layer.y}px`;
  node.style.width = `${layer.width}px`;
  node.style.height = `${layer.height}px`;
  applyLayerTransform(node, layer);
  node.style.opacity = String(layer.opacity);

  const asset = getAssetById(settings.assets, layer.assetId);
  if (asset?.dataUrl) {
    const image = document.createElement('img');
    image.className = 'graphic-image-content';
    image.src = asset.dataUrl;
    image.alt = asset.fileName || '';
    image.draggable = false;
    image.style.objectFit = layer.objectFit || 'contain';
    node.appendChild(image);
  } else if (settings.interactive) {
    const missing = document.createElement('div');
    missing.className = 'graphic-missing-asset';
    missing.textContent = 'Missing image asset';
    node.appendChild(missing);
  }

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
  if (!['text', 'rectangle', 'image', 'star'].includes(layer.type)) return;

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

  const rotationButton = document.createElement('button');
  rotationButton.className = 'rotation-handle';
  rotationButton.type = 'button';
  rotationButton.dataset.rotationHandle = 'true';
  rotationButton.setAttribute('aria-label', 'Rotate layer');
  if (typeof settings.onRotationHandlePointerDown === 'function') {
    rotationButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      settings.onRotationHandlePointerDown(event, layer.id);
    });
  }
  node.appendChild(rotationButton);
}

function applyLayerTransform(node, layer) {
  const rotation = Number(layer.rotation) || 0;
  const skewX = isSkewSupportedLayer(layer) ? Number(layer.skewX) || 0 : 0;
  const skewY = isSkewSupportedLayer(layer) ? Number(layer.skewY) || 0 : 0;
  const transforms = [
    rotation ? `rotate(${rotation}deg)` : '',
    skewX ? `skewX(${skewX}deg)` : '',
    skewY ? `skewY(${skewY}deg)` : ''
  ].filter(Boolean);
  node.style.transformOrigin = 'center center';
  if (transforms.length) node.style.transform = transforms.join(' ');
}

function isSkewSupportedLayer(layer) {
  return layer?.type === 'rectangle' || layer?.type === 'star';
}

function getStarPolygonPoints(rawPoints) {
  const points = [3, 4, 5, 6].includes(Number(rawPoints)) ? Number(rawPoints) : 5;
  const innerRadius = points === 4 ? 0.28 : 0.46;
  const vertices = [];
  const totalVertices = points * 2;

  for (let index = 0; index < totalVertices; index += 1) {
    const radius = index % 2 === 0 ? 46 : 46 * innerRadius;
    const angle = (-90 + (index * 180 / points)) * Math.PI / 180;
    vertices.push(`${(50 + Math.cos(angle) * radius).toFixed(2)},${(50 + Math.sin(angle) * radius).toFixed(2)}`);
  }

  return vertices.join(' ');
}

export function isEmptyCanvasPointerTarget(target) {
  return Boolean(
    target?.classList?.contains('stage-viewport')
    || target?.classList?.contains('graphic-stage')
  );
}

function getAssetById(assets, assetId) {
  if (!assets || !assetId) return null;
  if (Array.isArray(assets)) return assets.find((asset) => asset.id === assetId) || null;
  return assets[assetId] || null;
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
