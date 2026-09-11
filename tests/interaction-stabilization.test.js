import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { applyGraphicsAction } from '../graphics-actions.js';
import { renderGraphic } from '../graphics-renderer.js';
import { importProjectToSessionSeed } from '../project-io.js';
import { createDefaultSession, getGraphicById } from '../session-model.js';
import {
  createDeduplicatedInputCommit,
  createPendingDesignerMutationBoundary,
  doesLayerContainProperties,
  getDesignerInteractionLayer,
  renderAuthenticatedAccountMenu,
  savePersistedProjectFromControls
} from '../view-controller.js';

test('Enter followed by blur commits a Designer field once', async () => {
  const input = { value: 'Updated field' };
  let commitCalls = 0;
  const commit = createDeduplicatedInputCommit(input, async () => {
    commitCalls += 1;
    return true;
  });

  const enterCommit = commit();
  const blurCommit = commit();
  assert.equal(blurCommit, false);
  assert.equal(await enterCommit, true);
  assert.equal(commitCalls, 1);

  input.value = 'Another value';
  assert.equal(await commit(), true);
  assert.equal(commitCalls, 2);
});

test('Save Show flushes an active Designer text edit before Project serialization', async () => {
  const session = createPersistedSession('save-active-designer-edit');
  const graphic = getGraphicById(session, session.activeDesignGraphicId);
  const layer = graphic.layers.find((item) => item.type === 'text');
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const boundary = createPendingDesignerMutationBoundary();
  let mutationCalls = 0;
  let pendingDraft = 'Committed before save';
  const saveRequests = [];

  async function commitPendingEdit() {
    if (pendingDraft !== null) {
      const text = pendingDraft;
      pendingDraft = null;
      mutationCalls += 1;
      boundary.track(Promise.resolve().then(() => applyGraphicsAction(session, {
        type: 'updateLayerProperties',
        graphicId: graphic.id,
        layerId: layer.id,
        properties: { text }
      })));
    }
    return boundary.flush();
  }

  const result = await savePersistedProjectFromControls(createSaveRefs(session), {
    getState: () => session
  }, {
    getSession: () => session,
    actions: { setProjectName: async () => true },
    commitPendingEdit,
    projectApi: {
      async saveProject(projectId, payload) {
        saveRequests.push({ projectId, payload: structuredClone(payload) });
        return { ok: true, project: { id: projectId, name: payload.name } };
      }
    }
  });

  assert.equal(result.ok, true);
  assert.equal(mutationCalls, 1);
  assert.equal(saveRequests.length, 1);
  assert.equal(saveRequests[0].payload.project.savedGraphics
    .find((item) => item.id === graphic.id).layers
    .find((item) => item.id === layer.id).text, 'Committed before save');

  const reopened = importProjectToSessionSeed(saveRequests[0].payload.project);
  assert.equal(reopened.ok, true);
  assert.equal(reopened.project.savedGraphics
    .find((item) => item.id === graphic.id).layers
    .find((item) => item.id === layer.id).text, 'Committed before save');
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);

  await commitPendingEdit();
  assert.equal(mutationCalls, 1);
});

test('Save Show waits for a blur-started Designer mutation and aborts when commit fails', async () => {
  const session = createPersistedSession('save-awaits-blur');
  const graphic = getGraphicById(session, session.activeDesignGraphicId);
  const layer = graphic.layers.find((item) => item.type === 'text');
  const boundary = createPendingDesignerMutationBoundary();
  let releaseMutation;
  let saveCalls = 0;

  boundary.track(new Promise((resolve) => {
    releaseMutation = () => {
      applyGraphicsAction(session, {
        type: 'updateLayerProperties',
        graphicId: graphic.id,
        layerId: layer.id,
        properties: { text: 'Blur committed' }
      });
      resolve(true);
    };
  }));

  const saving = savePersistedProjectFromControls(createSaveRefs(session), { getState: () => session }, {
    getSession: () => session,
    actions: { setProjectName: async () => true },
    commitPendingEdit: () => boundary.flush(),
    projectApi: {
      async saveProject() {
        saveCalls += 1;
        return { ok: true, project: { name: session.meta.projectName } };
      }
    }
  });

  await Promise.resolve();
  assert.equal(saveCalls, 0);
  releaseMutation();
  assert.equal((await saving).ok, true);
  assert.equal(saveCalls, 1);

  boundary.track(Promise.resolve(false));
  const failed = await savePersistedProjectFromControls(createSaveRefs(session), { getState: () => session }, {
    getSession: () => session,
    commitPendingEdit: () => boundary.flush(),
    projectApi: { async saveProject() { saveCalls += 1; } }
  });
  assert.equal(failed.code, 'pending_designer_edit_failed');
  assert.equal(saveCalls, 1);
});

