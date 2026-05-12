import { renderGraphicById } from './graphics-renderer.js';
import { getViewLinks } from './router.js';
import { mountDesignerView, mountOperatorView, mountOutputView } from './views.js';

export function createViewController({ root, route, actions }) {
  if (route.view === 'operator') {
    return createOperatorController({ root, route, actions });
  }

  if (route.view === 'output') {
    return createOutputController({ root });
  }

  return createDesignerController({ root, route });
}

function createDesignerController({ root, route }) {
  const refs = mountDesignerView(root, {
    viewLinks: getViewLinks(route.sessionId)
  });

  return {
    render(session) {
      renderGraphicById(refs.previewRoot, session, session.previewGraphicId);
    }
  };
}

function createOperatorController({ root, route, actions }) {
  const refs = mountOperatorView(root, {
    viewLinks: getViewLinks(route.sessionId)
  });

  refs.takeButton.addEventListener('click', () => actions.takePreview());
  refs.clearProgramButton.addEventListener('click', () => actions.clearProgram());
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
      renderGraphicById(refs.previewRoot, session, session.previewGraphicId);
      renderGraphicById(refs.programRoot, session, session.programGraphicId);
    }
  };
}

function createOutputController({ root }) {
  const refs = mountOutputView(root);

  return {
    render(session) {
      renderGraphicById(refs.outputRoot, session, session.programGraphicId);
    }
  };
}

function renderGraphicBin(root, session, actions) {
  root.innerHTML = '';

  session.graphics.forEach((graphic) => {
    const button = document.createElement('button');
    button.className = 'graphic-bin-item';
    button.type = 'button';
    button.textContent = graphic.name;
    button.classList.toggle('is-selected', graphic.id === session.previewGraphicId);
    button.addEventListener('click', () => actions.setPreviewGraphic(graphic.id));
    root.appendChild(button);
  });
}