test('Designer draft confirmation is scoped to the authoritative graphic and exact properties', () => {
  const session = createPersistedSession('designer-authority-check');
  const graphic = getGraphicById(session, session.activeDesignGraphicId);
  const layer = graphic.layers[0];

  assert.equal(doesLayerContainProperties(session, graphic.id, layer.id, { x: layer.x, text: layer.text }), true);
  assert.equal(doesLayerContainProperties(session, graphic.id, layer.id, { x: layer.x + 1 }), false);
  assert.equal(doesLayerContainProperties(session, 'missing-graphic', layer.id, { x: layer.x }), false);
});

test('Designer save boundary remains failed when transport settles without authoritative adoption', async () => {
  const boundary = createPendingDesignerMutationBoundary();
  boundary.track(Promise.resolve(false));
  assert.equal(await boundary.flush(), false);

  boundary.markFailed();
  assert.equal(await boundary.flush(), false);
  assert.equal(await boundary.flush(), true);
});

test('authenticated account menu is populated idempotently and Sign out runs once', async () => {
  const refs = createAccountMenuRefs();
  let signOutCalls = 0;
  let releaseSignOut;
  const appContext = {
    user: { email: 'tester@example.com' },
    onSignOut: () => {
      signOutCalls += 1;
      return new Promise((resolve) => {
        releaseSignOut = resolve;
      });
    }
  };

  assert.equal(renderAuthenticatedAccountMenu(refs, appContext), true);
  assert.equal(renderAuthenticatedAccountMenu(refs, appContext), true);
  assert.equal(refs.projectAccountMenu.hidden, false);
  assert.match(refs.projectAccountMenuPanel.innerHTML, /tester@example\.com/);
  assert.match(refs.projectAccountMenuPanel.innerHTML, /role="menuitem"/);
  assert.match(refs.projectAccountMenuPanel.innerHTML, />Sign out</);
  assert.equal(refs.signOutButton.listenerCount('click'), 1);

  const firstClick = refs.signOutButton.click();
  const secondClick = refs.signOutButton.click();
  assert.equal(signOutCalls, 1);
  releaseSignOut();
  await Promise.all([firstClick, secondClick]);
  assert.equal(signOutCalls, 1);
});

test('account Sign out clears protected app state through fail-closed bootstrap while Output stays separate', () => {
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

  assert.match(appSource, /async function signOutAuthenticatedApp\(\) \{[\s\S]*await signOut\(authenticatedAppContext\.client\);[\s\S]*authenticatedAppContext = null;[\s\S]*stopPublicPreviewApp\(\);[\s\S]*await bootApp\(\{ forceAuthConfig: true \}\);[\s\S]*\}/);
  assert.match(appSource, /function stopPublicPreviewApp\(\) \{[\s\S]*store\?\.destroy\?\.\(\);[\s\S]*store = null;/);
  assert.match(appSource, /if \(!authenticatedAppContext \|\| !\['designer', 'operator'\]\.includes\(route\?\.view\)\) return;/);
  assert.match(appSource, /onPublicOutput: \(\) => startPublicPreviewApp\(\)/);
});

test('pending drag coordinates survive click-away rerender without changing live snapshots', () => {
  const session = createPersistedSession('designer-drag-draft');
  const graphic = getGraphicById(session, session.activeDesignGraphicId);
  const layer = graphic.layers.find((item) => item.type === 'text');
  const original = { x: layer.x, y: layer.y };
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const dom = installRendererDom();

  try {
    const root = new FakeElement('div');
    const drafts = new Map([[layer.id, { x: original.x + 140, y: original.y + 80 }]]);
    renderGraphic(root, graphic, { interactive: true, layerDrafts: drafts });
    const renderedLayer = findByDataset(root, 'layerId', layer.id);

    assert.equal(renderedLayer.style.left, `${original.x + 140}px`);
    assert.equal(renderedLayer.style.top, `${original.y + 80}px`);
    assert.equal(layer.x, original.x);
    assert.equal(layer.y, original.y);

    assert.equal(applyGraphicsAction(session, {
      type: 'updateLayerProperties',
      graphicId: graphic.id,
      layerId: layer.id,
      properties: drafts.get(layer.id)
    }), true);
    assert.equal(layer.x, original.x + 140);
    assert.equal(layer.y, original.y + 80);
    assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
    assert.deepEqual(session.programGraphic, programBefore);
  } finally {
    dom.restore();
  }
});

test('Designer pointer completion is bound at window scope for release outside and pointer cancellation', () => {
  const source = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');

  assert.match(source, /window\.addEventListener\('pointerup', endLayerDrag\);/);
  assert.match(source, /window\.addEventListener\('pointercancel', endLayerDrag\);/);
  assert.match(source, /window\.removeEventListener\('pointercancel', endLayerDrag\);/);
});

test('Designer reselect uses the pending authoritative candidate and does not emit a no-move transform', () => {
  const session = createPersistedSession('designer-reselect-draft');
  const graphic = getGraphicById(session, session.activeDesignGraphicId);
  const layer = graphic.layers.find((item) => item.type === 'text');
  const draft = { x: layer.x + 180, y: layer.y + 90 };
  const effectiveLayer = getDesignerInteractionLayer(
    session,
    graphic.id,
    layer.id,
    new Map([[layer.id, draft]])
  );
  const source = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');

  assert.equal(effectiveLayer.x, draft.x);
  assert.equal(effectiveLayer.y, draft.y);
  assert.equal(layer.x === draft.x, false);
  assert.match(source, /const layer = getDesignerInteractionLayer\(latestSession, graphic\?\.id, layerId, pendingLayerDrafts\);/);
  assert.match(source, /const \{ graphicId, layerId, changed \} = dragState;[\s\S]*if \(!changed\) \{[\s\S]*return;[\s\S]*\}[\s\S]*commitLayerTransformDraft/);
});

test('inline text editing hides static text and renders the controlled draft once', () => {
  const session = createPersistedSession('designer-inline-text-draft');
  const graphic = getGraphicById(session, session.activeDesignGraphicId);
  const layer = graphic.layers.find((item) => item.type === 'text');
  const dom = installRendererDom();

  try {
    const root = new FakeElement('div');
    renderGraphic(root, graphic, {
      interactive: true,
      editingTextLayerId: layer.id,
      editingTextDraft: { graphicId: graphic.id, layerId: layer.id, text: 'One editing surface' }
    });
    const renderedLayer = findByDataset(root, 'layerId', layer.id);
    const staticText = renderedLayer.children.find((child) => child.classList.contains('graphic-text-content'));
    const editor = findByDataset(renderedLayer, 'textEditLayer', layer.id);
    const css = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');

    assert.equal(renderedLayer.classList.contains('is-editing-text'), true);
    assert.equal(staticText.textContent, layer.text);
    assert.equal(editor.value, 'One editing surface');
    assert.match(css, /\.graphic-layer--text\.is-editing-text \.graphic-text-content\s*\{[^}]*visibility:\s*hidden;/s);
    assert.equal(layer.text === 'One editing surface', false);
  } finally {
    dom.restore();
  }
});

function createPersistedSession(id) {
  const session = createDefaultSession(id);
  session.meta.persistedProjectId = 'project-one';
  session.meta.persistedProjectName = session.meta.projectName;
  session.meta.persistedProjectMode = 'account';
  return session;
}

function createSaveRefs(session) {
  return {
    projectNameInput: { value: session.meta.projectName },
    projectSaveButton: { hidden: false, disabled: false },
    projectSaveStatus: { textContent: '', dataset: {} },
    projectFileStatus: { textContent: '' }
  };
}

function createAccountMenuRefs() {
  const refs = {
    projectAccountMenu: { hidden: true },
    signOutButton: null
  };
  let markup = '';
  refs.projectAccountMenuPanel = {
    get innerHTML() {
      return markup;
    },
    set innerHTML(value) {
      markup = value;
      refs.signOutButton = createButton();
    },
    querySelector(selector) {
      return selector === '[data-project-account-sign-out]' ? refs.signOutButton : null;
    }
  };
  return refs;
}

function createButton() {
  const listeners = new Map();
  return {
    dataset: {},
    disabled: false,
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    },
    listenerCount(type) {
      return listeners.get(type)?.length || 0;
    },
    async click() {
      if (this.disabled) return;
      for (const listener of listeners.get('click') || []) await listener();
    }
  };
}

class FakeElement {
  constructor(tagName) {
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.dataset = {};
    this.style = {};
    this.attributes = new Map();
    this.listeners = new Map();
    this.classList = createClassList();
    this.textContent = '';
    this.value = '';
  }

  set className(value) {
    this.classList = createClassList(String(value).split(/\s+/).filter(Boolean));
  }

  get className() {
    return this.classList.toString();
  }

  set innerHTML(_value) {
    this.children = [];
  }

  appendChild(child) {
    this.children.push(child);
    return child;
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(listener);
  }

  getBoundingClientRect() {
    return { width: 1920, height: 1080 };
  }
}

function createClassList(initial = []) {
  const classes = new Set(initial);
  return {
    add(...names) {
      names.forEach((name) => classes.add(name));
    },
    contains(name) {
      return classes.has(name);
    },
    toggle(name, force) {
      if (force) classes.add(name);
      else classes.delete(name);
    },
    toString() {
      return [...classes].join(' ');
    }
  };
}

function findByDataset(root, key, value) {
  if (root?.dataset?.[key] === value) return root;
  for (const child of root?.children || []) {
    const match = findByDataset(child, key, value);
    if (match) return match;
  }
  return null;
}

function installRendererDom() {
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  globalThis.document = {
    createElement: (tagName) => new FakeElement(tagName),
    createElementNS: (_namespace, tagName) => new FakeElement(tagName)
  };
  globalThis.window = {
    requestAnimationFrame(callback) {
      callback();
    },
    addEventListener() {},
    removeEventListener() {}
  };
  return {
    restore() {
      globalThis.document = previousDocument;
      globalThis.window = previousWindow;
    }
  };
}
