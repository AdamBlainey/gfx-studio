import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  createDesignerStarterGraphic,
  getDesignerStarterPresets
} from '../designer-starter-presets.js';
import { applyGraphicsAction } from '../graphics-actions.js';
import { importProjectToSessionSeed, serializeProject } from '../project-io.js';
import {
  createProjectInsertRow,
  createProjectSummary,
  handleProjectPersistenceRequest,
  sanitizeProjectDocument
} from '../project-persistence.js';
import {
  addGatewayNewShow,
  addImportedGatewayShow,
  createGatewayShowExportPayload,
  createGatewayShowListFromSession,
  deleteGatewayShow,
  duplicateGatewayShow,
  getPersistedGatewayShowsViewModel,
  getPersistedGatewayShowsLoadingViewModel,
  getNextPersistedUntitledShowName,
  getGatewayShowSessionSeed,
  getGatewayShowsViewModel,
  renameGatewayShow,
  syncGatewayActiveShowFromSession
} from '../gateway-show-model.js';
import {
  getRouteFromUrl,
  getValidViews,
  getViewLinks,
  normalizeView,
  shouldHandleInternalNavigationEvent
} from '../router.js';
import {
  createSessionStore,
  doesAuthoritativeStateContainActionResult,
  getRemoteSnapshotAdoptionResult,
  shouldApplyRemoteSnapshot
} from '../session-store.js';
import { isEmptyCanvasPointerTarget } from '../graphics-renderer.js';
import { createDefaultAccentStripLayer, createDefaultBadgeLayer, createDefaultImageLayer, createDefaultPillLayer, createDefaultRectangleLayer, createDefaultSession as createDefaultSessionModel, createDefaultStarLayer, createDefaultTextLayer, getDefaultBrandSettings, getGraphicById, getRundownItemById, repairBrandSettings, repairSessionState } from '../session-model.js';
import {
  createGraphicLibraryCreatePayload,
  activateDesignerAddToSequence,
  bindDesignerAddToSequenceControl,
  createImageLayerFromAsset,
  getDesignerBrandViewModel,
  getDesignerAddToSequenceViewModel,
  getDefaultImageLayerBounds,
  getDesignerStarterPresetViewModel,
  getDesignerLayerStackLayers,
  getDesignerLayerStackPointerDropTarget,
  getLayerRowViewModel,
  getLayerVisualType,
  getGraphicLibraryViewModel,
  handleDesignerLayerRowDelete,
  handleDesignerLayerStackReorder,
  handleDesignerKeyboardShortcut,
  createDesignerUndoSnapshot,
  applyProjectImportText,
  applyPersistedProjectImportText,
  commitProjectNameInputBeforeSave,
  createProjectExportPayload,
  createProjectSaveRequestPayload,
  getProjectExportFileName,
  getProjectNameViewModel,
  createPastedDesignerLayerPayload,
  handleDesignerBrandCommand,
  handleDesignerToolbarSwatchSelection,
  handleDesignerToolbarFieldChange,
  createGatewayNewShowSeed,
  getOperatorGraphicBinViewModel,
  getGatewayShowViewModel,
  getOperatorRundownManagementViewModel,
  getOperatorRundownViewModel,
  getGraphicVisualSummary,
  getGraphicThumbnailViewModel,
  getGenericThumbnailKind,
  getLayerVisualKind,
  getOutputRenderState,
  getProjectDirtyFingerprint,
  getProjectSaveStatusViewModel,
  getPreviewSnapshotStatus,
  getProgramSnapshotStatus,
  getOperatorRundownItemIdForNumberKey,
  getNextOperatorRundownItemId,
  getOperatorRundownDragReorderSteps,
  getOperatorRundownPointerDropTarget,
  handleGraphicLibraryCommand,
  handleOperatorKeyboardShortcut,
  handleOperatorGraphicBinCommand,
  handleOperatorRundownCommand,
  isRepeatedTextLayerEditGesture,
  isKeyboardShortcutSuppressed,
  renderOperatorGraphicBinMarkup,
  renderOperatorRundownManagementMarkup,
  renderOperatorRundownMarkup,
  renderOperatorShortcutHelpMarkup,
  renderGatewayShowListMarkup,
  renderGraphicLibraryMarkup,
  renderDesignerElementsMarkup,
  renderDesignerBrandCardMarkup,
  updateDesignerAddToSequenceControl,
  getDesignerImageBinViewModel,
  renderDesignerImageBinMarkup,
  renderDesignerContextToolbarMarkup,
  renderLayerInspector,
  getPersistedAuthoringRestoreMessage,
  runOperatorRundownCommand,
  runOperatorRundownDragReorder
} from '../view-controller.js';
import { mountDesignerView, mountGatewayView, mountOperatorView, mountOutputView } from '../views.js';

function getLayerIds(session, graphicId = 'lower-third-demo') {
  return getGraphicById(session, graphicId).layers.map((layer) => layer.id);
}

function createDefaultSession(sessionId = 'demo') {
  const session = createDefaultSessionModel(sessionId);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'lower-third-demo',
    item: { id: 'rundown-item-lower-third-demo' }
  });
  applyGraphicsAction(session, {
    type: 'loadRundownItemToPreview',
    rundownItemId: 'rundown-item-lower-third-demo'
  });
  return session;
}

function createMemoryLocalStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
    clear() {
      values.clear();
    }
  };
}

function installBrowserSessionStoreMocks(t, options = {}) {
  const originalWindow = globalThis.window;
  const originalLocalStorage = globalThis.localStorage;
  const originalFetch = globalThis.fetch;
  const originalEventSource = globalThis.EventSource;
  const calls = {
    fetch: [],
    eventSource: [],
    eventSourceClosed: 0,
    intervals: 0
  };
  const storage = createMemoryLocalStorage();
  const fetchImpl = options.fetchImpl || (async (url) => {
    calls.fetch.push(String(url));
    return {
      ok: true,
      json: async () => ({
        revision: 0,
        state: createDefaultSessionModel(options.sessionId || 'deferred-session')
      })
    };
  });
  class MockEventSource {
    constructor(url) {
      calls.eventSource.push(String(url));
    }
    addEventListener() {}
    close() {
      calls.eventSourceClosed += 1;
    }
  }

  globalThis.localStorage = storage;
  globalThis.fetch = fetchImpl;
  globalThis.EventSource = MockEventSource;
  globalThis.window = {
    location: { href: 'http://localhost:8000/?view=gateway&session=test' },
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: (...args) => {
      calls.intervals += 1;
      return globalThis.setInterval(...args);
    },
    clearInterval: globalThis.clearInterval,
    EventSource: MockEventSource
  };

  t.after(() => {
    globalThis.window = originalWindow;
    globalThis.localStorage = originalLocalStorage;
    globalThis.fetch = originalFetch;
    globalThis.EventSource = originalEventSource;
  });

  return { calls, storage };
}

function createTestImageAsset(overrides = {}) {
  return {
    id: 'asset-logo',
    type: 'image',
    fileName: 'logo.png',
    mimeType: 'image/png',
    dataUrl: 'data:image/png;base64,abc123',
    width: 1200,
    height: 600,
    createdAt: '2026-05-14T00:00:00.000Z',
    ...overrides
  };
}

function addTestImage(session, overrides = {}) {
  return applyGraphicsAction(session, {
    type: 'addImageAssetAndLayer',
    graphicId: overrides.graphicId || 'lower-third-demo',
    asset: createTestImageAsset(overrides.asset),
    layer: {
      id: 'image-layer-logo',
      x: 160,
      y: 160,
      width: 600,
      height: 300,
      ...overrides.layer
    }
  });
}

function addSecondGraphic(session, overrides = {}) {
  assert.equal(applyGraphicsAction(session, {
    type: 'createGraphic',
    graphic: {
      id: 'second-graphic',
      name: 'Second Graphic',
      ...overrides
    }
  }), true);

  return getGraphicById(session, overrides.id || 'second-graphic');
}

function addNumberedGraphics(session, count) {
  for (let index = 2; index <= count; index += 1) {
    assert.equal(applyGraphicsAction(session, {
      type: 'createGraphic',
      graphic: {
        id: `graphic-${index}`,
        name: `Graphic ${index}`,
        layers: [{
          id: `text-${index}`,
          type: 'text',
          text: `Graphic ${index}`,
          x: 10,
          y: 10,
          width: 500,
          height: 80,
          fontSize: 42,
          color: '#ffffff'
        }]
      }
    }), true);
  }
}

function createLibraryActions(session) {
  return {
    createGraphic: (graphic) => applyGraphicsAction(session, { type: 'createGraphic', graphic }),
    renameGraphic: (graphicId, name) => applyGraphicsAction(session, { type: 'renameGraphic', graphicId, name }),
    setGraphicIncludeInShow: (graphicId, includeInShow) => applyGraphicsAction(session, {
      type: 'setGraphicIncludeInShow',
      graphicId,
      includeInShow
    }),
    duplicateGraphic: (graphicId) => applyGraphicsAction(session, { type: 'duplicateGraphic', graphicId }),
    deleteGraphic: (graphicId) => applyGraphicsAction(session, { type: 'deleteGraphic', graphicId }),
    setActiveDesignGraphic: (graphicId) => applyGraphicsAction(session, { type: 'setActiveDesignGraphic', graphicId })
  };
}

function createBrandActions(session) {
  return {
    updateBrandTypography: (properties) => applyGraphicsAction(session, {
      type: 'updateBrandTypography',
      properties
    }),
    updateBrandElementDefault: (elementType, color) => applyGraphicsAction(session, {
      type: 'updateBrandElementDefault',
      elementType,
      color
    }),
    applyBrandColorToSelectedLayer: (graphicId, layerId, colorKey) => applyGraphicsAction(session, {
      type: 'applyBrandColorToSelectedLayer',
      graphicId,
      layerId,
      colorKey
    })
  };
}

function createOperatorActions(session) {
  return {
    loadGraphicToPreview: (graphicId) => applyGraphicsAction(session, { type: 'loadGraphicToPreview', graphicId }),
    addGraphicToRundown: (graphicId, item) => applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId, item }),
    removeRundownItem: (rundownItemId) => applyGraphicsAction(session, { type: 'removeRundownItem', rundownItemId }),
    duplicateRundownItem: (rundownItemId) => applyGraphicsAction(session, { type: 'duplicateRundownItem', rundownItemId }),
    reorderRundownItem: (rundownItemId, direction) => applyGraphicsAction(session, { type: 'reorderRundownItem', rundownItemId, direction }),
    selectRundownItem: (rundownItemId) => applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId }),
    loadRundownItemToPreview: (rundownItemId) => applyGraphicsAction(session, { type: 'loadRundownItemToPreview', rundownItemId }),
    readNextRundownItemToPreview: () => applyGraphicsAction(session, { type: 'readNextRundownItemToPreview' }),
    takePreview: () => applyGraphicsAction(session, { type: 'takePreview' }),
    swapPreviewProgram: () => applyGraphicsAction(session, { type: 'swapPreviewProgram' }),
    clearPreviewGraphic: () => applyGraphicsAction(session, { type: 'clearPreviewGraphic' }),
    clearProgramGraphic: () => applyGraphicsAction(session, { type: 'clearProgramGraphic' }),
    clearBoth: () => applyGraphicsAction(session, { type: 'clearBoth' })
  };
}

function createProjectApiResponseRecorder() {
  return {
    status: null,
    payload: null,
    sendJson(_response, status, payload) {
      this.status = status;
      this.payload = payload;
      return payload;
    }
  };
}

function createProjectApiRequest(method = 'GET') {
  return {
    method,
    headers: {
      authorization: 'Bearer test-token'
    }
  };
}

function createMockProjectSupabase(rows = [], options = {}) {
  const calls = [];
  const tableRows = [...rows];
  const inviteRow = Object.hasOwn(options, 'inviteRow')
    ? options.inviteRow
    : { email: 'tester@example.com', status: 'invited', expires_at: null, accepted_at: null };

  function createBuilder(table) {
    const builder = {
      table,
      filters: [],
      selected: '',
      insertPayload: null,
      updatePayload: null,
      maybeSingleRequested: false,
      singleRequested: false,
      select(value) {
        this.selected = value;
        return this;
      },
      eq(column, value) {
        this.filters.push({ type: 'eq', column, value });
        return this;
      },
      is(column, value) {
        this.filters.push({ type: 'is', column, value });
        return this;
      },
      order(column, options) {
        this.orderBy = { column, options };
        return Promise.resolve({ data: tableRows, error: null });
      },
      insert(payload) {
        this.insertPayload = payload;
        calls.push({ type: 'insert', table, payload });
        return this;
      },
      update(payload) {
        this.updatePayload = payload;
        calls.push({ type: 'update', table, payload, builder: this });
        return this;
      },
      single() {
        this.singleRequested = true;
        const inserted = {
          id: 'project-created',
          created_at: '2026-07-06T00:00:00.000Z',
          updated_at: '2026-07-06T00:00:00.000Z',
          last_opened_at: null,
          archived_at: null,
          ...this.insertPayload
        };
        return Promise.resolve({ data: inserted, error: null });
      },
      maybeSingle() {
        this.maybeSingleRequested = true;
        if (table === 'beta_invites') {
          return Promise.resolve({
            data: inviteRow,
            error: options.inviteError || null
          });
        }
        const idFilter = this.filters.find((filter) => filter.column === 'id')?.value;
        const ownerFilter = this.filters.find((filter) => filter.column === 'owner_user_id')?.value;
        const row = tableRows.find((candidate) => (
          (!idFilter || candidate.id === idFilter) &&
          (!ownerFilter || candidate.owner_user_id === ownerFilter)
        ));

        if (!row) return Promise.resolve({ data: null, error: null });

        return Promise.resolve({
          data: {
            ...row,
            ...this.updatePayload
          },
          error: null
        });
      }
    };

    calls.push({ type: 'from', table, builder });
    return builder;
  }

  return {
    calls,
    auth: {
      async getUser() {
        if (options.authError) {
          return { data: { user: null }, error: options.authError };
        }
        return {
          data: {
            user: options.authUser || {
              id: 'auth-user-1',
              email: 'tester@example.com'
            }
          },
          error: null
        };
      }
    },
    from: createBuilder
  };
}

test('Pass 14B project sanitation strips authority and live runtime fields', () => {
  const result = sanitizeProjectDocument({
    name: '  Friday Show  ',
    owner_user_id: 'client-owner',
    ownerUserId: 'client-owner',
    projectId: 'client-project',
    outputToken: 'secret-output-token',
    output_token_hash: 'secret-output-hash',
    auth: { accessToken: 'secret' },
    invite: { email: 'tester@example.com' },
    admin: { token: 'admin-secret' },
    operatorPreviewGraphic: { id: 'preview' },
    programGraphic: { id: 'program' },
    outputState: { live: true },
    selectedLayerId: 'text-1',
    undoStack: [{ id: 'old-state' }],
    clipboard: { copiedLayer: 'text-1' },
    savedGraphics: [{
      id: 'graphic-one',
      name: 'Lower Third',
      layers: [{
        id: 'text-1',
        type: 'text',
        text: 'Hello',
        metadata: {
          outputToken: 'nested-secret'
        }
      }]
    }],
    operatorSequences: [{
      id: 'main',
      name: 'Main',
      items: [
        { id: 'row-1', graphicId: 'graphic-one' },
        { id: 'row-2', graphicId: 'missing-graphic' }
      ],
      metadata: {
        ownerUserId: 'nested-owner'
      }
    }],
    metadata: {
      outputTokenHash: 'nested-token-hash'
    }
  });

  assert.equal(result.ok, true);
  assert.equal(result.project.name, 'Friday Show');
  assert.equal(result.project.operatorSequences[0].items.length, 1);
  assert.equal(result.project.operatorSequences[0].items[0].graphicId, 'graphic-one');

  const serialized = JSON.stringify(result.project);
  assert.equal(serialized.includes('client-owner'), false);
  assert.equal(serialized.includes('secret-output-token'), false);
  assert.equal(serialized.includes('secret-output-hash'), false);
  assert.equal(serialized.includes('nested-secret'), false);
  assert.equal(serialized.includes('preview'), false);
  assert.equal(serialized.includes('program'), false);
  assert.equal(serialized.includes('tester@example.com'), false);
});

test('Pass 14B project sanitation rejects unsafe embedded assets and oversized documents', () => {
  const unsupportedAsset = sanitizeProjectDocument({
    name: 'Unsafe Asset',
    assets: {
      logo: {
        id: 'logo',
        type: 'image',
        mimeType: 'image/svg+xml',
        dataUrl: 'data:image/svg+xml;base64,PHN2Zy8+'
      }
    },
    assetOrder: ['logo']
  });

  const oversized = sanitizeProjectDocument({
    name: 'Huge Show',
    savedGraphics: [{
      id: 'graphic-one',
      name: 'Huge Graphic',
      layers: [{
        id: 'text-one',
        type: 'text',
        text: 'x'.repeat(5 * 1024 * 1024 + 1)
      }]
    }]
  });

  assert.equal(unsupportedAsset.ok, false);
  assert.equal(unsupportedAsset.status, 400);
  assert.equal(unsupportedAsset.code, 'unsupported_asset');
  assert.equal(oversized.ok, false);
  assert.equal(oversized.status, 413);
  assert.equal(oversized.code, 'project_too_large');
});

test('Pass 14B project summaries omit full Project JSON', () => {
  const summary = createProjectSummary({
    id: 'project-one',
    name: 'Show One',
    schema_version: 1,
    source: 'created',
    updated_at: '2026-07-06T00:00:00.000Z',
    last_opened_at: null,
    project_json: {
      name: 'Show One',
      savedGraphics: [{ id: 'graphic-one', name: 'One' }],
      operatorSequences: [{ id: 'main', items: [{ id: 'row-one', graphicId: 'graphic-one' }] }],
      assets: {
        logo: {
          id: 'logo',
          type: 'image',
          mimeType: 'image/png'
        }
      }
    }
  });

  assert.deepEqual(summary, {
    id: 'project-one',
    name: 'Show One',
    schemaVersion: 1,
    source: 'created',
    updatedAt: '2026-07-06T00:00:00.000Z',
    lastOpenedAt: null,
    graphicCount: 1,
    sequenceCount: 1,
    assetCount: 1
  });
  assert.equal('project_json' in summary, false);
  assert.equal('project' in summary, false);
});

test('Pass 14B Project API rejects missing auth before disabled persistence response', async () => {
  const recorder = createProjectApiResponseRecorder();

  await handleProjectPersistenceRequest(
    { method: 'GET', headers: {} },
    {},
    new URL('http://localhost/api/projects'),
    {
      env: {
        PROJECT_PERSISTENCE_ENABLED: 'false',
        AUTH_REQUIRED: 'true',
        SUPABASE_URL: 'https://example.supabase.co',
        SUPABASE_PUBLISHABLE_KEY: 'public-key',
        SUPABASE_SECRET_KEY: 'secret-key'
      },
      supabaseClient: createMockProjectSupabase(),
      sendJson: recorder.sendJson.bind(recorder),
      readJsonBody: async () => ({})
    }
  );

  assert.equal(recorder.status, 401);
  assert.equal(recorder.payload.code, 'auth_required');
});

test('Pass 14B Project API creates owned rows from authenticated user id', async () => {
  const recorder = createProjectApiResponseRecorder();
  const supabase = createMockProjectSupabase();

  await handleProjectPersistenceRequest(
    createProjectApiRequest('POST'),
    {},
    new URL('http://localhost/api/projects'),
    {
      env: {
        PROJECT_PERSISTENCE_ENABLED: 'true',
        AUTH_REQUIRED: 'true',
        SUPABASE_URL: 'https://example.supabase.co',
        SUPABASE_PUBLISHABLE_KEY: 'public-key',
        SUPABASE_SECRET_KEY: 'secret-key'
      },
      supabaseClient: supabase,
      sendJson: recorder.sendJson.bind(recorder),
      readJsonBody: async () => ({
        name: 'Owned Show',
        owner_user_id: 'client-owner',
        project: {
          name: 'Owned Show',
          owner_user_id: 'client-owner',
          outputToken: 'secret',
          savedGraphics: [{ id: 'graphic-one', name: 'Graphic One' }]
        }
      })
    }
  );

  const insertCall = supabase.calls.find((call) => call.type === 'insert');
  const insertedJson = JSON.stringify(insertCall.payload.project_json);

  assert.equal(recorder.status, 201);
  assert.equal(insertCall.payload.owner_user_id, 'auth-user-1');
  assert.equal(insertCall.payload.owner_user_id === 'client-owner', false);
  assert.equal(insertedJson.includes('client-owner'), false);
  assert.equal(insertedJson.includes('secret'), false);
});

test('Pass 14B Project API owner-scopes open and update queries', async () => {
  const projectRow = createProjectInsertRow({
    ownerUserId: 'auth-user-1',
    name: 'Owned Show',
    project: sanitizeProjectDocument({
      name: 'Owned Show',
      savedGraphics: [{ id: 'graphic-one', name: 'Graphic One' }]
    }).project,
    schemaVersion: 1,
    source: 'created',
    documentBytes: 200
  });
  const supabase = createMockProjectSupabase([{
    id: 'project-one',
    created_at: '2026-07-06T00:00:00.000Z',
    updated_at: '2026-07-06T00:00:00.000Z',
    last_opened_at: null,
    archived_at: null,
    ...projectRow
  }]);
  const openRecorder = createProjectApiResponseRecorder();
  const saveRecorder = createProjectApiResponseRecorder();
  const env = {
    PROJECT_PERSISTENCE_ENABLED: 'true',
    AUTH_REQUIRED: 'true',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'public-key',
    SUPABASE_SECRET_KEY: 'secret-key'
  };

  await handleProjectPersistenceRequest(
    createProjectApiRequest('GET'),
    {},
    new URL('http://localhost/api/projects/project-one'),
    {
      env,
      supabaseClient: supabase,
      sendJson: openRecorder.sendJson.bind(openRecorder),
      readJsonBody: async () => ({})
    }
  );

  await handleProjectPersistenceRequest(
    createProjectApiRequest('PUT'),
    {},
    new URL('http://localhost/api/projects/project-one'),
    {
      env,
      supabaseClient: supabase,
      sendJson: saveRecorder.sendJson.bind(saveRecorder),
      readJsonBody: async () => ({
        name: 'Renamed Owned Show',
        project: {
          name: 'Renamed Owned Show',
          programGraphic: { id: 'live' },
          savedGraphics: [{ id: 'graphic-one', name: 'Graphic One' }]
        }
      })
    }
  );

  const projectBuilders = supabase.calls
    .filter((call) => call.type === 'from' && call.table === 'projects')
    .map((call) => call.builder);
  const scopedBuilders = projectBuilders.filter((builder) => (
    builder.filters.some((filter) => filter.column === 'owner_user_id' && filter.value === 'auth-user-1')
  ));

  assert.equal(openRecorder.status, 200);
  assert.equal(saveRecorder.status, 200);
  assert.ok(scopedBuilders.length >= 2);
});

function getOperatorRowStatusMap(session) {
  return Object.fromEntries(getOperatorRundownViewModel(session).items.map((item) => [
    item.id,
    {
      preview: item.previewLoaded,
      program: item.programTaken,
      selected: item.selected
    }
  ]));
}

function createAsyncOperatorActions(session) {
  const actions = createOperatorActions(session);
  return Object.fromEntries(Object.entries(actions).map(([name, action]) => [
    name,
    async (...args) => {
      await Promise.resolve();
      return action(...args);
    }
  ]));
}

function createKeyboardEvent(key, overrides = {}) {
  return {
    key,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    target: { tagName: 'body' },
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    ...overrides
  };
}

function createMarkupRoot() {
  return {
    innerHTML: '',
    querySelector: () => null
  };
}

function createInteractiveButton() {
  const listeners = new Map();
  const attributes = new Map();

  return {
    disabled: false,
    title: '',
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(listener);
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener);
    },
    setAttribute(name, value) {
      attributes.set(name, String(value));
    },
    getAttribute(name) {
      return attributes.get(name) || null;
    },
    listenerCount(type) {
      return listeners.get(type)?.size || 0;
    },
    async click() {
      if (this.disabled) return;
      for (const listener of listeners.get('click') || []) {
        await listener({ type: 'click', currentTarget: this });
      }
    }
  };
}

function createInspectorRoot() {
  return {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => []
  };
}

function createDesignerInspectorActions(session) {
  return {
    updateLayerProperties: (graphicId, layerId, properties) => applyGraphicsAction(session, {
      type: 'updateLayerProperties',
      graphicId,
      layerId,
      properties
    }),
    reorderLayer: (graphicId, layerId, direction) => applyGraphicsAction(session, {
      type: 'reorderLayer',
      graphicId,
      layerId,
      direction
    }),
    reorderLayerRelative: (graphicId, layerId, targetLayerId, placement) => applyGraphicsAction(session, {
      type: 'reorderLayerRelative',
      graphicId,
      layerId,
      targetLayerId,
      placement
    }),
    deleteLayer: (graphicId, layerId) => applyGraphicsAction(session, {
      type: 'deleteLayer',
      graphicId,
      layerId
    })
  };
}

function createDesignerKeyboardActions(session) {
  return {
    deleteLayer: (graphicId, layerId) => applyGraphicsAction(session, {
      type: 'deleteLayer',
      graphicId,
      layerId
    }),
    pasteCopiedLayer: (graphicId, layer) => applyGraphicsAction(session, {
      type: 'pasteCopiedLayer',
      graphicId,
      layer
    }),
    restoreDesignerGraphic: (graphic, activeDesignGraphicId) => applyGraphicsAction(session, {
      type: 'restoreDesignerGraphic',
      graphic,
      activeDesignGraphicId
    })
  };
}

test('default session includes a demo graphic', () => {
  const session = createDefaultSessionModel('demo');

  assert.equal(session.id, 'demo');
  assert.equal(session.graphics.length, 1);
  assert.equal(session.graphics[0].id, 'lower-third-demo');
  assert.equal(session.activeDesignGraphicId, 'lower-third-demo');
  assert.equal(session.graphics[0].layers[0].fontWeight, '700');
  assert.equal(session.graphics[0].layers[0].fontStyle, 'normal');
  assert.equal(session.graphics[0].layers[0].textAlign, 'left');
  assert.deepEqual(session.assets, []);
  assert.deepEqual(session.operatorRundownItems, []);
  assert.equal(session.selectedOperatorRundownItemId, null);
  assert.equal(session.lastLoadedPreviewRundownItemId, null);
  assert.equal(session.lastTakenProgramRundownItemId, null);
  assert.equal(session.operatorPreviewGraphic, null);
  assert.equal(session.programGraphic, null);
  assert.deepEqual(getOutputRenderState(session), { graphic: null, assets: null });
});

test('default session includes Designer brand settings', () => {
  const session = createDefaultSession('brand-defaults');
  const defaultBrand = getDefaultBrandSettings();

  assert.deepEqual(session.brandSettings, defaultBrand);
  assert.equal(session.brandSettings.typography.fontFamily, 'Inter, system-ui, sans-serif');
  assert.equal(session.brandSettings.typography.fontSize, 64);
  assert.equal(session.brandSettings.typography.fontWeight, '800');
  assert.equal(session.brandSettings.typography.fontStyle, 'normal');
  assert.equal(session.brandSettings.elementDefaults.text.color, '#ffffff');
  assert.equal(session.brandSettings.elementDefaults.rectangle.fill, '#0f766e');
  assert.equal(session.brandSettings.elementDefaults.accentStrip.fill, '#14b8a6');
  assert.equal(session.brandSettings.elementDefaults.pill.fill, '#2563eb');
  assert.equal(session.brandSettings.elementDefaults.badge.fill, '#f59e0b');
  assert.equal(session.brandSettings.elementDefaults.star.fill, '#eab308');
  assert.equal(session.brandSettings.colors.white, '#ffffff');
  assert.equal(session.brandSettings.colors.black, '#000000');
  assert.equal(session.brandSettings.colors.custom1, '#14b8a6');
  assert.equal(session.brandSettings.colors.custom2, '#f59e0b');
});

test('repairBrandSettings preserves fixed colors and normalizes element defaults', () => {
  const repaired = repairBrandSettings({
    typography: {
      fontFamily: 'Georgia, serif',
      fontSize: -12,
      fontWeight: '600',
      fontStyle: 'italic'
    },
    colors: {
      white: '#ff0000',
      black: '#00ff00',
      custom1: '#ABCDEF',
      custom2: 'not-a-color'
    },
    elementDefaults: {
      text: { color: '#111111' },
      rectangle: { fill: '#222222' },
      accentStrip: { fill: '#333333' },
      pill: { fill: 'invalid-pill' },
      badge: { fill: '#555555' },
      star: { fill: '#666666' }
    }
  });

  assert.equal(repaired.typography.fontFamily, 'Georgia, serif');
  assert.equal(repaired.typography.fontSize, 64);
  assert.equal(repaired.typography.fontWeight, '600');
  assert.equal(repaired.typography.fontStyle, 'italic');
  assert.equal(repaired.colors.white, '#ffffff');
  assert.equal(repaired.colors.black, '#000000');
  assert.equal(repaired.colors.custom1, '#abcdef');
  assert.equal(repaired.colors.custom2, '#f59e0b');
  assert.equal(repaired.elementDefaults.text.color, '#111111');
  assert.equal(repaired.elementDefaults.rectangle.fill, '#222222');
  assert.equal(repaired.elementDefaults.accentStrip.fill, '#333333');
  assert.equal(repaired.elementDefaults.pill.fill, '#2563eb');
  assert.equal(repaired.elementDefaults.badge.fill, '#555555');
  assert.equal(repaired.elementDefaults.star.fill, '#666666');
});

test('default Operator Preview snapshot is isolated from saved graphic', () => {
  const session = createDefaultSession('demo');

  session.graphics[0].layers[0].text = 'Changed Design';

  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Dekorum');
});

test('take action creates a Program snapshot from Preview', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.equal(session.programGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(session.programGraphic.graphic.id, 'lower-third-demo');
  assert.equal(session.programGraphic.playback.state, 'static');
});

test('clear action clears Program', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, { type: 'takePreview' });
  assert.equal(applyGraphicsAction(session, { type: 'clearProgram' }), true);
  assert.equal(session.programGraphic, null);
});

test('clearPreview clears Preview without changing Program', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, { type: 'takePreview' });
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(applyGraphicsAction(session, { type: 'clearPreview' }), true);
  assert.equal(session.activeDesignGraphicId, 'lower-third-demo');
  assert.equal(session.operatorPreviewGraphic, null);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('clearProgram clears Program without changing Preview', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  assert.equal(applyGraphicsAction(session, { type: 'clearProgram' }), true);
  assert.equal(session.programGraphic, null);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
});

test('takePreview with clear Preview leaves Program unchanged', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, { type: 'takePreview' });
  const programBefore = structuredClone(session.programGraphic);
  applyGraphicsAction(session, { type: 'clearPreview' });

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('valid views include the local Gateway and three product surfaces', () => {
  assert.deepEqual(getValidViews(), ['gateway', 'designer', 'operator', 'output']);
});

test('legacy view names map to new surfaces', () => {
  assert.equal(normalizeView('home'), 'gateway');
  assert.equal(normalizeView('editor'), 'designer');
  assert.equal(normalizeView('scorekeeper'), 'operator');
  assert.equal(normalizeView('display'), 'output');
});

test('route parser detects reset requests', () => {
  const route = getRouteFromUrl('http://localhost:8000/?view=operator&session=Smoke_001&reset=1');

  assert.equal(route.view, 'operator');
  assert.equal(route.sessionId, 'smoke_001');
  assert.equal(route.reset, true);
});

test('route parser accepts the local Gateway view while preserving surface aliases', () => {
  const route = getRouteFromUrl('http://localhost:8000/?view=gateway&session=Demo_Show');
  const homeRoute = getRouteFromUrl('http://localhost:8000/?view=home&session=Demo_Show');

  assert.equal(route.view, 'gateway');
  assert.equal(route.sessionId, 'demo_show');
  assert.equal(homeRoute.view, 'gateway');
  assert.equal(homeRoute.sessionId, 'demo_show');
  assert.equal(normalizeView('gateway'), 'gateway');
  assert.equal(normalizeView('home'), 'gateway');
  assert.equal(normalizeView('editor'), 'designer');
  assert.equal(normalizeView('scorekeeper'), 'operator');
  assert.equal(normalizeView('display'), 'output');
});

test('Gateway surface links preserve session id and remove stale reset params', () => {
  const links = getViewLinks('sync001', 'http://localhost:8000/?view=gateway&session=sync001&reset=1');

  for (const href of Object.values(links)) {
    const url = new URL(href);
    assert.equal(url.searchParams.get('session'), 'sync001');
    assert.equal(url.searchParams.has('reset'), false);
  }

  assert.equal(new URL(links.gateway).searchParams.get('view'), 'gateway');
  assert.equal(new URL(links.designer).searchParams.get('view'), 'designer');
  assert.equal(new URL(links.operator).searchParams.get('view'), 'operator');
  assert.equal(new URL(links.output).searchParams.get('view'), 'output');
});

test('Gateway surface links use configured canonical origin without changing output route identity', () => {
  const links = getViewLinks('sync001', 'https://gfx-studio.onrender.com/?view=gateway&session=sync001&reset=1', {
    publicAppBaseUrl: 'https://gfxstudio.mixup.live'
  });

  assert.equal(new URL(links.gateway).origin, 'https://gfxstudio.mixup.live');
  assert.equal(new URL(links.output).origin, 'https://gfxstudio.mixup.live');
  assert.equal(new URL(links.output).searchParams.get('view'), 'output');
  assert.equal(new URL(links.output).searchParams.get('session'), 'sync001');
});

test('Pass 10I project gateway plan documents future show management boundaries', () => {
  const doc = readFileSync(new URL('../PASS_10I_PROJECT_GATEWAY_AND_SHOWS_PLAN.md', import.meta.url), 'utf8');

  assert.match(doc, /Landing \/ Login -> Workspace \/ Team -> Projects or Shows list -> Project\/Show Detail -> Designer \/ Operator \/ Output/);
  assert.match(doc, /Phase 0 - Current/);
  assert.match(doc, /Phase 1 - Project naming and local\/project gateway prototype/);
  assert.match(doc, /Phase 2 - Local project dashboard prototype/);
  assert.match(doc, /Phase 3 - Backend storage planning/);
  assert.match(doc, /Phase 4 - Auth\/workspaces\/multi-user/);
  assert.match(doc, /Phase 5 - Production deployment workflow/);
  assert.match(doc, /sports timers, clocks, scores, fouls, chat widgets, leaderboards, goals, livestream widgets, and animation runtime should remain deferred/i);
  assert.match(doc, /Designer controls graphics and Include in Show/);
  assert.match(doc, /Operator controls Sequence, Preview, and Program/);
  assert.match(doc, /Output has no UI/);
});

test('Pass 10K rehearsal checklist documents beta readiness coverage', () => {
  const doc = readFileSync(new URL('../PASS_10K_REHEARSAL_CHECKLIST_AND_BETA_GAPS.md', import.meta.url), 'utf8');

  assert.match(doc, /Designer -> Operator -> Output/);
  assert.match(doc, /Manual `\.gfxproject\.json` import\/export/);
  assert.match(doc, /Include in Show/);
  assert.match(doc, /Include in Show is currently saved graphic metadata only/);
  assert.match(doc, /It does not currently mutate Operator Sequence or filter Add Graphics/);
  assert.match(doc, /Use Operator Add Graphic to add it to Sequence/);
  assert.match(doc, /Topbar project status must stay bounded/);
  assert.match(doc, /Imported projects must restore an immediately operable Operator Sequence/);
  assert.match(doc, /Project naming/);
  assert.match(doc, /Known risks and UX gaps/);
  assert.match(doc, /11A Local Project\/Show Gateway Plan/);
  assert.match(doc, /11B Local Project\/Show Gateway UI prototype/);
  assert.match(doc, /Confirm Output has no topbar\/chrome/);
  assert.match(doc, /Preview and Program are snapshots/);
  assert.match(doc, /Try malformed JSON import/);
  assert.match(doc, /No sports widgets, chat widgets, leaderboards, goals, livestream widgets, or animations yet/);
  assert.match(doc, /No OGraf adapter yet/);
});

test('Pass 11A local gateway plan documents Show Project boundaries', () => {
  const doc = readFileSync(new URL('../PASS_11A_LOCAL_PROJECT_SHOW_GATEWAY_PLAN.md', import.meta.url), 'utf8');

  assert.match(doc, /Local Project\/Show Gateway/);
  assert.match(doc, /Use \*\*Show\*\* as the user-facing term/);
  assert.match(doc, /Use \*\*Project\*\* as the internal schema\/file-format term/);
  assert.match(doc, /`\.gfxproject\.json`/);
  assert.match(doc, /Create New Show/);
  assert.match(doc, /Import Show \/ Project File/);
  assert.match(doc, /Open Show/);
  assert.match(doc, /Designer/);
  assert.match(doc, /Operator/);
  assert.match(doc, /Output/);
  assert.match(doc, /Preview and Program are runtime-only/);
  assert.match(doc, /Output is always Program-only/);
  assert.match(doc, /auth/);
  assert.match(doc, /backend/);
  assert.match(doc, /Owner\/Admin/);
  assert.match(doc, /Designer/);
  assert.match(doc, /Operator/);
  assert.match(doc, /Producer\/Viewer/);
  assert.match(doc, /Backend Stack And Dev\/Staging\/Prod Fork/);
  assert.match(doc, /Widgets And Modules Deferral/);
  assert.match(doc, /11B - Local Project\/Show Gateway UI Prototype/);
  assert.match(doc, /real persistence/);
});

test('Pass 11D local multi-show list plan keeps storage deferred', () => {
  const doc = readFileSync(new URL('../PASS_11D_LOCAL_MULTI_SHOW_LIST_PLAN.md', import.meta.url), 'utf8');

  assert.match(doc, /in-memory multi-show list/);
  assert.match(doc, /not localStorage persistence/i);
  assert.match(doc, /backend storage/i);
  assert.match(doc, /without implementing durable persistence/i);
  assert.match(doc, /should add a Show card/i);
  assert.match(doc, /Preview, Program, and Output runtime state must never be stored/i);
  assert.match(doc, /Output should remain empty until the Operator explicitly loads\/takes/i);
  assert.match(doc, /Future Active Design Show \/ Active Live Show Boundary/);
  assert.match(doc, /Designer may need to work on Show B or draft graphics while Operator keeps running Show A/);
  assert.match(doc, /Do not implement that split in 11D or 11E/);
});

test('Pass 11I deployment readiness plan documents runtime and staging boundaries', () => {
  const doc = readFileSync(new URL('../PASS_11I_DEPLOYMENT_READINESS_PLAN.md', import.meta.url), 'utf8');

  assert.match(doc, /Deployment Readiness and Online Staging Plan/);
  assert.match(doc, /single Node web service/i);
  assert.match(doc, /serves static frontend files/i);
  assert.match(doc, /\/api\/sessions\/:sessionId/);
  assert.match(doc, /Server-Sent Events/);
  assert.match(doc, /process\.env\.PORT/);
  assert.match(doc, /not a static-only bundle/i);
  assert.match(doc, /no durable server persistence/i);
  assert.match(doc, /no user accounts exist/i);
  assert.match(doc, /no production persistence, auth, accounts, workspaces, billing, or production asset storage/i);
  assert.match(doc, /Staging Smoke Checklist/);
  assert.match(doc, /Home loads at `\?view=home&session=staging-smoke`/);
  assert.match(doc, /two browser windows with the same `session` id share updates/i);
  assert.match(doc, /different `session` ids do not collide/i);
  assert.match(doc, /Do not pursue static-only hosting for the first staging pass/i);
});

test('Pass 11J Render staging prep documents first hosted preview setup', () => {
  const doc = readFileSync(new URL('../PASS_11J_RENDER_STAGING_PREP.md', import.meta.url), 'utf8');

  assert.match(doc, /Render Staging Prep/);
  assert.match(doc, /single Node web service/i);
  assert.match(doc, /GitHub-connected Node Web Service/i);
  assert.match(doc, /npm start/);
  assert.match(doc, /\/api\/health/);
  assert.match(doc, /PORT/);
  assert.match(doc, /no required secrets or environment variables/i);
  assert.match(doc, /same-origin frontend, API, and SSE behavior/i);
  assert.match(doc, /https:\/\/<render-service>\.onrender\.com/);
  assert.match(doc, /No `render\.yaml` is added in this pass/);
  assert.match(doc, /in-memory server state is lost on restart/i);
  assert.match(doc, /\.gfxproject\.json` export is the current keep-your-work path/);
  assert.match(doc, /two browser windows with `session=render-smoke` receive same-session updates/);
  assert.match(doc, /different `session=render-smoke-other` does not collide/);
});

test('Pass 11K Render staging deployment records live URL and smoke results', () => {
  const doc = readFileSync(new URL('../PASS_11K_RENDER_STAGING_DEPLOYMENT.md', import.meta.url), 'utf8');

  assert.match(doc, /Render Staging Deployment/);
  assert.match(doc, /https:\/\/gfx-studio\.onrender\.com/);
  assert.match(doc, /https:\/\/gfx-studio\.onrender\.com\/api\/health/);
  assert.match(doc, /7ec234b7d176198d8a19efc8f44889265e50af64/);
  assert.match(doc, /Node\.js runtime observed in Render logs: `24\.14\.1`/);
  assert.match(doc, /WEB_CONCURRENCY=1/);
  assert.match(doc, /free instance spins down with inactivity/i);
  assert.match(doc, /delay requests by 50\+ seconds/i);
  assert.match(doc, /No `render\.yaml` was added/);
  assert.match(doc, /No package `engines` field was added/);
  assert.match(doc, /no durable persistence/i);
  assert.match(doc, /no auth, accounts, workspaces, teams, or billing/i);
  assert.match(doc, /\.gfxproject\.json` export\/import remains the way to keep work/);
  assert.match(doc, /\/api\/health`: PASS/);
  assert.match(doc, /Browser Home route: PASS/);
  assert.match(doc, /Browser Output route: PASS/);
  assert.match(doc, /Manual verification required before treating staging as beta-ready/);
});

test('Pass 11L MixUp landing handoff plan documents safe CTA posture', () => {
  const doc = readFileSync(new URL('../PASS_11L_MIXUP_LANDING_HANDOFF_PLAN.md', import.meta.url), 'utf8');

  assert.match(doc, /MixUp Landing Page CTA Handoff Plan/);
  assert.match(doc, /https:\/\/mixup\.live\/gfx-studio\//);
  assert.match(doc, /https:\/\/gfx-studio\.onrender\.com/);
  assert.match(doc, /https:\/\/gfx-studio\.onrender\.com\/api\/health/);
  assert.match(doc, /Open Studio Preview/);
  assert.match(doc, /Launch GFX Studio Preview/);
  assert.match(doc, /Try the Staging Preview/);
  assert.match(doc, /Avoid:/);
  assert.match(doc, /Log in/);
  assert.match(doc, /Sign up/);
  assert.match(doc, /auth exists/i);
  assert.match(doc, /\.gfxproject\.json/);
  assert.match(doc, /session-local/i);
  assert.match(doc, /do not put the CTA live for broad public traffic/i);
  assert.match(doc, /trusted testers/i);
  assert.match(doc, /Will \/ H2R/);
  assert.match(doc, /Do not overpromise features that are not implemented/);
});

test('Pass 11N first sprint plan prioritizes trusted preview stabilization', () => {
  const doc = readFileSync(new URL('../PASS_11N_FIRST_TWO_WEEK_SPRINT_PLAN.md', import.meta.url), 'utf8');

  assert.match(doc, /First Two-Week Sprint Plan/);
  assert.match(doc, /Sprint 1 - Trusted Preview Stabilization/);
  assert.match(doc, /June 15, 2026 through June 29, 2026/);
  assert.match(doc, /Oscar trusted-preview feedback/);
  assert.match(doc, /H2R \/ Will feedback/);
  assert.match(doc, /instant lower-third field updates/i);
  assert.match(doc, /telemetry plan before broader beta/i);
  assert.match(doc, /auth\/access posture before public beta/i);
  assert.match(doc, /OGraf\/GDD export compatibility planning/);
  assert.match(doc, /OGraf and GDD belong in roadmap planning, not immediate Sprint 1 implementation/);
  assert.match(doc, /Google Search Console/);
  assert.match(doc, /browser-based broadcast graphics studio/);
  assert.match(doc, /H2R alternatives \/ comparison, only if honest and researched later/);
  assert.match(doc, /#34/);
  assert.match(doc, /#35/);
  assert.match(doc, /#40/);
  assert.match(doc, /#42/);
  assert.match(doc, /#43/);
  assert.match(doc, /Do not implement unless explicitly re-scoped/);
  assert.match(doc, /\.gfxproject\.json/);
});

test('Pass 11O cross-platform shortcut audit documents current Mac Windows behavior', () => {
  const doc = readFileSync(new URL('../PASS_11O_CROSS_PLATFORM_SHORTCUT_AUDIT.md', import.meta.url), 'utf8');

  assert.match(doc, /Cross-Platform Shortcut Audit/);
  assert.match(doc, /Public staging smoke passed/);
  assert.match(doc, /Cmd\+C/);
  assert.match(doc, /Ctrl\+C/);
  assert.match(doc, /Cmd\+V/);
  assert.match(doc, /Ctrl\+V/);
  assert.match(doc, /Delete/);
  assert.match(doc, /Backspace/);
  assert.match(doc, /input`, `textarea`, `select`, and `contenteditable` contexts/);
  assert.match(doc, /1-9` selects visible Sequence rows by row index/);
  assert.match(doc, /Digit1` through `Digit9`/);
  assert.match(doc, /Windows manual smoke is pending/);
  assert.match(doc, /PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN\.md/);
  assert.match(doc, /Do not implement in this pass/);
  assert.match(doc, /Fast Access Key assignment/);
  assert.match(doc, /Output should remain Program-only/);
});

test('Pass 11P lightweight telemetry plan protects trusted-preview content', () => {
  const doc = readFileSync(new URL('../PASS_11P_LIGHTWEIGHT_TELEMETRY_PLAN.md', import.meta.url), 'utf8');

  assert.match(doc, /Lightweight Telemetry Plan/);
  assert.match(doc, /trusted preview/i);
  assert.match(doc, /does not implement telemetry instrumentation/i);
  assert.match(doc, /workflow validation, not surveillance or content capture/i);
  assert.match(doc, /Did they open Designer, Operator, and Output/);
  assert.match(doc, /Did they export a `\.gfxproject\.json` file/);
  assert.match(doc, /Did they Load to Preview/);
  assert.match(doc, /Did they Take to Program/);
  assert.match(doc, /Do not capture:/);
  assert.match(doc, /graphic text contents/);
  assert.match(doc, /exported project JSON contents/);
  assert.match(doc, /uploaded image contents or data URLs/);
  assert.match(doc, /keystrokes or raw input/);
  assert.match(doc, /app_loaded/);
  assert.match(doc, /program_taken/);
  assert.match(doc, /trusted_feedback_submitted/);
  assert.match(doc, /structured tester feedback/);
  assert.match(doc, /Do not add an analytics SDK yet/);
  assert.match(doc, /Trusted testers should be told if telemetry is added/);
  assert.match(doc, /Do we need telemetry before 3-5 trusted testers/);
});

test('Pass 11Q H2R feedback bridge keeps auth access before wider beta', () => {
  const doc = readFileSync(new URL('../PASS_11Q_H2R_FEEDBACK_AND_BETA_AUTH_ROADMAP.md', import.meta.url), 'utf8');

  assert.match(doc, /H2R Feedback And Beta Auth Roadmap/);
  assert.match(doc, /Will Johnson's H2R feedback validates/);
  assert.match(doc, /Trusted preview -> auth\/access posture -> wider beta cohort -> roadmap modules/);
  assert.match(doc, /Do not let exciting H2R feature requests derail beta infrastructure/);
  assert.match(doc, /second-person live text correction matters/);
  assert.match(doc, /Program and Preview monitoring matter/);
  assert.match(doc, /WebM motion graphics matter/);
  assert.match(doc, /YouTube, Facebook, and Rumble/);
  assert.match(doc, /Structural Design Edits Vs Bound Live Fields/);
  assert.match(doc, /instant lower-third update requirement/);
  assert.match(doc, /GDD-style editable fields/);
  assert.match(doc, /metrics destination: `dash\.mixup\.live`/);
  assert.match(doc, /auth\/access posture/);
  assert.match(doc, /wider beta cohort/);
  assert.match(doc, /Do not implement all 4 outputs yet/);
  assert.match(doc, /\.gfxproject\.json` remains the internal authoring source of truth/);
});

test('Pass 11R auth access posture plan keeps beta access scoped', () => {
  const doc = readFileSync(new URL('../PASS_11R_AUTH_ACCESS_POSTURE_PLAN.md', import.meta.url), 'utf8');

  assert.match(doc, /Auth Access Posture Plan/);
  assert.match(doc, /controlled access, tester identity, privacy\/telemetry posture/);
  assert.match(doc, /Trusted preview -> auth\/access posture -> wider beta cohort -> telemetry\/dashboard -> paid\/referral loops later/);
  assert.match(doc, /dash\.mixup\.live/);
  assert.match(doc, /What Auth Must Solve First/);
  assert.match(doc, /invite-only/);
  assert.match(doc, /Candidate Access Models/);
  assert.match(doc, /Shared Preview Link Only/);
  assert.match(doc, /Password-Protected Preview/);
  assert.match(doc, /Invite-Code Access/);
  assert.match(doc, /Account Login With Invite Allowlist/);
  assert.match(doc, /Favor Model D for wider beta planning/);
  assert.match(doc, /keep `\.gfxproject\.json` export as fallback/);
  assert.match(doc, /Do we require durable project storage before inviting a wider beta cohort/);
  assert.match(doc, /Do not promise durable work unless it exists/);
  assert.match(doc, /referral loop/);
  assert.match(doc, /free month or credit/);
  assert.match(doc, /billing\/Stripe exists/);
  assert.match(doc, /fraud\/abuse rules exist/);
  assert.match(doc, /do not implement auth in this pass/i);
  assert.match(doc, /do not implement billing\/referrals/i);
});

test('Pass 11S auth provider decision matrix compares access and persistence paths', () => {
  const doc = readFileSync(new URL('../PASS_11S_AUTH_PROVIDER_AND_PERSISTENCE_DECISION_MATRIX.md', import.meta.url), 'utf8');

  assert.match(doc, /Auth Provider And Persistence Decision Matrix/);
  assert.match(doc, /minimum auth \+ storage architecture/);
  assert.match(doc, /Trusted preview -> auth\/access posture -> wider beta cohort -> telemetry\/dashboard -> paid\/referral loops later/);
  assert.match(doc, /Firebase/);
  assert.match(doc, /Supabase/);
  assert.match(doc, /Clerk/);
  assert.match(doc, /Auth0/);
  assert.match(doc, /Custom Magic-Link Auth/);
  assert.match(doc, /Temporary Password Gate \/ Invite Code Bridge/);
  assert.match(doc, /Export-Only Beta/);
  assert.match(doc, /Account-Owned Project Metadata \+ JSON Blob/);
  assert.match(doc, /Full Relational Project Model/);
  assert.match(doc, /Object\/File Storage For Assets/);
  assert.match(doc, /Auth \+ Minimal Account-Owned Project Persistence/);
  assert.match(doc, /Chosen first candidate:/);
  assert.match(doc, /Supabase, if account-owned project persistence is near-term important/);
  assert.match(doc, /Runner-up:/);
  assert.match(doc, /Clerk, if the fastest polished auth layer is more important/);
  assert.match(doc, /dash\.mixup\.live/);
  assert.match(doc, /free-month mechanics/);
  assert.match(doc, /billing\/Stripe exists/);
  assert.match(doc, /Preview and Program runtime state should probably remain runtime\/session state/);
  assert.match(doc, /\.gfxproject\.json` remains the portable source format/);
  assert.match(doc, /session ids are not security boundaries/);
  assert.match(doc, /11T - Minimal Auth \+ Account-Owned Project Persistence Implementation Plan/);
});

test('Pass 11T minimal auth project persistence plan preserves runtime boundaries', () => {
  const doc = readFileSync(
    new URL('../PASS_11T_MINIMAL_AUTH_AND_PROJECT_PERSISTENCE_IMPLEMENTATION_PLAN.md', import.meta.url),
    'utf8'
  );

  assert.match(doc, /Minimal Auth And Project Persistence Implementation Plan/);
  assert.match(doc, /Supabase Auth \+ invite allowlist \+ account-owned Project JSON persistence \+ export remains available/);
  assert.match(doc, /Supabase Auth creates tester\/account identity/);
  assert.match(doc, /Persist current Project JSON for each account-owned Show/);
  assert.match(doc, /Preserve Export Show \/ Import Show/);
  assert.match(doc, /Preview\/Program runtime state remains runtime-only/);
  assert.match(doc, /SUPABASE_URL/);
  assert.match(doc, /SUPABASE_ANON_KEY/);
  assert.match(doc, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(doc, /The client should never receive the service-role\/secret key/);
  assert.match(doc, /magic-link\/passwordless email/);
  assert.match(doc, /beta_invites/);
  assert.match(doc, /projects/);
  assert.match(doc, /project_json/);
  assert.match(doc, /Row Level Security/);
  assert.match(doc, /Users can select\/insert\/update\/delete only their own Projects/);
  assert.match(doc, /Project JSON may contain creative content/);
  assert.match(doc, /opening Project loads `project_json` into active working session/);
  assert.match(doc, /Preview\/Program runtime state should be cleared on Project load\/import/);
  assert.match(doc, /start explicit Save or controlled autosave with visible saved state/);
  assert.match(doc, /Existing `\.gfxproject\.json` remains compatible/);
  assert.match(doc, /dash\.mixup\.live/);
  assert.match(doc, /11U - Supabase Environment And Schema Prep/);
});

test('Pass 11U Supabase prep documents schema RLS and smoke boundaries', () => {
  const doc = readFileSync(new URL('../PASS_11U_SUPABASE_ENVIRONMENT_AND_SCHEMA_PREP.md', import.meta.url), 'utf8');

  assert.match(doc, /Supabase Environment And Schema Prep/);
  assert.match(doc, /Supabase Auth \+ invite allowlist \+ account-owned Project JSON persistence \+ export remains available/);
  assert.match(doc, /Create Supabase project/);
  assert.match(doc, /http:\/\/localhost:8000/);
  assert.match(doc, /https:\/\/gfx-studio\.onrender\.com/);
  assert.match(doc, /SUPABASE_URL/);
  assert.match(doc, /SUPABASE_ANON_KEY/);
  assert.match(doc, /SUPABASE_PUBLISHABLE_KEY/);
  assert.match(doc, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(doc, /Browser bundle must never receive service-role\/secret key/);
  assert.match(doc, /beta_invites/);
  assert.match(doc, /projects/);
  assert.match(doc, /project_json jsonb not null/);
  assert.match(doc, /schema_version text not null/);
  assert.match(doc, /enable row level security/i);
  assert.match(doc, /owner_user_id = auth\.uid\(\)/);
  assert.match(doc, /Do not expose full invite list to clients/);
  assert.match(doc, /Magic-Link \/ Passwordless/);
  assert.match(doc, /Email Allowlist/);
  assert.match(doc, /\.gfxproject\.json/);
  assert.match(doc, /Preview\/Program runtime remains separate and unsaved/);
  assert.match(doc, /Smoke Plan For Future Implementation/);
  assert.match(doc, /RLS blocks cross-user project access/);
  assert.match(doc, /Keep public staging export-only path working until auth branch is proven/);
});

test('Pass 11V Designer responsive layout diagnosis captures trusted-preview viewport issue', () => {
  const doc = readFileSync(new URL('../PASS_11V_DESIGNER_RESPONSIVE_LAYOUT_DIAGNOSIS.md', import.meta.url), 'utf8');

  assert.match(doc, /Designer Responsive Layout Diagnosis/);
  assert.match(doc, /Oscar's trusted-preview feedback/);
  assert.match(doc, /1280x800 Windows Edge VM/);
  assert.match(doc, /1920x1080 Mac Chrome at 100% zoom/);
  assert.match(doc, /context toolbar compression\/overlap/);
  assert.match(doc, /Size control appears missing or crowded/);
  assert.match(doc, /Trusted-Preview Target Viewport Support/);
  assert.match(doc, /1366x768 at 100% zoom/);
  assert.match(doc, /21:9 ultrawide with 1080px height/);
  assert.match(doc, /body\.view-designer` uses `overflow: hidden/);
  assert.match(doc, /\.designer-workspace` is a two-column grid/);
  assert.match(doc, /\.context-toolbar-group` is a single flex row/);
  assert.match(doc, /canvas needs scale-to-fit available width and height/i);
  assert.match(doc, /No new library is likely needed/);
  assert.match(doc, /CSS `aspect-ratio`/);
  assert.match(doc, /ResizeObserver/);
  assert.match(doc, /11W - Designer Responsive Layout Fix/);
  assert.match(doc, /Do not copy overlays\.uno/);
});

test('README documents current manual show portability boundaries', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

  assert.match(readme, /Manual Show import\/export exists as explicit file-based portability through `\.gfxproject\.json` files/);
  assert.match(readme, /Show name can be edited in the Designer and Operator topbar/);
  assert.match(readme, /export filenames follow that Show name/);
  assert.match(readme, /importing a Show restores the internal Project name while clearing Preview and Program runtime state/);
  assert.match(readme, /file remains the GFX Studio Project format/);
  assert.match(readme, /not autosave, localStorage persistence, backend storage, authentication, billing, or a project management dashboard/);
  assert.match(readme, /PASS_11A_LOCAL_PROJECT_SHOW_GATEWAY_PLAN\.md/);
  assert.match(readme, /user-facing Show language should wrap the existing internal Project schema/);
  assert.match(readme, /local Home prototype is available at `\/\?view=gateway&session=demo` and `\/\?view=home&session=demo`/);
  assert.match(readme, /in-memory multi-Show list for the current browser session/);
  assert.match(readme, /Create New Show, Duplicate, Rename, Delete, Import Show, Export Show, and per-card Export/);
  assert.match(readme, /the list is lost on refresh/);
  assert.match(readme, /Template cards are visible as future direction, but only Blank Show is active; future templates are disabled placeholders/);
  assert.match(readme, /opening a Show replaces the current working session and clears Preview and Program runtime state/);
  assert.match(readme, /Designer and Operator currently share that active working Show/);
  assert.match(readme, /future split between Active Design Show and Active Live Show may be needed/);
  assert.match(readme, /not autosave, durable persistence, localStorage persistence, backend storage, authentication, billing, workspaces, accounts, or a full project dashboard/);
  assert.match(readme, /PASS_12A_DESIGNER_MULTI_SELECT_PLAN\.md/);
  assert.match(readme, /PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN\.md/);
  assert.match(readme, /planned future passes, not current behavior/);
  assert.match(readme, /trusted preview stabilization/);
  assert.match(readme, /public-path smoke, trusted tester feedback, H2R\/Will roadmap capture, telemetry planning, and auth\/access posture/);
  assert.match(readme, /PASS_11N_FIRST_TWO_WEEK_SPRINT_PLAN\.md/);
  assert.match(readme, /Keyboard shortcuts are intentionally simple for trusted preview/);
  assert.match(readme, /macOS Command and Windows\/Linux Control/);
  assert.match(readme, /Operator `1-9` shortcuts are row-index shortcuts/);
  assert.match(readme, /PASS_11O_CROSS_PLATFORM_SHORTCUT_AUDIT\.md/);
  assert.match(readme, /broad telemetry ideas.*historical and superseded by the much narrower local anonymous reopen foundation/i);
  assert.match(readme, /explicit opt-in and off by default/);
  assert.match(readme, /feature\/action, route, error, duration, account, invite, Project, session, content, device, and Output telemetry remain out of scope/);
  assert.match(readme, /PASS_11P_LIGHTWEIGHT_TELEMETRY_PLAN\.md/);
  assert.match(readme, /Will\/H2R feedback has been captured as roadmap evidence/);
  assert.match(readme, /auth\/access posture comes before a wider beta cohort and advanced roadmap modules/);
  assert.match(readme, /PASS_11Q_H2R_FEEDBACK_AND_BETA_AUTH_ROADMAP\.md/);
  assert.match(readme, /Auth\/access posture is planned before a wider beta cohort/);
  assert.match(readme, /Invite\/referral rewards such as free-month credits are future growth and billing mechanics/);
  assert.match(readme, /PASS_11R_AUTH_ACCESS_POSTURE_PLAN\.md/);
  assert.match(readme, /auth provider and persistence decision matrix/);
  assert.match(readme, /PASS_11S_AUTH_PROVIDER_AND_PERSISTENCE_DECISION_MATRIX\.md/);
  assert.match(readme, /Wider beta likely requires account identity and may require minimal account-owned Project\/Show persistence/);
  assert.match(readme, /do not promise durable projects until that storage exists/);
  assert.match(readme, /minimal auth plus Project persistence implementation plan/);
  assert.match(readme, /PASS_11T_MINIMAL_AUTH_AND_PROJECT_PERSISTENCE_IMPLEMENTATION_PLAN\.md/);
  assert.match(readme, /Supabase Auth, invite allowlist, account-owned Project JSON persistence/);
  assert.match(readme, /Supabase environment and schema prep/);
  assert.match(readme, /PASS_11U_SUPABASE_ENVIRONMENT_AND_SCHEMA_PREP\.md/);
  assert.match(readme, /setup, environment variables, draft tables, RLS posture, smoke tests, and rollback planning/);
  assert.match(readme, /Supabase auth and Project persistence spike is intentionally feature-gated/);
  assert.match(readme, /No real secrets are committed/);
  assert.match(readme, /browser code must never receive `SUPABASE_SECRET_KEY`/);
  assert.match(readme, /public preview remains export-only unless auth is explicitly enabled/);
  assert.match(readme, /## Deployment Status/);
  assert.match(readme, /Online staging is live as a Render public-preview service/);
  assert.match(readme, /Node-served preview shell/);
  assert.match(readme, /shared session API\/Server-Sent Events transport/);
  assert.match(readme, /There is no production persistence, backend storage, authentication, accounts, workspaces, or billing enabled on the public preview yet/i);
  assert.match(readme, /Export a `\.gfxproject\.json` file to keep work/);
  assert.match(readme, /PASS_11I_DEPLOYMENT_READINESS_PLAN\.md/);
  assert.match(readme, /### Current Staging URL/);
  assert.match(readme, /https:\/\/gfx-studio\.onrender\.com/);
  assert.match(readme, /Render's free instance may sleep after inactivity/);
  assert.match(readme, /PASS_11K_RENDER_STAGING_DEPLOYMENT\.md/);
  assert.match(readme, /### Landing Page Handoff/);
  assert.match(readme, /https:\/\/mixup\.live\/gfx-studio\//);
  assert.match(readme, /preview\/staging CTA language, not login\/signup language yet/);
  assert.match(readme, /Recommended CTA copy is `Open Studio Preview`/);
  assert.match(readme, /PASS_11L_MIXUP_LANDING_HANDOFF_PLAN\.md/);
  assert.match(readme, /### Render Staging Prep/);
  assert.match(readme, /single Render Node Web Service/);
  assert.match(readme, /Use `npm start` as the start command and `\/api\/health` as the health check path/);
  assert.match(readme, /No required environment variables or secrets are needed/);
  assert.match(readme, /Render supplies `PORT`/);
  assert.match(readme, /PASS_11J_RENDER_STAGING_PREP\.md/);
});

test('Gateway smoke docs cover multi-show workflow and refresh boundary', () => {
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');

  assert.match(smoke, /## Home Smoke/);
  assert.match(smoke, /view=home/);
  assert.match(smoke, /Multiple Show cards can exist in the in-memory list/);
  assert.match(smoke, /Deleting the last Show is blocked/);
  assert.match(smoke, /Temporary \/ Export-to-keep session limitation is obvious/);
  assert.match(smoke, /Home copy does not lead with test-bed Gateway language/);
  assert.match(smoke, /Home copy feels acceptable for a public\/staging shell/);
  assert.match(smoke, /Template cards render: Blank Show, Lower Thirds, Sports, Live Chat, Scoreboard, and QR \/ Callout/);
  assert.match(smoke, /Future template cards are visibly disabled\/inert/);
  assert.match(smoke, /Future template cards read as Coming later placeholders/);
  assert.match(smoke, /Show, Show name, Export Show, Import Show/);
  assert.match(smoke, /1440, 1280, 1100, and 1024 desktop widths/);
  assert.match(smoke, /Active card Included count syncs after Include in Show toggles/);
  assert.match(smoke, /Non-active Show cards do not mutate when the active Show is edited/);
  assert.match(smoke, /Export from a non-active Show exports that Show's Project data/);
  assert.match(smoke, /Refresh loss of the in-memory list is expected/);
  assert.match(smoke, /PASS_12A_DESIGNER_MULTI_SELECT_PLAN\.md/);
  assert.match(smoke, /PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN\.md/);
  assert.match(smoke, /Reused image layer appears visibly sized and centered enough to notice/);
  assert.match(smoke, /## Responsive Designer Smoke/);
  assert.match(smoke, /Designer usable at 1280x800 100% zoom/);
  assert.match(smoke, /Designer usable at 1366x768 100% zoom/);
  assert.match(smoke, /Designer usable at 1920x1080 100% zoom/);
  assert.match(smoke, /Designer usable at 1920x1080 90% zoom/);
  assert.match(smoke, /Designer usable at 1920x1080 110% zoom/);
  assert.match(smoke, /21:9 ultrawide with 1080px height/);
  assert.match(smoke, /Context toolbar does not overlap/);
  assert.match(smoke, /Font \/ Size \/ Style \/ Text \/ Stroke \/ Width remain visible or reachable/);
  assert.match(smoke, /Graphics tray remains visible or reachable/);
  assert.match(smoke, /Canvas scales to available area without hiding controls/);
  assert.match(smoke, /Output remains unaffected by Designer canvas scaling/);
});

test('Pass 13H Designer safety pack documents safe margins and one-step undo scope', () => {
  const doc = readFileSync(new URL('../PASS_13H_DESIGNER_SAFETY_PACK.md', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');

  assert.match(doc, /Designer-only safe margin guides/);
  assert.match(doc, /action safe at 90% and title safe at 80%/);
  assert.match(doc, /one-step Designer undo/);
  assert.match(doc, /does not mutate existing Operator Preview, Program, or Output snapshots/);
  assert.match(doc, /Cmd\/Ctrl\+Z intentionally commits\/exits the active edit first/);
  assert.match(smoke, /Designer safe margin guides are visible/);
  assert.match(smoke, /Cmd\/Ctrl\+Z undoes the last Designer layer edit/);
});

test('Pass 13I docs cover shape clarity and broadcast status colors', () => {
  const doc = readFileSync(new URL('../PASS_13I_STATUS_COLORS_AND_SHAPE_CLARITY.md', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');

  assert.match(doc, /Rectangle now reads as a rectangular swatch/);
  assert.match(doc, /Preview is green and Program\/live is red/);
  assert.match(doc, /Removed the previous gold\/yellow Program row accent/);
  assert.match(doc, /Output remains Program-only and visually unchanged/);
  assert.match(smoke, /Brand card Rectangle, Strip, Pill, Badge, and Star marks are visually distinct/);
  assert.match(smoke, /Design buttons show distinct marks/);
  assert.match(smoke, /Preview badge\/status is green/);
  assert.match(smoke, /Program badge\/status is red/);
});

test('Pass 14A Project persistence plan preserves live-state and security boundaries', () => {
  const doc = readFileSync(new URL('../PASS_14A_PROJECT_PERSISTENCE_ARCHITECTURE_PLAN.md', import.meta.url), 'utf8');
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');

  assert.match(doc, /planning pass only/);
  assert.match(doc, /Operator Preview, Operator Program, and clean Output should reset/);
  assert.match(doc, /Derive `owner_user_id` from JWT subject/);
  assert.match(doc, /Import files are data only; they never carry access/);
  assert.match(doc, /Future Output token columns/);
  assert.match(doc, /Option A: Temporarily Persist Embedded Image Assets With Strict Limits/);
  assert.match(doc, /14B: Schema \/ API \/ RLS Foundation/);
  assert.match(doc, /User A cannot list\/open\/update\/archive User B's Project/);
  assert.match(risks, /First Project Persistence Blurs Authoring State And Live State/);
  assert.match(risks, /Plan per-Project render-only Output tokens/);
  assert.match(smoke, /## Future Project Persistence Smoke/);
  assert.match(smoke, /Opening or reopening a Project resets Operator Preview/);
  assert.match(smoke, /Imported files do not carry owner ids, Project ids, Supabase ids, Output tokens, Preview, Program, or Output state/);
});

test('Pass 14C docs cover signed-in Home persistence wiring without autosave claims', () => {
  const doc = readFileSync(
    new URL('../PASS_14C_SIGNED_IN_HOME_PROJECT_LIST_WIRING.md', import.meta.url),
    'utf8'
  );
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');

  assert.match(doc, /Signed-in Home can enter persisted mode from `GET \/api\/projects`/);
  assert.match(doc, /Signed-in Home account controls with email and Sign out/);
  assert.match(doc, /Create New Show creates an owned Project row with an incremented default name/);
  assert.match(doc, /Opening a saved Show converts the durable Project document into the current session seed/);
  assert.match(doc, /does not implement autosave/);
  assert.match(doc, /metadata\.sourceSessionId/);
  assert.match(doc, /Future team\/group workflows need a stronger separation/);
  assert.match(doc, /No per-Project Output tokens/);
  assert.match(smoke, /Signed-In Home Project Persistence Smoke/);
  assert.match(smoke, /Signed-in Home shows account email and a Sign out button/);
  assert.match(smoke, /Repeated persisted Create New Show clicks create distinct names/);
  assert.match(smoke, /Open Output from a saved Show keeps Output chrome-free and blank until Take/);
  assert.match(smoke, /Exported Project JSON does not include `metadata\.sourceSessionId`/);
  assert.match(smoke, /No UI error message includes bearer tokens or full Project JSON/);
});

test('Pass 14D docs cover explicit save dirty state and topbar cleanup', () => {
  const doc = readFileSync(
    new URL('../PASS_14D_EXPLICIT_SAVE_DIRTY_STATE_AND_TOPBAR_CLEANUP.md', import.meta.url),
    'utf8'
  );
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');

  assert.match(doc, /explicit `Save Show` flow/);
  assert.match(doc, /calls `PUT \/api\/projects\/:projectId`/);
  assert.match(doc, /unsubmitted rename/);
  assert.match(doc, /`projects\.name` is the authoritative account-list and Home card name/);
  assert.match(doc, /`project_json\.name` should match the saved Show name/);
  assert.match(doc, /`session\.meta\.projectName` is the current editable topbar Show name/);
  assert.match(doc, /No autosave/);
  assert.match(doc, /Volatile `createdAt` and `updatedAt` fields are ignored/);
  assert.match(doc, /Load Preview/);
  assert.match(doc, /Take/);
  assert.match(doc, /Preview, Program, Output/);
  assert.match(doc, /account menu contains/);
  assert.match(doc, /Output remains chrome-free/);
  assert.match(doc, /Temporary — export to keep/);
  assert.match(doc, /editable Show name/);
  assert.match(doc, /cog icon button/);
  assert.match(doc, /user icon button/);
  assert.match(doc, /Future team\/group workflows/);
  assert.match(smoke, /Saved Show status starts as `Saved`/);
  assert.match(smoke, /cog Show menu icon/);
  assert.match(smoke, /user account icon/);
  assert.match(smoke, /does not show a separate Rename button/);
  assert.match(smoke, /Rename the persisted Show in the Designer or Operator topbar/);
  assert.match(smoke, /renamed Show name appears in the Home card, topbar, exported filename, and exported JSON/);
  assert.match(smoke, /Click `Save Show`; status changes to `Saving\.\.\.` and then `Saved`/);
  assert.match(smoke, /Load Preview, Take, Swap, Clear Preview, Clear Program, and Clear Both do not mark durable save state dirty/);
  assert.match(smoke, /Show menu contains Export Show and Import Show/);
  assert.match(smoke, /Temporary — export to keep/);
});

test('Pass 14E docs plan hosted persistence enablement without runtime changes', () => {
  const doc = readFileSync(
    new URL('../PASS_14E_HOSTED_PERSISTENCE_ENABLEMENT_PLAN.md', import.meta.url),
    'utf8'
  );
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');

  assert.match(doc, /planning, documentation, and risk pass only/);
  assert.match(doc, /https:\/\/gfx-studio\.onrender\.com/);
  assert.match(doc, /PROJECT_PERSISTENCE_ENABLED=true/);
  assert.match(doc, /SUPABASE_SECRET_KEY/);
  assert.match(doc, /0003_project_persistence_foundation\.sql/);
  assert.match(doc, /Do not grant `anon` access to `public\.projects`/);
  assert.match(doc, /owner_user_id = auth\.uid\(\)/);
  assert.match(doc, /Cross-user access is the highest-risk hosted check/);
  assert.match(doc, /Export remains authority-free and runtime-free/);
  assert.match(doc, /Render sleep, restart, or deploy does not lose saved Shows/);
  assert.match(doc, /Set `PROJECT_PERSISTENCE_ENABLED=false` on Render/);
  assert.match(doc, /No runtime code changes/);
  assert.match(doc, /No Supabase schema change in this pass/);
  assert.match(doc, /No per-Project Output tokens/);
  assert.match(doc, /No changes to `archive\/sports-timer-prototype`/);
  assert.match(smoke, /## Hosted Persistence Enablement Smoke/);
  assert.match(smoke, /Run only after Render staging is intentionally configured with `PROJECT_PERSISTENCE_ENABLED=true`/);
  assert.match(smoke, /public\.projects` has no `anon` grant/);
  assert.match(smoke, /Cross-user Project access is blocked/);
  assert.match(smoke, /Render sleep, restart, or deploy does not lose saved Shows/);
  assert.match(smoke, /Fast rollback is known: set `PROJECT_PERSISTENCE_ENABLED=false`/);
});

test('Pass 14F docs record hosted persistence smoke without secrets', () => {
  const doc = readFileSync(
    new URL('../PASS_14F_HOSTED_PERSISTENCE_ENABLEMENT_SMOKE.md', import.meta.url),
    'utf8'
  );
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');

  assert.match(doc, /Hosted Persistence Enablement And Smoke/);
  assert.match(doc, /hosted enablement and smoke documentation pass/);
  assert.match(doc, /Render Env Posture/);
  assert.match(doc, /redacted/);
  assert.match(doc, /\/api\/health` returned `200` with `\{"ok":true\}`/);
  assert.match(doc, /\/api\/projects` without bearer token returned `401 auth_required`/);
  assert.match(doc, /Home auth gate still showed Project saving is not enabled/);
  assert.match(doc, /Signed-In Single-User Smoke Results/);
  assert.match(doc, /Import \/ Export Smoke Results/);
  assert.match(doc, /Cross-User Smoke Results/);
  assert.match(doc, /pending\/blocker before broader beta traffic/);
  assert.match(doc, /Set Render `PROJECT_PERSISTENCE_ENABLED=false`/);
  assert.match(doc, /No-go for broader hosted persistence beta traffic/);
  assert.match(doc, /No changes to `archive\/sports-timer-prototype`/);
  assert.doesNotMatch(doc, /https:\/\/[a-z0-9-]+\.supabase\.co/i);
  assert.doesNotMatch(doc, /sb_publishable_[A-Za-z0-9_-]+/);
  assert.doesNotMatch(doc, /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/);
  assert.doesNotMatch(doc, /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  assert.match(smoke, /Pass 14F unauthenticated hosted preflight was run/);
  assert.match(smoke, /Pass 14F found this pending because hosted Home still showed Project saving is not enabled/);
  assert.match(smoke, /Pass 14F found a non-staging public app environment/);
  assert.match(smoke, /Pass 14F signed-in, import\/export, and cross-user hosted smoke are rerun/);
});

test('Pass 14G docs and wiring cover best-effort Request Access notification', () => {
  const doc = readFileSync(
    new URL('../PASS_14G_REQUEST_ACCESS_RESEND_NOTIFICATION.md', import.meta.url),
    'utf8'
  );
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');
  const serverSource = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const configSource = readFileSync(new URL('../supabase-config.js', import.meta.url), 'utf8');

  assert.match(doc, /Request Access Resend Notification/);
  assert.match(doc, /ACCESS_REQUEST_NOTIFY_ENABLED=true/);
  assert.match(doc, /ACCESS_REQUEST_NOTIFY_TO/);
  assert.match(doc, /ACCESS_REQUEST_NOTIFY_FROM/);
  assert.match(doc, /RESEND_API_KEY/);
  assert.match(doc, /verified Resend sender/);
  assert.match(doc, /best-effort/i);
  assert.match(doc, /does not fail the user request/);
  assert.match(doc, /does not include bearer tokens, cookies, magic-link URLs, Supabase keys, Resend keys, Project JSON/);
  assert.match(doc, /No approval emails/);
  assert.match(doc, /No Project persistence behavior change/);
  assert.match(smoke, /With Resend notification env vars absent, Request Access still returns the generic success response/);
  assert.match(smoke, /Resend send failure logs only a safe warning and does not fail the Request Access response/);
  assert.match(smoke, /\/api\/auth\/config` does not expose `RESEND_API_KEY`, notify recipient, or notify sender/);
  assert.match(serverSource, /sendAccessRequestNotification/);
  assert.match(serverSource, /shouldNotifyForInviteRequestResult/);
  assert.match(configSource, /shouldNotifyForInviteRequestResult/);
  assert.match(configSource, /\['created', 'duplicate_or_existing'\]/);
  assert.match(configSource, /https:\/\/api\.resend\.com\/emails/);
  assert.doesNotMatch(configSource, /document\./);
  assert.doesNotMatch(configSource, /window\./);
});

test('Pass 14H auth copy separates invited sign-in from Request Access', () => {
  const doc = readFileSync(
    new URL('../PASS_14H_INVITE_SIGN_IN_COPY_CLARITY.md', import.meta.url),
    'utf8'
  );
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const outputMarkup = readFileSync(new URL('../views.js', import.meta.url), 'utf8');

  assert.match(doc, /Invite Sign-In Copy Clarity/);
  assert.match(doc, /Already invited\? Enter your invited email to receive a magic link/);
  assert.match(doc, /Magic link sent\. If this email is invited, the link will open GFX Studio\. If not, request access below\./);
  assert.match(doc, /Not invited yet\? Request access and Adam will review it manually/);
  assert.match(doc, /This email is signed in but is not on the GFX Studio private-preview invite list/);
  assert.match(doc, /does not pre-check whether an email is invited before sending a magic link/);
  assert.match(doc, /does not reveal invite status before sign-in/);
  assert.match(doc, /No Request Access backend changes/);
  assert.match(doc, /No Resend notification changes/);
  assert.match(smoke, /Sign-in helper says `Already invited\? Enter your invited email to receive a magic link\.`/);
  assert.match(smoke, /Magic-link success state says `Magic link sent\. If this email is invited/);
  assert.match(smoke, /Invite-required blocked state does not mention Project persistence/);
  assert.match(appSource, /Already invited\? Enter your invited email to receive a magic link\./);
  assert.match(appSource, /Magic link sent\. If this email is invited, the link will open Dekorum\. If not, request access below\./);
  assert.match(appSource, /Not invited yet\? Request access and Adam will review it manually\./);
  assert.match(appSource, /This email is signed in but is not on the Dekorum private-preview invite list\. Sign out and request access, or use an invited email\./);
  assert.doesNotMatch(appSource, /Use your invited email to receive a magic link\./);
  assert.doesNotMatch(appSource, /Magic link sent\. Check your email\./);
  assert.doesNotMatch(appSource, /This private preview is invite-only\. Project persistence is still disabled\./);
  assert.doesNotMatch(outputMarkup, /Already invited\?/);
  assert.doesNotMatch(outputMarkup, /request access below/);
  assert.doesNotMatch(outputMarkup, /private-preview invite list/);
});

test('Staging smoke docs cover online preview route and Output boundaries', () => {
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');

  assert.match(smoke, /## Staging \/ Online Preview Smoke/);
  assert.match(smoke, /https:\/\/gfx-studio\.onrender\.com/);
  assert.match(smoke, /https:\/\/gfx-studio\.onrender\.com\/api\/health/);
  assert.match(smoke, /https:\/\/gfx-studio\.onrender\.com\/\?view=home&session=staging-smoke&reset=1/);
  assert.match(smoke, /Public\/staging URL loads without local-only assumptions/);
  assert.match(smoke, /Render `\/api\/health` returns `\{"ok":true\}`/);
  assert.match(smoke, /Render free-tier cold start wakes successfully/);
  assert.match(smoke, /\?view=home&session=staging-smoke&reset=1/);
  assert.match(smoke, /\?view=gateway&session=staging-smoke/);
  assert.match(smoke, /\?view=designer&session=staging-smoke/);
  assert.match(smoke, /\?view=operator&session=staging-smoke/);
  assert.match(smoke, /\?view=output&session=staging-smoke/);
  assert.match(smoke, /Import Show accepts a `\.gfxproject\.json` file/);
  assert.match(smoke, /Export Show downloads a `\.gfxproject\.json` file/);
  assert.match(smoke, /Output is chrome-free and Program-only/);
  assert.match(smoke, /Refresh loss is expected until persistence exists/);
  assert.match(smoke, /Session state loss after service sleep\/restart\/deploy is expected/);
  assert.match(smoke, /Different session ids should not collide/);
  assert.match(smoke, /Two browser windows with the same session id share updates/);
  assert.match(smoke, /## Landing Page Handoff Smoke/);
  assert.match(smoke, /https:\/\/mixup\.live\/gfx-studio\//);
  assert.match(smoke, /Landing page CTA points to the intended Render staging URL/);
  assert.match(smoke, /Open Studio Preview/);
  assert.match(smoke, /does not imply login, signup, accounts, billing, or production use/);
  assert.match(smoke, /does not promise persistence, accounts, workspaces, billing, or production-safe storage/);
  assert.match(smoke, /exporting `\.gfxproject\.json` files/);
  assert.match(smoke, /## Cross-Platform Shortcut Smoke/);
  assert.match(smoke, /macOS `Cmd\+C` copies the selected Designer layer/);
  assert.match(smoke, /Windows\/Linux `Ctrl\+C` copy behavior is logic-audited/);
  assert.match(smoke, /Designer shortcuts are suppressed in inputs, selects, textareas, contenteditable elements, and direct canvas text editing/);
  assert.match(smoke, /Operator `1-9` selects visible Sequence rows by row index/);
  assert.match(smoke, /Operator `Shift\+Delete \/ Shift\+Backspace` clears Program/);
  assert.match(smoke, /Windows manual smoke is pending until a Windows test machine is available/);
  assert.match(smoke, /Assigned Fast Access Keys remain future roadmap/);
});

test('public release notes describe preview capabilities without persistence overclaims', () => {
  const releaseNotes = readFileSync(
    new URL('../docs/public/GFX_STUDIO_RELEASE_NOTES.md', import.meta.url),
    'utf8'
  );
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');

  assert.match(releaseNotes, /# GFX Studio Release Notes/);
  assert.match(releaseNotes, /Designer/);
  assert.match(releaseNotes, /Operator/);
  assert.match(releaseNotes, /Program-only Output/);
  assert.match(releaseNotes, /\.gfxproject\.json/);
  assert.match(releaseNotes, /Project persistence remains disabled/);
  assert.match(releaseNotes, /No production cloud project saving is available yet/);
  assert.match(releaseNotes, /Public preview remains export-based/);
  assert.doesNotMatch(releaseNotes, /production-ready/i);
  assert.doesNotMatch(releaseNotes, /cloud projects? (?:are|is) (?:saved|live)/i);
  assert.doesNotMatch(releaseNotes, /billing is live/i);
  assert.doesNotMatch(releaseNotes, /workspaces? (?:are|is) live/i);
  assert.match(readme, /docs\/public\/GFX_STUDIO_RELEASE_NOTES\.md/);
  assert.match(smoke, /## Public Release Notes Smoke/);
  assert.match(risks, /Public Release Notes Overpromise Preview Readiness/);
});

test('Known risks document future Design Show and Live Show split', () => {
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');

  assert.match(risks, /Shared Working Show Becomes The Production Live Model By Accident/);
  assert.match(risks, /Home\/Gateway can hold multiple in-memory Shows/);
  assert.match(risks, /Active Design Show \/ Active Live Show boundary/);
  assert.match(risks, /Do not implement the split until it is explicitly scoped/);
  assert.match(risks, /Home Looks Like A Production Dashboard Before Persistence Exists/);
  assert.match(risks, /template cards as placeholders/);
  assert.match(risks, /\.gfxproject\.json` export as the current way to keep a Show/);
  assert.match(risks, /Staging Looks Like A Real Hosted Product Before Persistence\/Auth Exists/);
  assert.match(risks, /no production persistence, auth, accounts, workspaces, billing, or production asset storage/);
  assert.match(risks, /Use staging for workflow demos and preview feedback, not production shows/);
  assert.match(risks, /Do not upload sensitive customer assets to staging/);
  assert.match(risks, /Free Staging Host Sleep\/Restart Loses In-Memory Sessions/);
  assert.match(risks, /current server stores sessions in process memory/);
  assert.match(risks, /Tell testers to export `\.gfxproject\.json`/);
  assert.match(risks, /Use a single instance until persistence\/session storage is designed/);
  assert.match(risks, /Landing Page Overpromises Before Beta Infrastructure Exists/);
  assert.match(risks, /MixUp landing page can make the Render staging app feel like a finished hosted product/);
  assert.match(risks, /Use preview\/staging CTA language such as `Open Studio Preview`/);
  assert.match(risks, /Avoid login, signup, account, billing, or production-use wording/);
  assert.match(risks, /Do not invite broad beta traffic until access posture is decided/);
  assert.match(risks, /Trusted Preview Feedback Causes Roadmap Whiplash/);
  assert.match(risks, /lower-third field updates, comment highlighting, multi-output, hardware control, OGraf\/GDD, WebM imports, auth, telemetry, and persistence/);
  assert.match(risks, /Sort each item into sprint now, roadmap later, or parked/);
  assert.match(risks, /Prioritize staging reliability and tester blockers first/);
  assert.match(risks, /Designer Layout Assumes Too Much Viewport Space/);
  assert.match(risks, /Trusted-preview feedback from Oscar suggests the Designer can compress or hide key controls/);
  assert.match(risks, /Test common desktop heights and zoom levels/);
  assert.match(risks, /Use viewport-constrained flex\/grid layout/);
  assert.match(risks, /Allow independent panel scrolling/);
  assert.match(risks, /Scale canvas to available width and height/);
  assert.match(risks, /Keep Output rendering independent from Designer canvas scaling/);
  assert.match(risks, /H2R Feedback Pulls Advanced Features Ahead Of Beta Readiness/);
  assert.match(risks, /comment highlights, multi-output, WebM imports, hardware control, NDI, or FAK assignment before auth\/access posture/);
  assert.match(risks, /Capture Will\/H2R feedback as roadmap evidence/);
  assert.match(risks, /Separate auth\/beta prerequisites from feature modules/);
  assert.match(risks, /Use broader beta feedback to prioritize roadmap modules/);
  assert.match(risks, /Invite\/Referral Growth Loop Arrives Before Auth\/Billing Foundations/);
  assert.match(risks, /free-month credits require auth, billing, entitlements, attribution, privacy, and abuse-prevention foundations/);
  assert.match(risks, /Keep initial beta invite-only and controlled/);
  assert.match(risks, /Auth Implies Persistence Before Persistence Exists/);
  assert.match(risks, /Do not promise saved accounts\/projects unless implemented/);
  assert.match(risks, /session URLs as convenience routing, not security boundaries/);
  assert.match(risks, /Choosing Auth Without A Persistence Decision/);
  assert.match(risks, /Evaluate auth and project ownership together/);
  assert.match(risks, /Decide whether export-only is acceptable for beta/);
  assert.match(risks, /Choose a path that can support account-owned Shows soon/);
  assert.match(risks, /minimal account-owned Project JSON persistence/);
  assert.match(risks, /Saving Runtime State As Project Source/);
  assert.match(risks, /Keep Preview\/Program runtime snapshots separate/);
  assert.match(risks, /Persist editable Project\/Show source only/);
  assert.match(risks, /Clear runtime on import\/open where appropriate/);
  assert.match(risks, /Test Output isolation after persistence/);
  assert.match(risks, /RLS Mistake Exposes Private Projects/);
  assert.match(risks, /creative Project JSON as user data/);
  assert.match(risks, /Enable RLS before storing real tester Projects/);
  assert.match(risks, /Test cross-user access/);
  assert.match(risks, /Never expose service-role\/secret keys client-side/);
  assert.match(risks, /Use staging\/test data first/);
  assert.match(risks, /Telemetry Captures Creative Or Personal Content Too Early/);
  assert.match(risks, /future expansion or deployment mistakes could still capture private creative work/);
  assert.match(risks, /Transmit exactly installation UUID, app version `0\.1\.0`, build `1`, and tier `free`/);
  assert.match(risks, /collect no feature, action, route, error, duration, identity, invite, Project, session, creative content, Output, IP, user-agent, referrer, screen, or fingerprint data/);
  assert.match(risks, /exclude compatibility, Render, localhost, previews, Output, frames, auth gates, Request Access, signed-out state, diagnostics, and Debug/);
});

test('future multi-select and FAK plans document larger deferred UX work', () => {
  const multiSelect = readFileSync(new URL('../PASS_12A_DESIGNER_MULTI_SELECT_PLAN.md', import.meta.url), 'utf8');
  const fak = readFileSync(new URL('../PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN.md', import.meta.url), 'utf8');
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');
  const direction = readFileSync(new URL('../PRODUCT_DIRECTION.md', import.meta.url), 'utf8');

  assert.match(multiSelect, /shift-click/i);
  assert.match(multiSelect, /marquee select/i);
  assert.match(multiSelect, /group delete/i);
  assert.match(multiSelect, /copy\/paste multiple layers/i);
  assert.match(multiSelect, /Inspector mixed-state/i);
  assert.match(multiSelect, /not build multi-select before the next beta rehearsal/i);
  assert.match(fak, /row-index shortcuts/i);
  assert.match(fak, /Fast Access Keys/i);
  assert.match(fak, /load the assigned target to Preview, not directly Program/i);
  assert.match(fak, /Output changes only when Program changes/i);
  assert.match(risks, /Designer Multi-Select Becomes A Quick Patch/);
  assert.match(risks, /Operator Row-Index Shortcuts Do Not Scale/);
  assert.match(direction, /H2R Graphics/);
  assert.match(direction, /multi-output interest, comment workflows, hardware control, imported WebM motion graphics, and instant lower-third text corrections/);
  assert.match(direction, /should not become an H2R clone/);
  assert.match(direction, /auth\/access posture before a wider beta cohort/);
  assert.match(direction, /controlled access before broad signup/);
  assert.match(direction, /Invite\/referral loops may become useful growth mechanics later/);
  assert.match(direction, /after basic auth, billing\/entitlements, and abuse-prevention planning/);
  assert.match(direction, /Account-owned persistence may be the bridge from preview to beta/);
  assert.match(direction, /do not promise durable Projects\/Shows until account-owned storage is implemented/);
  assert.match(direction, /Wider beta likely needs controlled access and minimal account-owned Project persistence/);
  assert.match(direction, /Persist editable Project\/Show source/);
  assert.match(direction, /keep `\.gfxproject\.json` as the portable source format/);
  assert.match(direction, /Preview\/Program runtime snapshots separate from saved source/);
  assert.match(direction, /Supabase prep should preserve the same boundary/);
  assert.match(direction, /account-owned Project JSON is saved source/);
  assert.match(direction, /Preview\/Program remain runtime state/);
});

test('Workflow documents two-week sprint discipline after staging deploy', () => {
  const workflow = readFileSync(new URL('../WORKFLOW.md', import.meta.url), 'utf8');

  assert.match(workflow, /Trusted Preview Sprint Practice/);
  assert.match(workflow, /scoped two-week sprints/);
  assert.match(workflow, /tested public-preview feedback/);
  assert.match(workflow, /trusted tester notes/);
  assert.match(workflow, /sprint now \/ roadmap later \/ parked/);
  assert.match(workflow, /protect staging reliability, Output safety, and the session-local data boundary/);
  assert.match(workflow, /Trusted-preview feedback should be captured manually until telemetry is deliberately scoped/);
  assert.match(workflow, /Absence of telemetry is not a blocker for the first trusted preview/);
  assert.match(workflow, /do not add analytics as a side effect of unrelated work/);
  assert.match(workflow, /Adding referral or invite-reward loops/);
});

test('Gateway view model summarizes the current local Show safely', () => {
  const session = createDefaultSessionModel('gateway-vm');
  session.meta.projectName = 'Friday Night Football';
  session.assets = [createTestImageAsset()];
  session.graphics[0].includeInShow = true;
  addSecondGraphic(session, {
    includeInShow: false,
    layers: [{ id: 'second-text', type: 'text', text: 'Second' }]
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'lower-third-demo',
    item: { id: 'rundown-one' }
  });

  const model = getGatewayShowViewModel(session, {
    sessionId: 'gateway-vm',
    baseHref: 'http://localhost:8000/?view=gateway&session=gateway-vm'
  });

  assert.equal(model.id, 'gateway-vm');
  assert.equal(model.name, 'Friday Night Football');
  assert.equal(model.savedGraphicCount, 2);
  assert.equal(model.includedGraphicCount, 1);
  assert.equal(model.sequenceItemCount, 1);
  assert.equal(model.assetCount, 1);
  assert.match(model.links.designer, /view=designer/);
  assert.match(model.links.operator, /view=operator/);
  assert.match(model.links.output, /view=output/);

  const safeModel = getGatewayShowViewModel({ id: 'partial', meta: { projectName: 'Partial' } }, {
    baseHref: 'http://localhost:8000/?view=gateway&session=partial'
  });
  assert.equal(safeModel.savedGraphicCount, 0);
  assert.equal(safeModel.includedGraphicCount, 0);
  assert.equal(safeModel.sequenceItemCount, 0);
  assert.equal(safeModel.assetCount, 0);
});

test('Gateway show list stores durable Project data without runtime state', () => {
  const session = createDefaultSession('gateway-list-runtime');
  session.meta.projectName = 'Friday Night Football';
  session.assets = [createTestImageAsset()];

  const gatewayState = createGatewayShowListFromSession(session, { id: 'show-one' });
  const [show] = gatewayState.shows;
  const model = getGatewayShowsViewModel(gatewayState, {
    sessionId: 'demo',
    baseHref: 'http://localhost:8000/?view=gateway&session=demo'
  });

  assert.equal(gatewayState.gatewayVersion, 1);
  assert.equal(gatewayState.activeShowId, 'show-one');
  assert.equal(show.name, 'Friday Night Football');
  assert.equal('operatorPreviewGraphic' in show.project, false);
  assert.equal('programGraphic' in show.project, false);
  assert.equal('outputRenderState' in show.project, false);
  assert.equal('selectedLayerId' in show.project, false);
  assert.equal('clipboard' in show.project, false);
  assert.equal(model.shows[0].isActive, true);
  assert.equal(model.shows[0].storageLabel, 'Temporary');
  assert.equal(model.shows[0].persistenceLabel, 'Export to keep');
  assert.equal(model.shows[0].savedGraphicCount, session.graphics.length);
  assert.equal(model.shows[0].sequenceItemCount, session.operatorRundownItems.length);
  assert.match(model.shows[0].links.designer, /view=designer/);
});

test('Gateway active Show surface opens do not replace session seed or clear live state', () => {
  const source = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');

  assert.match(source, /const isAlreadyActiveShow = gatewayShowListState\?\.activeShowId === showId/);
  assert.match(source, /if \(!isAlreadyActiveShow\) \{\s*const replaced = await store\.replaceSessionSeed\(seed\);/s);
  assert.match(source, /if \(view === 'output'\) \{\s*window\.open\(getAppViewLinks\(route\.sessionId, appContext\)\.output/s);
});

test('Gateway active Show syncs current session edits into the card summary', () => {
  const session = createDefaultSessionModel('gateway-sync-active');
  let gatewayState = createGatewayShowListFromSession(session, { id: 'show-sync-a' });
  gatewayState = addGatewayNewShow(gatewayState, { name: 'Quiet Non Active Show' });
  gatewayState = {
    ...gatewayState,
    activeShowId: 'show-sync-a'
  };
  const nonActiveBefore = structuredClone(gatewayState.shows[1]);

  addSecondGraphic(session, {
    id: 'sync-second-graphic',
    includeInShow: true,
    layers: [{ id: 'sync-layer', type: 'text', text: 'Sync' }]
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'createGraphic',
    graphic: {
      id: 'sync-created-graphic',
      name: 'Created In Designer',
      width: 1920,
      height: 1080,
      background: 'transparent',
      includeInShow: false,
      layers: []
    }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'deleteGraphic',
    graphicId: 'sync-created-graphic'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'setGraphicIncludeInShow',
    graphicId: 'lower-third-demo',
    includeInShow: true
  }), true);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'sync-second-graphic',
    item: { id: 'sync-rundown-item' }
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'lower-third-demo',
    item: { id: 'sync-rundown-item-two' }
  });
  applyGraphicsAction(session, {
    type: 'reorderRundownItem',
    rundownItemId: 'sync-rundown-item-two',
    direction: 'up'
  });
  applyGraphicsAction(session, {
    type: 'removeRundownItem',
    rundownItemId: 'sync-rundown-item'
  });
  session.meta.projectName = 'Synced Gateway Show';

  gatewayState = syncGatewayActiveShowFromSession(gatewayState, session);
  const model = getGatewayShowsViewModel(gatewayState, {
    sessionId: 'demo',
    baseHref: 'http://localhost:8000/?view=gateway&session=demo'
  });

  assert.equal(model.shows[0].name, 'Synced Gateway Show');
  assert.equal(model.shows[0].savedGraphicCount, 2);
  assert.equal(model.shows[0].includedGraphicCount, 2);
  assert.equal(model.shows[0].sequenceItemCount, 1);
  assert.deepEqual(gatewayState.shows[1], nonActiveBefore);
  assert.equal(model.shows[1].name, 'Quiet Non Active Show');
});

test('Gateway show list can create rename duplicate delete and open Shows in memory', () => {
  let gatewayState = createGatewayShowListFromSession(createDefaultSessionModel('show-a'), { id: 'show-a' });

  gatewayState = addGatewayNewShow(gatewayState);
  assert.equal(gatewayState.shows.length, 2);
  assert.equal(gatewayState.shows[1].name, 'Untitled Show');
  assert.equal(gatewayState.activeShowId, gatewayState.shows[1].id);

  gatewayState = renameGatewayShow(gatewayState, gatewayState.activeShowId, 'Saturday Show');
  assert.equal(gatewayState.shows[1].name, 'Saturday Show');
  assert.equal(gatewayState.shows[1].project.name, 'Saturday Show');

  gatewayState = duplicateGatewayShow(gatewayState, gatewayState.activeShowId);
  assert.equal(gatewayState.shows.length, 3);
  assert.notEqual(gatewayState.shows[1].id, gatewayState.shows[2].id);
  assert.notEqual(gatewayState.shows[1].project, gatewayState.shows[2].project);
  assert.match(gatewayState.shows[2].name, /Saturday Show Copy/);

  const seed = repairSessionState(getGatewayShowSessionSeed(gatewayState, gatewayState.activeShowId), 'demo');
  assert.equal(seed.meta.projectName, gatewayState.shows[2].name);
  assert.equal(seed.operatorPreviewGraphic, null);
  assert.equal(seed.programGraphic, null);

  gatewayState = deleteGatewayShow(gatewayState, gatewayState.activeShowId);
  assert.equal(gatewayState.shows.length, 2);
  const lastDelete = deleteGatewayShow({
    gatewayVersion: 1,
    shows: [gatewayState.shows[0]],
    activeShowId: gatewayState.shows[0].id
  }, gatewayState.shows[0].id);
  assert.equal(lastDelete.deletionBlocked, true);
  assert.equal(lastDelete.message, 'Keep at least one local Show in the gateway.');
  assert.equal(lastDelete.shows.length, 1);
});

test('Gateway can preserve separate in-memory Shows while opening and editing A then B', () => {
  let gatewayState = createGatewayShowListFromSession(createDefaultSessionModel('show-a'), { id: 'show-a' });
  gatewayState = renameGatewayShow(gatewayState, 'show-a', 'Show A');
  gatewayState = addGatewayNewShow(gatewayState, { name: 'Show B' });
  const showBId = gatewayState.activeShowId;

  const showASeed = repairSessionState(getGatewayShowSessionSeed(gatewayState, 'show-a'), 'demo');
  addSecondGraphic(showASeed, {
    id: 'show-a-graphic',
    name: 'Show A Graphic',
    includeInShow: true,
    layers: []
  });
  applyGraphicsAction(showASeed, {
    type: 'addGraphicToRundown',
    graphicId: 'show-a-graphic',
    item: { id: 'show-a-rundown' }
  });
  gatewayState = {
    ...gatewayState,
    activeShowId: 'show-a'
  };
  gatewayState = syncGatewayActiveShowFromSession(gatewayState, showASeed);

  const showBSeed = repairSessionState(getGatewayShowSessionSeed(gatewayState, showBId), 'demo');
  showBSeed.meta.projectName = 'Show B Edited';
  assert.equal(applyGraphicsAction(showBSeed, {
    type: 'createGraphic',
    graphic: {
      id: 'show-b-created',
      name: 'Show B Created',
      width: 1920,
      height: 1080,
      background: 'transparent',
      includeInShow: false,
      layers: []
    }
  }), true);
  gatewayState = {
    ...gatewayState,
    activeShowId: showBId
  };
  gatewayState = syncGatewayActiveShowFromSession(gatewayState, showBSeed);

  const model = getGatewayShowsViewModel(gatewayState, {
    sessionId: 'demo',
    baseHref: 'http://localhost:8000/?view=gateway&session=demo'
  });
  const showAModel = model.shows.find((show) => show.id === 'show-a');
  const showBModel = model.shows.find((show) => show.id === showBId);

  assert.equal(showAModel.name, 'Show A');
  assert.equal(showAModel.savedGraphicCount, 2);
  assert.equal(showAModel.includedGraphicCount, 1);
  assert.equal(showAModel.sequenceItemCount, 1);
  assert.equal(showBModel.name, 'Show B Edited');
  assert.equal(showBModel.savedGraphicCount, 2);
  assert.equal(showBModel.sequenceItemCount, 0);

  const reopenedA = repairSessionState(getGatewayShowSessionSeed(gatewayState, 'show-a'), 'demo');
  assert.equal(reopenedA.meta.projectName, 'Show A');
  assert.equal(reopenedA.graphics.some((graphic) => graphic.id === 'show-a-graphic'), true);
  assert.equal(reopenedA.graphics.some((graphic) => graphic.id === 'show-b-created'), false);
  assert.equal(reopenedA.operatorRundownItems.length, 1);
  assert.equal(reopenedA.operatorPreviewGraphic, null);
  assert.equal(reopenedA.programGraphic, null);
});

test('Gateway import and export operate on card Projects without mutating invalid input', () => {
  const session = createDefaultSessionModel('gateway-import-source');
  session.meta.projectName = 'Imported Friday Show';
  const json = createProjectExportPayload(session).json;
  const originalState = createGatewayShowListFromSession(createDefaultSessionModel('gateway-import-current'), {
    id: 'current-show'
  });

  const invalid = addImportedGatewayShow(originalState, '{bad json');
  assert.equal(invalid.ok, false);
  assert.equal(invalid.gatewayState, originalState);
  assert.equal(invalid.gatewayState.shows.length, 1);

  const imported = addImportedGatewayShow(originalState, json);
  assert.equal(imported.ok, true);
  assert.equal(imported.gatewayState.shows.length, 2);
  assert.equal(imported.gatewayState.activeShowId, imported.show.id);
  assert.equal(imported.show.name, 'Imported Friday Show');

  const payload = createGatewayShowExportPayload(imported.show);
  assert.equal(payload.fileName, 'imported-friday-show.gfxproject.json');
  assert.equal(JSON.parse(payload.json).name, 'Imported Friday Show');
  assert.equal('operatorPreviewGraphic' in JSON.parse(payload.json), false);
});

test('Gateway show card markup renders multiple card actions and session-only status', () => {
  let gatewayState = createGatewayShowListFromSession(createDefaultSessionModel('gateway-markup-a'), { id: 'show-a' });
  gatewayState = addGatewayNewShow(gatewayState);
  const model = getGatewayShowsViewModel(gatewayState, {
    sessionId: 'demo',
    baseHref: 'http://localhost:8000/?view=gateway&session=demo'
  });
  const markup = renderGatewayShowListMarkup(model);

  assert.equal((markup.match(/data-gateway-show-card/g) || []).length, 2);
  assert.match(markup, /data-gateway-open-show="designer"/);
  assert.match(markup, /data-gateway-open-show="operator"/);
  assert.match(markup, /data-gateway-open-show="output"/);
  assert.match(markup, /gateway-show-actions--primary/);
  assert.match(markup, /gateway-show-actions--management/);
  assert.match(markup, /data-gateway-show-action="rename"/);
  assert.match(markup, /data-gateway-show-action="duplicate"/);
  assert.match(markup, /data-gateway-show-action="export"/);
  assert.match(markup, /data-gateway-show-action="delete"/);
  assert.match(markup, /Export This Show/);
  assert.match(markup, /title="Export this Show card as a \.gfxproject\.json file"/);
  assert.match(markup, /title="Delete this session-only Show card"/);
  assert.match(markup, /Current/);
  assert.match(markup, /Temporary/);
  assert.match(markup, /Export to keep/);
});

test('Persisted Home mode renders saved Project summaries without full Project JSON', () => {
  const model = getPersistedGatewayShowsViewModel([{
    id: 'project-one',
    name: 'Friday Saved Show',
    source: 'created',
    updatedAt: '2026-07-06T12:00:00.000Z',
    graphicCount: 4,
    sequenceCount: 3,
    assetCount: 2
  }, {
    id: 'project-imported',
    name: 'Imported Friday Show',
    source: 'imported',
    updatedAt: '2026-07-06T13:00:00.000Z',
    graphicCount: 2,
    sequenceCount: 1,
    assetCount: 0
  }], {
    activeProjectId: 'project-one',
    sessionId: 'home-persisted',
    baseHref: 'http://localhost:8000/?view=gateway&session=home-persisted'
  });
  const markup = renderGatewayShowListMarkup(model);

  assert.equal(model.mode, 'persisted');
  assert.equal(model.shows[0].savedGraphicCount, 4);
  assert.equal(model.shows[0].sequenceItemCount, 3);
  assert.equal(model.shows[0].assetCount, 2);
  assert.equal(model.shows[0].kickerLabel, 'Saved Show');
  assert.equal(model.shows[0].statusLabel, 'Current');
  assert.equal(model.shows[0].sourceLabel, '');
  assert.equal(model.shows[0].storageLabel, 'Saved to account');
  assert.equal(model.shows[0].persistenceLabel, '');
  assert.equal(model.shows[1].kickerLabel, 'Imported Show');
  assert.equal(model.shows[1].statusLabel, '');
  assert.equal(model.shows[1].sourceLabel, 'Imported');
  assert.equal(model.shows[1].storageLabel, 'Saved to account');
  assert.equal(model.shows[1].persistenceLabel, '');
  assert.match(markup, /Friday Saved Show/);
  assert.match(markup, /Imported Friday Show/);
  assert.match(markup, /Saved Show/);
  assert.match(markup, /Imported Show/);
  assert.match(markup, />Current<\/span>/);
  assert.match(markup, />Imported<\/span>/);
  assert.match(markup, /Saved to account/);
  assert.equal((markup.match(/>Saved<\/span>/g) || []).length, 0);
  assert.equal((markup.match(/Saved to account/g) || []).length, 2);
  assert.match(markup, /data-gateway-show-action="archive"/);
  assert.match(markup, />Archive<\/button>/);
  assert.match(markup, />Export<\/button>/);
  assert.doesNotMatch(markup, /data-gateway-show-action="duplicate"/);
  assert.doesNotMatch(markup, /data-gateway-show-action="delete"/);
  assert.doesNotMatch(markup, /project_json/);
});

test('Persisted Home empty state invites first saved Show', () => {
  const model = getPersistedGatewayShowsViewModel([], {
    sessionId: 'home-empty',
    baseHref: 'http://localhost:8000/?view=gateway&session=home-empty'
  });
  const markup = renderGatewayShowListMarkup(model);

  assert.match(markup, /No saved Shows yet\. Create your first Show\./);
});

test('Persisted Home loading state avoids temporary local card flash', () => {
  const model = getPersistedGatewayShowsLoadingViewModel();
  const markup = renderGatewayShowListMarkup(model);

  assert.equal(model.mode, 'persisted');
  assert.equal(model.isLoading, true);
  assert.equal(model.shows.length, 0);
  assert.match(markup, /Loading saved Shows\.\.\./);
  assert.equal((markup.match(/data-gateway-loading/g) || []).length, 1);
  assert.match(markup, /aria-busy="true"/);
  assert.doesNotMatch(markup, /Saved to account/);
  assert.doesNotMatch(markup, /Open Designer|Open Operator|Open Output/);
  assert.doesNotMatch(markup, /Saved graphics|Sequence items|Assets/);
  assert.doesNotMatch(markup, /Temporary/);
  assert.doesNotMatch(markup, /Export to keep/);
  assert.doesNotMatch(markup, /data-gateway-show-card/);
  assert.doesNotMatch(markup, /No saved Shows yet/);
});

test('Internal navigation respects synchronous event ownership', () => {
  assert.equal(shouldHandleInternalNavigationEvent({ defaultPrevented: false }), true);
  assert.equal(shouldHandleInternalNavigationEvent({ defaultPrevented: true }), false);
  assert.equal(shouldHandleInternalNavigationEvent(null), true);
});

test('Deferred persisted session store does not hydrate sessions or open SSE on construction', async (t) => {
  const { calls } = installBrowserSessionStoreMocks(t, { sessionId: 'deferred-authoring' });
  const store = createSessionStore('deferred-authoring', { deferRemoteHydration: true });

  await store.whenHydrated();

  assert.equal(store.isHydrated(), false);
  assert.equal(store.isRemoteSyncStarted(), false);
  assert.deepEqual(calls.fetch, []);
  assert.deepEqual(calls.eventSource, []);
});

test('Deferred persisted session store starts remote sync once on demand', async (t) => {
  const { calls } = installBrowserSessionStoreMocks(t, { sessionId: 'deferred-start' });
  const store = createSessionStore('deferred-start', { deferRemoteHydration: true });

  await store.startRemoteSync();
  await store.startRemoteSync();

  assert.equal(store.isHydrated(), true);
  assert.equal(store.isRemoteSyncStarted(), true);
  assert.equal(calls.fetch.length, 1);
  assert.equal(calls.fetch[0], '/api/sessions/deferred-start');
  assert.equal(calls.eventSource.length, 1);
  assert.match(calls.eventSource[0], /\/api\/sessions\/deferred-start\/events/);
});

test('Destroying a session store closes transport and cancels pending writes', async (t) => {
  const { calls } = installBrowserSessionStoreMocks(t, { sessionId: 'destroyed-session' });
  const store = createSessionStore('destroyed-session', {
    authorityMode: 'authenticated-project',
    deferRemoteHydration: true
  });

  assert.equal(await store.startRemoteSync(), true);
  assert.equal(calls.eventSource.length, 1);
  store.update((session) => {
    session.meta.projectName = 'Must not flush after destroy';
  });
  store.destroy();
  await new Promise((resolve) => setTimeout(resolve, 100));

  assert.equal(calls.eventSourceClosed, 1);
  assert.equal(calls.fetch.length, 1);
  assert.equal(await store.startRemoteSync(), false);
  assert.equal(store.update(() => {}), false);
  assert.equal(await store.replaceSessionSeed(createDefaultSessionModel('destroyed-session')), false);
  assert.equal(await store.dispatchAction({ type: 'clearBoth' }), false);
  assert.equal(await store.resetSession(), false);
  assert.equal(calls.fetch.length, 1);
});

test('Persisted session remote snapshots cannot replace the current Project with default or different Project state', () => {
  const current = createDefaultSessionModel('persisted-current');
  current.meta.persistedProjectId = 'project-current';
  const defaultRemote = createDefaultSessionModel('persisted-current');
  const otherRemote = createDefaultSessionModel('persisted-current');
  otherRemote.meta.persistedProjectId = 'project-other';
  const matchingRemote = createDefaultSessionModel('persisted-current');
  matchingRemote.meta.persistedProjectId = 'project-current';

  assert.equal(shouldApplyRemoteSnapshot(current, defaultRemote), false);
  assert.equal(shouldApplyRemoteSnapshot(current, otherRemote), false);
  assert.equal(shouldApplyRemoteSnapshot(current, matchingRemote), true);
  assert.equal(shouldApplyRemoteSnapshot(current, defaultRemote, { force: true }), true);
  assert.equal(shouldApplyRemoteSnapshot(defaultRemote, otherRemote), true);
});

test('Remote snapshot adoption distinguishes invalid, pending, stale, mismatched, and accepted state', () => {
  const current = createDefaultSessionModel('adoption-result');
  current.meta.persistedProjectId = 'project-current';
  const matching = structuredClone(current);
  const other = structuredClone(current);
  other.meta.persistedProjectId = 'project-other';
  const otherSession = structuredClone(matching);
  otherSession.id = 'other-session';

  assert.deepEqual(
    getRemoteSnapshotAdoptionResult(current, null, 4, 5),
    { adopted: false, reason: 'invalid_snapshot' }
  );
  assert.deepEqual(
    getRemoteSnapshotAdoptionResult(current, matching, 4, 5, { hasPendingLocalState: true }),
    { adopted: false, reason: 'pending_local_state' }
  );
  assert.deepEqual(
    getRemoteSnapshotAdoptionResult(current, matching, 4, 3),
    { adopted: false, reason: 'stale_revision' }
  );
  assert.deepEqual(
    getRemoteSnapshotAdoptionResult(current, otherSession, 4, 5),
    { adopted: false, reason: 'session_mismatch' }
  );
  assert.deepEqual(
    getRemoteSnapshotAdoptionResult(current, other, 4, 5),
    { adopted: false, reason: 'project_mismatch' }
  );
  assert.deepEqual(
    getRemoteSnapshotAdoptionResult(current, matching, 4, 5),
    { adopted: true, reason: 'accepted' }
  );
});

test('Session replacement reports rejection and restores the prior authoritative state', async (t) => {
  const sessionId = 'replace-rejected';
  const originalConsoleError = console.error;
  console.error = () => {};
  t.after(() => { console.error = originalConsoleError; });
  let requestCount = 0;
  installBrowserSessionStoreMocks(t, {
    sessionId,
    fetchImpl: async () => {
      requestCount += 1;
      return { ok: false, status: 413 };
    }
  });
  const store = createSessionStore(sessionId, {
    authorityMode: 'authenticated-project',
    deferRemoteHydration: true
  });
  const before = structuredClone(store.getState());
  const seed = structuredClone(before);
  seed.meta.projectName = 'Rejected replacement';
  seed.meta.persistedProjectId = 'project-rejected';

  assert.equal(await store.replaceSessionSeed(seed), false);
  assert.deepEqual(store.getState(), before);
  assert.equal(store.getRevision(), 0);
  assert.equal(requestCount, 1);
});

test('Session action succeeds only after its authoritative result is adopted, without replay', async (t) => {
  const sessionId = 'action-authority';
  const authoritative = createDefaultSessionModel(sessionId);
  const layer = authoritative.graphics[0].layers[0];
  const action = {
    type: 'updateLayerProperties',
    graphicId: authoritative.graphics[0].id,
    layerId: layer.id,
    properties: { x: layer.x + 45 }
  };
  assert.equal(applyGraphicsAction(authoritative, action), true);
  let requestCount = 0;
  installBrowserSessionStoreMocks(t, {
    sessionId,
    fetchImpl: async () => {
      requestCount += 1;
      return {
        ok: true,
        status: 200,
        json: async () => ({ revision: 1, state: authoritative })
      };
    }
  });
  const store = createSessionStore(sessionId, {
    authorityMode: 'authenticated-project',
    deferRemoteHydration: true
  });

  assert.equal(await store.dispatchAction(action), true);
  assert.equal(requestCount, 1);
  assert.equal(store.getState().graphics[0].layers[0].x, layer.x);
});

test('Session action reports false when an accepted response omits the intended layer result', async (t) => {
  const sessionId = 'action-result-missing';
  const unchanged = createDefaultSessionModel(sessionId);
  const layer = unchanged.graphics[0].layers[0];
  const action = {
    type: 'updateLayerProperties',
    graphicId: unchanged.graphics[0].id,
    layerId: layer.id,
    properties: { x: layer.x + 45 }
  };
  let requestCount = 0;
  installBrowserSessionStoreMocks(t, {
    sessionId,
    fetchImpl: async () => {
      requestCount += 1;
      return {
        ok: true,
        status: 200,
        json: async () => ({ revision: 1, state: unchanged })
      };
    }
  });
  const store = createSessionStore(sessionId, { deferRemoteHydration: true });

  assert.equal(await store.dispatchAction(action), false);
  assert.equal(requestCount, 1);
  assert.equal(store.getState().graphics[0].layers[0].x, layer.x);
  assert.equal(doesAuthoritativeStateContainActionResult(unchanged, unchanged, action), false);
});

test('Session action reports false without replay when its response belongs to another Project', async (t) => {
  const sessionId = 'action-project-mismatch';
  const current = createDefaultSessionModel(sessionId);
  current.meta.persistedProjectId = 'project-current';
  const other = structuredClone(current);
  other.meta.persistedProjectId = 'project-other';
  const layer = current.graphics[0].layers[0];
  const action = {
    type: 'updateLayerProperties',
    graphicId: current.graphics[0].id,
    layerId: layer.id,
    properties: { x: layer.x + 20 }
  };
  let requestCount = 0;
  installBrowserSessionStoreMocks(t, {
    sessionId,
    fetchImpl: async (_url, options = {}) => {
      requestCount += 1;
      if (options.method === 'PATCH') {
        return {
          ok: true,
          status: 200,
          json: async () => ({ revision: 1, state: current })
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ revision: 2, state: other })
      };
    }
  });
  const store = createSessionStore(sessionId, {
    authorityMode: 'authenticated-project',
    deferRemoteHydration: true
  });

  assert.equal(await store.replaceSessionSeed(current), true);
  assert.equal(await store.dispatchAction(action), false);
  assert.equal(requestCount, 2);
  assert.equal(store.getState().meta.persistedProjectId, 'project-current');
  assert.equal(store.getState().graphics[0].layers[0].x, layer.x);
});

test('Signed-in persisted authoring routes defer remote session hydration while Output keeps runtime transport', () => {
  const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const authoringRouteBody = source.match(/function isPersistedAuthoringRoute\(nextRoute\) \{([\s\S]*?)\n\}/)?.[1] || '';

  assert.match(source, /const authorityMode = getSessionAuthorityMode\(/);
  assert.match(source, /store = createSessionStore\(route\.sessionId, \{[\s\S]*authorityMode,[\s\S]*deferRemoteHydration: true/);
  assert.match(source, /if \(authorityMode !== SESSION_AUTHORITY_MODES\.authenticatedProject\) \{[\s\S]*await store\.startRemoteSync\(\)/);
  assert.match(source, /function isPersistedAuthoringRoute\(nextRoute\) \{[\s\S]*\['gateway', 'designer', 'operator'\]\.includes\(nextRoute\?\.view\)/);
  assert.doesNotMatch(authoringRouteBody, /output/);
});

test('Persisted Project replacement starts session remote sync only after the Project seed is written', () => {
  const viewSource = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

  assert.match(viewSource, /const replaced = await store\.replaceSessionSeed\(sessionSeed\);[\s\S]*if \(!replaced\)[\s\S]*const synchronized = await store\.startRemoteSync\?\.\(\);[\s\S]*if \(synchronized === false\)[\s\S]*appContext\?\.markPersistedAuthoringReady\?\.\(\);[\s\S]*resetProjectSaveBaseline\(sessionSeed\);/);
  assert.match(viewSource, /const replaced = await store\.replaceSessionSeed\(sessionSeed\);[\s\S]*if \(!replaced\)[\s\S]*const synchronized = await store\.startRemoteSync\?\.\(\);[\s\S]*if \(synchronized === false\)[\s\S]*options\.onPersistedProjectReady\?\.\(\);[\s\S]*resetProjectSaveBaseline\(store\.getState\?\.\(\) \|\| sessionSeed\);/);
  assert.match(appSource, /const replaced = await store\.replaceSessionSeed\(session\);[\s\S]*if \(!replaced\) return false;[\s\S]*await store\.startRemoteSync\?\.\(\);/);
});

test('Persisted authoring direct routes ignore cached Project ids until lifecycle restore marks ready', () => {
  const session = createDefaultSessionModel('cached-authoring');
  session.meta.persistedProjectId = 'cached-project';
  session.meta.projectName = 'Cached unsaved Show';
  session.graphics[0].layers[0].text = 'GFX Studio 999';
  session.programGraphic = {
    sourceGraphicId: 'lower-third-demo',
    graphic: structuredClone(session.graphics[0]),
    assets: {},
    playback: { state: 'program' }
  };

  const notReadyContext = {
    projectApi: {},
    isSessionRestorePending: () => false,
    isPersistedAuthoringReady: () => false
  };
  const readyContext = {
    projectApi: {},
    isSessionRestorePending: () => false,
    isPersistedAuthoringReady: () => true
  };

  assert.equal(getPersistedAuthoringRestoreMessage(session, notReadyContext), 'Open a saved Show from Home.');
  assert.equal(getPersistedAuthoringRestoreMessage(session, readyContext), '');
  assert.equal(getPersistedAuthoringRestoreMessage(session, null), '');
});

test('Persisted authoring readiness is lifecycle based and not derived from cached session meta', () => {
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const controllerSource = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');

  assert.match(appSource, /let persistedAuthoringReady = false;/);
  assert.match(appSource, /authenticatedAppContext\.isPersistedAuthoringReady = \(\) => persistedAuthoringReady;/);
  assert.match(appSource, /authenticatedAppContext\.markPersistedAuthoringReady = \(\) => \{[\s\S]*persistedAuthoringReady = true;/);
  assert.match(appSource, /authenticatedAppContext\.clearPersistedAuthoringReady = \(\) => \{[\s\S]*persistedAuthoringReady = false;/);
  assert.match(appSource, /if \(!authenticatedAppContext\.isPersistedAuthoringReady\?\.\(\)\) \{[\s\S]*return false;[\s\S]*\}/);
  assert.match(controllerSource, /let activePersistedProjectId = appContext\?\.isPersistedAuthoringReady\?\.\(\)[\s\S]*latestSession\?\.meta\?\.persistedProjectId \|\| null[\s\S]*: null;/);
  assert.match(controllerSource, /if \(!appContext\.isPersistedAuthoringReady\?\.\(\)\) return 'Open a saved Show from Home\.';/);
  assert.match(controllerSource, /onPersistedProjectReady: \(\) => options\.appContext\?\.markPersistedAuthoringReady\?\.\(\)/);
  assert.match(controllerSource, /appContext\?\.clearPersistedAuthoringReady\?\.\(\);[\s\S]*await store\.replaceSessionSeed\?\.\(createGatewayNewShowSeed\(route\.sessionId\)\)/);
});

test('Persisted surface loading and switch cleanup are wired before Project replacement', () => {
  const source = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const openStart = source.indexOf('async function openPersistedProject');
  const openEnd = source.indexOf('async function createLocalShowFromHome', openStart);
  const openSource = source.slice(openStart, openEnd);
  const gatewayClickStart = source.indexOf("refs.showList?.addEventListener('click'");
  const gatewayClickEnd = source.indexOf('const controller = {', gatewayClickStart);
  const gatewayClickSource = source.slice(gatewayClickStart, gatewayClickEnd);

  assert.match(source, /gatewayMode = 'persisted-loading';[\s\S]*renderPersistedGatewayLoading\(\);/);
  assert.match(source, /function renderPersistedGatewayLoading\(\)[\s\S]*getPersistedGatewayShowsLoadingViewModel\(\)/);
  assert.match(source, /gatewayMode === 'persisted-loading'[\s\S]*Saved Shows are still loading\./);
  assert.match(source, /gatewayMode = 'persisted-error';[\s\S]*renderPersistedGatewayUnavailable\(\);/);
  assert.match(source, /function setGatewayProjectActionsDisabled\(disabled\)/);
  assert.match(source, /function beginPersistedProjectSwitch\(projectId = null, message = 'Loading saved Show\.\.\.'\)/);
  assert.match(source, /beginPersistedProjectSwitch\(projectId, 'Opening saved Show\.\.\.'\);[\s\S]*await projectApi\.openProject\(projectId\)/);
  assert.match(source, /const replaced = await store\.replaceSessionSeed\(sessionSeed\);[\s\S]*navigate\?\.\(view\);/);
  assert.match(source, /activeProjectId: isPersistedProjectSwitchPending \? null : activePersistedProjectId/);
  assert.match(source, /options\.onBeforeProjectSwitch\?\.\(\);[\s\S]*applyPersistedProjectImportText\(fileText, store, options\.projectApi, \{/);
  assert.match(appSource, /async function handleInternalNavigation\(event\) \{\s*if \(!shouldHandleInternalNavigationEvent\(event\)\) return;/);
  assert.ok(gatewayClickSource.indexOf('event.preventDefault();') > -1);
  assert.ok(gatewayClickSource.indexOf('event.preventDefault();') < gatewayClickSource.indexOf('await openPersistedProject(showId, action);'));
  assert.ok(openSource.indexOf('await projectApi.openProject(projectId)') < openSource.indexOf('await store.replaceSessionSeed(sessionSeed)'));
  assert.ok(openSource.indexOf('await store.replaceSessionSeed(sessionSeed)') < openSource.indexOf('appContext?.markPersistedAuthoringReady?.()'));
  assert.ok(openSource.indexOf('appContext?.markPersistedAuthoringReady?.()') < openSource.indexOf('navigate?.(view)'));
  assert.equal((openSource.match(/navigate\?\.\(view\)/g) || []).length, 1);
  assert.match(openSource, /if \(!result\?\.ok && !projectEnvelope\) \{[\s\S]*return false;[\s\S]*\}/);
});

test('Generic persisted Home to Operator navigation clears runtime before Operator first render', () => {
  const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

  assert.match(source, /async function preparePersistedAuthoringNavigation\(nextRoute\)/);
  assert.match(source, /route\?\.view !== 'gateway' \|\| nextRoute\?\.view !== 'operator'/);
  assert.match(source, /!session\?\.meta\?\.persistedProjectId/);
  assert.match(source, /session\.operatorPreviewGraphic && !session\.programGraphic/);
  assert.match(source, /const replaced = await store\.replaceSessionSeed\(session\);/);
  assert.match(source, /if \(!replaced\) return false;/);
  assert.match(source, /if \(!await preparePersistedAuthoringNavigation\(nextRoute\)\) return;/);
  assert.match(source, /async function renderRoute\(nextRoute\) \{[\s\S]*if \(!await preparePersistedAuthoringNavigation\(nextRoute\)\) return false;/);
  assert.match(source, /if \(!await preparePersistedAuthoringNavigation\(nextRoute\)\) return;[\s\S]*window\.history\.pushState/);
  assert.match(source, /async function renderRoute\(nextRoute\) \{[\s\S]*if \(!await preparePersistedAuthoringNavigation\(nextRoute\)\) return false;[\s\S]*viewController = createRouteController\(route\);/);
});

test('Designer Project switch cleanup remains while Operator has no obsolete graphic-bin selection state', () => {
  const source = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');

  assert.match(source, /function clearDesignerTransientState\(\)[\s\S]*selectedLayerId = null;[\s\S]*editingTextLayerId = null;[\s\S]*editingTextDraft = null;[\s\S]*copiedDesignerLayer = null;[\s\S]*dragState = null;[\s\S]*resizeState = null;[\s\S]*rotationState = null;[\s\S]*clearDesignerUndoSnapshot\(\);/);
  assert.match(source, /clearDesignerTransientState\(\)[\s\S]*querySelectorAll\('\[data-text-edit-layer\]'\)\.forEach\(\(editor\) => editor\.remove\(\)\)/);
  assert.match(source, /clearDesignerTransientState\(\)[\s\S]*classList\.remove\('is-dragging-layer', 'is-resizing-layer', 'is-rotating-layer'\)/);
  assert.match(source, /onBeforeProjectSwitch: clearDesignerTransientState/);
  assert.match(source, /destroy\(\) \{[\s\S]*clearDesignerTransientState\(\);[\s\S]*window\.removeEventListener\('pointermove'/);
  assert.doesNotMatch(source, /selectedOperatorGraphicId|clearOperatorTransientState/);
  assert.doesNotMatch(source, /render\(session\) \{[\s\S]{0,120}clearDesignerTransientState\(\);/);
});

test('Signed-in persisted authoring surfaces gate first render until session restore is ready', () => {
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const storeSource = readFileSync(new URL('../session-store.js', import.meta.url), 'utf8');
  const controllerSource = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');
  const viewsSource = readFileSync(new URL('../views.js', import.meta.url), 'utf8');

  assert.match(storeSource, /let initialHydrationComplete = false;/);
  assert.match(storeSource, /let remoteSyncStarted = false;/);
  assert.match(storeSource, /function startRemoteSync\(\)/);
  assert.match(storeSource, /if \(!deferRemoteHydration\) \{[\s\S]*startRemoteSync\(\);[\s\S]*\}/);
  assert.match(storeSource, /isHydrated: \(\) => initialHydrationComplete/);
  assert.match(storeSource, /whenHydrated: \(\) => initialHydrationPromise/);
  assert.match(storeSource, /startRemoteSync,/);
  assert.match(appSource, /let sessionRestoreComplete = true;/);
  assert.match(appSource, /authenticatedAppContext\.isSessionRestorePending = \(\) => !sessionRestoreComplete;/);
  assert.match(appSource, /const reconciled = await store\.startRemoteSync\(\);[\s\S]*if \(!reconciled\) \{[\s\S]*renderSessionStartupUnavailable\(\);[\s\S]*return false;/);
  assert.ok(appSource.indexOf('const reconciled = await store.startRemoteSync();') < appSource.indexOf('viewController = createRouteController(route);'));
  assert.match(appSource, /store\.whenHydrated\(\)\.finally\(\(\) => \{[\s\S]*sessionRestoreComplete = true;[\s\S]*viewController\?\.render\(store\.getState\(\)\);/);
  assert.match(controllerSource, /const restoreMessage = getPersistedAuthoringRestoreMessage\(session, appContext\);[\s\S]*renderDesignerRestoreState\(refs, restoreMessage\);[\s\S]*return;/);
  assert.match(controllerSource, /const restoreMessage = getPersistedAuthoringRestoreMessage\(session, appContext\);[\s\S]*renderOperatorRestoreState\(refs, restoreMessage\);[\s\S]*return;/);
  assert.match(controllerSource, /function getPersistedAuthoringRestoreMessage\(session, appContext\)[\s\S]*Restoring saved Show\.\.\.[\s\S]*Open a saved Show from Home\./);
  assert.match(controllerSource, /renderDesignerRestoreState\(refs, message\)[\s\S]*renderGraphicOrEmpty\(refs\.previewRoot, null, message\);/);
  assert.match(controllerSource, /renderOperatorRestoreState\(refs, message\)[\s\S]*renderGraphicOrEmpty\(refs\.programRoot, null, message\);/);
  assert.match(viewsSource, /const persistedLoading = options\.persistedLoading === true;/);
  assert.match(viewsSource, /const modeBadge = persistedLoading \? 'Saved to account' : 'Temporary';/);
  assert.match(controllerSource, /persistedLoading: Boolean\(appContext\?\.projectApi\?\.listProjects\)/);
});

test('Persisted Create New Show naming picks next Untitled Show number', () => {
  assert.equal(getNextPersistedUntitledShowName([]), 'Untitled Show 1');
  assert.equal(getNextPersistedUntitledShowName([
    { name: 'Untitled Show' }
  ]), 'Untitled Show 1');
  assert.equal(getNextPersistedUntitledShowName([
    { name: 'Untitled Show' },
    { name: 'Untitled Show 1' },
    { name: 'Untitled Show 2' },
    { name: 'Friday Show' }
  ]), 'Untitled Show 3');
  assert.equal(getNextPersistedUntitledShowName([
    { name: 'Untitled Show 2' },
    { name: 'Untitled Show 4' }
  ]), 'Untitled Show 1');
});

test('Project save dirty fingerprint ignores live runtime and detects durable authoring edits', () => {
  const session = createDefaultSession('dirty-state');
  session.meta.persistedProjectId = 'project-123';
  const savedFingerprint = getProjectDirtyFingerprint(session);

  applyGraphicsAction(session, { type: 'takePreview' });
  applyGraphicsAction(session, { type: 'swapPreviewProgram' });
  applyGraphicsAction(session, { type: 'clearPreviewGraphic' });
  assert.equal(getProjectDirtyFingerprint(session), savedFingerprint);

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: session.activeDesignGraphicId,
    layer: createDefaultTextLayer({ id: 'dirty-text-layer', text: 'Unsaved copy' })
  }), true);
  assert.notEqual(getProjectDirtyFingerprint(session), savedFingerprint);
});

test('Project save dirty fingerprint detects Operator Sequence authoring edits', () => {
  const session = createDefaultSession('operator-dirty-state');
  session.meta.persistedProjectId = 'project-operator';
  session.operatorRundownItems = [];
  const savedFingerprint = getProjectDirtyFingerprint(session);

  assert.equal(applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: session.activeDesignGraphicId,
    item: { id: 'operator-dirty-row' }
  }), true);
  assert.notEqual(getProjectDirtyFingerprint(session), savedFingerprint);
});

test('Designer Add to Sequence control is accessible, bounded to the active graphic, and binds once', async () => {
  const session = createDefaultSessionModel('designer-add-to-sequence');
  session.meta.persistedProjectId = 'project-designer-sequence';
  const button = createInteractiveButton();
  const feedback = [];
  let dispatchCount = 0;
  const baselineFingerprint = getProjectDirtyFingerprint(session);
  const activeBefore = session.activeDesignGraphicId;
  const sessionIdBefore = session.id;
  const projectIdBefore = session.meta.persistedProjectId;
  const sourceGraphicBefore = structuredClone(getGraphicById(session, activeBefore));
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));
  const actions = {
    addGraphicToRundown(graphicId) {
      dispatchCount += 1;
      return applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId });
    }
  };

  const model = updateDesignerAddToSequenceControl(button, session);
  assert.equal(model.graphicId, activeBefore);
  assert.equal(model.disabled, false);
  assert.equal(button.disabled, false);
  assert.equal(button.getAttribute('aria-label'), 'Add Demo Lower Third to Sequence');
  assert.equal(button.title, 'Add Demo Lower Third to the Operator Sequence');

  const cleanup = bindDesignerAddToSequenceControl(button, {
    getSession: () => session,
    actions,
    onAdded: () => feedback.push('Added to Sequence. Save Show to keep Sequence changes.')
  });
  updateDesignerAddToSequenceControl(button, session);
  updateDesignerAddToSequenceControl(button, session);
  assert.equal(button.listenerCount('click'), 1);

  await button.click();
  assert.equal(dispatchCount, 1);
  assert.equal(session.operatorRundownItems.length, 1);
  assert.equal(session.operatorRundownItems[0].sourceGraphicId, activeBefore);
  assert.notEqual(getProjectDirtyFingerprint(session), baselineFingerprint);
  assert.deepEqual(feedback, ['Added to Sequence. Save Show to keep Sequence changes.']);
  assert.equal(session.activeDesignGraphicId, activeBefore);
  assert.equal(session.id, sessionIdBefore);
  assert.equal(session.meta.persistedProjectId, projectIdBefore);
  assert.deepEqual(getGraphicById(session, activeBefore), sourceGraphicBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);

  await button.click();
  assert.equal(dispatchCount, 2);
  assert.equal(session.operatorRundownItems.length, 2);
  assert.equal(session.operatorRundownItems[1].sourceGraphicId, activeBefore);
  assert.notEqual(session.operatorRundownItems[0].id, session.operatorRundownItems[1].id);

  cleanup();
  assert.equal(button.listenerCount('click'), 0);
  await button.click();
  assert.equal(dispatchCount, 2);
});

test('Designer Add to Sequence is disabled and inert without a valid active graphic', async () => {
  const session = createDefaultSessionModel('designer-add-invalid');
  session.activeDesignGraphicId = 'missing-graphic';
  const button = createInteractiveButton();
  let dispatchCount = 0;
  const actions = {
    addGraphicToRundown() {
      dispatchCount += 1;
      return true;
    }
  };

  assert.deepEqual(getDesignerAddToSequenceViewModel(session), {
    graphic: null,
    graphicId: '',
    disabled: true,
    accessibleName: 'Add selected graphic to Sequence',
    title: 'Select a graphic to add it to Sequence'
  });
  updateDesignerAddToSequenceControl(button, session);
  assert.equal(button.disabled, true);
  assert.equal(await activateDesignerAddToSequence(session, actions), false);
  assert.equal(dispatchCount, 0);
});

test('Designer create edit add save reopen Operator load Take journey reaches Program and Output', async () => {
  const session = createDefaultSessionModel('designer-sequence-journey');
  session.meta.persistedProjectId = 'project-designer-sequence-journey';
  const libraryActions = createLibraryActions(session);

  assert.equal(handleGraphicLibraryCommand({
    type: 'create',
    id: 'journey-graphic'
  }, session, libraryActions), true);
  assert.equal(session.activeDesignGraphicId, 'journey-graphic');
  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'journey-graphic',
    layer: createDefaultTextLayer({ id: 'journey-text', text: 'Journey graphic' })
  }), true);

  const addButton = createInteractiveButton();
  updateDesignerAddToSequenceControl(addButton, session);
  const cleanup = bindDesignerAddToSequenceControl(addButton, {
    getSession: () => session,
    actions: createOperatorActions(session)
  });
  await addButton.click();
  cleanup();
  assert.equal(session.operatorRundownItems.length, 1);
  assert.equal(session.operatorRundownItems[0].sourceGraphicId, 'journey-graphic');

  const savePayload = createProjectSaveRequestPayload(session);
  assert.equal(savePayload.project.savedGraphics.some((graphic) => graphic.id === 'journey-graphic'), true);
  assert.equal(savePayload.project.operatorSequences[0].items[0].graphicId, 'journey-graphic');

  const reopened = importProjectToSessionSeed(savePayload.project);
  assert.equal(reopened.ok, true);
  const reopenedSession = repairSessionState({
    ...reopened.sessionSeed,
    meta: {
      ...reopened.sessionSeed.meta,
      persistedProjectId: session.meta.persistedProjectId
    }
  }, session.id);
  const [row] = reopenedSession.operatorRundownItems;
  assert.equal(getGraphicById(reopenedSession, 'journey-graphic').layers[0].text, 'Journey graphic');
  assert.equal(row.sourceGraphicId, 'journey-graphic');

  const links = getViewLinks(reopenedSession.id, `http://localhost:8000/?view=designer&session=${reopenedSession.id}`);
  assert.match(links.operator, new RegExp(`view=operator&session=${reopenedSession.id}`));
  const designerRoot = createMarkupRoot();
  mountDesignerView(designerRoot, { viewLinks: links });
  assert.match(designerRoot.innerHTML, new RegExp(`href="${links.operator.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>Operate<`));
  const operatorMarkup = renderOperatorGraphicBinMarkup(reopenedSession);
  assert.match(operatorMarkup, new RegExp(`data-load-rundown-preview="${row.id}"`));
  assert.doesNotMatch(operatorMarkup, /data-add-rundown-graphic=|Add Graphic|Send to Show/);

  const operatorActions = createOperatorActions(reopenedSession);
  assert.equal(handleOperatorRundownCommand({ type: 'load', rundownItemId: row.id }, reopenedSession, operatorActions), true);
  assert.equal(reopenedSession.operatorPreviewGraphic.sourceGraphicId, 'journey-graphic');
  assert.equal(operatorActions.takePreview(), true);
  assert.equal(reopenedSession.programGraphic.sourceGraphicId, 'journey-graphic');
  assert.equal(getOutputRenderState(reopenedSession).graphic.id, 'journey-graphic');
});

test('Project save status model distinguishes persisted and temporary Shows', () => {
  const localSession = createDefaultSession('local-save-status');
  const persistedSession = createDefaultSession('persisted-save-status');
  persistedSession.meta.persistedProjectId = 'project-save-status';

  assert.deepEqual(getProjectSaveStatusViewModel(localSession), {
    projectId: null,
    isPersisted: false,
    canSave: false,
    status: 'temporary',
    label: 'Temporary — export to keep'
  });
  assert.deepEqual(getProjectSaveStatusViewModel(persistedSession, {
    projectId: 'project-save-status',
    savedFingerprint: getProjectDirtyFingerprint(persistedSession),
    status: 'saved',
    message: ''
  }), {
    projectId: 'project-save-status',
    isPersisted: true,
    canSave: true,
    status: 'saved',
    label: 'Saved'
  });
  assert.equal(getProjectSaveStatusViewModel(persistedSession, {
    projectId: 'project-save-status',
    savedFingerprint: '',
    status: 'unsaved',
    message: ''
  }).label, 'Unsaved changes');
  assert.equal(getProjectSaveStatusViewModel(persistedSession, {
    projectId: 'project-save-status',
    savedFingerprint: '',
    status: 'saving',
    message: ''
  }).label, 'Saving...');
  assert.equal(getProjectSaveStatusViewModel(persistedSession, {
    projectId: 'project-save-status',
    savedFingerprint: '',
    status: 'failed',
    message: ''
  }).label, 'Save failed');
});

test('Persisted Show rename is saved to row name project JSON session and export after reopen', () => {
  const openedProjectRow = {
    id: 'project-rename-save',
    name: 'Untitled Show 2',
    project: JSON.parse(createProjectExportPayload({
      ...createDefaultSession('rename-save-open'),
      meta: {
        ...createDefaultSession('rename-save-open').meta,
        projectName: 'Untitled Show 2'
      }
    }).json)
  };
  const opened = importProjectToSessionSeed(openedProjectRow.project);
  assert.equal(opened.ok, true);

  const session = repairSessionState({
    ...opened.sessionSeed,
    meta: {
      ...(opened.sessionSeed.meta || {}),
      projectName: openedProjectRow.name,
      persistedProjectId: openedProjectRow.id,
      persistedProjectName: openedProjectRow.name,
      persistedProjectMode: 'account'
    },
    operatorPreviewGraphic: {
      graphic: opened.sessionSeed.graphics[0],
      assets: []
    },
    programGraphic: {
      graphic: opened.sessionSeed.graphics[0],
      assets: []
    }
  }, 'rename-save-open');

  const savedFingerprint = getProjectDirtyFingerprint(session);
  assert.equal(applyGraphicsAction(session, {
    type: 'setProjectName',
    name: 'Newest Show'
  }), true);
  assert.equal(session.meta.projectName, 'Newest Show');
  assert.equal(session.meta.persistedProjectName, 'Untitled Show 2');
  assert.notEqual(getProjectDirtyFingerprint(session), savedFingerprint);

  const savePayload = createProjectSaveRequestPayload(session);
  assert.equal(savePayload.name, 'Newest Show');
  assert.equal(savePayload.project.name, 'Newest Show');
  assert.equal('operatorPreviewGraphic' in savePayload.project, false);
  assert.equal('programGraphic' in savePayload.project, false);

  const sanitized = sanitizeProjectDocument(savePayload.project, {
    name: savePayload.name,
    fallbackName: 'Untitled Show'
  });
  assert.equal(sanitized.ok, true);
  assert.equal(sanitized.name, 'Newest Show');
  assert.equal(sanitized.project.name, 'Newest Show');

  const savedProjectRow = {
    id: openedProjectRow.id,
    name: sanitized.name,
    project: sanitized.project
  };
  const summary = createProjectSummary({
    id: savedProjectRow.id,
    name: savedProjectRow.name,
    project_json: savedProjectRow.project,
    schema_version: 1,
    source: 'created',
    updated_at: '2026-07-07T12:00:00Z',
    last_opened_at: '2026-07-07T12:00:00Z'
  });
  assert.equal(summary.name, 'Newest Show');

  const reopened = importProjectToSessionSeed(savedProjectRow.project);
  assert.equal(reopened.ok, true);
  const reopenedSession = repairSessionState({
    ...reopened.sessionSeed,
    meta: {
      ...(reopened.sessionSeed.meta || {}),
      projectName: savedProjectRow.name,
      persistedProjectId: savedProjectRow.id,
      persistedProjectName: savedProjectRow.name,
      persistedProjectMode: 'account'
    }
  }, 'rename-save-open');

  assert.equal(savedProjectRow.name, 'Newest Show');
  assert.equal(savedProjectRow.project.name, 'Newest Show');
  assert.equal(reopenedSession.meta.projectName, 'Newest Show');
  assert.equal(getProjectNameViewModel(reopenedSession).name, 'Newest Show');
  assert.equal(getProjectExportFileName(reopenedSession), 'newest-show.gfxproject.json');
  assert.equal(JSON.parse(createProjectExportPayload(reopenedSession).json).name, 'Newest Show');
  assert.equal(reopenedSession.operatorPreviewGraphic, null);
  assert.equal(reopenedSession.programGraphic, null);
});

test('Save Show commits a visible unsubmitted topbar name before building payload', async () => {
  const session = createDefaultSession('unsubmitted-save-name');
  session.meta.persistedProjectId = 'project-visible-name';
  session.meta.persistedProjectName = 'Untitled Show 2';
  session.meta.projectName = 'Untitled Show 2';

  const committed = await commitProjectNameInputBeforeSave(
    { projectNameInput: { value: 'Newest Show' } },
    {
      setProjectName(name) {
        return applyGraphicsAction(session, { type: 'setProjectName', name });
      }
    },
    session,
    () => session
  );
  const savePayload = createProjectSaveRequestPayload(committed);

  assert.equal(committed.meta.projectName, 'Newest Show');
  assert.equal(savePayload.name, 'Newest Show');
  assert.equal(savePayload.project.name, 'Newest Show');
});

test('Gateway card styling keeps cards compact and actions grouped', () => {
  const css = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');

  assert.match(css, /\.gateway-shell\s*\{[^}]*height:\s*100vh;/s);
  assert.match(css, /\.gateway-shell\s*\{[^}]*overflow-y:\s*auto;/s);
  assert.match(css, /\.gateway-shell\s*\{[^}]*overflow-x:\s*hidden;/s);
  assert.match(css, /\.gateway-main\s*\{[^}]*padding:\s*40px 0;/s);
  assert.match(css, /\.gateway-show-card,\s*\.gateway-template-card\s*\{[^}]*gap:\s*13px;/s);
  assert.match(css, /\.gateway-show-item\s*\{[^}]*padding:\s*13px;/s);
  assert.match(css, /\.gateway-show-item h2\s*\{[^}]*font-size:\s*18px;/s);
  assert.match(css, /\.gateway-stat\s*\{[^}]*display:\s*flex;/s);
  assert.match(css, /\.gateway-stat\s*\{[^}]*padding:\s*8px 10px;/s);
  assert.match(css, /\.gateway-show-actions--management\s*\{[^}]*border-top:\s*1px solid rgba\(148,\s*163,\s*184,\s*0\.16\);/s);
  assert.match(css, /\.gateway-account-controls \.topbar-auth-controls\s*\{/);
  assert.match(css, /\.project-save-status\[data-project-save-state="saved"\]\s*\{/);
  assert.match(css, /\.topbar-menu-panel\s*\{/);
  assert.match(css, /\.icon-tool-btn\s*\{/);
  assert.match(css, /\.topbar-icon\s*\{/);
  assert.match(css, /\.home-template-grid\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\);/s);
  assert.match(css, /\.home-template-card\[disabled\]\s*\{[^}]*cursor:\s*not-allowed;/s);
});

test('Designer and Operator topbars expose Save plus account and Show menus without inline file buttons', () => {
  const designerRoot = createMarkupRoot();
  const operatorRoot = createMarkupRoot();
  const outputRoot = createMarkupRoot();

  mountDesignerView(designerRoot, { viewLinks: {}, showAccountControl: true });
  mountOperatorView(operatorRoot, { viewLinks: {}, showAccountControl: true });
  mountOutputView(outputRoot);

  for (const markup of [designerRoot.innerHTML, operatorRoot.innerHTML]) {
    assert.match(markup, /data-project-name-input/);
    assert.match(markup, /data-save-project/);
    assert.match(markup, /data-project-save-status/);
    assert.match(markup, /aria-label="Show menu"/);
    assert.match(markup, /title="Show menu"/);
    assert.match(markup, /aria-haspopup="menu"/);
    assert.match(markup, /data-project-file-menu-trigger/);
    assert.match(markup, /data-project-file-menu/);
    assert.match(markup, /class="topbar-icon"/);
    assert.match(markup, /data-export-project/);
    assert.match(markup, /data-import-project-trigger/);
    assert.match(markup, /aria-label="Account"/);
    assert.match(markup, /title="Account"/);
    assert.match(markup, /data-project-account-menu-trigger/);
    assert.match(markup, /data-project-account-menu-panel/);
    assert.doesNotMatch(markup, /data-project-name-save/);
    assert.doesNotMatch(markup, />Rename<\/button>/);
    assert.doesNotMatch(markup, />Menu<\/button>/);
    assert.doesNotMatch(markup, />Acct<\/button>/);
    assert.doesNotMatch(markup, /class="topbar-auth-controls"/);
  }

  assert.doesNotMatch(outputRoot.innerHTML, /data-save-project/);
  assert.doesNotMatch(outputRoot.innerHTML, /data-project-file-menu/);
  assert.doesNotMatch(outputRoot.innerHTML, /data-project-account-menu/);
  assert.doesNotMatch(outputRoot.innerHTML, /app-topbar/);
});

test('Gateway new Show seed resets runtime state without removing starter graphics', () => {
  const seed = repairSessionState(createGatewayNewShowSeed('new-show'), 'new-show');

  assert.equal(seed.meta.projectName, 'Untitled Show');
  assert.equal(seed.graphics.length > 0, true);
  assert.equal(seed.activeDesignGraphicId, 'lower-third-demo');
  assert.equal(getGraphicById(seed, seed.activeDesignGraphicId)?.id, 'lower-third-demo');
  assert.equal(seed.operatorPreviewGraphic, null);
  assert.equal(seed.programGraphic, null);
  assert.equal(seed.selectedOperatorRundownItemId, null);
  assert.equal(seed.lastLoadedPreviewRundownItemId, null);
  assert.equal(seed.lastTakenProgramRundownItemId, null);
  assert.deepEqual(getOutputRenderState(seed), { graphic: null, assets: null });
});

test('Designer add actions work immediately against a Gateway-created Show seed', () => {
  const session = repairSessionState(createGatewayNewShowSeed('gateway-designer-sync'), 'gateway-designer-sync');
  const activeGraphic = getGraphicById(session, session.activeDesignGraphicId);
  const initialLayerCount = activeGraphic.layers.length;

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: session.activeDesignGraphicId,
    layer: createDefaultTextLayer({ id: 'gateway-text-layer' })
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: session.activeDesignGraphicId,
    layer: createDefaultRectangleLayer({ id: 'gateway-rectangle-layer' })
  }), true);

  const updatedGraphic = getGraphicById(session, session.activeDesignGraphicId);
  assert.equal(updatedGraphic.layers.length, initialLayerCount + 2);
  assert.equal(updatedGraphic.layers.some((layer) => layer.id === 'gateway-text-layer'), true);
  assert.equal(updatedGraphic.layers.some((layer) => layer.id === 'gateway-rectangle-layer'), true);
  assert.deepEqual(getOutputRenderState(session), { graphic: null, assets: null });
});

test('Home renders local Show entry point without Designer Operator or Output chrome', () => {
  const root = createMarkupRoot();

  mountGatewayView(root, {
    viewLinks: {
      designer: 'http://localhost:8000/?view=designer&session=demo',
      operator: 'http://localhost:8000/?view=operator&session=demo',
      output: 'http://localhost:8000/?view=output&session=demo'
    }
  });

  assert.match(root.innerHTML, /data-gateway-root/);
  assert.match(root.innerHTML, /Dekorum/);
  assert.match(root.innerHTML, />Home<\/div>/);
  assert.doesNotMatch(root.innerHTML, /Gateway \/ Shows/);
  assert.doesNotMatch(root.innerHTML, /Local show gateway prototype/);
  assert.match(root.innerHTML, /Recent Shows/);
  assert.match(root.innerHTML, /Your Shows/);
  assert.match(root.innerHTML, /Create and operate broadcast Shows/);
  assert.match(root.innerHTML, /Local drafts live in this browser session for now/);
  assert.match(root.innerHTML, /Temporary local drafts/);
  assert.match(root.innerHTML, /export <code>\.gfxproject\.json<\/code> when you want a durable copy/);
  assert.match(root.innerHTML, /data-gateway-show-list/);
  assert.match(root.innerHTML, /data-gateway-account-controls hidden/);
  assert.match(root.innerHTML, />Create New Show<\/button>/);
  assert.match(root.innerHTML, />Import Show \/ Project File<\/button>/);
  assert.match(root.innerHTML, /data-home-template-section/);
  assert.match(root.innerHTML, /Start from a template/);
  assert.match(root.innerHTML, />Placeholders<\/span>/);
  assert.match(root.innerHTML, /data-template-create-show/);
  assert.match(root.innerHTML, /Blank Show/);
  assert.match(root.innerHTML, /Create a new Show/);
  assert.match(root.innerHTML, /Lower Thirds/);
  assert.match(root.innerHTML, /Sports/);
  assert.match(root.innerHTML, /Live Chat/);
  assert.match(root.innerHTML, /Scoreboard/);
  assert.match(root.innerHTML, /QR \/ Callout/);
  assert.equal((root.innerHTML.match(/Coming later/g) || []).length, 5);
  assert.equal((root.innerHTML.match(/disabled aria-disabled="true"/g) || []).length, 5);
  assert.match(root.innerHTML, /\.gfxproject\.json/);
  assert.match(root.innerHTML, /data-project-file-status/);
  assert.doesNotMatch(root.innerHTML, /designer-workspace/);
  assert.doesNotMatch(root.innerHTML, /surface-sidebar/);
  assert.doesNotMatch(root.innerHTML, /data-take/);
  assert.doesNotMatch(root.innerHTML, /data-output-root/);
});

test('Designer diagnostics and reset render in a demoted loopback debug section', () => {
  const root = createMarkupRoot();

  mountDesignerView(root, { showDevelopmentDebug: true });

  assert.match(root.innerHTML, /<details class="panel diagnostics-panel debug-panel" data-surface-section="session-diagnostics">/);
  assert.match(root.innerHTML, /<summary>Development Debug<\/summary>/);
  assert.match(root.innerHTML, /data-session-diagnostics/);
  assert.match(root.innerHTML, /data-reset-session/);
  assert.doesNotMatch(root.innerHTML, /data-surface-section="designer-direction"/);
  assert.doesNotMatch(root.innerHTML, /Create and edit saved graphics\./);
  assert.doesNotMatch(root.innerHTML, /data-surface-section="designer-library"/);
  assert.match(root.innerHTML, /data-surface-section="designer-graphics-tray"/);
  assert.match(root.innerHTML, /data-surface-section="designer-layer-controls"/);
  assert.match(root.innerHTML, /data-surface-section="designer-layers"/);
  assert.match(root.innerHTML, /data-surface-section="designer-elements"/);
  assert.match(root.innerHTML, /data-surface-section="designer-canvas"/);
  assert.doesNotMatch(root.innerHTML, /Live Preview and Program stay in Operator\./);
});

test('manual Show import export controls render on Designer and Operator only', () => {
  const designerRoot = createMarkupRoot();
  const operatorRoot = createMarkupRoot();
  const outputRoot = createMarkupRoot();

  mountDesignerView(designerRoot, { showAccountControl: true });
  mountOperatorView(operatorRoot, { showAccountControl: true });
  mountOutputView(outputRoot);

  for (const markup of [designerRoot.innerHTML, operatorRoot.innerHTML]) {
    assert.match(markup, /data-project-workflow-controls/);
    assert.match(markup, /data-project-workflow-row/);
    assert.match(markup, /data-project-name-control/);
    assert.match(markup, /data-project-name-input/);
    assert.match(markup, />Show<\/label>/);
    assert.match(markup, /aria-label="Show name"/);
    assert.match(markup, /value="Dekorum Demo"/);
    assert.doesNotMatch(markup, /data-project-name-save/);
    assert.doesNotMatch(markup, />Rename<\/button>/);
    assert.match(markup, /data-project-file-controls/);
    assert.match(markup, /aria-label="Show menu"/);
    assert.match(markup, /title="Show menu"/);
    assert.match(markup, /aria-label="Account"/);
    assert.match(markup, /title="Account"/);
    assert.match(markup, /data-export-project/);
    assert.match(markup, /data-import-project-trigger/);
    assert.match(markup, /data-import-project-file/);
    assert.match(markup, /accept="\.gfxproject\.json,\.json,application\/json"/);
    assert.match(markup, /data-project-file-status/);
    assert.match(markup, /role="status" aria-live="polite"/);
    assert.match(markup, />Export Show<\/button>/);
    assert.match(markup, />Import Show<\/button>/);
    assert.match(markup, /aria-label="Import Show file"/);
    assert.match(markup, /<nav class="surface-nav" aria-label="Surfaces">[\s\S]*>Home<\/a>[\s\S]*>Design<\/a>[\s\S]*>Operate<\/a>[\s\S]*>Output<\/a>/);
    assert.doesNotMatch(markup, />Gateway<\/a>/);
    assert.doesNotMatch(markup, />Project<\/label>/);
    assert.doesNotMatch(markup, />Export Project<\/button>/);
    assert.doesNotMatch(markup, />Import Project<\/button>/);
  }

  assert.doesNotMatch(outputRoot.innerHTML, /data-project-file-controls/);
  assert.doesNotMatch(outputRoot.innerHTML, /data-project-workflow-controls/);
  assert.doesNotMatch(outputRoot.innerHTML, /data-project-name-control/);
  assert.doesNotMatch(outputRoot.innerHTML, /data-project-file-status/);
  assert.doesNotMatch(outputRoot.innerHTML, /data-export-project/);
  assert.doesNotMatch(outputRoot.innerHTML, /data-import-project-trigger/);
});

test('project status topbar layout keeps status bounded away from surface navigation', () => {
  const css = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');

  assert.match(css, /\.app-topbar\s*\{[^}]*display:\s*grid;/s);
  assert.match(css, /\.app-topbar\s*\{[^}]*grid-template-columns:\s*minmax\(150px,\s*0\.6fr\) auto minmax\(430px,\s*1fr\);/s);
  assert.match(css, /\.surface-nav\s*\{[^}]*display:\s*inline-flex;/s);
  assert.match(css, /\.surface-nav\s*\{[^}]*justify-self:\s*center;/s);
  assert.match(css, /\.surface-nav \.tool-btn\s*\{[^}]*border-radius:\s*999px;/s);
  assert.match(css, /\.project-workflow-controls\s*\{[^}]*display:\s*grid;/s);
  assert.match(css, /\.project-workflow-controls\s*\{[^}]*width:\s*min\(620px,\s*48vw\);/s);
  assert.match(css, /\.project-workflow-row\s*\{[^}]*justify-content:\s*flex-end;/s);
  assert.match(css, /@media \(max-width:\s*1180px\)/);
  assert.match(css, /@media \(max-width:\s*1180px\)\s*\{[\s\S]*\.project-workflow-controls\s*\{[^}]*width:\s*min\(500px,\s*45vw\);/s);
  assert.match(css, /\.project-file-status\s*\{[^}]*width:\s*100%;/s);
  assert.match(css, /\.project-file-status\s*\{[^}]*max-width:\s*100%;/s);
  assert.match(css, /\.project-file-status\s*\{[^}]*text-overflow:\s*ellipsis;/s);
  assert.match(css, /\.project-file-status\s*\{[^}]*white-space:\s*nowrap;/s);
});

test('project name view model and action update session metadata only', () => {
  const session = createDefaultSession('rename-project');
  session.meta.updatedAt = 1;
  session.assets = [createTestImageAsset()];
  const beforeGraphics = structuredClone(session.graphics);
  const beforeAssets = structuredClone(session.assets);
  const beforeRundown = structuredClone(session.operatorRundownItems);
  const beforePreview = structuredClone(session.operatorPreviewGraphic);
  const beforeProgram = structuredClone(session.programGraphic);

  assert.equal(getProjectNameViewModel(session).name, 'Dekorum Demo');
  assert.equal(applyGraphicsAction(session, {
    type: 'setProjectName',
    name: '  Friday Night Show  '
  }), true);

  assert.equal(session.meta.projectName, 'Friday Night Show');
  assert.equal(session.meta.updatedAt > 1, true);
  assert.equal(getProjectNameViewModel(session).name, 'Friday Night Show');
  assert.deepEqual(session.graphics, beforeGraphics);
  assert.deepEqual(session.assets, beforeAssets);
  assert.deepEqual(session.operatorRundownItems, beforeRundown);
  assert.deepEqual(session.operatorPreviewGraphic, beforePreview);
  assert.deepEqual(session.programGraphic, beforeProgram);
  assert.deepEqual(getOutputRenderState(session), { graphic: null, assets: null });
});

test('empty project rename normalizes to the existing project name', () => {
  const session = createDefaultSession('rename-empty-project');

  assert.equal(applyGraphicsAction(session, {
    type: 'setProjectName',
    name: 'Broadcast Package'
  }), true);
  const updatedAt = session.meta.updatedAt;

  assert.equal(applyGraphicsAction(session, {
    type: 'setProjectName',
    name: '   '
  }), true);

  assert.equal(session.meta.projectName, 'Broadcast Package');
  assert.equal(session.meta.updatedAt, updatedAt);
});

test('project export filenames sanitize unsafe and long project names safely', () => {
  const unsafeSession = createDefaultSession('unsafe-export-name');
  unsafeSession.meta.projectName = '  Friday & Saturday / Open:Close?!  ';

  assert.equal(getProjectExportFileName(unsafeSession), 'friday-and-saturday-open-close.gfxproject.json');

  const longSession = createDefaultSession('long-export-name');
  longSession.meta.projectName = `Show ${'Very Long Segment '.repeat(12)}`;
  const fileName = getProjectExportFileName(longSession);
  const baseName = fileName.replace(/\.gfxproject\.json$/, '');

  assert.equal(fileName.endsWith('.gfxproject.json'), true);
  assert.equal(baseName.length <= 80, true);
  assert.doesNotMatch(fileName, /\s|\/|:|\?|!/);
});

test('project export payload uses repaired schema filename and excludes live state', () => {
  const session = createDefaultSession('manual-export');
  session.meta.projectName = 'Friday Show: Open / Close';
  applyGraphicsAction(session, { type: 'takePreview' });
  session.selectedLayerId = 'text-1';
  session.activeTextEditLayerId = 'text-1';
  session.clipboard = { layer: { id: 'copy' } };
  session.hoverState = { row: 'x' };
  session.outputRenderState = { graphic: session.programGraphic };

  const payload = createProjectExportPayload(session);
  const exported = JSON.parse(payload.json);

  assert.equal(getProjectExportFileName(session), 'friday-show-open-close.gfxproject.json');
  assert.equal(payload.fileName, 'friday-show-open-close.gfxproject.json');
  assert.equal(payload.mimeType, 'application/json');
  assert.equal(exported.schemaVersion, 1);
  assert.equal(exported.name, 'Friday Show: Open / Close');
  assert.equal(exported.savedGraphics.length >= 1, true);
  assert.equal('operatorPreviewGraphic' in exported, false);
  assert.equal('programGraphic' in exported, false);
  assert.equal('outputRenderState' in exported, false);
  assert.equal('selectedLayerId' in exported, false);
  assert.equal('activeTextEditLayerId' in exported, false);
  assert.equal('clipboard' in exported, false);
  assert.equal('hoverState' in exported, false);
  assert.equal(exported.metadata.sourceSessionId, undefined);
});

test('serializeProject strips sourceSessionId while preserving portable metadata', () => {
  const json = serializeProject({
    name: 'Metadata Show',
    metadata: {
      sourceSessionId: 'local-session-id',
      userNote: 'portable'
    },
    savedGraphics: [{
      id: 'graphic-one',
      name: 'Graphic One'
    }]
  });
  const exported = JSON.parse(json);

  assert.equal(exported.metadata.sourceSessionId, undefined);
  assert.equal(exported.metadata.userNote, 'portable');
  assert.equal(exported.savedGraphics.length, 1);
});

test('manual Project import applies safe session seed and clears live state', async () => {
  const importedJson = serializeProject({
    id: 'imported-show',
    name: 'Imported Show',
    savedGraphics: [{
      id: 'graphic-one',
      name: 'Graphic One',
      layers: [{ id: 'imported-text', type: 'text', text: 'Imported' }]
    }, {
      id: 'graphic-two',
      name: 'Graphic Two',
      layers: [{ id: 'imported-rect', type: 'rectangle', fill: '#123456' }]
    }],
    operatorSequences: [{
      id: 'main-sequence',
      items: [
        { id: 'sequence-one', graphicId: 'graphic-one', displayNameSnapshot: 'Graphic One' },
        { id: 'sequence-two', graphicId: 'graphic-two', displayNameSnapshot: 'Graphic Two' }
      ]
    }],
    operatorPreviewGraphic: { id: 'preview' },
    programGraphic: { id: 'program' },
    outputRenderState: { graphic: {} }
  });
  let state = createDefaultSession('manual-import');
  applyGraphicsAction(state, { type: 'takePreview' });
  const store = {
    replaceSessionSeed(seed) {
      state = repairSessionState(seed, 'manual-import');
      return true;
    }
  };

  const result = await applyProjectImportText(importedJson, store);

  assert.equal(result.ok, true);
  assert.equal(result.message, 'Project imported. Preview and Program were cleared.');
  assert.equal(state.meta.projectName, 'Imported Show');
  assert.deepEqual(state.graphics.map((graphic) => graphic.id), ['graphic-one', 'graphic-two']);
  assert.deepEqual(state.operatorRundownItems.map((item) => item.id), ['sequence-one', 'sequence-two']);
  assert.equal(state.operatorPreviewGraphic, null);
  assert.equal(state.programGraphic, null);
  assert.deepEqual(getOutputRenderState(state), { graphic: null, assets: null });
  assert.equal('selectedLayerId' in state, false);
  assert.equal('activeTextEditLayerId' in state, false);
  assert.equal('clipboard' in state, false);
});

test('persisted Show-menu import creates a new owned Project context without overwriting previous Project', async () => {
  const previous = createDefaultSession('persisted-import');
  previous.meta.projectName = 'Previous Saved Show';
  previous.meta.persistedProjectId = 'project-old';
  previous.meta.persistedProjectName = 'Previous Saved Show';
  previous.meta.persistedProjectMode = 'account';
  applyGraphicsAction(previous, { type: 'takePreview' });

  const importedSource = createDefaultSession('imported-owned-copy');
  importedSource.meta.projectName = 'Imported Hosted Copy';
  importedSource.owner_user_id = 'malicious-owner';
  importedSource.project_id = 'malicious-project';
  importedSource.metadata = { sourceSessionId: 'old-session' };
  importedSource.outputToken = 'not-portable';
  importedSource.auth = { session: 'not-portable' };
  importedSource.betaInvites = [{ email: 'nobody@example.invalid' }];
  addSecondGraphic(importedSource, { name: 'Imported Graphic' });
  applyGraphicsAction(importedSource, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'imported-sequence-row' }
  });
  applyGraphicsAction(importedSource, {
    type: 'loadRundownItemToPreview',
    rundownItemId: 'imported-sequence-row'
  });
  applyGraphicsAction(importedSource, { type: 'takePreview' });

  const fileText = serializeProject(createProjectExportPayload(importedSource).project);
  let state = repairSessionState(previous, 'persisted-import');
  const events = [];
  const store = {
    getState() {
      return state;
    },
    replaceSessionSeed(seed) {
      events.push('replace');
      state = repairSessionState(seed, 'persisted-import');
      return true;
    },
    async startRemoteSync() {
      events.push('sync');
    }
  };
  const calls = [];
  const projectApi = {
    async importProject(payload) {
      events.push('import-api');
      calls.push(payload);
      assert.equal(payload.name, 'Imported Hosted Copy');
      assert.equal(payload.project.name, 'Imported Hosted Copy');
      const payloadText = JSON.stringify(payload.project);
      assert.equal(payloadText.includes('project-old'), false);
      assert.equal(payloadText.includes('malicious-owner'), false);
      assert.equal(payloadText.includes('malicious-project'), false);
      assert.equal(payloadText.includes('not-portable'), false);
      assert.equal(payloadText.includes('sourceSessionId'), false);
      assert.equal(payloadText.includes('nobody@example.invalid'), false);
      assert.equal(payloadText.includes('operatorPreviewGraphic'), false);
      assert.equal(payloadText.includes('programGraphic'), false);
      assert.equal(payloadText.includes('outputRenderState'), false);
      return {
        ok: true,
        project: {
          id: 'project-new',
          name: 'Imported Hosted Copy',
          project: payload.project
        }
      };
    }
  };

  const result = await applyPersistedProjectImportText(fileText, store, projectApi, {
    onPersistedProjectReady: () => events.push('ready')
  });

  assert.equal(result.ok, true);
  assert.equal(result.projectRow.id, 'project-new');
  assert.equal(calls.length, 1);
  assert.deepEqual(events, ['import-api', 'replace', 'sync', 'ready']);
  assert.equal(state.meta.projectName, 'Imported Hosted Copy');
  assert.equal(state.meta.persistedProjectId, 'project-new');
  assert.equal(state.meta.persistedProjectName, 'Imported Hosted Copy');
  assert.equal(state.meta.persistedProjectId === previous.meta.persistedProjectId, false);
  assert.equal(state.operatorPreviewGraphic, null);
  assert.equal(state.programGraphic, null);
  assert.deepEqual(getOutputRenderState(state), { graphic: null, assets: null });
  assert.equal(getProjectSaveStatusViewModel(state).status, 'saved');
  assert.equal(createProjectSaveRequestPayload(state).name, 'Imported Hosted Copy');
});

test('persisted Show import does not mark authoring ready or start sync when session replacement is rejected', async () => {
  const importedSource = createDefaultSession('rejected-import-source');
  importedSource.meta.projectName = 'Rejected Import';
  const fileText = serializeProject(createProjectExportPayload(importedSource).project);
  const events = [];
  const store = {
    getState: () => createDefaultSession('rejected-import-target'),
    async replaceSessionSeed() {
      events.push('replace');
      return false;
    },
    async startRemoteSync() {
      events.push('sync');
    }
  };
  const projectApi = {
    async importProject(payload) {
      events.push('import-api');
      return {
        ok: true,
        project: {
          id: 'project-rejected-import',
          name: payload.name,
          project: payload.project
        }
      };
    }
  };

  const result = await applyPersistedProjectImportText(fileText, store, projectApi, {
    onPersistedProjectReady: () => events.push('ready')
  });

  assert.equal(result.ok, false);
  assert.equal(result.message, 'Import failed: Session replacement was rejected.');
  assert.deepEqual(events, ['import-api', 'replace']);
});

test('imported Project restores an immediately operable Operator Sequence', async () => {
  const source = createDefaultSession('source-export');
  source.meta.projectName = 'Friday Rehearsal Package';
  addSecondGraphic(source, {
    name: 'Sponsor Bug',
    layers: [{
      id: 'sponsor-star',
      type: 'star',
      points: 5,
      fill: '#facc15',
      strokeColor: '#111827',
      strokeWidth: 4,
      skewX: 10,
      rotation: 12
    }]
  });
  assert.equal(applyGraphicsAction(source, {
    type: 'setGraphicIncludeInShow',
    graphicId: 'second-graphic',
    includeInShow: true
  }), true);
  assert.equal(applyGraphicsAction(source, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'sequence-sponsor' }
  }), true);
  assert.equal(applyGraphicsAction(source, {
    type: 'loadRundownItemToPreview',
    rundownItemId: 'sequence-sponsor'
  }), true);
  assert.equal(applyGraphicsAction(source, { type: 'takePreview' }), true);

  const importedJson = createProjectExportPayload(source).json;
  let imported = createDefaultSession('target-import');
  const store = {
    replaceSessionSeed(seed) {
      imported = repairSessionState(seed, 'target-import');
      return true;
    }
  };

  const result = await applyProjectImportText(importedJson, store);

  assert.equal(result.ok, true);
  assert.equal(imported.meta.projectName, 'Friday Rehearsal Package');
  assert.deepEqual(imported.operatorRundownItems.map((item) => item.id), [
    'rundown-item-lower-third-demo',
    'sequence-sponsor'
  ]);
  assert.deepEqual(imported.operatorRundownItems.map((item) => item.sourceGraphicId), [
    'lower-third-demo',
    'second-graphic'
  ]);
  assert.equal(getGraphicById(imported, 'second-graphic').includeInShow, true);
  assert.equal(imported.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');
  assert.equal(imported.operatorPreviewGraphic, null);
  assert.equal(imported.programGraphic, null);
  assert.deepEqual(getOutputRenderState(imported), { graphic: null, assets: null });

  assert.equal(applyGraphicsAction(imported, {
    type: 'selectRundownItem',
    rundownItemId: 'rundown-item-lower-third-demo'
  }), true);
  assert.equal(imported.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');
  assert.equal(applyGraphicsAction(imported, {
    type: 'loadRundownItemToPreview',
    rundownItemId: 'rundown-item-lower-third-demo'
  }), true);
  assert.equal(imported.operatorPreviewGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(imported.operatorPreviewGraphic.sourceRundownItemId, 'rundown-item-lower-third-demo');
  assert.equal(applyGraphicsAction(imported, { type: 'takePreview' }), true);
  assert.equal(imported.programGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(getOutputRenderState(imported).graphic.id, 'lower-third-demo');
  assert.equal(applyGraphicsAction(imported, { type: 'clearProgramGraphic' }), true);
  assert.equal(imported.programGraphic, null);
  assert.deepEqual(getOutputRenderState(imported), { graphic: null, assets: null });

  assert.equal(applyGraphicsAction(imported, {
    type: 'loadRundownItemToPreview',
    rundownItemId: 'sequence-sponsor'
  }), true);
  assert.equal(imported.operatorPreviewGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(applyGraphicsAction(imported, { type: 'takePreview' }), true);
  assert.equal(imported.programGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(applyGraphicsAction(imported, {
    type: 'loadRundownItemToPreview',
    rundownItemId: 'rundown-item-lower-third-demo'
  }), true);
  assert.equal(imported.operatorPreviewGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(applyGraphicsAction(imported, { type: 'swapPreviewProgram' }), true);
  assert.equal(imported.operatorPreviewGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(imported.programGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(applyGraphicsAction(imported, { type: 'clearBoth' }), true);
  assert.equal(imported.operatorPreviewGraphic, null);
  assert.equal(imported.programGraphic, null);
  assert.deepEqual(getOutputRenderState(imported), { graphic: null, assets: null });

  assert.equal(applyGraphicsAction(imported, { type: 'readNextRundownItemToPreview' }), true);
  assert.equal(imported.operatorPreviewGraphic.sourceGraphicId, 'second-graphic');
});

test('manual Project import failure reports status and does not mutate session', async () => {
  let replaceCalls = 0;
  const before = createDefaultSession('manual-import-fail');
  const beforeSnapshot = structuredClone(before);
  const store = {
    replaceSessionSeed() {
      replaceCalls += 1;
      return true;
    }
  };

  const malformed = await applyProjectImportText('{bad json', store);
  const nonObject = await applyProjectImportText('[]', store);

  assert.equal(malformed.ok, false);
  assert.equal(malformed.message, 'Import failed: Invalid project JSON.');
  assert.equal(nonObject.ok, false);
  assert.equal(nonObject.message, 'Import failed: Project JSON must contain an object.');
  assert.equal(replaceCalls, 0);
  assert.deepEqual(before, beforeSnapshot);
});

test('Designer left rail renders tool and property sections without Graphics file management', () => {
  const root = createMarkupRoot();

  mountDesignerView(root);

  const sections = [
    'designer-brand',
    'designer-layer-controls',
    'designer-layers',
    'designer-elements',
    'designer-inspector'
  ];
  const positions = sections.map((section) => root.innerHTML.indexOf(`data-surface-section="${section}"`));
  const sidebarStart = root.innerHTML.indexOf('<aside class="surface-sidebar">');
  const brandStart = root.innerHTML.indexOf('data-surface-section="designer-brand"');
  assert.equal(positions.every((position) => position !== -1), true);
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
  assert.ok(sidebarStart > -1);
  assert.ok(brandStart > sidebarStart);
  assert.equal(root.innerHTML.indexOf('data-surface-section="designer-direction"'), -1);
  assert.match(root.innerHTML, /data-designer-brand-card/);
  assert.doesNotMatch(root.innerHTML, /data-surface-section="designer-library"/);
  assert.match(root.innerHTML, /data-surface-section="designer-graphics-tray"/);
  assert.doesNotMatch(root.innerHTML, /<h2>Saved Graphics<\/h2>/);
  assert.match(root.innerHTML, /<h2>Design<\/h2>/);
  assert.doesNotMatch(root.innerHTML, /<h2>Create<\/h2>/);
  assert.match(root.innerHTML, /<h2>Elements<\/h2>/);
});

test('Designer bottom Graphics tray contains the project graphic library target', () => {
  const root = createMarkupRoot();

  mountDesignerView(root);

  const canvasStart = root.innerHTML.indexOf('data-surface-section="designer-canvas"');
  const trayStart = root.innerHTML.indexOf('data-surface-section="designer-graphics-tray"');
  const libraryStart = root.innerHTML.indexOf('data-graphic-library');
  const operatorStart = root.innerHTML.indexOf('data-surface-section="operator-graphic-bin"');

  assert.ok(canvasStart > -1);
  assert.ok(trayStart > -1);
  assert.ok(libraryStart > -1);
  assert.equal(operatorStart, -1);
  assert.ok(canvasStart < trayStart);
  assert.ok(trayStart < libraryStart);
  assert.match(root.innerHTML, /class="designer-graphics-tray"/);
  assert.match(root.innerHTML, /class="designer-graphics-tray-body"/);
  assert.match(root.innerHTML, /<h2>Graphics<\/h2>/);
  assert.match(root.innerHTML, /<button[\s\S]*type="button"[\s\S]*data-designer-add-to-sequence[\s\S]*aria-label="Add selected graphic to Sequence"[\s\S]*disabled[\s\S]*>Add to Sequence<\/button>/);
  assert.doesNotMatch(root.innerHTML, /Send to Show/);
});

test('Designer Brand card markup renders typography and element defaults', () => {
  const session = createDefaultSession('designer-brand-card');
  const model = getDesignerBrandViewModel(session);
  const markup = renderDesignerBrandCardMarkup(session);

  assert.equal(model.typography.fontFamily, 'Inter, system-ui, sans-serif');
  assert.equal(model.typography.fontSize, 64);
  assert.equal(model.typography.fontWeight, '800');
  assert.equal(model.typography.fontStyle, 'normal');
  assert.deepEqual(model.elements.map((element) => element.id), ['text', 'rectangle', 'accentStrip', 'pill', 'badge', 'star']);
  assert.match(markup, /data-brand-card/);
  assert.match(markup, /data-brand-typography-field="fontFamily"/);
  assert.match(markup, /data-brand-typography-field="fontSize"/);
  assert.match(markup, /data-brand-typography-field="fontWeight"/);
  assert.match(markup, /data-brand-typography-field="fontStyle"/);
  assert.match(markup, /class="brand-section-label">Colors<\/div>/);
  assert.match(markup, /data-brand-element-color="text"/);
  assert.match(markup, /data-brand-element-color="rectangle"/);
  assert.match(markup, /data-brand-element-color="accentStrip"/);
  assert.match(markup, /data-brand-element-color="pill"/);
  assert.match(markup, /data-brand-element-color="badge"/);
  assert.match(markup, /data-brand-element-color="star"/);
  assert.doesNotMatch(markup, /data-brand-element-apply/);
  assert.doesNotMatch(markup, /Apply Text color to selected layer/);
  assert.doesNotMatch(markup, /Apply Rectangle fill to selected layer/);
  assert.doesNotMatch(markup, /class="brand-element-apply"/);
  assert.doesNotMatch(markup, /brand-element-apply-icon/);
  assert.doesNotMatch(markup, />Use<\/button>/);
  assert.match(markup, /aria-label="Text color"/);
  assert.match(markup, /title="Rectangle fill"/);
  assert.doesNotMatch(markup, /brand-element-name/);
  assert.doesNotMatch(markup, /brand-element-swatch/);
  assert.doesNotMatch(markup, />Rectangle<\/span>/);
  assert.doesNotMatch(markup, />Accent Strip<\/span>/);
  assert.doesNotMatch(markup, />Pill<\/span>/);
  assert.doesNotMatch(markup, />Badge<\/span>/);
  assert.doesNotMatch(markup, />Star<\/span>/);
  assert.equal((markup.match(/class="brand-color-cell"/g) || []).length, 6);
  assert.equal((markup.match(/brand-element-mark/g) || []).length, 6);
  assert.equal((markup.match(/data-brand-element-color=/g) || []).length, 6);
  assert.match(markup, /creative-tool-mark--text/);
  assert.match(markup, /creative-tool-mark--rectangle/);
  assert.match(markup, /creative-tool-mark--strip/);
  assert.match(markup, /creative-tool-mark--pill/);
  assert.match(markup, /creative-tool-mark--badge/);
  assert.match(markup, /creative-tool-mark--star/);
});

test('Designer canvas helper tip is not rendered', () => {
  const root = createMarkupRoot();

  mountDesignerView(root);

  assert.doesNotMatch(root.innerHTML, /Click a layer to edit it\. Drag or resize on the canvas without changing Preview or Program\./);
  assert.doesNotMatch(root.innerHTML, /canvas-help/);
});

test('Designer creative tools render as a focused creation group', () => {
  const root = createMarkupRoot();

  mountDesignerView(root);

  const addTextStart = root.innerHTML.indexOf('data-add-text-layer');
  const textLabelStart = root.innerHTML.indexOf('>Text</span>');
  const rectangleStart = root.innerHTML.indexOf('data-add-rectangle-layer');
  const stripStart = root.innerHTML.indexOf('data-add-accent-strip-layer');
  const pillStart = root.innerHTML.indexOf('data-add-pill-layer');
  const badgeStart = root.innerHTML.indexOf('data-add-badge-layer');
  const starStart = root.innerHTML.indexOf('data-add-star-layer');
  const shapesStart = root.innerHTML.indexOf('data-designer-shape-tools');
  const uploadStart = root.innerHTML.indexOf('data-upload-image-trigger');
  const imageBinStart = root.innerHTML.indexOf('data-designer-image-bin');

  assert.match(root.innerHTML, /data-surface-section="designer-context-toolbar"/);
  assert.match(root.innerHTML, /data-designer-context-toolbar/);
  assert.match(root.innerHTML, /data-designer-creative-tools/);
  assert.doesNotMatch(root.innerHTML, /Add creative elements with editable broadcast-friendly defaults\./);
  assert.match(root.innerHTML, /data-add-text-layer/);
  assert.match(root.innerHTML, />Text<\/span>/);
  assert.doesNotMatch(root.innerHTML, />Add Text<\/span>/);
  assert.match(root.innerHTML, /creative-tool-mark--text/);
  assert.match(root.innerHTML, /data-designer-shape-tools/);
  assert.doesNotMatch(root.innerHTML, /tool-group-label/);
  assert.doesNotMatch(root.innerHTML, />Shapes<\/div>/);
  assert.match(root.innerHTML, /data-add-rectangle-layer/);
  assert.match(root.innerHTML, />Rectangle<\/span>/);
  assert.doesNotMatch(root.innerHTML, /Add Rectangle/);
  assert.match(root.innerHTML, /creative-tool-mark--rectangle/);
  assert.match(root.innerHTML, /data-add-accent-strip-layer/);
  assert.match(root.innerHTML, />Strip<\/span>/);
  assert.doesNotMatch(root.innerHTML, />Accent Strip<\/span>/);
  assert.match(root.innerHTML, /creative-tool-mark--strip/);
  assert.match(root.innerHTML, /data-add-pill-layer/);
  assert.match(root.innerHTML, /Pill/);
  assert.match(root.innerHTML, /creative-tool-mark--pill/);
  assert.match(root.innerHTML, /data-add-badge-layer/);
  assert.match(root.innerHTML, /Badge/);
  assert.match(root.innerHTML, /creative-tool-mark--badge/);
  assert.match(root.innerHTML, /data-add-star-layer/);
  assert.match(root.innerHTML, /Star/);
  assert.match(root.innerHTML, /creative-tool-mark--star/);
  assert.match(root.innerHTML, /data-upload-image-trigger/);
  assert.match(root.innerHTML, /creative-tool-mark--image/);
  assert.match(root.innerHTML, /data-designer-image-bin/);
  assert.ok(addTextStart > -1);
  assert.ok(textLabelStart > -1);
  assert.ok(rectangleStart > -1);
  assert.ok(stripStart > -1);
  assert.ok(pillStart > -1);
  assert.ok(badgeStart > -1);
  assert.ok(starStart > -1);
  assert.ok(shapesStart > -1);
  assert.ok(uploadStart > -1);
  assert.ok(imageBinStart > -1);
  assert.ok(shapesStart < addTextStart);
  assert.ok(addTextStart < rectangleStart);
  assert.ok(rectangleStart < stripStart);
  assert.ok(stripStart < pillStart);
  assert.ok(pillStart < badgeStart);
  assert.ok(badgeStart < starStart);
  assert.ok(starStart < uploadStart);
  assert.ok(uploadStart < imageBinStart);
  assert.match(root.innerHTML, /designer-layer-stack-heading">Layers/);
  assert.doesNotMatch(root.innerHTML, /data-delete-selected-layer/);
  assert.doesNotMatch(root.innerHTML, /Delete Layer/);
  assert.doesNotMatch(root.innerHTML, /Adjust the selected layer's content, style, and placement\./);
});

test('Designer Image Bin renders empty state and reusable image asset rows', () => {
  const emptySession = createDefaultSession('image-bin-empty');
  const emptyMarkup = renderDesignerImageBinMarkup(emptySession);

  assert.match(emptyMarkup, /data-designer-image-bin-panel/);
  assert.doesNotMatch(emptyMarkup, /designer-image-bin-heading/);
  assert.doesNotMatch(emptyMarkup, />Image Bin</);
  assert.match(emptyMarkup, /Uploaded images will appear here\./);
  assert.doesNotMatch(emptyMarkup, /data-image-bin-add=/);

  const session = createDefaultSession('image-bin-assets');
  assert.equal(addTestImage(session, {
    asset: {
      fileName: 'Sponsor Logo With A Very Long Filename.png',
      width: 1920,
      height: 1080
    }
  }), true);
  const model = getDesignerImageBinViewModel(session);
  const markup = renderDesignerImageBinMarkup(session);

  assert.equal(model.length, 1);
  assert.equal(model[0].id, 'asset-logo');
  assert.equal(model[0].fileName, 'Sponsor Logo With A Very Long Filename.png');
  assert.match(markup, /data-designer-image-bin-list/);
  assert.match(markup, /data-image-bin-asset="asset-logo"/);
  assert.match(markup, /data-image-bin-add="asset-logo"/);
  assert.match(markup, /designer-image-bin-thumb/);
  assert.match(markup, /<img src="data:image\/png;base64,abc123" alt="" \/>/);
  assert.match(markup, /Sponsor Logo With A Very Long Filename\.png/);
  assert.match(markup, /1920x1080/);
  assert.doesNotMatch(markup, /data-brand-element-apply/);
  assert.doesNotMatch(markup, /data-delete-image-asset/);
});

test('Designer Image Bin uses compact row styling with safe filename truncation', () => {
  const css = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');

  assert.match(css, /\.shape-tool-group\s*\{[^}]*display:\s*grid;/s);
  assert.match(css, /\.shape-tool-group\s*\{[^}]*grid-template-columns:\s*1fr 1fr;/s);
  assert.match(css, /\.shape-tool-group\s*\{[^}]*gap:\s*8px;/s);
  assert.doesNotMatch(css, /\.shape-tool-group\s*\{[^}]*border-top:/s);
  assert.doesNotMatch(css, /\.tool-group-label\s*\{/s);
  assert.doesNotMatch(css, /\.designer-image-bin-heading\s*\{/s);
  assert.match(css, /\.designer-image-bin-item\s*\{[^}]*grid-template-columns:\s*34px minmax\(0,\s*1fr\) 28px;/s);
  assert.match(css, /\.designer-image-bin-item\s*\{[^}]*min-height:\s*40px;/s);
  assert.match(css, /\.designer-image-bin-name span,\s*\.designer-image-bin-name small\s*\{[^}]*text-overflow:\s*ellipsis;/s);
  assert.match(css, /\.designer-image-bin-add\s*\{[^}]*width:\s*28px;/s);
  assert.match(css, /\.designer-image-bin-add\s*\{[^}]*height:\s*28px;/s);
});

test('Designer inspector layout uses containment classes for narrow sidebar controls', () => {
  const css = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');

  assert.match(css, /body\.view-designer\s*\{[^}]*overflow-y:\s*auto;/s);
  assert.match(css, /body\.view-designer\s*\{[^}]*overflow-x:\s*hidden;/s);
  assert.match(css, /\.designer-workspace\s*\{[^}]*overflow-y:\s*auto;/s);
  assert.match(css, /\.designer-workspace\s*\{[^}]*overflow-x:\s*hidden;/s);
  assert.match(css, /\.designer-workspace\s*\{[^}]*align-items:\s*start;/s);
  assert.match(css, /\.surface-sidebar\s*\{[^}]*position:\s*sticky;/s);
  assert.match(css, /\.surface-sidebar\s*\{[^}]*top:\s*0;/s);
  assert.match(css, /\.surface-sidebar\s*\{[^}]*min-width:\s*0;/s);
  assert.match(css, /\.surface-sidebar\s*\{[^}]*height:\s*calc\(100vh - 58px\);/s);
  assert.match(css, /\.surface-sidebar\s*\{[^}]*overflow:\s*auto;/s);
  assert.match(css, /\.surface-sidebar,\s*\.surface-sidebar \*\s*\{[^}]*box-sizing:\s*border-box;/s);
  assert.match(css, /\.panel\s*\{[^}]*min-width:\s*0;/s);
  assert.match(css, /\.canvas-workspace\s*\{[^}]*padding:\s*clamp\(10px,\s*1\.4vh,\s*18px\) clamp\(12px,\s*1\.7vw,\s*24px\);/s);
  assert.match(css, /\.canvas-workspace\s*\{[^}]*display:\s*grid;/s);
  assert.match(css, /\.canvas-workspace\s*\{[^}]*grid-template-rows:\s*auto auto auto;/s);
  assert.match(css, /\.canvas-workspace\s*\{[^}]*overflow:\s*visible;/s);
  assert.match(css, /\.canvas-workspace\s*\{[^}]*gap:\s*6px;/s);
  assert.doesNotMatch(css, /\.designer-stage-area\s*\{[^}]*height:\s*100%;/s);
  assert.match(css, /\.designer-stage-area\s*\{[^}]*overflow:\s*hidden;/s);
  assert.match(css, /\.designer-stage-area\s*\{[^}]*place-items:\s*center;/s);
  assert.doesNotMatch(css, /\.designer-stage-area\s*\{[^}]*flex:\s*0 1 auto;/s);
  assert.match(css, /\.designer-graphics-tray\s*\{[^}]*width:\s*min\(1200px,\s*100%\);/s);
  assert.match(css, /\.designer-graphics-tray\s*\{[^}]*max-height:\s*min\(760px,\s*72vh\);/s);
  assert.match(css, /\.designer-graphics-tray\s*\{[^}]*grid-template-rows:\s*auto minmax\(0,\s*1fr\);/s);
  assert.match(css, /\.designer-graphics-tray\s*\{[^}]*overflow:\s*hidden;/s);
  assert.match(css, /\.designer-graphics-tray-body\s*\{[^}]*overflow-x:\s*hidden;/s);
  assert.match(css, /\.designer-graphics-tray-body\s*\{[^}]*overflow-y:\s*auto;/s);
  assert.match(css, /\.designer-graphics-tray \.graphic-card-browser\s*\{[^}]*display:\s*grid;/s);
  assert.match(css, /\.designer-graphics-tray \.graphic-card-browser\s*\{[^}]*grid-template-columns:\s*repeat\(auto-fill,\s*minmax\(180px,\s*1fr\)\);/s);
  assert.match(css, /\.designer-graphics-tray \.graphic-card-browser\s*\{[^}]*min-width:\s*0;/s);
  assert.match(css, /\.designer-graphics-tray \.graphic-card\s*\{[^}]*width:\s*100%;/s);
  assert.match(css, /\.designer-graphics-tray \.graphic-card\s*\{[^}]*min-width:\s*0;/s);
  assert.match(css, /\.stage-preview--large\s*\{[^}]*width:\s*min\(1200px,\s*100%,\s*calc\(\(100vh - 390px\) \* 16 \/ 9\)\);/s);
  assert.match(css, /\.stage-preview--large\s*\{[^}]*max-height:\s*100%;/s);
  assert.match(css, /\.inspector-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/s);
  assert.match(css, /\.inspector-grid input,\s*\.inspector-grid select\s*\{[^}]*min-width:\s*0;/s);
  assert.doesNotMatch(css, /\.layer-delete-btn/);
  assert.match(css, /\.layer-list-delete\s*\{/);
  assert.match(css, /\.designer-context-toolbar\s*\{[^}]*width:\s*min\(1200px,\s*100%\);/s);
  assert.match(css, /\.designer-context-toolbar\s*\{[^}]*min-height:\s*74px;/s);
  assert.match(css, /\.designer-context-toolbar\s*\{[^}]*max-height:\s*min\(136px,\s*20vh\);/s);
  assert.match(css, /\.designer-context-toolbar\s*\{[^}]*display:\s*flex;/s);
  assert.match(css, /\.designer-context-toolbar,\s*\.designer-context-toolbar \*\s*\{[^}]*box-sizing:\s*border-box;/s);
  assert.match(css, /\.context-toolbar-empty,\s*\.context-toolbar-group\s*\{[^}]*min-height:\s*74px;/s);
  assert.match(css, /@media \(max-width:\s*900px\)\s*\{[^}]*\.designer-context-toolbar,\s*\.context-toolbar-empty,\s*\.context-toolbar-group\s*\{[^}]*min-height:\s*116px;/s);
  assert.match(css, /\.context-toolbar-group\s*\{[^}]*flex-wrap:\s*wrap;/s);
  assert.match(css, /\.context-toolbar-group\s*\{[^}]*overflow-x:\s*hidden;/s);
  assert.match(css, /\.context-toolbar-group\s*\{[^}]*overflow-y:\s*auto;/s);
  assert.match(css, /\.context-toolbar-control-group\s*\{[^}]*flex-wrap:\s*nowrap;/s);
  assert.match(css, /@media \(max-width:\s*900px\)\s*\{[\s\S]*?\.context-toolbar-group,\s*\.context-toolbar-control-group\s*\{[\s\S]*?flex-wrap:\s*wrap;/);
  assert.doesNotMatch(css, /\.context-toolbar-control-group-label/);
  assert.match(css, /\.context-toolbar-field input,\s*\.context-toolbar-field select\s*\{[^}]*min-width:\s*0;/s);
  assert.match(css, /\.context-toolbar-state-icon\s*\{[^}]*width:\s*22px;/s);
  assert.match(css, /\.context-toolbar-field input:not\(\[type="color"\]\),\s*\.context-toolbar-field select\s*\{[^}]*min-height:\s*28px;/s);
  assert.match(css, /\.context-toolbar-field input:not\(\[type="color"\]\),\s*\.context-toolbar-field select\s*\{[^}]*border-radius:\s*8px;/s);
  assert.match(css, /\.brand-field input,\s*\.brand-field select\s*\{[^}]*min-height:\s*34px;/s);
  assert.match(css, /\.brand-field input,\s*\.brand-field select\s*\{[^}]*border-radius:\s*8px;/s);
  assert.match(css, /\.context-toolbar-color-control\s*\{[^}]*position:\s*relative;/s);
  assert.match(css, /\.context-toolbar-color-control\s*\{[^}]*min-height:\s*28px;/s);
  assert.match(css, /\.context-toolbar-color-swatch\s*\{[^}]*border-radius:\s*999px;/s);
  assert.match(css, /\.brand-color-grid\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*62px\);/s);
  assert.match(css, /\.brand-color-grid\s*\{[^}]*grid-template-rows:\s*repeat\(2,\s*36px\);/s);
  assert.match(css, /\.brand-color-grid\s*\{[^}]*column-gap:\s*8px;/s);
  assert.match(css, /\.brand-color-grid\s*\{[^}]*row-gap:\s*8px;/s);
  assert.match(css, /\.brand-color-cell\s*\{[^}]*display:\s*inline-flex;/s);
  assert.match(css, /\.brand-color-cell\s*\{[^}]*justify-content:\s*flex-start;/s);
  assert.match(css, /\.brand-color-cell\s*\{[^}]*gap:\s*4px;/s);
  assert.match(css, /\.brand-color-cell\s*\{[^}]*width:\s*62px;/s);
  assert.match(css, /\.brand-color-cell\s*\{[^}]*min-height:\s*36px;/s);
  assert.doesNotMatch(css, /\.brand-color-cell\s*\{[^}]*justify-content:\s*space-between;/s);
  assert.doesNotMatch(css, /\.brand-color-cell\s*\{[^}]*grid-template-columns:/s);
  assert.doesNotMatch(css, /brand-element-control/);
  assert.match(css, /\.brand-color-cell \.brand-element-mark\s*\{[^}]*width:\s*20px;/s);
  assert.match(css, /\.brand-color-cell \.brand-element-mark\s*\{[^}]*flex:\s*0 0 20px;/s);
  assert.match(css, /\.brand-color-cell \.creative-tool-mark--rectangle\s*\{[^}]*width:\s*24px;[^}]*height:\s*16px;/s);
  assert.match(css, /\.brand-color-cell \.creative-tool-mark--strip\s*\{[^}]*width:\s*24px;[^}]*height:\s*5px;/s);
  assert.match(css, /\.brand-color-cell \.creative-tool-mark--pill\s*\{[^}]*width:\s*24px;[^}]*height:\s*13px;/s);
  assert.match(css, /\.brand-color-cell \.creative-tool-mark--badge\s*\{[^}]*width:\s*17px;[^}]*height:\s*17px;/s);
  assert.match(css, /\.brand-color-cell input\[type="color"\]\s*\{[^}]*width:\s*30px;/s);
  assert.match(css, /\.brand-color-cell input\[type="color"\]\s*\{[^}]*height:\s*30px;/s);
  assert.match(css, /\.brand-color-cell input\[type="color"\]\s*\{[^}]*flex:\s*0 0 30px;/s);
  assert.match(css, /\.brand-color-cell input\[type="color"\]\s*\{[^}]*-webkit-appearance:\s*none;/s);
  assert.match(css, /\.brand-color-cell input\[type="color"\]\s*\{[^}]*padding:\s*0;/s);
  assert.match(css, /\.brand-color-cell input\[type="color"\]::-webkit-color-swatch-wrapper\s*\{[^}]*padding:\s*0;/s);
  assert.match(css, /\.brand-color-cell input\[type="color"\]::-webkit-color-swatch\s*\{[^}]*border-radius:\s*8px;/s);
  assert.match(css, /\.creative-tool-mark--rectangle\s*\{[^}]*width:\s*24px;[^}]*height:\s*16px;[^}]*border-radius:\s*3px;/s);
  assert.match(css, /\.creative-tool-mark--strip\s*\{[^}]*width:\s*26px;[^}]*height:\s*5px;/s);
  assert.match(css, /\.creative-tool-mark--pill\s*\{[^}]*width:\s*26px;[^}]*height:\s*14px;/s);
  assert.match(css, /\.creative-tool-mark--badge\s*\{[^}]*width:\s*17px;[^}]*height:\s*17px;/s);
  assert.match(css, /\.creative-tool-mark--star\s*\{[^}]*clip-path:\s*polygon/s);
  assert.match(css, /\.graphic-layer\.is-selected\s*\{[^}]*overflow:\s*visible;/s);
  assert.match(css, /\.graphic-layer--text\.is-selected\s*\{[^}]*clip-path:\s*none;/s);
  assert.match(css, /\.graphic-layer--image\.is-selected\s*\{[^}]*overflow:\s*visible;/s);
  assert.match(css, /\.graphic-layer--star\.is-selected\s*\{[^}]*overflow:\s*visible;/s);
  assert.match(css, /\.graphic-star-content\s*\{[^}]*pointer-events:\s*none;/s);
  assert.match(css, /\.context-toolbar-state-icon--star\s*\{[^}]*clip-path:\s*polygon/s);
  assert.match(css, /\.layer-list-icon--accent-strip\s*\{[^}]*height:\s*6px;/s);
  assert.match(css, /\.layer-list-icon--pill\s*\{[^}]*height:\s*14px;/s);
  assert.match(css, /\.layer-list-icon--badge\s*\{[^}]*width:\s*16px;[^}]*height:\s*16px;/s);
  assert.match(css, /\.generic-graphic-thumb--star::before,/);
  assert.match(css, /\.operator-graphic-thumb--star::before\s*\{[^}]*clip-path:\s*polygon/s);
  assert.match(css, /\.resize-handle\s*\{[^}]*z-index:\s*12;/s);
  assert.match(css, /\.resize-handle--top-left\s*\{[^}]*top:\s*-8px;/s);
  assert.match(css, /\.resize-handle--bottom-right\s*\{[^}]*bottom:\s*-8px;/s);
  assert.match(css, /\.rotation-handle\s*\{[^}]*top:\s*-38px;/s);
  assert.match(css, /\.rotation-handle\s*\{[^}]*border-radius:\s*999px;/s);
  assert.match(css, /\.rotation-handle\s*\{[^}]*z-index:\s*13;/s);
  assert.match(css, /\.is-rotating-layer \.graphic-layer\.is-selected\s*\{[^}]*cursor:\s*grabbing;/s);
  assert.doesNotMatch(css, /brand-element-apply/);
  assert.doesNotMatch(css, /brand-element-apply-icon/);
});

test('Designer direct text editing overlay has bounded canvas styling', () => {
  const css = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');
  const rendererSource = readFileSync(new URL('../graphics-renderer.js', import.meta.url), 'utf8');

  assert.match(css, /\.graphic-layer--text\.is-editing-text\s*\{[^}]*cursor:\s*text;/s);
  assert.match(css, /\.graphic-text-edit-overlay\s*\{[^}]*position:\s*absolute;/s);
  assert.match(css, /\.graphic-text-edit-overlay\s*\{[^}]*inset:\s*0;/s);
  assert.match(css, /\.graphic-text-edit-overlay\s*\{[^}]*resize:\s*none;/s);
  assert.match(css, /\.graphic-text-edit-overlay\s*\{[^}]*overflow:\s*hidden;/s);
  assert.match(rendererSource, /if \(layer\.id === settings\.editingTextLayerId\)[\s\S]*renderTextEditingOverlay/);
  assert.match(rendererSource, /else\s*\{\s*appendResizeHandles\(node, layer, settings\);/);
  assert.match(rendererSource, /settings\.onTextEditInput\?\.\(layer\.id, textarea\.value\)/);
  assert.match(rendererSource, /settings\.onTextEditExit\?\.\(layer\.id, textarea\.value\)/);
});

test('Designer safe margins render only for the interactive Designer canvas', () => {
  const css = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');
  const rendererSource = readFileSync(new URL('../graphics-renderer.js', import.meta.url), 'utf8');
  const controllerSource = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');

  assert.match(rendererSource, /showSafeMargins:\s*false/);
  assert.match(rendererSource, /settings\.interactive && settings\.showSafeMargins/);
  assert.match(rendererSource, /function renderSafeMarginsOverlay/);
  assert.match(rendererSource, /graphic-safe-margin--action/);
  assert.match(rendererSource, /graphic-safe-margin--title/);
  assert.match(controllerSource, /interactive:\s*true,[\s\S]*showSafeMargins:\s*true/);
  assert.match(css, /\.graphic-safe-margins\s*\{[^}]*pointer-events:\s*none;/s);
  assert.match(css, /\.graphic-safe-margin--action\s*\{[^}]*left:\s*5%;[^}]*width:\s*90%;/s);
  assert.match(css, /\.graphic-safe-margin--title\s*\{[^}]*left:\s*10%;[^}]*width:\s*80%;/s);
});

test('Designer empty canvas target detection ignores layers handles and text editors', () => {
  const targetWithClass = (className) => ({
    classList: {
      contains: (candidate) => className.split(' ').includes(candidate)
    }
  });

  assert.equal(isEmptyCanvasPointerTarget(targetWithClass('stage-viewport')), true);
  assert.equal(isEmptyCanvasPointerTarget(targetWithClass('graphic-stage')), true);
  assert.equal(isEmptyCanvasPointerTarget(targetWithClass('graphic-layer graphic-layer--text')), false);
  assert.equal(isEmptyCanvasPointerTarget(targetWithClass('resize-handle resize-handle--top-left')), false);
  assert.equal(isEmptyCanvasPointerTarget(targetWithClass('rotation-handle')), false);
  assert.equal(isEmptyCanvasPointerTarget(targetWithClass('graphic-text-edit-overlay')), false);
  assert.equal(isEmptyCanvasPointerTarget(null), false);
});

test('Designer text inspector focuses on layer type and position size details', () => {
  const session = createDefaultSession('designer-text-inspector');
  const graphic = getGraphicById(session, 'lower-third-demo');
  const root = createInspectorRoot();

  renderLayerInspector(root, graphic, graphic.layers[0], session.assets, createDesignerInspectorActions(session));

  assert.match(root.innerHTML, /data-inspector-layer-type="text"/);
  assert.match(root.innerHTML, /Text Layer/);
  assert.doesNotMatch(root.innerHTML, /data-inspector-group="text-content"/);
  assert.doesNotMatch(root.innerHTML, /Text Content/);
  assert.doesNotMatch(root.innerHTML, /data-inspector-group="text-style"/);
  assert.doesNotMatch(root.innerHTML, /Font Family/);
  assert.doesNotMatch(root.innerHTML, /Text Color/);
  assert.match(root.innerHTML, /data-inspector-group="position-bounds"/);
  assert.match(root.innerHTML, /X Position/);
  assert.match(root.innerHTML, /Width/);
  assert.doesNotMatch(root.innerHTML, /data-inspector-group="layer-order"/);
  assert.doesNotMatch(root.innerHTML, /data-delete-layer/);
});

test('Designer rectangle inspector focuses on layer type and position size details', () => {
  const session = createDefaultSession('designer-rectangle-inspector');
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-inspector' }
  }), true);
  const graphic = getGraphicById(session, 'lower-third-demo');
  const layer = graphic.layers.find((item) => item.id === 'rect-inspector');
  const root = createInspectorRoot();

  renderLayerInspector(root, graphic, layer, session.assets, createDesignerInspectorActions(session));

  assert.match(root.innerHTML, /data-inspector-layer-type="rectangle"/);
  assert.match(root.innerHTML, /Rectangle Layer/);
  assert.doesNotMatch(root.innerHTML, /data-inspector-group="rectangle-style"/);
  assert.doesNotMatch(root.innerHTML, /Fill Color/);
  assert.doesNotMatch(root.innerHTML, /Opacity/);
  assert.doesNotMatch(root.innerHTML, /Corner Radius/);
  assert.match(root.innerHTML, /data-inspector-group="position-bounds"/);
  assert.match(root.innerHTML, /Width/);
  assert.doesNotMatch(root.innerHTML, /data-inspector-group="layer-order"/);
  assert.doesNotMatch(root.innerHTML, /data-delete-layer/);
});

test('Designer image inspector shows source metadata and position size details', () => {
  const session = createDefaultSession('designer-image-inspector');
  assert.equal(addTestImage(session, {
    asset: {
      fileName: 'sponsor-logo-with-a-very-long-file-name-that-should-not-overflow-the-designer-inspector-panel.png'
    }
  }), true);
  const graphic = getGraphicById(session, 'lower-third-demo');
  const layer = graphic.layers.find((item) => item.id === 'image-layer-logo');
  const root = createInspectorRoot();

  renderLayerInspector(root, graphic, layer, session.assets, createDesignerInspectorActions(session));

  assert.match(root.innerHTML, /data-inspector-layer-type="image"/);
  assert.match(root.innerHTML, /Image Layer/);
  assert.match(root.innerHTML, /data-inspector-group="image-source"/);
  assert.match(root.innerHTML, /data-image-asset-summary/);
  assert.match(root.innerHTML, /class="image-asset-name"/);
  assert.match(root.innerHTML, /class="image-asset-meta"/);
  assert.match(root.innerHTML, /sponsor-logo-with-a-very-long-file-name/);
  assert.doesNotMatch(root.innerHTML, /data-inspector-group="image-style"/);
  assert.doesNotMatch(root.innerHTML, /Image Fit/);
  assert.doesNotMatch(root.innerHTML, /Opacity/);
  assert.match(root.innerHTML, /data-inspector-group="position-bounds"/);
  assert.match(root.innerHTML, /Height/);
  assert.doesNotMatch(root.innerHTML, /data-inspector-group="layer-order"/);
  assert.doesNotMatch(root.innerHTML, /data-delete-layer/);
});

test('Designer image inspector source summary uses overflow-safe styling', () => {
  const css = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');

  assert.match(css, /\.image-asset-summary\s*\{[^}]*min-width:\s*0;/s);
  assert.match(css, /\.image-asset-summary\s*\{[^}]*overflow:\s*hidden;/s);
  assert.match(css, /\.image-asset-name,\s*\.image-asset-meta\s*\{[^}]*text-overflow:\s*ellipsis;/s);
  assert.match(css, /\.image-asset-name\s*\{[^}]*overflow-wrap:\s*anywhere;/s);
  assert.match(css, /\.image-asset-meta\s*\{[^}]*white-space:\s*nowrap;/s);
});

test('Designer layer inspector renders a simple no-selection state', () => {
  const session = createDefaultSession('designer-empty-inspector');
  const graphic = getGraphicById(session, 'lower-third-demo');
  const root = createInspectorRoot();

  renderLayerInspector(root, graphic, null, session.assets, createDesignerInspectorActions(session));

  assert.match(root.innerHTML, /Select a layer to inspect it\./);
  assert.doesNotMatch(root.innerHTML, /data-delete-layer/);
});

test('Designer contextual toolbar renders layer-specific controls', () => {
  const session = createDefaultSession('designer-context-toolbar');
  const graphic = getGraphicById(session, 'lower-third-demo');

  assert.match(renderDesignerContextToolbarMarkup(graphic, null, session.assets), /Select a layer to edit\./);
  assert.match(renderDesignerContextToolbarMarkup(graphic, null, session.assets), /data-context-toolbar-layer-type="empty"/);
  assert.match(renderDesignerContextToolbarMarkup(null, null, session.assets), /data-context-toolbar-layer-type="empty"/);
  assert.match(renderDesignerContextToolbarMarkup(null, null, session.assets), /No design graphic selected\./);
  assert.match(renderDesignerContextToolbarMarkup(graphic, null, session.assets), /<span class="context-toolbar-label">Canvas<\/span>/);
  assert.match(renderDesignerContextToolbarMarkup(graphic, null, session.assets), /context-toolbar-state-icon--canvas/);

  const textMarkup = renderDesignerContextToolbarMarkup(graphic, graphic.layers[0], session.assets);
  assert.match(textMarkup, /data-context-toolbar-layer-type="text"/);
  assert.doesNotMatch(textMarkup, /Text Layer/);
  assert.doesNotMatch(textMarkup, /Dekorum/);
  assert.match(textMarkup, /context-toolbar-state-icon--text/);
  assert.match(textMarkup, /data-toolbar-control-group="text-type"/);
  assert.match(textMarkup, /data-toolbar-control-group="text-color"/);
  assert.match(textMarkup, /data-toolbar-control-group="text-stroke"/);
  assert.doesNotMatch(textMarkup, /context-toolbar-control-group-label/);
  assert.doesNotMatch(textMarkup, /Typography/);
  assert.doesNotMatch(textMarkup, />Color</);
  assert.doesNotMatch(textMarkup, />Border</);
  assert.match(textMarkup, /data-toolbar-field="fontFamily"/);
  assert.match(textMarkup, /data-toolbar-field="fontSize"/);
  assert.match(textMarkup, /data-toolbar-field="fontStyle"/);
  assert.match(textMarkup, /data-toolbar-field="color"/);
  assert.match(textMarkup, /data-toolbar-field="strokeColor"/);
  assert.match(textMarkup, /data-toolbar-field="strokeWidth"/);
  assert.match(textMarkup, /context-toolbar-color-control/);
  assert.match(textMarkup, /context-toolbar-color-swatch/);
  assert.match(textMarkup, /data-toolbar-swatch="color"/);
  assert.match(textMarkup, /data-toolbar-swatch="strokeColor"/);
  assert.match(textMarkup, /data-toolbar-swatch-value="#ffffff"/);
  assert.match(textMarkup, /data-toolbar-swatch-value="#14b8a6"/);
  assert.match(textMarkup, /data-toolbar-swatch-value="#f59e0b"/);
  assert.doesNotMatch(textMarkup, /Double-click text on the canvas/);
  assert.doesNotMatch(textMarkup, /context-toolbar-hint/);

  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'toolbar-rect' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addStarLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'toolbar-star' }
  }), true);
  assert.equal(addTestImage(session, {
    asset: {
      fileName: 'toolbar-sponsor-logo-with-a-long-name.png'
    },
    layer: { id: 'toolbar-image' }
  }), true);

  const updatedGraphic = getGraphicById(session, 'lower-third-demo');
  const rectangle = updatedGraphic.layers.find((layer) => layer.id === 'toolbar-rect');
  const star = updatedGraphic.layers.find((layer) => layer.id === 'toolbar-star');
  const image = updatedGraphic.layers.find((layer) => layer.id === 'toolbar-image');
  const rectangleMarkup = renderDesignerContextToolbarMarkup(updatedGraphic, rectangle, session.assets);
  const starMarkup = renderDesignerContextToolbarMarkup(updatedGraphic, star, session.assets);
  const imageMarkup = renderDesignerContextToolbarMarkup(updatedGraphic, image, session.assets);

  assert.match(rectangleMarkup, /data-context-toolbar-layer-type="rectangle"/);
  assert.doesNotMatch(rectangleMarkup, /Shape Layer/);
  assert.match(rectangleMarkup, /context-toolbar-state-icon--rectangle/);
  assert.match(rectangleMarkup, /data-toolbar-control-group="shape-appearance"/);
  assert.doesNotMatch(rectangleMarkup, /context-toolbar-control-group-label/);
  assert.doesNotMatch(rectangleMarkup, /Appearance/);
  assert.match(rectangleMarkup, /data-toolbar-field="fill"/);
  assert.match(rectangleMarkup, /data-toolbar-field="opacity"/);
  assert.match(rectangleMarkup, /data-toolbar-control-group="shape-stroke"/);
  assert.doesNotMatch(rectangleMarkup, />Border</);
  assert.match(rectangleMarkup, /data-toolbar-field="strokeColor"/);
  assert.match(rectangleMarkup, /data-toolbar-field="strokeWidth"/);
  assert.match(rectangleMarkup, /data-toolbar-control-group="shape-skew"/);
  assert.match(rectangleMarkup, /data-toolbar-field="skewX"/);
  assert.match(rectangleMarkup, /<option value="-30"/);
  assert.match(rectangleMarkup, /<option value="30"/);
  assert.match(rectangleMarkup, /context-toolbar-color-swatch/);
  assert.match(rectangleMarkup, /data-toolbar-swatch="fill"/);
  assert.match(rectangleMarkup, /data-toolbar-swatch="strokeColor"/);
  assert.match(rectangleMarkup, /data-toolbar-swatch-value="#2563eb"/);
  assert.match(rectangleMarkup, /data-toolbar-swatch-value="#ef4444"/);
  assert.match(starMarkup, /data-context-toolbar-layer-type="star"/);
  assert.match(starMarkup, /context-toolbar-state-icon--star/);
  assert.match(starMarkup, /data-toolbar-control-group="shape-appearance"/);
  assert.match(starMarkup, /data-toolbar-control-group="shape-stroke"/);
  assert.match(starMarkup, /data-toolbar-control-group="star-points"/);
  assert.match(starMarkup, /data-toolbar-field="fill"/);
  assert.match(starMarkup, /data-toolbar-field="opacity"/);
  assert.match(starMarkup, /data-toolbar-field="strokeColor"/);
  assert.match(starMarkup, /data-toolbar-field="strokeWidth"/);
  assert.match(starMarkup, /data-toolbar-field="points"/);
  assert.match(starMarkup, /data-toolbar-control-group="shape-skew"/);
  assert.match(starMarkup, /data-toolbar-field="skewX"/);
  assert.match(starMarkup, /<option value="3"/);
  assert.match(starMarkup, /<option value="6"/);
  assert.match(imageMarkup, /data-context-toolbar-layer-type="image"/);
  assert.doesNotMatch(imageMarkup, /Image Layer/);
  assert.match(imageMarkup, /context-toolbar-state-icon--image/);
  assert.match(imageMarkup, /data-toolbar-control-group="image-appearance"/);
  assert.doesNotMatch(imageMarkup, /context-toolbar-control-group-label/);
  assert.doesNotMatch(imageMarkup, /toolbar-sponsor-logo-with-a-long-name/);
  assert.match(imageMarkup, /data-toolbar-field="objectFit"/);
  assert.match(imageMarkup, /data-toolbar-field="opacity"/);
  assert.doesNotMatch(imageMarkup, /data-toolbar-field="skewX"/);
  assert.doesNotMatch(textMarkup, /data-toolbar-field="skewX"/);
});

test('text renderer includes text stroke styling hooks', () => {
  const rendererSource = readFileSync(new URL('../graphics-renderer.js', import.meta.url), 'utf8');

  assert.match(rendererSource, /content\.style\.webkitTextStroke/);
  assert.match(rendererSource, /content\.style\.textStroke/);
  assert.match(rendererSource, /node\.style\.opacity = String\(layer\.opacity\)/);
  assert.match(rendererSource, /textarea\.style\.webkitTextStroke/);
});

test('Designer text edit mode keeps typography toolbar changes reliable', () => {
  const rendererSource = readFileSync(new URL('../graphics-renderer.js', import.meta.url), 'utf8');
  const controllerSource = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');

  assert.match(rendererSource, /textarea\.addEventListener\('blur', \(\) =>/);
  assert.match(rendererSource, /settings\.onTextEditExit\?\.\(layer\.id, textarea\.value\)/);
  assert.match(controllerSource, /refs\.contextToolbar\.addEventListener\('pointerdown', exitTextEditingForDesignerControl/);
  assert.match(controllerSource, /refs\.layerInspector\.addEventListener\('pointerdown', exitTextEditingForDesignerControl/);
  assert.match(controllerSource, /function exitTextEditingForDesignerControl\(\)/);
  assert.match(controllerSource, /editingTextDraft = \{ graphicId: graphic\.id, layerId, text \};/);
  assert.match(controllerSource, /commitEditingTextDraft\(\);/);
  assert.match(rendererSource, /settings\.editingTextDraft\?\.layerId === layer\.id/);
  assert.match(controllerSource, /refs\.previewRoot\.querySelectorAll\('\[data-text-edit-layer\]'\)\.forEach\(\(textEditor\) => textEditor\.remove\(\)\)/);
  assert.match(controllerSource, /selectedLayerId = activeEditingLayerId;/);
  assert.match(controllerSource, /editingTextLayerId = null;/);
  assert.match(controllerSource, /editor\.setSelectionRange\?\.\(editor\.value\.length, editor\.value\.length\)/);
});

test('renderer includes shared rotation transform and selected-layer handle hooks', () => {
  const rendererSource = readFileSync(new URL('../graphics-renderer.js', import.meta.url), 'utf8');

  assert.match(rendererSource, /function applyLayerTransform/);
  assert.match(rendererSource, /rotation \? `rotate\(\$\{rotation\}deg\)`/);
  assert.match(rendererSource, /skewX \? `skewX\(\$\{skewX\}deg\)`/);
  assert.match(rendererSource, /skewY \? `skewY\(\$\{skewY\}deg\)`/);
  assert.match(rendererSource, /node\.style\.transform = transforms\.join\(' '\)/);
  assert.match(rendererSource, /node\.style\.transformOrigin = 'center center'/);
  assert.match(rendererSource, /rotationButton\.className = 'rotation-handle'/);
  assert.match(rendererSource, /rotationButton\.dataset\.rotationHandle = 'true'/);
  assert.match(rendererSource, /settings\.onRotationHandlePointerDown\(event, layer\.id\)/);
});

test('star renderer emits deterministic SVG polygon output for supported point counts', () => {
  const rendererSource = readFileSync(new URL('../graphics-renderer.js', import.meta.url), 'utf8');

  assert.match(rendererSource, /function renderStarLayer/);
  assert.match(rendererSource, /document\.createElementNS\('http:\/\/www\.w3\.org\/2000\/svg', 'svg'\)/);
  assert.match(rendererSource, /polygon\.setAttribute\('points', getStarPolygonPoints\(layer\.points\)\)/);
  assert.match(rendererSource, /polygon\.setAttribute\('fill', layer\.fill \|\| '#eab308'\)/);
  assert.match(rendererSource, /polygon\.setAttribute\('stroke', layer\.strokeColor \|\| '#ffffff'\)/);
  assert.match(rendererSource, /polygon\.setAttribute\('vector-effect', 'non-scaling-stroke'\)/);
  assert.match(rendererSource, /const points = \[3, 4, 5, 6\]\.includes\(Number\(rawPoints\)\) \? Number\(rawPoints\) : 5;/);
  assert.match(rendererSource, /const innerRadius = points === 4 \? 0\.28 : 0\.46;/);
});

test('selected transform handles use one clipping-safe path for text image and shape layers', () => {
  const rendererSource = readFileSync(new URL('../graphics-renderer.js', import.meta.url), 'utf8');
  const controllerSource = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');

  assert.match(rendererSource, /function appendResizeHandles\(node, layer, settings\)[\s\S]*layer\.id !== settings\.selectedLayerId/);
  assert.match(rendererSource, /renderTextLayer[\s\S]*appendResizeHandles\(node, layer, settings\);/);
  assert.match(rendererSource, /renderRectangleLayer[\s\S]*appendResizeHandles\(node, layer, settings\);/);
  assert.match(rendererSource, /renderStarLayer[\s\S]*appendResizeHandles\(node, layer, settings\);/);
  assert.match(rendererSource, /renderImageLayer[\s\S]*appendResizeHandles\(node, layer, settings\);/);
  assert.equal(createDefaultRectangleLayer().type, 'rectangle');
  assert.equal(createDefaultAccentStripLayer().type, 'rectangle');
  assert.equal(createDefaultPillLayer().type, 'rectangle');
  assert.equal(createDefaultBadgeLayer().type, 'rectangle');
  assert.equal(createDefaultStarLayer().type, 'star');
  assert.equal(createDefaultImageLayer({ assetId: 'asset-logo' }).type, 'image');
  assert.match(css, /\.graphic-layer\.is-selected\s*\{[^}]*overflow:\s*visible;/s);
  assert.match(css, /\.graphic-layer--star\.is-selected\s*\{[^}]*overflow:\s*visible;/s);
  assert.match(css, /\.graphic-layer--text\.is-editing-text\s*\{[^}]*overflow:\s*hidden;/s);
  assert.match(css, /\.resize-handle--top-left\s*\{[^}]*top:\s*-8px;/s);
  assert.match(css, /\.rotation-handle\s*\{[^}]*top:\s*-38px;/s);
  assert.match(controllerSource, /function updateRotationDraft\(event\)[\s\S]*const layer = graphic\?\.layers\.find\(\(item\) => item\.id === rotationState\.layerId\);/);
  assert.match(controllerSource, /function updateRotationDraft\(event\)[\s\S]*node\.style\.transform = getLayerTransformStyle\(\{/);
  assert.match(controllerSource, /function updateRotationDraft\(event\)[\s\S]*rotation: rotationState\.rotation/);
  assert.match(controllerSource, /function getLayerTransformStyle\(layer\)[\s\S]*rotate\(\$\{rotation\}deg\)[\s\S]*skewX\(\$\{skewX\}deg\)/);
  assert.match(controllerSource, /function canResizeLayer\(layer\)[\s\S]*layer\?\.type === 'star'/);
});

test('Designer contextual toolbar updates layers without mutating live surfaces', () => {
  const session = createDefaultSession('designer-context-toolbar-updates');
  assert.equal(addTestImage(session, { layer: { id: 'toolbar-image-edit' } }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'toolbar-rect-edit' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addStarLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'toolbar-star-edit' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  const selectedRundownBefore = session.selectedOperatorRundownItemId;
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));
  const actions = createDesignerInspectorActions(session);

  let graphic = getGraphicById(session, 'lower-third-demo');
  const text = graphic.layers.find((layer) => layer.type === 'text');
  assert.equal(handleDesignerToolbarFieldChange(graphic, text, 'fontSize', '72', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  const updatedText = graphic.layers.find((layer) => layer.id === text.id);
  assert.equal(handleDesignerToolbarFieldChange(graphic, updatedText, 'color', '#ff00aa', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === text.id), 'fontStyle', 'italic', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === text.id), 'strokeColor', '#111827', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === text.id), 'strokeWidth', '5', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === text.id), 'strokeWidth', '0', actions), true);

  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-rect-edit'), 'fill', '#00ffaa', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-rect-edit'), 'opacity', '0.42', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-rect-edit'), 'strokeColor', '#ffffff', actions), false);
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-rect-edit'), 'strokeColor', '#111827', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-rect-edit'), 'strokeWidth', '6', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-rect-edit'), 'skewX', '20', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-rect-edit'), 'skewX', '45', actions), true);

  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-star-edit'), 'fill', '#facc15', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-star-edit'), 'opacity', '0.77', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-star-edit'), 'strokeColor', '#111827', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-star-edit'), 'strokeWidth', '4', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-star-edit'), 'points', '6', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-star-edit'), 'skewX', '-20', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-star-edit'), 'points', '7', actions), false);

  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-image-edit'), 'objectFit', 'cover', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-image-edit'), 'opacity', '0.33', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === 'toolbar-image-edit'), 'skewX', '10', actions), false);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarFieldChange(graphic, graphic.layers.find((layer) => layer.id === text.id), 'skewX', '10', actions), false);

  graphic = getGraphicById(session, 'lower-third-demo');
  const finalText = graphic.layers.find((layer) => layer.id === text.id);
  const finalRectangle = graphic.layers.find((layer) => layer.id === 'toolbar-rect-edit');
  const finalStar = graphic.layers.find((layer) => layer.id === 'toolbar-star-edit');
  const finalImage = graphic.layers.find((layer) => layer.id === 'toolbar-image-edit');

  assert.equal(finalText.fontSize, 72);
  assert.equal(finalText.color, '#ff00aa');
  assert.equal(finalText.fontStyle, 'italic');
  assert.equal(finalText.strokeColor, '#111827');
  assert.equal(finalText.strokeWidth, 0);
  assert.equal(finalRectangle.fill, '#00ffaa');
  assert.equal(finalRectangle.opacity, 0.42);
  assert.equal(finalRectangle.strokeColor, '#111827');
  assert.equal(finalRectangle.strokeWidth, 6);
  assert.equal(finalRectangle.skewX, 30);
  assert.equal(finalRectangle.skewY, 0);
  assert.equal(finalStar.fill, '#facc15');
  assert.equal(finalStar.opacity, 0.77);
  assert.equal(finalStar.strokeColor, '#111827');
  assert.equal(finalStar.strokeWidth, 4);
  assert.equal(finalStar.points, 6);
  assert.equal(finalStar.skewX, -20);
  assert.equal(finalStar.skewY, 0);
  assert.equal('skewX' in finalText, false);
  assert.equal('skewX' in finalImage, false);
  assert.equal(finalImage.objectFit, 'cover');
  assert.equal(finalImage.opacity, 0.33);
  assert.equal(session.selectedOperatorRundownItemId, selectedRundownBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('Designer toolbar color swatches update text and shape colors without mutating live surfaces', () => {
  const session = createDefaultSession('designer-toolbar-color-swatches');
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'swatch-rect' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addStarLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'swatch-star' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  const selectedRundownBefore = session.selectedOperatorRundownItemId;
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));
  const actions = createDesignerInspectorActions(session);

  let graphic = getGraphicById(session, 'lower-third-demo');
  const text = graphic.layers.find((layer) => layer.type === 'text');
  const rectangle = graphic.layers.find((layer) => layer.id === 'swatch-rect');
  const star = graphic.layers.find((layer) => layer.id === 'swatch-star');
  assert.equal(handleDesignerToolbarSwatchSelection(graphic, text, 'color', '#f59e0b', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarSwatchSelection(graphic, graphic.layers.find((layer) => layer.id === text.id), 'strokeColor', '#111827', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarSwatchSelection(graphic, graphic.layers.find((layer) => layer.id === rectangle.id), 'fill', '#ef4444', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarSwatchSelection(graphic, graphic.layers.find((layer) => layer.id === rectangle.id), 'strokeColor', '#2563eb', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarSwatchSelection(graphic, graphic.layers.find((layer) => layer.id === star.id), 'fill', '#f59e0b', actions), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(handleDesignerToolbarSwatchSelection(graphic, graphic.layers.find((layer) => layer.id === star.id), 'strokeColor', '#111827', actions), true);

  graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(graphic.layers.find((layer) => layer.id === text.id).color, '#f59e0b');
  assert.equal(graphic.layers.find((layer) => layer.id === text.id).strokeColor, '#111827');
  assert.equal(graphic.layers.find((layer) => layer.id === rectangle.id).fill, '#ef4444');
  assert.equal(graphic.layers.find((layer) => layer.id === rectangle.id).strokeColor, '#2563eb');
  assert.equal(graphic.layers.find((layer) => layer.id === star.id).fill, '#f59e0b');
  assert.equal(graphic.layers.find((layer) => layer.id === star.id).strokeColor, '#111827');
  assert.equal(session.selectedOperatorRundownItemId, selectedRundownBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('Operator diagnostics and reset render outside core live controls on loopback', () => {
  const root = createMarkupRoot();

  mountOperatorView(root, { showDevelopmentDebug: true });

  assert.match(root.innerHTML, /<section class="panel operator-primary-panel" data-surface-section="operator-live-controls">/);
  assert.match(root.innerHTML, /data-read-next-preview>Next<\/button>[\s\S]*data-take/);
  assert.match(root.innerHTML, /data-take/);
  assert.match(root.innerHTML, /data-swap-preview-program/);
  assert.match(root.innerHTML, /aria-label="Swap Preview and Program"/);
  assert.match(root.innerHTML, /data-surface-section="operator-transition-actions"/);
  assert.doesNotMatch(root.innerHTML, /Preview to Program/);
  assert.doesNotMatch(root.innerHTML, /operator-action-group-label/);
  assert.doesNotMatch(root.innerHTML, /<h2>Live Controls<\/h2>/);
  assert.doesNotMatch(root.innerHTML, /snapshot-status/);
  assert.match(root.innerHTML, /data-clear-preview/);
  assert.match(root.innerHTML, /data-clear-program/);
  assert.match(root.innerHTML, /data-clear-both/);
  assert.match(root.innerHTML, /data-surface-section="operator-clear-actions"/);
  assert.doesNotMatch(root.innerHTML, />Clear<\/div>/);
  assert.match(root.innerHTML, /class="tool-btn warn" type="button" data-clear-both>Clear Both/);
  assert.match(root.innerHTML, /<details class="panel diagnostics-panel debug-panel operator-debug-panel" data-surface-section="session-diagnostics">/);
  assert.match(root.innerHTML, /<summary>Development Debug<\/summary>/);
  assert.match(root.innerHTML, /data-session-diagnostics/);
  assert.match(root.innerHTML, /data-reset-session/);
  assert.doesNotMatch(root.innerHTML, /data-designer-graphics-tray/);
  assert.doesNotMatch(root.innerHTML, /data-surface-section="designer-graphics-tray"/);

  const liveControlsStart = root.innerHTML.indexOf('data-surface-section="operator-live-controls"');
  const debugStart = root.innerHTML.indexOf('data-surface-section="session-diagnostics"');
  const liveControlsMarkup = root.innerHTML.slice(liveControlsStart, debugStart);
  assert.doesNotMatch(liveControlsMarkup, /data-reset-session/);
});

test('Operator layout promotes Preview Program Live Controls and bottom Sequence Rundown', () => {
  const root = createMarkupRoot();

  mountOperatorView(root);

  const liveCoreStart = root.innerHTML.indexOf('data-surface-section="operator-live-core"');
  const monitorDeckStart = root.innerHTML.indexOf('data-surface-section="operator-monitor-deck"');
  const liveControlsStart = root.innerHTML.indexOf('data-surface-section="operator-live-controls"');
  const previewStart = root.innerHTML.indexOf('data-surface-section="operator-preview"');
  const programStart = root.innerHTML.indexOf('data-surface-section="operator-program"');
  const sequenceStart = root.innerHTML.indexOf('data-surface-section="operator-sequence-rundown"');
  const graphicBinStart = root.innerHTML.indexOf('data-surface-section="operator-graphic-bin"');

  assert.ok(liveCoreStart > -1);
  assert.ok(monitorDeckStart > -1);
  assert.ok(liveControlsStart > -1);
  assert.ok(previewStart > -1);
  assert.ok(programStart > -1);
  assert.ok(sequenceStart > -1);
  assert.ok(graphicBinStart > -1);
  assert.ok(liveCoreStart < sequenceStart);
  assert.ok(monitorDeckStart < sequenceStart);
  assert.ok(monitorDeckStart < liveControlsStart);
  assert.ok(programStart < liveControlsStart);
  assert.ok(liveControlsStart < graphicBinStart);
  assert.ok(previewStart < sequenceStart);
  assert.ok(programStart < sequenceStart);
  assert.ok(sequenceStart < graphicBinStart);
  assert.match(root.innerHTML, /operator-primary-panel/);
  assert.doesNotMatch(root.innerHTML, /operator-live-rail/);
  assert.match(root.innerHTML, /operator-sequence-panel/);
  assert.doesNotMatch(root.innerHTML, /panel operator-sequence-panel/);
  assert.doesNotMatch(root.innerHTML, /operator-sequence-kicker/);
  assert.match(root.innerHTML, /operator-shortcuts-panel/);
  assert.match(root.innerHTML, /data-surface-section="operator-shortcuts-card"/);
  assert.doesNotMatch(root.innerHTML, /<h2>Sequence<\/h2>/);
  assert.doesNotMatch(root.innerHTML, /Sequence Manager/);
  assert.doesNotMatch(root.innerHTML, /Sequence \/ Rundown/);
});

test('Operator renders Sequence without the removed Add Graphic section', () => {
  const session = createDefaultSessionModel('operator-sibling-sections');
  const markup = renderOperatorGraphicBinMarkup(session);
  const sequenceStart = markup.indexOf('data-operator-collapsible-section="sequence"');

  assert.ok(sequenceStart > -1);
  assert.match(markup, /operator-collapsible-section--sequence/);
  assert.doesNotMatch(markup, /operator-sequence-tool--add/);
  assert.doesNotMatch(markup, /Add Graphic/);
  assert.doesNotMatch(markup, /data-operator-collapsible-section="addGraphics"/);
  assert.doesNotMatch(markup, /data-add-rundown-graphic=/);
});

test('Operator layout keeps live controls below monitors without the old side rail', () => {
  const css = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');
  const controllerSource = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');

  assert.doesNotMatch(css, /\.operator-live-rail/);
  assert.match(css, /\.operator-live-core\s*\{[^}]*display:\s*grid;/s);
  assert.match(css, /\.operator-actions\s*\{[^}]*grid-template-columns:\s*repeat\(6, minmax\(0, 1fr\)\);/s);
  assert.match(css, /\.operator-action-group\s*\{[^}]*display:\s*contents;/s);
  assert.match(css, /\.operator-actions \.tool-btn\s*\{[^}]*white-space:\s*nowrap;/s);
  assert.match(css, /\.operator-shortcut-help-title\s*\{[^}]*color:\s*#8bb2ff;/s);
  assert.match(css, /\.operator-shortcut-help-grid\s*\{[^}]*grid-template-columns:\s*repeat\(4, minmax\(0, 1fr\)\);/s);
  assert.match(css, /\.operator-rundown-delete\s*\{[^}]*width:\s*54px;[^}]*height:\s*54px;[^}]*aspect-ratio:\s*1;/s);
  assert.match(css, /\.operator-rundown-list\.is-pointer-reordering\s*\{[^}]*cursor:\s*grabbing;/s);
  assert.match(css, /\.operator-rundown-row\.is-drop-before::before,/);
  assert.match(css, /\.operator-rundown-row\.is-drop-after::after\s*\{[^}]*height:\s*4px;/s);
  assert.match(css, /\.drag-reorder-handle\s*\{[^}]*width:\s*26px;[^}]*height:\s*32px;/s);
  assert.doesNotMatch(controllerSource, /Program is clear\. Output follows Program only\./);
  assert.doesNotMatch(controllerSource, /Preview is clear\. Load a graphic before Take\./);
  assert.doesNotMatch(controllerSource, /Program is clear\./);
});

test('Output view remains Program-only chrome-free markup', () => {
  const root = createMarkupRoot();

  mountOutputView(root);

  assert.match(root.innerHTML, /data-output-root/);
  assert.match(root.innerHTML, /data-surface-section="output-program"/);
  assert.doesNotMatch(root.innerHTML, /data-designer-graphics-tray/);
  assert.doesNotMatch(root.innerHTML, /data-graphic-library/);
  assert.doesNotMatch(root.innerHTML, /data-session-diagnostics/);
  assert.doesNotMatch(root.innerHTML, /data-reset-session/);
  assert.doesNotMatch(root.innerHTML, /app-topbar/);
});

test('graphic library view model and markup render saved graphics', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);

  const model = getGraphicLibraryViewModel(session);
  const markup = renderGraphicLibraryMarkup(session);

  assert.equal(model.graphics.length, 2);
  assert.equal(model.activeGraphicId, 'second-graphic');
  assert.equal(model.canDelete, true);
  assert.equal(model.graphics[0].layerCount, 2);
  assert.equal(model.graphics[1].layerCount, 0);
  assert.equal(model.graphics[0].includeInShow, false);
  assert.equal(model.graphics[1].includeInShow, false);
  assert.equal(model.graphics[0].thumbnail.type, 'text');
  assert.equal(model.graphics[1].thumbnail.type, 'empty');
  assert.doesNotMatch(markup, /Open a graphic to edit it\. Live Preview\/Program stay unchanged\./);
  assert.doesNotMatch(markup, /data-designer-starter-presets/);
  assert.doesNotMatch(markup, /data-designer-starter-preset=/);
  assert.doesNotMatch(markup, />Start with a broadcast-ready graphic</);
  assert.match(markup, /data-graphic-card-browser/);
  assert.match(markup, /data-graphic-browser-action="create"/);
  assert.match(markup, />New graphic</);
  assert.match(markup, />Create and open</);
  assert.match(markup, /data-graphic-card="lower-third-demo"/);
  assert.match(markup, /data-graphic-card="second-graphic"/);
  assert.match(markup, /data-graphic-card-action="rename"/);
  assert.match(markup, /data-graphic-card-action="duplicate"/);
  assert.match(markup, /data-graphic-card-action="delete"/);
  assert.match(markup, /data-graphic-card-include/);
  assert.match(markup, /data-graphic-card-include-in-show/);
  assert.match(markup, />Include in Show metadata<\/span>/);
  assert.match(markup, /aria-label="Include in Show metadata only: Demo Lower Third"/);
  assert.match(markup, /title="Metadata only; use Add to Sequence to make this graphic available to Operator"/);
  assert.match(markup, /data-graphic-id="second-graphic"/);
  assert.match(markup, /class="graphic-card is-active"/);
  assert.match(markup, /data-generic-graphic-thumbnail/);
  assert.match(markup, /generic-graphic-thumb--text/);
  assert.match(markup, /generic-graphic-thumb--empty/);
  assert.match(markup, /2 layers/);
  assert.match(markup, /0 layers/);
  assert.doesNotMatch(markup, /resize-handle|designer-layer|data-layer-handle/);
  assert.doesNotMatch(markup, /graphic-card-state/);
  assert.doesNotMatch(markup, />Open</);
  assert.doesNotMatch(markup, />Edit</);
  assert.doesNotMatch(markup, /data-graphic-library-legacy-controls/);
  assert.doesNotMatch(markup, />Details</);
  assert.doesNotMatch(markup, /data-graphic-library-select/);
  assert.doesNotMatch(markup, /data-graphic-library-action=/);
});

test('graphic library Include in Show control reflects and updates saved graphics only', () => {
  const session = createDefaultSession('graphic-include-in-show');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'takePreview' });
  applyGraphicsAction(session, { type: 'setActiveDesignGraphic', graphicId: 'lower-third-demo' });
  const activeBefore = session.activeDesignGraphicId;
  const rundownBefore = structuredClone(session.operatorRundownItems);
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.equal(getGraphicById(session, 'second-graphic').includeInShow, false);
  assert.equal(handleGraphicLibraryCommand({
    type: 'setIncludeInShow',
    graphicId: 'second-graphic',
    includeInShow: true
  }, session, createLibraryActions(session)), true);

  assert.equal(getGraphicById(session, 'second-graphic').includeInShow, true);
  assert.equal(session.activeDesignGraphicId, activeBefore);
  assert.deepEqual(session.operatorRundownItems, rundownBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
  assert.match(renderGraphicLibraryMarkup(session), /data-graphic-card-shell="second-graphic"[\s\S]*class="graphic-card-include"[\s\S]*checked/);

  assert.equal(handleGraphicLibraryCommand({
    type: 'setIncludeInShow',
    graphicId: 'second-graphic',
    includeInShow: false
  }, session, createLibraryActions(session)), true);
  assert.equal(getGraphicById(session, 'second-graphic').includeInShow, false);
  assert.equal(handleGraphicLibraryCommand({
    type: 'setIncludeInShow',
    graphicId: 'missing',
    includeInShow: true
  }, session, createLibraryActions(session)), false);
});

test('Designer Elements markup renders starter graphics outside Graphics', () => {
  const markup = renderDesignerElementsMarkup();

  assert.match(markup, /data-designer-starter-presets/);
  assert.match(markup, />Starter graphics</);
  assert.match(markup, /data-designer-starter-preset="lower-third"/);
  assert.match(markup, /data-designer-starter-preset="title-card"/);
  assert.match(markup, /data-designer-starter-preset="sponsor-bug"/);
  assert.match(markup, /data-generic-graphic-thumbnail/);
  assert.match(markup, /generic-graphic-thumb--text/);
  assert.match(markup, />Lower Third</);
  assert.match(markup, />Title Card</);
  assert.match(markup, />Sponsor Bug</);
});

test('graphic browser New control uses existing safe create behavior', () => {
  const session = createDefaultSession('graphic-browser-new');
  const previewBefore = session.operatorPreviewGraphic;
  const programBefore = session.programGraphic;

  assert.equal(handleGraphicLibraryCommand({
    type: 'create',
    id: 'browser-new-graphic'
  }, session, createLibraryActions(session)), true);

  assert.equal(session.graphics.length, 2);
  assert.equal(session.activeDesignGraphicId, 'browser-new-graphic');
  assert.equal(getGraphicById(session, 'browser-new-graphic').name, 'Untitled Graphic 2');
  assert.equal(getGraphicById(session, 'browser-new-graphic').includeInShow, false);
  assert.equal(session.operatorPreviewGraphic, previewBefore);
  assert.equal(session.programGraphic, programBefore);
});

test('Designer starter preset UI model exposes starter controls', () => {
  const presets = getDesignerStarterPresetViewModel();

  assert.deepEqual(presets.map((preset) => preset.id), ['lower-third', 'title-card', 'sponsor-bug']);
  assert.equal(presets.every((preset) => preset.name && preset.description), true);
});

test('Designer starter preset commands create active saved graphics only', () => {
  for (const presetId of ['lower-third', 'title-card', 'sponsor-bug']) {
    const session = createDefaultSession(`starter-ui-${presetId}`);
    applyGraphicsAction(session, { type: 'takePreview' });
    const selectedRundownBefore = session.selectedOperatorRundownItemId;
    const previewBefore = structuredClone(session.operatorPreviewGraphic);
    const programBefore = structuredClone(session.programGraphic);
    const outputBefore = structuredClone(getOutputRenderState(session));

    assert.equal(handleGraphicLibraryCommand({
      type: 'createPreset',
      presetId,
      id: `starter-${presetId}`
    }, session, createLibraryActions(session)), true);

    const createdGraphic = getGraphicById(session, `starter-${presetId}`);
    const textLayer = createdGraphic.layers.find((layer) => layer.type === 'text');
    const rectangleLayer = createdGraphic.layers.find((layer) => layer.type === 'rectangle');

    assert.equal(session.activeDesignGraphicId, `starter-${presetId}`);
    assert.equal(createdGraphic.layers.every((layer) => ['text', 'rectangle'].includes(layer.type)), true);
    assert.equal(renderGraphicLibraryMarkup(session).includes(`data-graphic-card="starter-${presetId}"`), true);
    assert.equal(applyGraphicsAction(session, {
      type: 'updateLayerProperties',
      graphicId: createdGraphic.id,
      layerId: textLayer.id,
      properties: { text: 'Editable Starter' }
    }), true);
    assert.equal(applyGraphicsAction(session, {
      type: 'updateLayerProperties',
      graphicId: createdGraphic.id,
      layerId: rectangleLayer.id,
      properties: { fill: '#164e63' }
    }), true);
    assert.equal(textLayer.text, 'Editable Starter');
    assert.equal(rectangleLayer.fill, '#164e63');
    assert.equal(session.selectedOperatorRundownItemId, selectedRundownBefore);
    assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
    assert.deepEqual(session.programGraphic, programBefore);
    assert.deepEqual(getOutputRenderState(session), outputBefore);
  }
});

test('graphic library create payload uses a safe next saved graphic name', () => {
  const session = createDefaultSession('demo');

  assert.deepEqual(createGraphicLibraryCreatePayload(session, 'graphic-fixed'), {
    id: 'graphic-fixed',
    name: 'Untitled Graphic 2'
  });
});

test('graphic library select command dispatches setActiveDesignGraphic only', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  applyGraphicsAction(session, { type: 'setActiveDesignGraphic', graphicId: 'lower-third-demo' });
  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(handleGraphicLibraryCommand({
    type: 'select',
    graphicId: 'second-graphic'
  }, session, createLibraryActions(session)), true);

  assert.equal(session.activeDesignGraphicId, 'second-graphic');
  assert.equal(session.operatorPreviewGraphic.sourceGraphicId, 'lower-third-demo');
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('graphic card open target spans the whole card for reliable browser selection', () => {
  const css = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');

  assert.match(css, /\.graphic-card-open\s*\{[^}]*grid-column:\s*1 \/ -1;/s);
  assert.match(css, /\.graphic-card-include\s*\{[^}]*grid-column:\s*1 \/ -1;/s);
  assert.match(css, /\.graphic-card-include input\s*\{[^}]*accent-color:\s*#7dd3fc;/s);
  assert.match(css, /\.graphic-card-include input\s*\{[^}]*width:\s*16px;/s);
  assert.match(css, /\.graphic-card-include input\s*\{[^}]*height:\s*16px;/s);
  assert.match(css, /\.graphic-card\.is-included:not\(\.is-active\)\s*\{/s);
});

test('graphic library select updates Designer editing target', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Second Graphic Text',
      x: 10,
      y: 10,
      width: 400,
      height: 80,
      fontSize: 40,
      color: '#ffffff'
    }]
  });

  assert.equal(handleGraphicLibraryCommand({
    type: 'select',
    graphicId: 'lower-third-demo'
  }, session, createLibraryActions(session)), true);

  assert.equal(getGraphicById(session, session.activeDesignGraphicId).id, 'lower-third-demo');
  assert.equal(getGraphicById(session, session.activeDesignGraphicId).layers[0].text, 'Dekorum');
});

test('graphic card selection opens a Designer graphic only', () => {
  const session = createDefaultSession('graphic-card-select');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Designer Card Target',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'takePreview' });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  applyGraphicsAction(session, { type: 'setActiveDesignGraphic', graphicId: 'lower-third-demo' });
  const selectedRundownBefore = session.selectedOperatorRundownItemId;
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.equal(handleGraphicLibraryCommand({
    type: 'select',
    graphicId: 'second-graphic'
  }, session, createLibraryActions(session)), true);

  assert.equal(session.activeDesignGraphicId, 'second-graphic');
  assert.equal(getGraphicById(session, session.activeDesignGraphicId).layers[0].text, 'Designer Card Target');
  assert.equal(session.selectedOperatorRundownItemId, selectedRundownBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('graphic card actions update saved graphics only', () => {
  const session = createDefaultSession('graphic-card-actions');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Designer Card Action Target',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'takePreview' });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  applyGraphicsAction(session, { type: 'setActiveDesignGraphic', graphicId: 'lower-third-demo' });
  const selectedRundownBefore = session.selectedOperatorRundownItemId;
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.equal(handleGraphicLibraryCommand({
    type: 'rename',
    graphicId: 'second-graphic',
    name: 'Renamed From Card'
  }, session, createLibraryActions(session)), true);
  assert.equal(getGraphicById(session, 'second-graphic').name, 'Renamed From Card');

  assert.equal(handleGraphicLibraryCommand({
    type: 'duplicate',
    graphicId: 'second-graphic'
  }, session, createLibraryActions(session)), true);
  assert.equal(session.activeDesignGraphicId, 'second-graphic-copy');
  assert.equal(getGraphicById(session, 'second-graphic-copy').name, 'Renamed From Card Copy');

  assert.equal(handleGraphicLibraryCommand({
    type: 'delete',
    graphicId: 'second-graphic'
  }, session, createLibraryActions(session), {
    confirmDelete: () => true
  }), true);
  assert.equal(getGraphicById(session, 'second-graphic'), null);
  assert.equal(getGraphicById(session, 'second-graphic-copy').layers[0].text, 'Designer Card Action Target');
  assert.equal(session.selectedOperatorRundownItemId, selectedRundownBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('graphic card delete cannot create a zero-graphic state', () => {
  const session = createDefaultSession('graphic-card-delete-last');
  const before = structuredClone(session);

  assert.match(renderGraphicLibraryMarkup(session), /data-graphic-card-action="delete" data-graphic-id="lower-third-demo" disabled/);
  assert.equal(handleGraphicLibraryCommand({
    type: 'delete',
    graphicId: 'lower-third-demo'
  }, session, createLibraryActions(session), {
    confirmDelete: () => true
  }), false);
  assert.deepEqual(session, before);
});

test('graphic library create command adds a saved graphic and makes it active', () => {
  const session = createDefaultSession('demo');
  const previewBefore = session.operatorPreviewGraphic;
  const programBefore = session.programGraphic;

  assert.equal(handleGraphicLibraryCommand({
    type: 'create',
    id: 'new-library-graphic'
  }, session, createLibraryActions(session)), true);

  assert.equal(session.graphics.length, 2);
  assert.equal(session.activeDesignGraphicId, 'new-library-graphic');
  assert.equal(getGraphicById(session, 'new-library-graphic').name, 'Untitled Graphic 2');
  assert.equal(getGraphicById(session, 'new-library-graphic').includeInShow, false);
  assert.equal(session.operatorPreviewGraphic, previewBefore);
  assert.equal(session.programGraphic, programBefore);
});

test('graphic library rename command updates active saved graphic name only', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(handleGraphicLibraryCommand({
    type: 'rename',
    name: 'Show Open'
  }, session, createLibraryActions(session)), true);

  assert.equal(getGraphicById(session, 'lower-third-demo').name, 'Show Open');
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('graphic library duplicate command creates a new active graphic without touching live snapshots', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(handleGraphicLibraryCommand({
    type: 'duplicate'
  }, session, createLibraryActions(session)), true);

  assert.equal(session.graphics.length, 2);
  assert.equal(session.activeDesignGraphicId, 'lower-third-demo-copy');
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('graphic library delete command removes active graphic and reflects repaired active graphic', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(handleGraphicLibraryCommand({
    type: 'delete'
  }, session, createLibraryActions(session), {
    confirmDelete: () => true
  }), true);

  assert.equal(getGraphicById(session, 'second-graphic'), null);
  assert.equal(session.activeDesignGraphicId, 'lower-third-demo');
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.equal(session.graphics.length, 1);
});

test('graphic library delete command cannot create a zero-graphic UI state', () => {
  const session = createDefaultSession('demo');
  const before = structuredClone(session);

  assert.equal(getGraphicLibraryViewModel(session).canDelete, false);
  assert.match(renderGraphicLibraryMarkup(session), /data-graphic-card-action="delete"[^>]*disabled/);
  assert.equal(handleGraphicLibraryCommand({
    type: 'delete'
  }, session, createLibraryActions(session), {
    confirmDelete: () => true
  }), false);

  assert.equal(session.graphics.length, 1);
  assert.deepEqual(session, before);
});

test('default session starts with blank Operator live state and saved graphics available', () => {
  const session = createDefaultSessionModel('demo');

  assert.equal(session.graphics.length, 1);
  assert.equal(session.graphics[0].id, 'lower-third-demo');
  assert.equal(session.graphics[0].includeInShow, false);
  assert.deepEqual(session.operatorRundownItems, []);
  assert.equal(session.selectedOperatorRundownItemId, null);
  assert.equal(session.lastLoadedPreviewRundownItemId, null);
  assert.equal(session.lastTakenProgramRundownItemId, null);
  assert.equal(session.operatorPreviewGraphic, null);
  assert.equal(session.programGraphic, null);
  assert.deepEqual(getOutputRenderState(session), { graphic: null, assets: null });
});

test('default Operator keeps a visible blank Sequence without Add Graphic controls', () => {
  const session = createDefaultSessionModel('blank-sequence-ui');
  const markup = renderOperatorGraphicBinMarkup(session);

  assert.match(markup, /data-toggle-operator-section="sequence"/);
  assert.match(markup, /Sequence[\s\S]*0 items/);
  assert.match(markup, /operator-collapsible-section--sequence[\s\S]*data-toggle-operator-section="sequence"[\s\S]*No sequence items yet\. Add a graphic to the Sequence from Designer\./);
  assert.match(markup, /No sequence items yet\. Add a graphic to the Sequence from Designer\./);
  assert.doesNotMatch(markup, /data-rundown-item-row=/);
  assert.doesNotMatch(markup, /data-toggle-operator-section="addGraphics"/);
  assert.doesNotMatch(markup, /data-add-rundown-graphic=/);
  assert.doesNotMatch(markup, /Add Graphic/);
});

test('Operator keeps an empty Sequence visible when no saved graphics exist', () => {
  const session = createDefaultSessionModel('operator-no-saved-graphics');
  session.graphics = [];
  session.operatorRundownItems = [];
  const markup = renderOperatorGraphicBinMarkup(session);

  assert.match(markup, /data-operator-collapsible-section="sequence"/);
  assert.match(markup, /Sequence[\s\S]*0 items/);
  assert.match(markup, /No sequence items yet\. Add a graphic to the Sequence from Designer\./);
  assert.doesNotMatch(markup, /No saved graphics available|Add Graphic|data-add-rundown-graphic=/);
});

test('Operator does not expose saved graphics outside Sequence', () => {
  const session = createDefaultSessionModel('operator-include-unfiltered');
  addSecondGraphic(session, {
    name: 'Designer Draft',
    includeInShow: true
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'setGraphicIncludeInShow',
    graphicId: 'lower-third-demo',
    includeInShow: false
  }), true);
  const markup = renderOperatorGraphicBinMarkup(session);

  assert.doesNotMatch(markup, /data-add-rundown-graphic=/);
  assert.doesNotMatch(markup, /Demo Lower Third|Designer Draft/);
});

test('Operator Sequence renders collapsed state without mutating session data', () => {
  const session = createDefaultSession('operator-collapsed-sections');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown', label: 'L3 - Host' }
  });
  const before = structuredClone(session);

  const sequenceCollapsed = renderOperatorGraphicBinMarkup(session, 'second-graphic', {
    collapsedSections: { sequence: true }
  });
  const sequenceExpanded = renderOperatorGraphicBinMarkup(session, 'second-graphic', {
    collapsedSections: { sequence: false }
  });

  assert.match(sequenceCollapsed, /data-toggle-operator-section="sequence"[\s\S]*aria-expanded="false"/);
  assert.match(sequenceCollapsed, /Sequence[\s\S]*2 items[\s\S]*Added: L3 - Host/);
  assert.doesNotMatch(sequenceCollapsed, /data-rundown-item-row="second-rundown"/);
  assert.match(sequenceExpanded, /data-rundown-item-row="second-rundown"/);
  assert.doesNotMatch(sequenceExpanded, /data-operator-collapsible-section="addGraphics"|data-add-rundown-graphic=/);
  assert.deepEqual(session, before);
});

test('Adding while Sequence is collapsed updates item count and last-added header text', () => {
  const session = createDefaultSessionModel('operator-collapsed-add');
  addSecondGraphic(session, {
    name: 'L3 - Host'
  });

  let markup = renderOperatorGraphicBinMarkup(session, 'second-graphic', {
    collapsedSections: { sequence: true }
  });
  assert.match(markup, /Sequence[\s\S]*0 items/);
  assert.equal(applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'host-l3-row' }
  }), true);
  markup = renderOperatorGraphicBinMarkup(session, 'second-graphic', {
    collapsedSections: { sequence: true }
  });

  assert.match(markup, /Sequence[\s\S]*1 item[\s\S]*Added: L3 - Host/);
  assert.doesNotMatch(markup, /data-rundown-item-row="host-l3-row"/);
  assert.doesNotMatch(markup, /data-add-rundown-graphic=/);
});

test('createRundownFromSavedGraphics creates saved graphic references only', () => {
  const session = createDefaultSession('rundown-create');
  addSecondGraphic(session);
  const graphicsBefore = structuredClone(session.graphics);
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(applyGraphicsAction(session, { type: 'createRundownFromSavedGraphics' }), true);

  assert.deepEqual(session.operatorRundownItems.map((item) => item.sourceGraphicId), ['lower-third-demo', 'second-graphic']);
  assert.deepEqual(session.operatorRundownItems.map((item) => item.label), ['Demo Lower Third', 'Second Graphic']);
  assert.equal('layers' in session.operatorRundownItems[0], false);
  assert.equal('graphic' in session.operatorRundownItems[0], false);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('addGraphicToRundown adds a valid saved graphic reference and rejects invalid ids', () => {
  const session = createDefaultSession('rundown-add');
  addSecondGraphic(session);
  const graphicsBeforeInvalid = structuredClone(session.graphics);
  const itemsBeforeInvalid = structuredClone(session.operatorRundownItems);

  assert.equal(applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'missing'
  }), false);
  assert.deepEqual(session.graphics, graphicsBeforeInvalid);
  assert.deepEqual(session.operatorRundownItems, itemsBeforeInvalid);

  assert.equal(applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: {
      id: 'coach-item',
      label: 'Coach Lower Third'
    }
  }), true);

  const item = getRundownItemById(session, 'coach-item');
  assert.equal(item.sourceGraphicId, 'second-graphic');
  assert.equal(item.label, 'Coach Lower Third');
  assert.equal('layers' in item, false);
  assert.equal(session.selectedOperatorRundownItemId, 'coach-item');
  assert.equal(getGraphicById(session, 'second-graphic').name, 'Second Graphic');
});

test('removeRundownItem removes only the rundown item', () => {
  const session = createDefaultSession('rundown-remove');
  addSecondGraphic(session);
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'second-graphic', item: { id: 'remove-me' } });
  applyGraphicsAction(session, { type: 'takePreview' });
  const graphicsBefore = structuredClone(session.graphics);
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'removeRundownItem',
    rundownItemId: 'remove-me'
  }), true);

  assert.equal(getRundownItemById(session, 'remove-me'), null);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('duplicateRundownItem duplicates the item reference, not the saved graphic', () => {
  const session = createDefaultSession('rundown-duplicate');
  const graphicsBefore = structuredClone(session.graphics);

  assert.equal(applyGraphicsAction(session, {
    type: 'duplicateRundownItem',
    rundownItemId: 'rundown-item-lower-third-demo'
  }), true);

  assert.equal(session.operatorRundownItems.length, 2);
  assert.equal(session.operatorRundownItems[1].sourceGraphicId, 'lower-third-demo');
  assert.equal(session.operatorRundownItems[1].label, 'Demo Lower Third Copy');
  assert.notEqual(session.operatorRundownItems[1].id, 'rundown-item-lower-third-demo');
  assert.equal('layers' in session.operatorRundownItems[1], false);
  assert.deepEqual(session.graphics, graphicsBefore);
});

test('reorderRundownItem changes rundown order only', () => {
  const session = createDefaultSession('rundown-reorder');
  addSecondGraphic(session);
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'second-graphic', item: { id: 'second-item' } });
  const graphicsBefore = structuredClone(session.graphics);
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'reorderRundownItem',
    rundownItemId: 'second-item',
    direction: 'back'
  }), true);

  assert.deepEqual(session.operatorRundownItems.map((item) => item.id), ['second-item', 'rundown-item-lower-third-demo']);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('selectRundownItem updates selection only', () => {
  const session = createDefaultSession('rundown-select');
  addSecondGraphic(session);
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'second-graphic', item: { id: 'second-item' } });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const graphicsBefore = structuredClone(session.graphics);

  assert.equal(applyGraphicsAction(session, {
    type: 'selectRundownItem',
    rundownItemId: 'rundown-item-lower-third-demo'
  }), true);

  assert.equal(session.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(session.graphics, graphicsBefore);
});

test('loadRundownItemToPreview loads referenced saved graphic as an isolated snapshot', () => {
  const session = createDefaultSession('rundown-load');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Rundown Preview',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  addTestImage(session, {
    graphicId: 'second-graphic',
    layer: { id: 'second-image-layer' }
  });
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'second-graphic', item: { id: 'second-item' } });
  applyGraphicsAction(session, { type: 'takePreview' });
  const programBefore = structuredClone(session.programGraphic);
  const graphicsBefore = structuredClone(session.graphics);

  assert.equal(applyGraphicsAction(session, {
    type: 'loadRundownItemToPreview',
    rundownItemId: 'second-item'
  }), true);

  const savedLayer = getGraphicById(session, 'second-graphic').layers[0];
  const previewLayer = session.operatorPreviewGraphic.graphic.layers[0];
  assert.equal(session.operatorPreviewGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'second-item');
  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Rundown Preview');
  assert.notEqual(previewLayer, savedLayer);
  assert.equal(session.operatorPreviewGraphic.assets['asset-logo'].fileName, 'logo.png');
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(session.graphics, graphicsBefore);

  getGraphicById(session, 'second-graphic').layers[0].text = 'Changed Source';
  session.assets[0].fileName = 'changed.png';
  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Rundown Preview');
  assert.equal(session.operatorPreviewGraphic.assets['asset-logo'].fileName, 'logo.png');
  assert.equal(session.lastLoadedPreviewRundownItemId, 'second-item');
});

test('loadRundownItemToPreview safely no-ops for invalid or missing source items', () => {
  const invalidSession = createDefaultSession('rundown-invalid-load');
  applyGraphicsAction(invalidSession, { type: 'takePreview' });
  const invalidBefore = structuredClone(invalidSession);

  assert.equal(applyGraphicsAction(invalidSession, {
    type: 'loadRundownItemToPreview',
    rundownItemId: 'missing-item'
  }), true);
  assert.deepEqual(invalidSession, invalidBefore);

  const missingSourceSession = createDefaultSession('rundown-missing-source');
  addSecondGraphic(missingSourceSession);
  applyGraphicsAction(missingSourceSession, { type: 'addGraphicToRundown', graphicId: 'second-graphic', item: { id: 'missing-source-item' } });
  applyGraphicsAction(missingSourceSession, { type: 'deleteGraphic', graphicId: 'second-graphic' });
  const missingBefore = structuredClone(missingSourceSession);

  assert.equal(getRundownItemById(missingSourceSession, 'missing-source-item').sourceGraphicId, 'second-graphic');
  assert.equal(getGraphicById(missingSourceSession, 'second-graphic'), null);
  assert.equal(applyGraphicsAction(missingSourceSession, {
    type: 'loadRundownItemToPreview',
    rundownItemId: 'missing-source-item'
  }), true);
  assert.deepEqual(missingSourceSession, missingBefore);
});

test('deleting a saved graphic referenced by rundown does not clear Preview or Program', () => {
  const session = createDefaultSession('rundown-delete-source');
  addSecondGraphic(session);
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'second-graphic', item: { id: 'second-item' } });
  applyGraphicsAction(session, { type: 'loadRundownItemToPreview', rundownItemId: 'second-item' });
  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(applyGraphicsAction(session, { type: 'deleteGraphic', graphicId: 'second-graphic' }), true);

  assert.equal(getRundownItemById(session, 'second-item').sourceGraphicId, 'second-graphic');
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('Output remains Program-only after rundown actions', () => {
  const session = createDefaultSession('rundown-output');
  applyGraphicsAction(session, { type: 'takePreview' });
  const outputBefore = structuredClone(getOutputRenderState(session));
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Rundown Preview Only',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'second-graphic', item: { id: 'second-item' } });

  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'second-item' });
  assert.deepEqual(getOutputRenderState(session), outputBefore);

  applyGraphicsAction(session, { type: 'loadRundownItemToPreview', rundownItemId: 'second-item' });
  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Rundown Preview Only');
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('readNextRundownItemToPreview selects next item and loads Preview only', () => {
  const session = createDefaultSession('read-next');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Read Next Preview',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  addTestImage(session, {
    graphicId: 'second-graphic',
    asset: { id: 'asset-read-next', fileName: 'read-next.png' },
    layer: { id: 'image-layer-read-next', assetId: 'asset-read-next' }
  });
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'second-graphic', item: { id: 'second-item' } });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  applyGraphicsAction(session, { type: 'takePreview' });
  const programBefore = structuredClone(session.programGraphic);
  const graphicsBefore = structuredClone(session.graphics);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.equal(applyGraphicsAction(session, { type: 'readNextRundownItemToPreview' }), true);

  const savedLayer = getGraphicById(session, 'second-graphic').layers[0];
  const previewLayer = session.operatorPreviewGraphic.graphic.layers[0];
  assert.equal(session.selectedOperatorRundownItemId, 'second-item');
  assert.equal(session.lastLoadedPreviewRundownItemId, 'second-item');
  assert.equal(session.operatorPreviewGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'second-item');
  assert.equal(previewLayer.text, 'Read Next Preview');
  assert.notEqual(previewLayer, savedLayer);
  assert.equal(session.operatorPreviewGraphic.assets['asset-read-next'].fileName, 'read-next.png');
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('readNextRundownItemToPreview starts from first valid item when nothing is selected', () => {
  const session = createDefaultSessionModel('read-next-no-selection');
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'lower-third-demo',
    item: { id: 'rundown-item-lower-third-demo' }
  });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  session.selectedOperatorRundownItemId = null;

  assert.equal(applyGraphicsAction(session, { type: 'readNextRundownItemToPreview' }), true);

  assert.equal(session.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'rundown-item-lower-third-demo');
  assert.notDeepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('readNextRundownItemToPreview no-ops at end of rundown', () => {
  const session = createDefaultSession('read-next-end');
  applyGraphicsAction(session, { type: 'takePreview' });
  const before = structuredClone(session);

  assert.equal(applyGraphicsAction(session, { type: 'readNextRundownItemToPreview' }), true);

  assert.deepEqual(session, before);
});

test('readNextRundownItemToPreview no-ops when next source is missing', () => {
  const session = createDefaultSession('read-next-missing');
  addSecondGraphic(session);
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'second-graphic', item: { id: 'missing-source-item' } });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  applyGraphicsAction(session, { type: 'deleteGraphic', graphicId: 'second-graphic' });
  applyGraphicsAction(session, { type: 'takePreview' });
  const before = structuredClone(session);

  assert.equal(applyGraphicsAction(session, { type: 'readNextRundownItemToPreview' }), true);

  assert.deepEqual(session, before);
});

test('Enter after Read Next takes the loaded Preview to Program', () => {
  const session = createDefaultSession('read-next-take');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Read Next Program',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'second-graphic', item: { id: 'second-item' } });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });

  applyGraphicsAction(session, { type: 'readNextRundownItemToPreview' });
  assert.equal(handleOperatorKeyboardShortcut(createKeyboardEvent('Enter'), session, createOperatorActions(session)), true);

  assert.equal(session.programGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(session.programGraphic.sourceRundownItemId, 'second-item');
  assert.equal(getOutputRenderState(session).graphic.layers[0].text, 'Read Next Program');
});

test('operator rundown rows render from operatorRundownItems in order and mark states', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown', label: 'Second Rundown Slot' }
  });
  applyGraphicsAction(session, { type: 'loadRundownItemToPreview', rundownItemId: 'second-rundown' });
  applyGraphicsAction(session, { type: 'takePreview' });

  const model = getOperatorRundownViewModel(session);
  const markup = renderOperatorRundownMarkup(session);
  const binMarkup = renderOperatorGraphicBinMarkup(session);

  assert.deepEqual(model.items.map((item) => item.id), ['rundown-item-lower-third-demo', 'second-rundown']);
  assert.equal(model.items[1].number, 2);
  assert.equal(model.items[1].label, 'Second Rundown Slot');
  assert.equal(model.items[1].sourceGraphicName, 'Second Graphic');
  assert.equal(model.items[1].selected, true);
  assert.equal(model.items[1].previewLoaded, true);
  assert.equal(model.items[1].programTaken, true);
  assert.match(markup, /data-operator-rundown/);
  assert.match(markup, /role="list" aria-label="Operator sequence" data-operator-rundown-list/);
  assert.match(markup, /data-rundown-reorder-row="rundown-item-lower-third-demo"/);
  assert.match(markup, /draggable="true"/);
  assert.match(markup, /data-rundown-drag-handle/);
  assert.match(markup, /aria-label="Drag to reorder sequence row"/);
  assert.match(markup, /drag-reorder-handle operator-rundown-drag/);
  assert.match(markup, />::<\/span>/);
  assert.match(markup, /Drag to reorder/);
  assert.match(markup, /data-remove-rundown-item="rundown-item-lower-third-demo"/);
  assert.match(markup, /aria-label="Remove from sequence"/);
  assert.match(markup, /operator-rundown-delete-icon/);
  assert.match(markup, /data-operator-graphic-thumbnail/);
  assert.match(markup, /operator-graphic-thumb--text/);
  assert.doesNotMatch(markup, /resize-handle|designer-layer|data-layer-handle/);
  assert.match(markup, /data-rundown-item-row="rundown-item-lower-third-demo"[\s\S]*data-rundown-item-row="second-rundown"/);
  assert.match(markup, /data-select-rundown-item="second-rundown"[\s\S]*aria-pressed="true"/);
  assert.match(markup, /Second Rundown Slot/);
  assert.match(markup, /Second Graphic/);
  assert.match(markup, /Preview/);
  assert.match(markup, /Program/);
  assert.match(binMarkup, /data-operator-rundown/);
});

test('operator Preview and Program status styling follows broadcast color convention', () => {
  const css = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');

  assert.match(css, /\.monitor-panel--preview \.monitor-label\s*\{[^}]*color:\s*#86efac;/s);
  assert.match(css, /\.monitor-panel--program \.monitor-label\s*\{[^}]*color:\s*#fca5a5;/s);
  assert.match(css, /\.monitor-panel--preview \.stage-preview\s*\{[^}]*border-color:\s*rgba\(34,\s*197,\s*94,\s*0\.5\);/s);
  assert.match(css, /\.monitor-panel--program \.stage-preview\s*\{[^}]*border-color:\s*rgba\(239,\s*68,\s*68,\s*0\.58\);/s);
  assert.match(css, /\.operator-rundown-row\.is-preview \.operator-rundown-select\s*\{[^}]*rgba\(34,\s*197,\s*94,\s*0\.92\)/s);
  assert.match(css, /\.operator-rundown-row\.is-program \.operator-rundown-select\s*\{[^}]*rgba\(239,\s*68,\s*68,\s*0\.95\)/s);
  assert.match(css, /\.operator-rundown-badge--program\s*\{[^}]*border-color:\s*rgba\(239,\s*68,\s*68,\s*0\.65\);[^}]*color:\s*#fca5a5;/s);
  assert.match(css, /\.operator-fast-action-badge\s*\{[^}]*border:\s*1px solid rgba\(34,\s*197,\s*94,\s*0\.65\);[^}]*color:\s*#86efac;/s);
  assert.doesNotMatch(css, /\.operator-rundown-row\.is-program \.operator-rundown-select\s*\{[^}]*rgba\(255,\s*199,\s*76/s);
  assert.doesNotMatch(css, /\.operator-rundown-badge--program\s*\{[^}]*#ffd98a/s);
});

test('operator rundown rows render missing sources safely', () => {
  const session = createDefaultSession('missing-rundown-source');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'missing-source-item', label: 'Deleted Source Slot' }
  });
  applyGraphicsAction(session, { type: 'deleteGraphic', graphicId: 'second-graphic' });

  const model = getOperatorRundownViewModel(session);
  const missingItem = model.items.find((item) => item.id === 'missing-source-item');
  const markup = renderOperatorRundownMarkup(session);

  assert.equal(missingItem.missingSource, true);
  assert.equal(missingItem.sourceGraphicName, 'Missing source');
  assert.match(markup, /Deleted Source Slot/);
  assert.match(markup, /Source unavailable/);
  assert.match(markup, /Missing/);
  assert.match(markup, /data-load-rundown-preview="missing-source-item" disabled/);
});

test('operator rundown row select changes rundown selection only', () => {
  const session = createDefaultSession('select-rundown-row');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const graphicsBefore = structuredClone(session.graphics);

  assert.equal(handleOperatorRundownCommand({
    type: 'select',
    rundownItemId: 'second-rundown'
  }, session, createOperatorActions(session)), true);

  assert.equal(session.selectedOperatorRundownItemId, 'second-rundown');
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(session.graphics, graphicsBefore);
});

test('operator sequence drag reorder moves rows without mutating live surfaces or saved graphics', async () => {
  const session = createDefaultSession('operator-sequence-drag-reorder');
  addNumberedGraphics(session, 3);
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'graphic-2', item: { id: 'second-rundown' } });
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'graphic-3', item: { id: 'third-rundown' } });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'second-rundown' });

  const graphicsBefore = structuredClone(session.graphics);
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.deepEqual(
    getOperatorRundownDragReorderSteps(session, 'third-rundown', 'rundown-item-lower-third-demo', 'before'),
    ['backward', 'backward']
  );
  assert.equal(await runOperatorRundownDragReorder({
    draggedRundownItemId: 'third-rundown',
    targetRundownItemId: 'rundown-item-lower-third-demo',
    placement: 'before'
  }, session, createOperatorActions(session)), true);

  assert.deepEqual(session.operatorRundownItems.map((item) => item.id), [
    'third-rundown',
    'rundown-item-lower-third-demo',
    'second-rundown'
  ]);
  assert.equal(session.selectedOperatorRundownItemId, 'second-rundown');
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('operator sequence drag reorder supports downward top and bottom drops', async () => {
  const session = createDefaultSession('operator-sequence-drag-edges');
  addNumberedGraphics(session, 4);
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'graphic-2', item: { id: 'second-rundown' } });
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'graphic-3', item: { id: 'third-rundown' } });
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'graphic-4', item: { id: 'fourth-rundown' } });

  assert.deepEqual(
    getOperatorRundownDragReorderSteps(session, 'rundown-item-lower-third-demo', 'fourth-rundown', 'after'),
    ['forward', 'forward', 'forward']
  );
  assert.equal(await runOperatorRundownDragReorder({
    draggedRundownItemId: 'rundown-item-lower-third-demo',
    targetRundownItemId: 'fourth-rundown',
    placement: 'after'
  }, session, createOperatorActions(session)), true);
  assert.deepEqual(session.operatorRundownItems.map((item) => item.id), [
    'second-rundown',
    'third-rundown',
    'fourth-rundown',
    'rundown-item-lower-third-demo'
  ]);

  assert.equal(await runOperatorRundownDragReorder({
    draggedRundownItemId: 'rundown-item-lower-third-demo',
    targetRundownItemId: 'second-rundown',
    placement: 'before'
  }, session, createOperatorActions(session)), true);
  assert.deepEqual(session.operatorRundownItems.map((item) => item.id), [
    'rundown-item-lower-third-demo',
    'second-rundown',
    'third-rundown',
    'fourth-rundown'
  ]);
});

test('operator pointer drop target helper resolves top middle and bottom placements', () => {
  const rows = [
    { id: 'first', top: 100, height: 50 },
    { id: 'second', top: 156, height: 50 },
    { id: 'third', top: 212, height: 50 }
  ];

  assert.deepEqual(getOperatorRundownPointerDropTarget(rows, 90, 'third'), {
    targetRundownItemId: 'first',
    placement: 'before'
  });
  assert.deepEqual(getOperatorRundownPointerDropTarget(rows, 185, 'third'), {
    targetRundownItemId: 'second',
    placement: 'after'
  });
  assert.deepEqual(getOperatorRundownPointerDropTarget(rows, 300, 'first'), {
    targetRundownItemId: 'third',
    placement: 'after'
  });
});

test('operator Read Next follows reordered sequence order', async () => {
  const session = createDefaultSession('operator-reordered-read-next');
  addNumberedGraphics(session, 3);
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'graphic-2', item: { id: 'second-rundown' } });
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'graphic-3', item: { id: 'third-rundown' } });

  await runOperatorRundownDragReorder({
    draggedRundownItemId: 'third-rundown',
    targetRundownItemId: 'rundown-item-lower-third-demo',
    placement: 'before'
  }, session, createOperatorActions(session));
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'third-rundown' });

  assert.equal(handleOperatorRundownCommand({ type: 'readNext' }, session, createOperatorActions(session)), true);
  assert.equal(session.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'rundown-item-lower-third-demo');
});

test('operator rundown row Load to Preview loads an isolated snapshot and preserves Program', () => {
  const session = createDefaultSession('load-rundown-row');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Rundown Row Load',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  addTestImage(session, {
    graphicId: 'second-graphic',
    asset: { id: 'asset-second-logo', fileName: 'second-logo.png' },
    layer: { id: 'image-layer-second-logo', assetId: 'asset-second-logo' }
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'takePreview' });
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(handleOperatorRundownCommand({
    type: 'load',
    rundownItemId: 'second-rundown'
  }, session, createOperatorActions(session)), true);

  const savedLayer = getGraphicById(session, 'second-graphic').layers[0];
  const previewLayer = session.operatorPreviewGraphic.graphic.layers[0];
  assert.equal(session.operatorPreviewGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'second-rundown');
  assert.equal(previewLayer.text, 'Rundown Row Load');
  assert.notEqual(previewLayer, savedLayer);
  assert.equal(session.operatorPreviewGraphic.assets['asset-second-logo'].fileName, 'second-logo.png');
  assert.deepEqual(session.programGraphic, programBefore);
});

test('operator rundown row Load no-ops safely for missing source', () => {
  const session = createDefaultSession('missing-rundown-load');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'missing-source-item' }
  });
  applyGraphicsAction(session, { type: 'deleteGraphic', graphicId: 'second-graphic' });
  const before = structuredClone(session);

  assert.equal(handleOperatorRundownCommand({
    type: 'load',
    rundownItemId: 'missing-source-item'
  }, session, createOperatorActions(session)), false);

  assert.deepEqual(session, before);
});

test('operator sequence Preview and Program row badges follow live actions', () => {
  const session = createDefaultSession('operator-sequence-badge-states');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });

  let statuses = getOperatorRowStatusMap(session);
  assert.equal(statuses['rundown-item-lower-third-demo'].preview, true);
  assert.equal(statuses['rundown-item-lower-third-demo'].program, false);

  assert.equal(applyGraphicsAction(session, { type: 'loadRundownItemToPreview', rundownItemId: 'second-rundown' }), true);
  statuses = getOperatorRowStatusMap(session);
  assert.equal(statuses['rundown-item-lower-third-demo'].preview, false);
  assert.equal(statuses['second-rundown'].preview, true);
  assert.equal(statuses['rundown-item-lower-third-demo'].program, false);
  assert.equal(statuses['second-rundown'].program, false);

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  statuses = getOperatorRowStatusMap(session);
  assert.equal(statuses['second-rundown'].preview, true);
  assert.equal(statuses['second-rundown'].program, true);

  assert.equal(applyGraphicsAction(session, { type: 'loadRundownItemToPreview', rundownItemId: 'rundown-item-lower-third-demo' }), true);
  statuses = getOperatorRowStatusMap(session);
  assert.equal(statuses['rundown-item-lower-third-demo'].preview, true);
  assert.equal(statuses['rundown-item-lower-third-demo'].program, false);
  assert.equal(statuses['second-rundown'].preview, false);
  assert.equal(statuses['second-rundown'].program, true);

  assert.equal(applyGraphicsAction(session, { type: 'swapPreviewProgram' }), true);
  statuses = getOperatorRowStatusMap(session);
  assert.equal(statuses['rundown-item-lower-third-demo'].preview, false);
  assert.equal(statuses['rundown-item-lower-third-demo'].program, true);
  assert.equal(statuses['second-rundown'].preview, true);
  assert.equal(statuses['second-rundown'].program, false);

  assert.equal(applyGraphicsAction(session, { type: 'clearPreviewGraphic' }), true);
  statuses = getOperatorRowStatusMap(session);
  assert.equal(statuses['rundown-item-lower-third-demo'].preview, false);
  assert.equal(statuses['rundown-item-lower-third-demo'].program, true);
  assert.equal(statuses['second-rundown'].preview, false);
  assert.equal(statuses['second-rundown'].program, false);

  assert.equal(applyGraphicsAction(session, { type: 'loadRundownItemToPreview', rundownItemId: 'second-rundown' }), true);
  assert.equal(applyGraphicsAction(session, { type: 'clearProgramGraphic' }), true);
  statuses = getOperatorRowStatusMap(session);
  assert.equal(statuses['rundown-item-lower-third-demo'].program, false);
  assert.equal(statuses['second-rundown'].preview, true);
  assert.equal(statuses['second-rundown'].program, false);
  assert.deepEqual(getOutputRenderState(session), { graphic: null, assets: null });

  assert.equal(applyGraphicsAction(session, { type: 'clearBoth' }), true);
  statuses = getOperatorRowStatusMap(session);
  assert.equal(statuses['rundown-item-lower-third-demo'].preview, false);
  assert.equal(statuses['rundown-item-lower-third-demo'].program, false);
  assert.equal(statuses['second-rundown'].preview, false);
  assert.equal(statuses['second-rundown'].program, false);
  assert.equal(statuses['second-rundown'].selected, true);
  assert.deepEqual(getOutputRenderState(session), { graphic: null, assets: null });
});

test('operator Read Next updates Preview badge to the next loaded row only', () => {
  const session = createDefaultSession('operator-sequence-read-next-badge');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, {
    type: 'selectRundownItem',
    rundownItemId: 'rundown-item-lower-third-demo'
  });
  applyGraphicsAction(session, { type: 'takePreview' });

  assert.equal(applyGraphicsAction(session, { type: 'readNextRundownItemToPreview' }), true);
  const statuses = getOperatorRowStatusMap(session);
  assert.equal(statuses['rundown-item-lower-third-demo'].preview, false);
  assert.equal(statuses['rundown-item-lower-third-demo'].program, true);
  assert.equal(statuses['second-rundown'].preview, true);
  assert.equal(statuses['second-rundown'].program, false);
});

test('operator rundown management controls render', () => {
  const session = createDefaultSession('rundown-management-render');
  addSecondGraphic(session);
  const managementMarkup = renderOperatorRundownManagementMarkup(session, 'second-graphic');
  const binMarkup = renderOperatorGraphicBinMarkup(session, 'second-graphic');
  const model = getOperatorRundownManagementViewModel(session, 'second-graphic');

  assert.equal(model.canRemove, true);
  assert.equal(model.canDuplicate, true);
  assert.equal(model.canMoveUp, false);
  assert.equal(model.canMoveDown, false);
  assert.equal(managementMarkup, '');
  assert.doesNotMatch(managementMarkup, /End of rundown/);
  assert.doesNotMatch(binMarkup, /data-read-next-preview/);
  assert.doesNotMatch(binMarkup, /data-operator-rundown-management/);
  assert.doesNotMatch(binMarkup, /Sequence Actions/);
  assert.doesNotMatch(binMarkup, /data-duplicate-rundown-item/);
  assert.doesNotMatch(binMarkup, /data-move-rundown-item/);
  assert.doesNotMatch(binMarkup, /data-rundown-add-graphic-select/);
  assert.doesNotMatch(binMarkup, /data-add-rundown-graphic=/);
  assert.match(binMarkup, /data-rundown-item-row=/);
});

test('operator sequence workflow presents Sequence without a sibling graphic-add workflow', () => {
  const session = createDefaultSession('operator-layout-hierarchy');
  addSecondGraphic(session);
  const markup = renderOperatorGraphicBinMarkup(session, 'second-graphic');

  const rundownStart = markup.indexOf('data-surface-section="operator-rundown"');
  const shortcutStart = markup.indexOf('data-operator-shortcut-help');

  assert.ok(rundownStart > -1);
  assert.equal(shortcutStart, -1);
  assert.doesNotMatch(markup, /operator-rundown-live-actions/);
  assert.doesNotMatch(markup, /Read Next to Preview/);
  assert.match(markup, /operator-rundown-primary/);
  assert.match(markup, /operator-collapsible-section--sequence/);
  assert.doesNotMatch(markup, /operator-sequence-tool--add/);
  assert.doesNotMatch(markup, /Add Graphic/);
  assert.doesNotMatch(markup, /aria-label="Saved Designer graphics"/);
  assert.doesNotMatch(markup, /data-add-rundown-graphic=/);
  assert.doesNotMatch(markup, />Add to Sequence<\/button>/);
  assert.doesNotMatch(markup, /Saved Designer Graphic/);
  assert.doesNotMatch(markup, /Available Graphic/);
  assert.doesNotMatch(markup, /Sequence Actions/);
  assert.doesNotMatch(markup, /Duplicate/);
  assert.doesNotMatch(markup, /Move Up/);
  assert.doesNotMatch(markup, /Move Down/);
  assert.doesNotMatch(markup, /<summary>Add Graphics<\/summary>/);
  assert.doesNotMatch(markup, /<summary>Manage Sequence<\/summary>/);
  assert.doesNotMatch(markup, /Rundown Actions/);
  assert.doesNotMatch(markup, /data-operator-graphic-select/);
  assert.doesNotMatch(markup, /data-load-selected-preview/);
  assert.doesNotMatch(markup, /data-operator-select-row="second-graphic"/);
  assert.doesNotMatch(markup, /data-load-row-preview="second-graphic"/);
});

test('operator rundown management disables controls without a valid selection', () => {
  const session = createDefaultSession('rundown-management-no-selection');
  session.selectedOperatorRundownItemId = 'missing-selection';
  const before = structuredClone(session);
  const model = getOperatorRundownManagementViewModel(session);
  const markup = renderOperatorRundownManagementMarkup(session);

  assert.equal(model.canRemove, false);
  assert.equal(model.canDuplicate, false);
  assert.equal(model.canMoveUp, false);
  assert.equal(model.canMoveDown, false);
  assert.equal(markup, '');

  assert.equal(handleOperatorRundownCommand({
    type: 'remove',
    rundownItemId: 'missing-selection'
  }, session, createOperatorActions(session)), false);
  assert.equal(handleOperatorRundownCommand({
    type: 'duplicate',
    rundownItemId: 'missing-selection'
  }, session, createOperatorActions(session)), false);
  assert.equal(handleOperatorRundownCommand({
    type: 'reorder',
    rundownItemId: 'missing-selection',
    direction: 'backward'
  }, session, createOperatorActions(session)), false);
  assert.deepEqual(session, before);
});

test('operator rundown management move controls reflect first middle and last selection', () => {
  const session = createDefaultSession('rundown-management-move-states');
  addNumberedGraphics(session, 3);
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'graphic-2', item: { id: 'second-rundown' } });
  applyGraphicsAction(session, { type: 'addGraphicToRundown', graphicId: 'graphic-3', item: { id: 'third-rundown' } });

  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  assert.equal(getOperatorRundownManagementViewModel(session).canMoveUp, false);
  assert.equal(getOperatorRundownManagementViewModel(session).canMoveDown, true);
  assert.equal(renderOperatorRundownManagementMarkup(session), '');

  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'second-rundown' });
  assert.equal(getOperatorRundownManagementViewModel(session).canMoveUp, true);
  assert.equal(getOperatorRundownManagementViewModel(session).canMoveDown, true);
  assert.equal(renderOperatorRundownManagementMarkup(session), '');

  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'third-rundown' });
  assert.equal(getOperatorRundownManagementViewModel(session).canMoveUp, true);
  assert.equal(getOperatorRundownManagementViewModel(session).canMoveDown, false);
  assert.equal(renderOperatorRundownManagementMarkup(session), '');
});

test('operator unavailable rundown controls do not mutate live surfaces or saved graphics', () => {
  const session = createDefaultSession('rundown-management-unavailable-safety');
  addSecondGraphic(session);
  applyGraphicsAction(session, { type: 'takePreview' });
  const before = structuredClone(session);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.equal(handleOperatorRundownCommand({
    type: 'reorder',
    rundownItemId: 'rundown-item-lower-third-demo',
    direction: 'backward'
  }, session, createOperatorActions(session)), false);
  assert.equal(handleOperatorRundownCommand({
    type: 'readNext'
  }, session, createOperatorActions(session)), false);

  assert.deepEqual(session, before);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('operator Read Next disabled state reflects end and missing next source', () => {
  const endSession = createDefaultSession('rundown-management-read-next-end');
  assert.equal(getOperatorRundownManagementViewModel(endSession).canReadNext, false);
  assert.doesNotMatch(renderOperatorGraphicBinMarkup(endSession), /data-read-next-preview/);
  assert.equal(renderOperatorRundownManagementMarkup(endSession), '');

  const missingSession = createDefaultSession('rundown-management-read-next-missing');
  addSecondGraphic(missingSession);
  applyGraphicsAction(missingSession, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'missing-source-item' }
  });
  applyGraphicsAction(missingSession, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  applyGraphicsAction(missingSession, { type: 'deleteGraphic', graphicId: 'second-graphic' });
  assert.equal(getOperatorRundownManagementViewModel(missingSession).canReadNext, false);
  assert.doesNotMatch(renderOperatorGraphicBinMarkup(missingSession), /data-read-next-preview/);
  assert.equal(renderOperatorRundownManagementMarkup(missingSession), '');
});

test('operator Add to Rundown adds a saved graphic reference only', () => {
  const session = createDefaultSession('rundown-management-add');
  addSecondGraphic(session);
  const graphicsBefore = structuredClone(session.graphics);
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.equal(handleOperatorRundownCommand({
    type: 'add',
    graphicId: 'second-graphic'
  }, session, createOperatorActions(session)), true);

  const item = session.operatorRundownItems.at(-1);
  assert.equal(item.sourceGraphicId, 'second-graphic');
  assert.equal(item.label, 'Second Graphic');
  assert.equal('layers' in item, false);
  assert.equal('graphic' in item, false);
  assert.equal(session.selectedOperatorRundownItemId, item.id);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);

  const beforeInvalid = structuredClone(session);
  assert.equal(handleOperatorRundownCommand({
    type: 'add',
    graphicId: 'missing-graphic'
  }, session, createOperatorActions(session)), false);
  assert.deepEqual(session, beforeInvalid);
});

test('operator Read Next button command path loads Preview like the N shortcut', async () => {
  const buttonSession = createDefaultSession('read-next-button-command-path');
  addSecondGraphic(buttonSession, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Button Read Next Preview',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(buttonSession, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(buttonSession, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  applyGraphicsAction(buttonSession, { type: 'takePreview' });
  const programBefore = structuredClone(buttonSession.programGraphic);
  const graphicsBefore = structuredClone(buttonSession.graphics);
  const outputBefore = structuredClone(getOutputRenderState(buttonSession));
  let rerenderCount = 0;

  assert.equal(await runOperatorRundownCommand({
    type: 'readNext'
  }, buttonSession, createAsyncOperatorActions(buttonSession), {
    rerender: () => {
      rerenderCount += 1;
    }
  }), true);

  assert.equal(buttonSession.selectedOperatorRundownItemId, 'second-rundown');
  assert.equal(buttonSession.operatorPreviewGraphic.sourceRundownItemId, 'second-rundown');
  assert.equal(buttonSession.operatorPreviewGraphic.graphic.layers[0].text, 'Button Read Next Preview');
  assert.deepEqual(buttonSession.programGraphic, programBefore);
  assert.deepEqual(buttonSession.graphics, graphicsBefore);
  assert.deepEqual(getOutputRenderState(buttonSession), outputBefore);
  assert.equal(rerenderCount, 1);

  const shortcutSession = createDefaultSession('read-next-keyboard-command-path');
  addSecondGraphic(shortcutSession, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Button Read Next Preview',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(shortcutSession, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(shortcutSession, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  applyGraphicsAction(shortcutSession, { type: 'takePreview' });

  assert.equal(handleOperatorKeyboardShortcut(
    createKeyboardEvent('n'),
    shortcutSession,
    createAsyncOperatorActions(shortcutSession)
  ), true);
  await Promise.resolve();

  assert.equal(shortcutSession.selectedOperatorRundownItemId, buttonSession.selectedOperatorRundownItemId);
  const { loadedAt: shortcutLoadedAt, ...shortcutPreview } = shortcutSession.operatorPreviewGraphic;
  const { loadedAt: buttonLoadedAt, ...buttonPreview } = buttonSession.operatorPreviewGraphic;
  assert.equal(typeof shortcutLoadedAt, 'string');
  assert.equal(typeof buttonLoadedAt, 'string');
  assert.deepEqual(shortcutPreview, buttonPreview);
  const { takenAt: shortcutTakenAt, ...shortcutProgram } = shortcutSession.programGraphic;
  const { takenAt: buttonTakenAt, ...buttonProgram } = buttonSession.programGraphic;
  assert.equal(typeof shortcutTakenAt, 'string');
  assert.equal(typeof buttonTakenAt, 'string');
  assert.deepEqual(shortcutProgram, buttonProgram);
});

test('operator management button command paths await async duplicate and move actions', async () => {
  const session = createDefaultSession('rundown-management-async-command-path');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'second-rundown' });
  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const graphicsBefore = structuredClone(session.graphics);
  let rerenderCount = 0;
  const options = {
    rerender: () => {
      rerenderCount += 1;
    }
  };

  assert.equal(await runOperatorRundownCommand({
    type: 'duplicate',
    rundownItemId: 'second-rundown'
  }, session, createAsyncOperatorActions(session), options), true);

  const duplicate = session.operatorRundownItems[2];
  assert.equal(duplicate.sourceGraphicId, 'second-graphic');
  assert.equal(duplicate.label, 'Second Graphic Copy');
  assert.equal(session.selectedOperatorRundownItemId, duplicate.id);

  assert.equal(await runOperatorRundownCommand({
    type: 'reorder',
    rundownItemId: duplicate.id,
    direction: 'backward'
  }, session, createAsyncOperatorActions(session), options), true);
  assert.deepEqual(session.operatorRundownItems.map((item) => item.id), [
    'rundown-item-lower-third-demo',
    duplicate.id,
    'second-rundown'
  ]);

  assert.equal(await runOperatorRundownCommand({
    type: 'reorder',
    rundownItemId: duplicate.id,
    direction: 'forward'
  }, session, createAsyncOperatorActions(session), options), true);
  assert.deepEqual(session.operatorRundownItems.map((item) => item.id), [
    'rundown-item-lower-third-demo',
    'second-rundown',
    duplicate.id
  ]);

  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.equal(rerenderCount, 3);
});

test('operator Remove selected rundown item repairs selection without touching live surfaces', () => {
  const session = createDefaultSession('rundown-management-remove');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'remove-me' }
  });
  applyGraphicsAction(session, { type: 'takePreview' });
  const graphicsBefore = structuredClone(session.graphics);
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(handleOperatorRundownCommand({
    type: 'remove',
    rundownItemId: 'remove-me'
  }, session, createOperatorActions(session)), true);

  assert.equal(getRundownItemById(session, 'remove-me'), null);
  assert.equal(session.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('operator sequence row delete removes only that row and keeps source graphic available', () => {
  const session = createDefaultSession('operator-sequence-row-delete');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'remove-me' }
  });
  applyGraphicsAction(session, { type: 'loadRundownItemToPreview', rundownItemId: 'remove-me' });
  applyGraphicsAction(session, { type: 'takePreview' });
  const graphicsBefore = structuredClone(session.graphics);
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.match(renderOperatorRundownMarkup(session), /data-remove-rundown-item="remove-me"/);
  assert.equal(handleOperatorRundownCommand({
    type: 'remove',
    rundownItemId: 'remove-me'
  }, session, createOperatorActions(session)), true);

  assert.equal(getRundownItemById(session, 'remove-me'), null);
  assert.equal(session.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);

  const binMarkup = renderOperatorGraphicBinMarkup(session, 'second-graphic');
  assert.doesNotMatch(binMarkup, /data-add-rundown-graphic=/);
  assert.match(binMarkup, /data-toggle-operator-section="sequence"/);
});

test('operator Duplicate selected rundown item duplicates the reference only', () => {
  const session = createDefaultSession('rundown-management-duplicate');
  applyGraphicsAction(session, { type: 'takePreview' });
  const graphicsBefore = structuredClone(session.graphics);
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(handleOperatorRundownCommand({
    type: 'duplicate',
    rundownItemId: 'rundown-item-lower-third-demo'
  }, session, createOperatorActions(session)), true);

  const duplicate = session.operatorRundownItems[1];
  assert.notEqual(duplicate.id, 'rundown-item-lower-third-demo');
  assert.equal(duplicate.sourceGraphicId, 'lower-third-demo');
  assert.equal(duplicate.label, 'Demo Lower Third Copy');
  assert.equal('layers' in duplicate, false);
  assert.equal('graphic' in duplicate, false);
  assert.equal(session.selectedOperatorRundownItemId, duplicate.id);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('operator Move Up and Move Down reorder selected rundown item only', () => {
  const session = createDefaultSession('rundown-management-reorder');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'second-rundown' });
  applyGraphicsAction(session, { type: 'takePreview' });
  const graphicsBefore = structuredClone(session.graphics);
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(handleOperatorRundownCommand({
    type: 'reorder',
    rundownItemId: 'second-rundown',
    direction: 'backward'
  }, session, createOperatorActions(session)), true);

  assert.deepEqual(session.operatorRundownItems.map((item) => item.id), ['second-rundown', 'rundown-item-lower-third-demo']);
  assert.equal(session.selectedOperatorRundownItemId, 'second-rundown');
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);

  assert.equal(handleOperatorRundownCommand({
    type: 'reorder',
    rundownItemId: 'second-rundown',
    direction: 'forward'
  }, session, createOperatorActions(session)), true);

  assert.deepEqual(session.operatorRundownItems.map((item) => item.id), ['rundown-item-lower-third-demo', 'second-rundown']);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('Read Next and keyboard selection still follow reordered rundown order', () => {
  const session = createDefaultSession('rundown-management-keyboard-after-reorder');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Reordered Second',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, {
    type: 'reorderRundownItem',
    rundownItemId: 'second-rundown',
    direction: 'backward'
  });
  const event = createKeyboardEvent('1', { code: 'Digit1' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);

  assert.equal(handleOperatorKeyboardShortcut(event, session, createOperatorActions(session)), true);
  assert.equal(session.selectedOperatorRundownItemId, 'second-rundown');
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);

  assert.equal(handleOperatorKeyboardShortcut(createKeyboardEvent('ArrowDown'), session, createOperatorActions(session)), true);
  assert.equal(session.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');

  assert.equal(handleOperatorKeyboardShortcut(createKeyboardEvent('ArrowUp'), session, createOperatorActions(session)), true);
  assert.equal(session.selectedOperatorRundownItemId, 'second-rundown');

  assert.equal(handleOperatorRundownCommand({ type: 'readNext' }, session, createOperatorActions(session)), true);
  assert.equal(session.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'rundown-item-lower-third-demo');
  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Dekorum');
});

test('operator Read Next button performs the model action safely', () => {
  const session = createDefaultSession('read-next-button');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Read Next Button',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(handleOperatorRundownCommand({
    type: 'readNext'
  }, session, createOperatorActions(session)), true);

  assert.equal(session.selectedOperatorRundownItemId, 'second-rundown');
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'second-rundown');
  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Read Next Button');
  assert.deepEqual(session.programGraphic, programBefore);
});

test('Take and Output remain Program-only after loading from rundown', () => {
  const session = createDefaultSession('rundown-take-output');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Rundown Program',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  const outputBefore = structuredClone(getOutputRenderState(session));

  handleOperatorRundownCommand({
    type: 'load',
    rundownItemId: 'second-rundown'
  }, session, createOperatorActions(session));
  assert.deepEqual(getOutputRenderState(session), outputBefore);

  applyGraphicsAction(session, { type: 'takePreview' });
  assert.equal(session.programGraphic.sourceRundownItemId, 'second-rundown');
  assert.equal(getOutputRenderState(session).graphic.layers[0].text, 'Rundown Program');
});

test('Designer active graphic selection remains separate from rundown selection', () => {
  const session = createDefaultSession('designer-rundown-separation');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'setActiveDesignGraphic', graphicId: 'second-graphic' });

  assert.equal(handleOperatorRundownCommand({
    type: 'select',
    rundownItemId: 'rundown-item-lower-third-demo'
  }, session, createOperatorActions(session)), true);

  assert.equal(session.activeDesignGraphicId, 'second-graphic');
  assert.equal(session.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');
});

test('operator graphic bin view model retains saved graphics while markup stays Sequence-only', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  applyGraphicsAction(session, { type: 'setActiveDesignGraphic', graphicId: 'second-graphic' });
  const model = getOperatorGraphicBinViewModel(session, 'second-graphic');
  const markup = renderOperatorGraphicBinMarkup(session, 'second-graphic');

  assert.equal(model.graphics.length, 2);
  assert.equal(model.selectedGraphicId, 'second-graphic');
  assert.equal(model.graphics.find((graphic) => graphic.id === 'lower-third-demo').loaded, true);
  assert.equal(model.graphics.find((graphic) => graphic.id === 'second-graphic').selected, true);
  assert.equal(model.graphics.find((graphic) => graphic.id === 'lower-third-demo').hotkey, '1');
  assert.equal(model.graphics.find((graphic) => graphic.id === 'second-graphic').hotkey, '2');
  assert.equal(model.graphics.find((graphic) => graphic.id === 'lower-third-demo').thumbnail.type, 'text');
  assert.doesNotMatch(markup, /data-operator-graphic-select/);
  assert.doesNotMatch(markup, /data-operator-select-row="lower-third-demo"/);
  assert.doesNotMatch(markup, /data-operator-select-row="second-graphic"/);
  assert.doesNotMatch(markup, /data-load-row-preview="second-graphic"/);
  assert.doesNotMatch(markup, /operator-add-graphic-row/);
  assert.doesNotMatch(markup, /resize-handle|designer-layer|data-layer-handle/);
  assert.doesNotMatch(markup, /data-add-rundown-graphic=/);
  assert.match(markup, /data-operator-collapsible-section="sequence"/);
  assert.doesNotMatch(markup, /data-read-next-preview/);
  assert.doesNotMatch(markup, /Read Next/);
});

test('shared generic thumbnail helper classifies graphics safely', () => {
  const emptySummary = getGraphicVisualSummary({ id: 'empty', name: 'Empty', layers: [] });
  const textSummary = getGraphicVisualSummary({
    id: 'text-heavy',
    name: 'Text Heavy',
    layers: [
      { id: 'shape-bg', type: 'rectangle', fill: '#111827' },
      { id: 'headline', type: 'text', color: '#ffffff' },
      { id: 'subtitle', type: 'text', color: '#bae6fd' }
    ]
  });
  const shapeSummary = getGraphicVisualSummary({
    id: 'shape-heavy',
    name: 'Shape Heavy',
    layers: [
      { id: 'box', type: 'rectangle', width: 320, height: 120, fill: '#0f766e' },
      { id: 'strip', type: 'rectangle', width: 320, height: 12, borderRadius: 999, fill: '#5eead4' }
    ]
  });
  const starSummary = getGraphicVisualSummary({
    id: 'star-heavy',
    name: 'Star Heavy',
    layers: [
      { id: 'star', type: 'star', width: 180, height: 180, fill: '#eab308', points: 5 }
    ]
  });
  const imageSummary = getGraphicVisualSummary({
    id: 'image-containing',
    name: 'Image',
    layers: [{ id: 'logo', type: 'image' }]
  });
  const mixedSummary = getGraphicVisualSummary({
    id: 'mixed',
    name: 'Mixed',
    layers: [
      { id: 'logo', type: 'image' },
      { id: 'box', type: 'rectangle', width: 220, height: 120, fill: '#1d4ed8' }
    ]
  });
  const missingSummary = getGraphicVisualSummary(null);

  assert.equal(emptySummary.kind, 'empty');
  assert.equal(getGenericThumbnailKind(emptySummary), 'empty');
  assert.equal(textSummary.kind, 'text');
  assert.equal(getGenericThumbnailKind(textSummary), 'text');
  assert.equal(shapeSummary.kind, 'shape');
  assert.equal(getGenericThumbnailKind(shapeSummary), 'shape');
  assert.equal(starSummary.kind, 'shape');
  assert.equal(starSummary.visualType, 'star');
  assert.equal(getGenericThumbnailKind(starSummary), 'star');
  assert.equal(imageSummary.kind, 'image');
  assert.equal(getGenericThumbnailKind(imageSummary), 'image');
  assert.equal(mixedSummary.kind, 'mixed');
  assert.equal(getGenericThumbnailKind(mixedSummary), 'mixed');
  assert.equal(missingSummary.kind, 'missing');
  assert.equal(getGenericThumbnailKind(missingSummary), 'missing');
  assert.equal(getLayerVisualKind({ type: 'text' }), 'text');
  assert.equal(getLayerVisualKind({ type: 'image' }), 'image');
  assert.equal(getLayerVisualKind({ type: 'rectangle', width: 100, height: 40 }), 'shape');
  assert.equal(getLayerVisualKind({ type: 'star', points: 5 }), 'shape');
});

test('operator graphic thumbnails are derived from saved graphics without mutating live state', () => {
  const session = createDefaultSession('operator-thumbnail-safety');
  addSecondGraphic(session);
  applyGraphicsAction(session, { type: 'takePreview' });
  const before = structuredClone(session);
  const outputBefore = structuredClone(getOutputRenderState(session));

  const lowerThirdThumbnail = getGraphicThumbnailViewModel(getGraphicById(session, 'lower-third-demo'));
  const addMarkup = renderOperatorGraphicBinMarkup(session, 'second-graphic');
  const sequenceMarkup = renderOperatorRundownMarkup(session);

  assert.equal(lowerThirdThumbnail.type, 'text');
  assert.match(addMarkup, /data-operator-graphic-thumbnail/);
  assert.match(sequenceMarkup, /data-operator-graphic-thumbnail/);
  assert.deepEqual(session, before);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('operator shortcut help renders current safe shortcuts', () => {
  const helpMarkup = renderOperatorShortcutHelpMarkup();
  const session = createDefaultSession('demo');
  const binMarkup = renderOperatorGraphicBinMarkup(session);

  assert.match(helpMarkup, /data-operator-shortcut-help/);
  assert.match(helpMarkup, /1-9[\s\S]*Select sequence row/);
  assert.match(helpMarkup, /Arrow Up \/ Down[\s\S]*Move selection/);
  assert.match(helpMarkup, />L<[\s\S]*Load selected row to Preview/);
  assert.match(helpMarkup, />N<[\s\S]*Next to Preview/);
  assert.match(helpMarkup, /Enter[\s\S]*Take to Program/);
  assert.match(helpMarkup, />S<[\s\S]*Swap/);
  assert.match(helpMarkup, /Esc[\s\S]*Clear Preview/);
  assert.match(helpMarkup, /Shift\+Delete \/ Shift\+Backspace[\s\S]*Clear Program/);
  assert.match(helpMarkup, /Shift\+Esc[\s\S]*Clear Both/);
  assert.match(helpMarkup, /data-operator-future-controls-note/);
  assert.match(helpMarkup, /Future: element controls for scores, clocks, timers, and widgets\./);
  assert.doesNotMatch(helpMarkup, /Esc[\s\S]*Take to Program/);
  assert.doesNotMatch(helpMarkup, /Button only[\s\S]*(Swap|Clear Both)/);
  assert.doesNotMatch(helpMarkup, /<kbd>[^<]*C[^<]*<\/kbd>[\s\S]*Clear Both/);
  assert.doesNotMatch(binMarkup, /data-operator-shortcut-help/);
});

test('operator empty snapshot statuses remain clear and safe', () => {
  const session = createDefaultSession('empty-status');
  applyGraphicsAction(session, { type: 'clearPreviewGraphic' });
  applyGraphicsAction(session, { type: 'clearProgramGraphic' });

  assert.deepEqual(getPreviewSnapshotStatus(session), {
    state: 'empty',
    label: 'Empty',
    detail: 'No snapshot loaded'
  });
  assert.deepEqual(getProgramSnapshotStatus(session), {
    state: 'empty',
    label: 'Empty',
    detail: 'No snapshot loaded'
  });
});

test('operator saved graphics do not render an Add Graphic section or controls', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  const model = getOperatorGraphicBinViewModel(session, 'second-graphic');
  const markup = renderOperatorGraphicBinMarkup(session, 'second-graphic');

  assert.deepEqual(model.graphics.map((graphic) => graphic.id), ['lower-third-demo', 'second-graphic']);
  assert.equal(model.graphics.find((graphic) => graphic.id === 'second-graphic').selected, true);
  assert.doesNotMatch(markup, /aria-label="Saved Designer graphics"/);
  assert.doesNotMatch(markup, /data-operator-graphic-row=/);
  assert.doesNotMatch(markup, /data-add-rundown-graphic=/);
  assert.doesNotMatch(markup, /data-toggle-operator-section="addGraphics"/);
  assert.doesNotMatch(markup, /Add Graphic/);
  assert.doesNotMatch(markup, /data-operator-select-row/);
  assert.doesNotMatch(markup, /data-load-row-preview/);
});

test('underlying rundown add command still adds a saved graphic reference', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  const beforeLength = session.operatorRundownItems.length;

  assert.equal(handleOperatorRundownCommand({
    type: 'add',
    graphicId: 'second-graphic'
  }, session, createOperatorActions(session)), true);

  assert.equal(session.operatorRundownItems.length, beforeLength + 1);
  assert.equal(session.operatorRundownItems.at(-1).sourceGraphicId, 'second-graphic');
});

test('operator added Sequence item can load take and drive Output content', () => {
  const session = createDefaultSession('operator-add-load-output');
  addSecondGraphic(session, {
    layers: [{
      id: 'sequence-output-text',
      type: 'text',
      text: 'Sequence Output',
      x: 20,
      y: 30,
      width: 500,
      height: 90,
      fontSize: 48,
      color: '#ffffff'
    }]
  });

  assert.equal(handleOperatorRundownCommand({
    type: 'add',
    graphicId: 'second-graphic'
  }, session, createOperatorActions(session)), true);

  const addedItem = session.operatorRundownItems.at(-1);
  assert.equal(addedItem.sourceGraphicId, 'second-graphic');
  assert.equal(handleOperatorRundownCommand({
    type: 'load',
    rundownItemId: addedItem.id
  }, session, createOperatorActions(session)), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  const outputState = getOutputRenderState(session);
  assert.equal(outputState.graphic.layers[0].text, 'Sequence Output');
  assert.equal(outputState.graphic.layers[0].id, 'sequence-output-text');
});

test('operator fast-action row select changes Operator selection only', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const graphicsBefore = structuredClone(session.graphics);
  let selectedGraphicId = 'lower-third-demo';

  assert.equal(handleOperatorGraphicBinCommand({
    type: 'select',
    graphicId: 'second-graphic'
  }, session, createOperatorActions(session), {
    setSelectedGraphicId: (graphicId) => {
      selectedGraphicId = graphicId;
    }
  }), true);

  assert.equal(selectedGraphicId, 'second-graphic');
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(session.graphics, graphicsBefore);
});

test('operator fast-action row select rejects missing graphics safely', () => {
  const session = createDefaultSession('demo');
  const before = structuredClone(session);
  let selectedGraphicId = 'lower-third-demo';

  assert.equal(handleOperatorGraphicBinCommand({
    type: 'select',
    graphicId: 'missing'
  }, session, createOperatorActions(session), {
    setSelectedGraphicId: (graphicId) => {
      selectedGraphicId = graphicId;
    }
  }), false);

  assert.equal(selectedGraphicId, 'lower-third-demo');
  assert.deepEqual(session, before);
});

test('operator fast-action row Load to Preview loads that row as an isolated snapshot', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Row Load',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, { type: 'takePreview' });
  const programBefore = structuredClone(session.programGraphic);
  let selectedGraphicId = 'lower-third-demo';

  assert.equal(handleOperatorGraphicBinCommand({
    type: 'select',
    graphicId: 'second-graphic'
  }, session, createOperatorActions(session), {
    setSelectedGraphicId: (graphicId) => {
      selectedGraphicId = graphicId;
    }
  }), true);
  assert.equal(handleOperatorGraphicBinCommand({
    type: 'load',
    graphicId: selectedGraphicId
  }, session, createOperatorActions(session)), true);

  const savedLayer = getGraphicById(session, 'second-graphic').layers[0];
  const previewLayer = session.operatorPreviewGraphic.graphic.layers[0];
  assert.equal(session.operatorPreviewGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(previewLayer.text, 'Row Load');
  assert.notEqual(previewLayer, savedLayer);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('operator fast-action row selection remains separate from Designer active graphic', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  applyGraphicsAction(session, { type: 'setActiveDesignGraphic', graphicId: 'lower-third-demo' });
  let selectedGraphicId = 'lower-third-demo';

  assert.equal(handleOperatorGraphicBinCommand({
    type: 'select',
    graphicId: 'second-graphic'
  }, session, createOperatorActions(session), {
    setSelectedGraphicId: (graphicId) => {
      selectedGraphicId = graphicId;
    }
  }), true);

  assert.equal(selectedGraphicId, 'second-graphic');
  assert.equal(session.activeDesignGraphicId, 'lower-third-demo');
});

test('operator load command loads selected saved graphic into Preview snapshot', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Second Preview',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  const programBefore = session.programGraphic;

  assert.equal(handleOperatorGraphicBinCommand({
    type: 'load',
    graphicId: 'second-graphic'
  }, session, createOperatorActions(session)), true);

  assert.equal(session.operatorPreviewGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Second Preview');
  assert.equal(session.programGraphic, programBefore);
});

test('operator load command deep-copies layers into Preview', () => {
  const session = createDefaultSession('demo');

  assert.equal(handleOperatorGraphicBinCommand({
    type: 'load',
    graphicId: 'lower-third-demo'
  }, session, createOperatorActions(session)), true);

  const savedLayer = getGraphicById(session, 'lower-third-demo').layers[0];
  const previewLayer = session.operatorPreviewGraphic.graphic.layers[0];
  assert.notEqual(previewLayer, savedLayer);

  savedLayer.text = 'Saved Later';
  assert.equal(previewLayer.text, 'Dekorum');
});

test('operator Load to Preview does not mutate Program or Output source state', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'takePreview' });
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Preview Only',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(handleOperatorGraphicBinCommand({
    type: 'load',
    graphicId: 'second-graphic'
  }, session, createOperatorActions(session)), true);

  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Preview Only');
  assert.deepEqual(session.programGraphic, programBefore);
});

test('Take still copies Operator Preview into Program after explicit load', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Ready For Program',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });

  handleOperatorGraphicBinCommand({ type: 'load', graphicId: 'second-graphic' }, session, createOperatorActions(session));
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  assert.equal(session.programGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(session.programGraphic.graphic.layers[0].text, 'Ready For Program');
});

test('source rename and delete after load do not mutate Preview or Program snapshots', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Loaded Source',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  handleOperatorGraphicBinCommand({ type: 'load', graphicId: 'second-graphic' }, session, createOperatorActions(session));
  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'renameGraphic',
    graphicId: 'second-graphic',
    name: 'Renamed Source'
  }), true);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);

  assert.equal(applyGraphicsAction(session, {
    type: 'deleteGraphic',
    graphicId: 'second-graphic'
  }), true);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('invalid operator load is safe and does not clear Preview or Program', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'missing'
  }), true);
  assert.equal(handleOperatorGraphicBinCommand({
    type: 'load',
    graphicId: 'missing'
  }, session, createOperatorActions(session)), false);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('Designer active graphic selection does not auto-load Operator Preview', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Designer Only',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, { type: 'setActiveDesignGraphic', graphicId: 'lower-third-demo' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);

  assert.equal(handleGraphicLibraryCommand({
    type: 'select',
    graphicId: 'second-graphic'
  }, session, createLibraryActions(session)), true);
  assert.equal(session.activeDesignGraphicId, 'second-graphic');
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
});

test('Operator ArrowDown and ArrowUp cycle selected rundown rows', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const graphicsBefore = structuredClone(session.graphics);
  let renderCount = 0;

  const downEvent = createKeyboardEvent('ArrowDown');
  assert.equal(handleOperatorKeyboardShortcut(downEvent, session, createOperatorActions(session), {
    rerender: () => {
      renderCount += 1;
    }
  }), true);
  assert.equal(session.selectedOperatorRundownItemId, 'second-rundown');
  assert.equal(downEvent.defaultPrevented, true);

  const upEvent = createKeyboardEvent('ArrowUp');
  assert.equal(handleOperatorKeyboardShortcut(upEvent, session, createOperatorActions(session), {
    rerender: () => {
      renderCount += 1;
    }
  }), true);
  assert.equal(session.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');
  assert.equal(upEvent.defaultPrevented, true);
  assert.equal(renderCount, 2);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(session.graphics, graphicsBefore);
});

test('Operator rundown keyboard selection wraps at list boundaries', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });

  assert.equal(getNextOperatorRundownItemId(session, 'rundown-item-lower-third-demo', 'up'), 'second-rundown');
  assert.equal(getNextOperatorRundownItemId(session, 'second-rundown', 'down'), 'rundown-item-lower-third-demo');
});

test('Operator number keys 1 and 2 select matching rundown rows only', () => {
  const session = createDefaultSession('number-keys');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const graphicsBefore = structuredClone(session.graphics);
  let renderCount = 0;

  const twoEvent = createKeyboardEvent('2', { code: 'Digit2' });
  assert.equal(handleOperatorKeyboardShortcut(twoEvent, session, createOperatorActions(session), {
    rerender: () => {
      renderCount += 1;
    }
  }), true);
  assert.equal(session.selectedOperatorRundownItemId, 'second-rundown');
  assert.equal(twoEvent.defaultPrevented, true);

  const oneEvent = createKeyboardEvent('1', { code: 'Digit1' });
  assert.equal(handleOperatorKeyboardShortcut(oneEvent, session, createOperatorActions(session), {
    rerender: () => {
      renderCount += 1;
    }
  }), true);
  assert.equal(session.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');
  assert.equal(oneEvent.defaultPrevented, true);
  assert.equal(renderCount, 2);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(session.graphics, graphicsBefore);
});

test('Operator number key 9 selects the ninth row when present', () => {
  const session = createDefaultSession('number-nine');
  addNumberedGraphics(session, 9);
  applyGraphicsAction(session, { type: 'createRundownFromSavedGraphics' });

  assert.equal(getOperatorRundownItemIdForNumberKey(session, createKeyboardEvent('9', { code: 'Digit9' })), 'rundown-item-graphic-9');
  assert.equal(handleOperatorKeyboardShortcut(createKeyboardEvent('9', { code: 'Digit9' }), session, createOperatorActions(session)), true);

  assert.equal(session.selectedOperatorRundownItemId, 'rundown-item-graphic-9');
});

test('Operator number keys beyond available rows and 0 safely no-op', () => {
  const session = createDefaultSession('number-noop');
  addSecondGraphic(session);
  const before = structuredClone(session);

  const threeEvent = createKeyboardEvent('3', { code: 'Digit3' });
  assert.equal(handleOperatorKeyboardShortcut(threeEvent, session, createOperatorActions(session)), false);
  assert.equal(threeEvent.defaultPrevented, false);

  const zeroEvent = createKeyboardEvent('0', { code: 'Digit0' });
  assert.equal(handleOperatorKeyboardShortcut(zeroEvent, session, createOperatorActions(session)), false);
  assert.equal(zeroEvent.defaultPrevented, false);
  assert.equal(session.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');
  assert.deepEqual(session, before);
});

test('Operator number key selection updates selected row state', () => {
  const session = createDefaultSession('number-row-state');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });

  handleOperatorKeyboardShortcut(createKeyboardEvent('2', { code: 'Digit2' }), session, createOperatorActions(session));

  const model = getOperatorRundownViewModel(session);
  const markup = renderOperatorRundownMarkup(session);
  assert.equal(model.items.find((item) => item.id === 'second-rundown').selected, true);
  assert.match(markup, /data-select-rundown-item="second-rundown"[\s\S]*aria-pressed="true"/);
});

test('Operator L and Enter still work after number key row selection', () => {
  const session = createDefaultSession('number-load-take');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Number Selected',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });

  handleOperatorKeyboardShortcut(createKeyboardEvent('2', { code: 'Digit2' }), session, createOperatorActions(session));
  assert.equal(handleOperatorKeyboardShortcut(createKeyboardEvent('l'), session, createOperatorActions(session)), true);
  assert.equal(session.operatorPreviewGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'second-rundown');
  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Number Selected');

  assert.equal(handleOperatorKeyboardShortcut(createKeyboardEvent('Enter'), session, createOperatorActions(session)), true);
  assert.equal(session.programGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(session.programGraphic.sourceRundownItemId, 'second-rundown');
  assert.equal(session.programGraphic.graphic.layers[0].text, 'Number Selected');
});

test('Operator number key shortcuts are suppressed while typing or editing', () => {
  const session = createDefaultSession('number-suppressed');
  addSecondGraphic(session);
  const before = structuredClone(session);

  [
    { tagName: 'input' },
    { tagName: 'textarea' },
    { tagName: 'select' },
    { tagName: 'div', isContentEditable: true },
    { tagName: 'span', closest: (selector) => selector === '[contenteditable="true"]' ? {} : null }
  ].forEach((target) => {
    const event = createKeyboardEvent('2', { code: 'Digit2', target });
    assert.equal(handleOperatorKeyboardShortcut(event, session, createOperatorActions(session)), false);
    assert.equal(event.defaultPrevented, false);
  });

  assert.equal(session.selectedOperatorRundownItemId, 'rundown-item-lower-third-demo');
  assert.deepEqual(session, before);
});

test('Operator number key selection keeps Designer active graphic separate and Output Program-only', () => {
  const session = createDefaultSession('number-output');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Preview Only Number',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, { type: 'setActiveDesignGraphic', graphicId: 'lower-third-demo' });
  applyGraphicsAction(session, { type: 'takePreview' });
  const outputBefore = structuredClone(getOutputRenderState(session));
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });

  handleOperatorKeyboardShortcut(createKeyboardEvent('2', { code: 'Digit2' }), session, createOperatorActions(session));

  assert.equal(session.selectedOperatorRundownItemId, 'second-rundown');
  assert.equal(session.activeDesignGraphicId, 'lower-third-demo');
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('Operator L shortcut loads selected rundown item to Preview as a deep copy', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Keyboard Load',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  addTestImage(session, {
    graphicId: 'second-graphic',
    asset: { id: 'asset-keyboard-logo', fileName: 'keyboard-logo.png' },
    layer: { id: 'image-layer-keyboard-logo', assetId: 'asset-keyboard-logo' }
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'second-rundown' });
  const event = createKeyboardEvent('l');

  assert.equal(handleOperatorKeyboardShortcut(event, session, createOperatorActions(session)), true);

  const savedLayer = getGraphicById(session, 'second-graphic').layers[0];
  const previewLayer = session.operatorPreviewGraphic.graphic.layers[0];
  assert.equal(session.operatorPreviewGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'second-rundown');
  assert.equal(previewLayer.text, 'Keyboard Load');
  assert.notEqual(previewLayer, savedLayer);
  assert.equal(session.operatorPreviewGraphic.assets['asset-keyboard-logo'].fileName, 'keyboard-logo.png');
  assert.equal(event.defaultPrevented, true);
});

test('Operator L shortcut safely no-ops for missing rundown source', () => {
  const session = createDefaultSession('missing-keyboard-load');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'missing-source-item' }
  });
  applyGraphicsAction(session, { type: 'deleteGraphic', graphicId: 'second-graphic' });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'missing-source-item' });
  const before = structuredClone(session);
  const event = createKeyboardEvent('l');

  assert.equal(handleOperatorKeyboardShortcut(event, session, createOperatorActions(session)), false);
  assert.equal(event.defaultPrevented, false);
  assert.deepEqual(session, before);
});

test('Operator N shortcut reads next rundown item to Preview as a deep copy', () => {
  const session = createDefaultSession('keyboard-read-next');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Keyboard Read Next',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  addTestImage(session, {
    graphicId: 'second-graphic',
    asset: { id: 'asset-keyboard-read-next', fileName: 'keyboard-read-next.png' },
    layer: { id: 'image-layer-keyboard-read-next', assetId: 'asset-keyboard-read-next' }
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  applyGraphicsAction(session, { type: 'takePreview' });
  const programBefore = structuredClone(session.programGraphic);
  const graphicsBefore = structuredClone(session.graphics);
  const outputBefore = structuredClone(getOutputRenderState(session));
  const event = createKeyboardEvent('n');

  assert.equal(handleOperatorKeyboardShortcut(event, session, createOperatorActions(session)), true);

  const savedLayer = getGraphicById(session, 'second-graphic').layers[0];
  const previewLayer = session.operatorPreviewGraphic.graphic.layers[0];
  assert.equal(session.selectedOperatorRundownItemId, 'second-rundown');
  assert.equal(session.operatorPreviewGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'second-rundown');
  assert.equal(previewLayer.text, 'Keyboard Read Next');
  assert.notEqual(previewLayer, savedLayer);
  assert.equal(session.operatorPreviewGraphic.assets['asset-keyboard-read-next'].fileName, 'keyboard-read-next.png');
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
  assert.equal(event.defaultPrevented, true);
});

test('Operator N shortcut no-ops safely at end without clearing Preview', () => {
  const session = createDefaultSession('keyboard-read-next-end');
  applyGraphicsAction(session, { type: 'takePreview' });
  const before = structuredClone(session);
  const event = createKeyboardEvent('n');

  assert.equal(handleOperatorKeyboardShortcut(event, session, createOperatorActions(session)), true);

  assert.deepEqual(session, before);
  assert.equal(event.defaultPrevented, true);
});

test('Operator N shortcut no-ops safely for missing next source without clearing Preview', () => {
  const session = createDefaultSession('keyboard-read-next-missing');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'missing-source-item' }
  });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  applyGraphicsAction(session, { type: 'deleteGraphic', graphicId: 'second-graphic' });
  applyGraphicsAction(session, { type: 'takePreview' });
  const before = structuredClone(session);
  const event = createKeyboardEvent('n');

  assert.equal(handleOperatorKeyboardShortcut(event, session, createOperatorActions(session)), true);

  assert.deepEqual(session, before);
  assert.equal(event.defaultPrevented, true);
});

test('Operator Enter shortcut takes Preview to Program and preserves Program snapshot isolation', () => {
  const session = createDefaultSession('demo');
  const event = createKeyboardEvent('Enter');

  assert.equal(handleOperatorKeyboardShortcut(event, session, createOperatorActions(session)), true);
  assert.equal(session.programGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(event.defaultPrevented, true);

  applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { text: 'Edited After Keyboard Take' }
  });
  assert.equal(session.programGraphic.graphic.layers[0].text, 'Dekorum');
});

test('Operator S shortcut swaps Preview and Program', () => {
  const session = createDefaultSession('swap-shortcut');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Swap Shortcut Target',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'takePreview' });
  applyGraphicsAction(session, { type: 'loadRundownItemToPreview', rundownItemId: 'second-rundown' });
  const event = createKeyboardEvent('s');

  assert.equal(handleOperatorKeyboardShortcut(event, session, createOperatorActions(session)), true);
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'rundown-item-lower-third-demo');
  assert.equal(session.programGraphic.sourceRundownItemId, 'second-rundown');
  assert.equal(getOutputRenderState(session).graphic.layers[0].text, 'Swap Shortcut Target');
  assert.equal(event.defaultPrevented, true);
});

test('Operator Escape shortcut clears Preview only', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'takePreview' });
  const programBefore = structuredClone(session.programGraphic);
  const event = createKeyboardEvent('Escape');

  assert.equal(handleOperatorKeyboardShortcut(event, session, createOperatorActions(session)), true);
  assert.equal(session.operatorPreviewGraphic, null);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.equal(event.defaultPrevented, true);
});

test('Operator Shift Escape shortcut clears Preview and Program', () => {
  const session = createDefaultSession('clear-both-shortcut');
  applyGraphicsAction(session, { type: 'takePreview' });
  const graphicsBefore = structuredClone(session.graphics);
  const selectedBefore = session.selectedOperatorRundownItemId;
  const event = createKeyboardEvent('Escape', { shiftKey: true });

  assert.equal(handleOperatorKeyboardShortcut(event, session, createOperatorActions(session)), true);
  assert.equal(session.operatorPreviewGraphic, null);
  assert.equal(session.programGraphic, null);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.equal(session.selectedOperatorRundownItemId, selectedBefore);
  assert.deepEqual(getOutputRenderState(session), { graphic: null, assets: null });
  assert.equal(event.defaultPrevented, true);
});

test('Operator Shift Delete and Shift Backspace shortcuts clear Program only', () => {
  const deleteSession = createDefaultSession('delete-shortcut');
  applyGraphicsAction(deleteSession, { type: 'takePreview' });
  const deletePreviewBefore = structuredClone(deleteSession.operatorPreviewGraphic);
  const deleteEvent = createKeyboardEvent('Delete', { shiftKey: true });

  assert.equal(handleOperatorKeyboardShortcut(deleteEvent, deleteSession, createOperatorActions(deleteSession)), true);
  assert.equal(deleteSession.programGraphic, null);
  assert.deepEqual(deleteSession.operatorPreviewGraphic, deletePreviewBefore);
  assert.equal(deleteEvent.defaultPrevented, true);

  const backspaceSession = createDefaultSession('backspace-shortcut');
  applyGraphicsAction(backspaceSession, { type: 'takePreview' });
  const backspacePreviewBefore = structuredClone(backspaceSession.operatorPreviewGraphic);
  const backspaceEvent = createKeyboardEvent('Backspace', { shiftKey: true });

  assert.equal(handleOperatorKeyboardShortcut(backspaceEvent, backspaceSession, createOperatorActions(backspaceSession)), true);
  assert.equal(backspaceSession.programGraphic, null);
  assert.deepEqual(backspaceSession.operatorPreviewGraphic, backspacePreviewBefore);
  assert.equal(backspaceEvent.defaultPrevented, true);
});

test('Operator plain Delete and Backspace do not clear Program', () => {
  const session = createDefaultSession('plain-delete');
  applyGraphicsAction(session, { type: 'takePreview' });
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(handleOperatorKeyboardShortcut(createKeyboardEvent('Delete'), session, createOperatorActions(session)), false);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.equal(handleOperatorKeyboardShortcut(createKeyboardEvent('Backspace'), session, createOperatorActions(session)), false);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('Operator keyboard shortcuts are suppressed from form and editable targets', () => {
  const suppressedTargets = [
    { tagName: 'input' },
    { tagName: 'textarea' },
    { tagName: 'select' },
    { tagName: 'div', isContentEditable: true },
    { tagName: 'span', closest: (selector) => selector === '[contenteditable="true"]' ? {} : null }
  ];

  suppressedTargets.forEach((target) => {
    assert.equal(isKeyboardShortcutSuppressed({ target }), true);
  });
});

test('Operator keyboard shortcuts do not fire while typing or renaming', () => {
  const session = createDefaultSession('typing');
  applyGraphicsAction(session, { type: 'takePreview' });
  const before = structuredClone(session);

  ['input', 'textarea', 'select'].forEach((tagName) => {
    const event = createKeyboardEvent('Escape', { target: { tagName } });
    assert.equal(handleOperatorKeyboardShortcut(event, session, createOperatorActions(session)), false);
    assert.equal(event.defaultPrevented, false);
  });

  const renameEvent = createKeyboardEvent('l', {
    target: {
      tagName: 'input',
      dataset: { graphicLibraryName: '' }
    }
  });
  assert.equal(handleOperatorKeyboardShortcut(renameEvent, session, createOperatorActions(session)), false);

  const readNextTypingEvent = createKeyboardEvent('n', {
    target: {
      tagName: 'textarea'
    }
  });
  assert.equal(handleOperatorKeyboardShortcut(readNextTypingEvent, session, createOperatorActions(session)), false);
  assert.deepEqual(session, before);
});

test('Output remains Program-only after keyboard load and clear actions', () => {
  const session = createDefaultSession('keyboard-output');
  applyGraphicsAction(session, { type: 'takePreview' });
  const outputBefore = structuredClone(getOutputRenderState(session));

  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Keyboard Preview Only',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'second-rundown' });
  handleOperatorKeyboardShortcut(createKeyboardEvent('l'), session, createOperatorActions(session));
  assert.deepEqual(getOutputRenderState(session), outputBefore);

  handleOperatorKeyboardShortcut(createKeyboardEvent('Escape'), session, createOperatorActions(session));
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('snapshot status reports empty Preview and Program states', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'clearPreviewGraphic' });

  assert.deepEqual(getPreviewSnapshotStatus(session), {
    state: 'empty',
    label: 'Empty',
    detail: 'No snapshot loaded'
  });
  assert.deepEqual(getProgramSnapshotStatus(session), {
    state: 'empty',
    label: 'Empty',
    detail: 'No snapshot loaded'
  });
});

test('loading Preview and taking Program update snapshot status labels', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(getPreviewSnapshotStatus(session).label, 'Demo Lower Third');
  assert.equal(getPreviewSnapshotStatus(session).detail, 'lower-third-demo snapshot');

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.equal(getProgramSnapshotStatus(session).label, 'Demo Lower Third');
  assert.equal(getProgramSnapshotStatus(session).detail, 'lower-third-demo snapshot');
});

test('clearPreviewGraphic clears Preview only', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'takePreview' });
  const programBefore = structuredClone(session.programGraphic);
  const graphicsBefore = structuredClone(session.graphics);

  assert.equal(applyGraphicsAction(session, { type: 'clearPreviewGraphic' }), true);

  assert.equal(session.operatorPreviewGraphic, null);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.equal(getPreviewSnapshotStatus(session).state, 'empty');
  assert.equal(getProgramSnapshotStatus(session).state, 'loaded');
});

test('clearProgramGraphic clears Program only', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const graphicsBefore = structuredClone(session.graphics);

  assert.equal(applyGraphicsAction(session, { type: 'clearProgramGraphic' }), true);

  assert.equal(session.programGraphic, null);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.equal(getPreviewSnapshotStatus(session).state, 'loaded');
  assert.equal(getProgramSnapshotStatus(session).state, 'empty');
});

test('swapPreviewProgram exchanges Preview and Program while preserving isolation', () => {
  const session = createDefaultSession('swap-both-populated');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Swap Target',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'second-rundown' });
  applyGraphicsAction(session, { type: 'takePreview' });
  applyGraphicsAction(session, { type: 'loadRundownItemToPreview', rundownItemId: 'second-rundown' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const graphicsBefore = structuredClone(session.graphics);
  const rundownBefore = structuredClone(session.operatorRundownItems);
  const selectedBefore = session.selectedOperatorRundownItemId;

  assert.equal(applyGraphicsAction(session, { type: 'swapPreviewProgram' }), true);

  assert.equal(session.operatorPreviewGraphic.sourceGraphicId, programBefore.sourceGraphicId);
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, programBefore.sourceRundownItemId);
  assert.equal(session.operatorPreviewGraphic.playback.state, 'preview');
  assert.equal(session.programGraphic.sourceGraphicId, previewBefore.sourceGraphicId);
  assert.equal(session.programGraphic.sourceRundownItemId, previewBefore.sourceRundownItemId);
  assert.equal(session.programGraphic.playback.state, 'static');
  assert.equal(getOutputRenderState(session).graphic.layers[0].text, 'Swap Target');
  assert.equal(session.lastLoadedPreviewRundownItemId, programBefore.sourceRundownItemId);
  assert.equal(session.lastTakenProgramRundownItemId, previewBefore.sourceRundownItemId);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(session.operatorRundownItems, rundownBefore);
  assert.equal(session.selectedOperatorRundownItemId, selectedBefore);

  applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'second-graphic',
    layerId: 'second-text',
    properties: { text: 'Saved Graphic Mutated Later' }
  });
  assert.equal(session.programGraphic.graphic.layers[0].text, 'Swap Target');
});

test('swapPreviewProgram safely handles empty Preview or Program states', () => {
  const previewEmpty = createDefaultSession('swap-preview-empty');
  applyGraphicsAction(previewEmpty, { type: 'takePreview' });
  const programBefore = structuredClone(previewEmpty.programGraphic);
  applyGraphicsAction(previewEmpty, { type: 'clearPreviewGraphic' });
  assert.equal(applyGraphicsAction(previewEmpty, { type: 'swapPreviewProgram' }), true);
  assert.equal(previewEmpty.operatorPreviewGraphic.sourceGraphicId, programBefore.sourceGraphicId);
  assert.equal(previewEmpty.operatorPreviewGraphic.playback.state, 'preview');
  assert.equal(previewEmpty.programGraphic, null);
  assert.deepEqual(getOutputRenderState(previewEmpty), { graphic: null, assets: null });

  const programEmpty = createDefaultSession('swap-program-empty');
  const previewBefore = structuredClone(programEmpty.operatorPreviewGraphic);
  assert.equal(applyGraphicsAction(programEmpty, { type: 'swapPreviewProgram' }), true);
  assert.equal(programEmpty.operatorPreviewGraphic, null);
  assert.equal(programEmpty.programGraphic.sourceGraphicId, previewBefore.sourceGraphicId);
  assert.equal(programEmpty.programGraphic.playback.state, 'static');
  assert.equal(getOutputRenderState(programEmpty).graphic.id, previewBefore.graphic.id);

  const bothEmpty = createDefaultSession('swap-both-empty');
  applyGraphicsAction(bothEmpty, { type: 'clearBoth' });
  assert.equal(applyGraphicsAction(bothEmpty, { type: 'swapPreviewProgram' }), true);
  assert.equal(bothEmpty.operatorPreviewGraphic, null);
  assert.equal(bothEmpty.programGraphic, null);
  assert.deepEqual(getOutputRenderState(bothEmpty), { graphic: null, assets: null });
});

test('clearBoth clears Preview and Program without mutating saved graphics or rundown state', () => {
  const session = createDefaultSession('clear-both');
  addSecondGraphic(session);
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'second-rundown' });
  applyGraphicsAction(session, { type: 'loadRundownItemToPreview', rundownItemId: 'second-rundown' });
  applyGraphicsAction(session, { type: 'takePreview' });
  const graphicsBefore = structuredClone(session.graphics);
  const rundownBefore = structuredClone(session.operatorRundownItems);
  const selectedBefore = session.selectedOperatorRundownItemId;

  assert.equal(applyGraphicsAction(session, { type: 'clearBoth' }), true);

  assert.equal(session.operatorPreviewGraphic, null);
  assert.equal(session.programGraphic, null);
  assert.deepEqual(session.graphics, graphicsBefore);
  assert.deepEqual(session.operatorRundownItems, rundownBefore);
  assert.equal(session.selectedOperatorRundownItemId, selectedBefore);
  assert.equal(getPreviewSnapshotStatus(session).state, 'empty');
  assert.equal(getProgramSnapshotStatus(session).state, 'empty');
  assert.deepEqual(getOutputRenderState(session), {
    graphic: null,
    assets: null
  });
});

test('legacy clearPreview and clearProgram action names preserve snapshot isolation', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'takePreview' });
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(applyGraphicsAction(session, { type: 'clearPreview' }), true);
  assert.deepEqual(session.programGraphic, programBefore);

  assert.equal(applyGraphicsAction(session, { type: 'clearProgram' }), true);
  assert.equal(session.operatorPreviewGraphic, null);
  assert.equal(session.programGraphic, null);
});

test('Output render state remains Program-only when Preview changes or clears', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'takePreview' });
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { text: 'Preview Update Only' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.deepEqual(getOutputRenderState(session), outputBefore);

  assert.equal(applyGraphicsAction(session, { type: 'clearPreviewGraphic' }), true);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('Output render state becomes empty when Program is cleared', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'takePreview' });

  assert.equal(getOutputRenderState(session).graphic.id, 'lower-third-demo');
  assert.equal(applyGraphicsAction(session, { type: 'clearProgramGraphic' }), true);
  assert.deepEqual(getOutputRenderState(session), {
    graphic: null,
    assets: null
  });
});

test('Take Read Next and row Load still work after Clear Both', () => {
  const session = createDefaultSession('clear-both-recovery');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Clear Both Recovery',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'takePreview' });
  assert.equal(applyGraphicsAction(session, { type: 'clearBoth' }), true);
  assert.equal(session.operatorPreviewGraphic, null);
  assert.equal(session.programGraphic, null);

  assert.equal(handleOperatorRundownCommand({
    type: 'load',
    rundownItemId: 'second-rundown'
  }, session, createOperatorActions(session)), true);
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'second-rundown');
  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Clear Both Recovery');
  assert.equal(session.programGraphic, null);

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.equal(session.programGraphic.sourceRundownItemId, 'second-rundown');
  assert.equal(getOutputRenderState(session).graphic.layers[0].text, 'Clear Both Recovery');

  assert.equal(applyGraphicsAction(session, { type: 'clearBoth' }), true);
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  assert.equal(handleOperatorRundownCommand({
    type: 'readNext'
  }, session, createOperatorActions(session)), true);
  assert.equal(session.selectedOperatorRundownItemId, 'second-rundown');
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'second-rundown');
  assert.equal(session.programGraphic, null);
});

test('Take Clear and rundown actions still work after Swap', () => {
  const session = createDefaultSession('swap-recovery');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Swap Recovery',
      x: 10,
      y: 10,
      width: 500,
      height: 80,
      fontSize: 42,
      color: '#ffffff'
    }]
  });
  applyGraphicsAction(session, {
    type: 'addGraphicToRundown',
    graphicId: 'second-graphic',
    item: { id: 'second-rundown' }
  });
  applyGraphicsAction(session, { type: 'takePreview' });
  applyGraphicsAction(session, { type: 'loadRundownItemToPreview', rundownItemId: 'second-rundown' });
  assert.equal(applyGraphicsAction(session, { type: 'swapPreviewProgram' }), true);

  assert.equal(applyGraphicsAction(session, { type: 'clearPreviewGraphic' }), true);
  assert.equal(session.operatorPreviewGraphic, null);
  assert.equal(session.programGraphic.sourceGraphicId, 'second-graphic');
  assert.equal(applyGraphicsAction(session, { type: 'clearProgramGraphic' }), true);
  assert.equal(session.programGraphic, null);

  assert.equal(handleOperatorRundownCommand({
    type: 'load',
    rundownItemId: 'second-rundown'
  }, session, createOperatorActions(session)), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.equal(session.programGraphic.sourceRundownItemId, 'second-rundown');

  assert.equal(applyGraphicsAction(session, { type: 'clearBoth' }), true);
  applyGraphicsAction(session, { type: 'selectRundownItem', rundownItemId: 'rundown-item-lower-third-demo' });
  assert.equal(handleOperatorRundownCommand({
    type: 'readNext'
  }, session, createOperatorActions(session)), true);
  assert.equal(session.selectedOperatorRundownItemId, 'second-rundown');
  assert.equal(session.operatorPreviewGraphic.sourceRundownItemId, 'second-rundown');
  assert.equal(session.programGraphic, null);
});

test('Take still works after clearing Preview and reloading Preview', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'clearPreviewGraphic' });
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.equal(session.programGraphic, null);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { text: 'Reloaded Take' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  assert.equal(session.programGraphic.graphic.layers[0].text, 'Reloaded Take');
});

test('snapshot status helpers tolerate invalid empty state', () => {
  assert.deepEqual(getPreviewSnapshotStatus({ operatorPreviewGraphic: {} }), {
    state: 'empty',
    label: 'Empty',
    detail: 'No snapshot loaded'
  });
  assert.deepEqual(getProgramSnapshotStatus({ programGraphic: null }), {
    state: 'empty',
    label: 'Empty',
    detail: 'No snapshot loaded'
  });
});

test('createGraphic adds one saved graphic and sets it active', () => {
  const session = createDefaultSession('demo');
  const previewBefore = session.operatorPreviewGraphic;
  const programBefore = session.programGraphic;

  assert.equal(applyGraphicsAction(session, {
    type: 'createGraphic',
    graphic: {
      id: 'promo-graphic',
      name: 'Promo Graphic',
      width: 1280,
      height: 720,
      background: '#000000'
    }
  }), true);

  const graphic = getGraphicById(session, 'promo-graphic');
  assert.equal(session.graphics.length, 2);
  assert.equal(session.activeDesignGraphicId, 'promo-graphic');
  assert.equal(graphic.name, 'Promo Graphic');
  assert.equal(graphic.width, 1280);
  assert.equal(graphic.height, 720);
  assert.deepEqual(graphic.layers, []);
  assert.equal(session.operatorPreviewGraphic, previewBefore);
  assert.equal(session.programGraphic, programBefore);
});

test('createGraphic repairs duplicate ids to a unique saved graphic id', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'createGraphic',
    graphic: { id: 'lower-third-demo', name: 'Second Lower Third' }
  }), true);

  assert.equal(session.graphics.length, 2);
  assert.equal(session.graphics[1].id, 'lower-third-demo-2');
  assert.equal(session.activeDesignGraphicId, 'lower-third-demo-2');
});

test('renameGraphic changes only the saved graphic name', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'takePreview' });
  const layersBefore = structuredClone(getGraphicById(session, 'lower-third-demo').layers);
  const previewBefore = session.operatorPreviewGraphic;
  const programBefore = session.programGraphic;

  assert.equal(applyGraphicsAction(session, {
    type: 'renameGraphic',
    graphicId: 'lower-third-demo',
    name: 'Renamed Lower Third'
  }), true);

  assert.equal(getGraphicById(session, 'lower-third-demo').name, 'Renamed Lower Third');
  assert.deepEqual(getGraphicById(session, 'lower-third-demo').layers, layersBefore);
  assert.equal(session.operatorPreviewGraphic, previewBefore);
  assert.equal(session.programGraphic, programBefore);
  assert.equal(session.operatorPreviewGraphic.graphic.name, 'Demo Lower Third');
  assert.equal(session.programGraphic.graphic.name, 'Demo Lower Third');
});

test('renameGraphic rejects invalid ids and blank names safely', () => {
  const session = createDefaultSession('demo');
  const before = structuredClone(session);

  assert.equal(applyGraphicsAction(session, {
    type: 'renameGraphic',
    graphicId: 'missing',
    name: 'Nope'
  }), false);
  assert.equal(applyGraphicsAction(session, {
    type: 'renameGraphic',
    graphicId: 'lower-third-demo',
    name: '   '
  }), false);

  assert.deepEqual(session, before);
});

test('duplicateGraphic creates a new saved graphic id and makes it active', () => {
  const session = createDefaultSession('demo');
  const previewBefore = session.operatorPreviewGraphic;
  const programBefore = session.programGraphic;

  assert.equal(applyGraphicsAction(session, {
    type: 'duplicateGraphic',
    graphicId: 'lower-third-demo'
  }), true);

  const duplicate = session.graphics[1];
  assert.equal(session.graphics.length, 2);
  assert.equal(duplicate.id, 'lower-third-demo-copy');
  assert.equal(duplicate.name, 'Demo Lower Third Copy');
  assert.equal(session.activeDesignGraphicId, duplicate.id);
  assert.deepEqual(duplicate.layers, getGraphicById(session, 'lower-third-demo').layers);
  assert.equal(session.operatorPreviewGraphic, previewBefore);
  assert.equal(session.programGraphic, programBefore);
});

test('duplicateGraphic deep-copies layers and does not mutate source graphic', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'duplicateGraphic',
    graphicId: 'lower-third-demo'
  }), true);

  const source = getGraphicById(session, 'lower-third-demo');
  const duplicate = getGraphicById(session, 'lower-third-demo-copy');
  duplicate.layers[0].text = 'Duplicate Edit';
  duplicate.layers.push({ ...duplicate.layers[0], id: 'duplicate-extra' });

  assert.notEqual(duplicate.layers, source.layers);
  assert.notEqual(duplicate.layers[0], source.layers[0]);
  assert.equal(source.layers[0].text, 'Dekorum');
  assert.equal(source.layers.length, 2);
});

test('duplicateGraphic does not mutate source, Operator Preview, or Program snapshots', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'takePreview' });
  const sourceBefore = structuredClone(getGraphicById(session, 'lower-third-demo'));
  const previewBefore = session.operatorPreviewGraphic;
  const previewContentBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = session.programGraphic;
  const programContentBefore = structuredClone(session.programGraphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'duplicateGraphic',
    graphicId: 'lower-third-demo'
  }), true);

  assert.deepEqual(getGraphicById(session, 'lower-third-demo'), sourceBefore);
  assert.equal(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewContentBefore);
  assert.equal(session.programGraphic, programBefore);
  assert.deepEqual(session.programGraphic, programContentBefore);
});

test('deleteGraphic removes only the saved graphic library entry', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  const previewBefore = session.operatorPreviewGraphic;
  const programBefore = session.programGraphic;

  assert.equal(applyGraphicsAction(session, {
    type: 'deleteGraphic',
    graphicId: 'second-graphic'
  }), true);

  assert.equal(session.graphics.length, 1);
  assert.equal(getGraphicById(session, 'second-graphic'), null);
  assert.equal(getGraphicById(session, 'lower-third-demo').name, 'Demo Lower Third');
  assert.equal(session.operatorPreviewGraphic, previewBefore);
  assert.equal(session.programGraphic, programBefore);
});

test('deleteGraphic does not clear or mutate live snapshots when deleting their source graphic', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  assert.equal(applyGraphicsAction(session, { type: 'setActiveDesignGraphic', graphicId: 'lower-third-demo' }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  const previewBefore = session.operatorPreviewGraphic;
  const previewContentBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = session.programGraphic;
  const programContentBefore = structuredClone(session.programGraphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'deleteGraphic',
    graphicId: 'lower-third-demo'
  }), true);

  assert.equal(getGraphicById(session, 'lower-third-demo'), null);
  assert.equal(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewContentBefore);
  assert.equal(session.programGraphic, programBefore);
  assert.deepEqual(session.programGraphic, programContentBefore);
  assert.equal(session.operatorPreviewGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(session.programGraphic.sourceGraphicId, 'lower-third-demo');
});

test('delete active graphic repairs activeDesignGraphicId to an existing graphic', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);

  assert.equal(session.activeDesignGraphicId, 'second-graphic');
  assert.equal(applyGraphicsAction(session, {
    type: 'deleteGraphic',
    graphicId: 'second-graphic'
  }), true);

  assert.equal(session.activeDesignGraphicId, 'lower-third-demo');
  assert.ok(getGraphicById(session, session.activeDesignGraphicId));
});

test('delete last remaining graphic is rejected and never leaves zero graphics', () => {
  const session = createDefaultSession('demo');
  const before = structuredClone(session);

  assert.equal(applyGraphicsAction(session, {
    type: 'deleteGraphic',
    graphicId: 'lower-third-demo'
  }), false);

  assert.equal(session.graphics.length, 1);
  assert.equal(session.activeDesignGraphicId, 'lower-third-demo');
  assert.deepEqual(session, before);
});

test('setActiveDesignGraphic sets the Designer active graphic for valid ids only', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  const previewBefore = session.operatorPreviewGraphic;
  const programBefore = session.programGraphic;

  assert.equal(applyGraphicsAction(session, {
    type: 'setActiveDesignGraphic',
    graphicId: 'lower-third-demo'
  }), true);

  assert.equal(session.activeDesignGraphicId, 'lower-third-demo');
  assert.equal(session.operatorPreviewGraphic, previewBefore);
  assert.equal(session.programGraphic, programBefore);
});

test('setActiveDesignGraphic ignores invalid ids without loading Preview or mutating Program', () => {
  const session = createDefaultSession('demo');
  addSecondGraphic(session);
  applyGraphicsAction(session, { type: 'takePreview' });
  const beforeActiveId = session.activeDesignGraphicId;
  const previewBefore = session.operatorPreviewGraphic;
  const previewContentBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = session.programGraphic;
  const programContentBefore = structuredClone(session.programGraphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'setActiveDesignGraphic',
    graphicId: 'missing'
  }), false);

  assert.equal(session.activeDesignGraphicId, beforeActiveId);
  assert.equal(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewContentBefore);
  assert.equal(session.programGraphic, programBefore);
  assert.deepEqual(session.programGraphic, programContentBefore);
});

test('updateLayerProperties changes text', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { strokeColor: '#111827', strokeWidth: 3 }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { text: 'GFX Studio LIVE' }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers[0];
  assert.equal(layer.text, 'GFX Studio LIVE');
  assert.equal(layer.strokeColor, '#111827');
  assert.equal(layer.strokeWidth, 3);
});

test('updateLayerProperties changes font size and color', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { fontSize: 72, color: '#ff3366', strokeColor: '#111827', strokeWidth: 4 }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers[0];
  assert.equal(layer.fontSize, 72);
  assert.equal(layer.color, '#ff3366');
  assert.equal(layer.strokeColor, '#111827');
  assert.equal(layer.strokeWidth, 4);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { strokeWidth: 0 }
  }), true);
  assert.equal(layer.strokeWidth, 0);
});

test('updateLayerProperties changes text font family and style controls', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: {
      fontFamily: 'Georgia, serif',
      fontWeight: '800',
      fontStyle: 'italic',
      textAlign: 'center'
    }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers[0];
  assert.equal(layer.fontFamily, 'Georgia, serif');
  assert.equal(layer.fontWeight, '800');
  assert.equal(layer.fontStyle, 'italic');
  assert.equal(layer.textAlign, 'center');
});

test('updateLayerProperties ignores invalid text font controls safely', () => {
  const session = createDefaultSession('demo');
  const before = structuredClone(getGraphicById(session, 'lower-third-demo').layers[0]);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: {
      fontWeight: '950',
      fontStyle: 'oblique',
      textAlign: 'justify'
    }
  }), false);

  assert.deepEqual(getGraphicById(session, 'lower-third-demo').layers[0], before);
});

test('updateLayerProperties changes x and y', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { x: 240, y: 760 }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers[0];
  assert.equal(layer.x, 240);
  assert.equal(layer.y, 760);
});

test('updateLayerProperties updates text rotation without mutating live snapshots', () => {
  const session = createDefaultSession('text-rotation');
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { rotation: 18 }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers[0];
  assert.equal(layer.rotation, 18);
  assert.equal(previewBefore.graphic.layers[0].rotation, 0);
  assert.equal(programBefore.graphic.layers[0].rotation, 0);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
});

test('updateLayerProperties changes text width and height', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { width: 360, height: 140 }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers[0];
  assert.equal(layer.width, 360);
  assert.equal(layer.height, 140);
});

test('updateLayerProperties rejects invalid text width and height safely', () => {
  const session = createDefaultSession('demo');
  const before = structuredClone(getGraphicById(session, 'lower-third-demo').layers[0]);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { width: 0, height: -20 }
  }), false);

  assert.deepEqual(getGraphicById(session, 'lower-third-demo').layers[0], before);
});

test('updateLayerProperties does not mutate unrelated layers or protected fields', () => {
  const session = createDefaultSession('demo');
  const otherLayerBefore = structuredClone(getGraphicById(session, 'lower-third-demo').layers[1]);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: {
      id: 'changed-id',
      type: 'shape',
      text: 'Updated'
    }
  }), true);

  const graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(graphic.layers[0].id, 'text-1');
  assert.equal(graphic.layers[0].type, 'text');
  assert.deepEqual(graphic.layers[1], otherLayerBefore);
});

test('updateLayerProperties rejects invalid graphic or layer ids cleanly', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'missing',
    layerId: 'text-1',
    properties: { text: 'Nope' }
  }), false);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'missing',
    properties: { text: 'Nope' }
  }), false);
});

test('deleteLayer removes selected text layer and preserves other layers', () => {
  const session = createDefaultSession('delete-text-layer');
  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.equal(applyGraphicsAction(session, {
    type: 'deleteLayer',
    graphicId: 'lower-third-demo',
    layerId: 'text-1'
  }), true);

  const graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(graphic.layers.length, 1);
  assert.equal(graphic.layers[0].id, 'text-2');
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('deleteLayer removes selected rectangle layer and allows empty graphics', () => {
  const session = createDefaultSession('delete-rectangle-layer');
  assert.equal(applyGraphicsAction(session, {
    type: 'createGraphic',
    graphic: {
      id: 'single-rect-graphic',
      name: 'Single Rectangle',
      layers: [{
        id: 'rect-only',
        type: 'rectangle',
        x: 100,
        y: 100,
        width: 400,
        height: 120,
        fill: '#0f766e',
        opacity: 0.8
      }]
    }
  }), true);

  assert.equal(applyGraphicsAction(session, {
    type: 'deleteLayer',
    graphicId: 'single-rect-graphic',
    layerId: 'rect-only'
  }), true);

  assert.equal(getGraphicById(session, 'single-rect-graphic').layers.length, 0);
  assert.equal(getGraphicById(session, 'single-rect-graphic').name, 'Single Rectangle');
});

test('deleteLayer removes selected image layer without deleting its asset', () => {
  const session = createDefaultSession('delete-image-layer');
  assert.equal(addTestImage(session), true);

  assert.equal(applyGraphicsAction(session, {
    type: 'deleteLayer',
    graphicId: 'lower-third-demo',
    layerId: 'image-layer-logo'
  }), true);

  const graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(graphic.layers.some((layer) => layer.id === 'image-layer-logo'), false);
  assert.equal(session.assets.some((asset) => asset.id === 'asset-logo'), true);
});

test('deleteLayer rejects invalid graphic or layer ids cleanly', () => {
  const session = createDefaultSession('delete-layer-invalid');
  const before = structuredClone(session);

  assert.equal(applyGraphicsAction(session, {
    type: 'deleteLayer',
    graphicId: 'missing',
    layerId: 'text-1'
  }), false);
  assert.equal(applyGraphicsAction(session, {
    type: 'deleteLayer',
    graphicId: 'lower-third-demo',
    layerId: 'missing'
  }), false);
  assert.deepEqual(session, before);
});

test('Designer layer row delete removes the target layer without touching live surfaces', () => {
  const session = createDefaultSession('row-delete-text');
  applyGraphicsAction(session, { type: 'takePreview' });
  const selectedOperatorBefore = session.selectedOperatorRundownItemId;
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));
  const graphic = getGraphicById(session, 'lower-third-demo');

  assert.equal(handleDesignerLayerRowDelete(
    graphic,
    'text-1',
    createDesignerInspectorActions(session)
  ), true);

  assert.equal(graphic.layers.some((layer) => layer.id === 'text-1'), false);
  assert.equal(graphic.layers.some((layer) => layer.id === 'text-2'), true);
  assert.equal(session.selectedOperatorRundownItemId, selectedOperatorBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('Designer layer row delete removes shape and image layers and can leave an empty graphic', () => {
  const session = createDefaultSession('row-delete-shape-image');
  assert.equal(applyGraphicsAction(session, {
    type: 'createGraphic',
    graphic: {
      id: 'single-layer-graphic',
      name: 'Single Layer',
      layers: [{
        id: 'rect-only',
        type: 'rectangle',
        x: 100,
        y: 100,
        width: 400,
        height: 120,
        fill: '#0f766e',
        opacity: 0.8
      }]
    }
  }), true);
  assert.equal(addTestImage(session, { graphicId: 'single-layer-graphic' }), true);
  const graphic = getGraphicById(session, 'single-layer-graphic');

  assert.equal(handleDesignerLayerRowDelete(
    graphic,
    'rect-only',
    createDesignerInspectorActions(session)
  ), true);
  assert.equal(graphic.layers.some((layer) => layer.id === 'rect-only'), false);
  assert.equal(graphic.layers.some((layer) => layer.id === 'image-layer-logo'), true);

  assert.equal(handleDesignerLayerRowDelete(
    graphic,
    'image-layer-logo',
    createDesignerInspectorActions(session)
  ), true);
  assert.equal(graphic.layers.length, 0);
  assert.equal(getGraphicById(session, 'single-layer-graphic').name, 'Single Layer');
  assert.equal(session.assets.some((asset) => asset.id === 'asset-logo'), true);
});

test('Designer layer row delete no-ops safely for missing layers and unrelated graphics', () => {
  const session = createDefaultSession('row-delete-safe-noop');
  addSecondGraphic(session, {
    layers: [{
      id: 'second-text',
      type: 'text',
      text: 'Second Graphic Text',
      x: 10,
      y: 10,
      width: 400,
      height: 80,
      fontSize: 40,
      color: '#ffffff'
    }]
  });
  const lowerThirdBefore = structuredClone(getGraphicById(session, 'lower-third-demo').layers);
  const secondGraphic = getGraphicById(session, 'second-graphic');

  assert.equal(handleDesignerLayerRowDelete(
    secondGraphic,
    'text-1',
    createDesignerInspectorActions(session)
  ), false);
  assert.deepEqual(getGraphicById(session, 'lower-third-demo').layers, lowerThirdBefore);
  assert.equal(secondGraphic.layers.some((layer) => layer.id === 'second-text'), true);
});

test('Designer Delete keyboard shortcut removes selected layer when focus is safe', () => {
  const session = createDefaultSession('designer-key-delete-layer');
  applyGraphicsAction(session, { type: 'takePreview' });
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));
  let cleared = false;
  let rerendered = false;
  const event = createKeyboardEvent('Delete');

  assert.equal(handleDesignerKeyboardShortcut(event, session, 'text-1', createDesignerKeyboardActions(session), {
    clearSelectedLayer: () => {
      cleared = true;
    },
    rerender: () => {
      rerendered = true;
    }
  }), true);

  const graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(event.defaultPrevented, true);
  assert.equal(cleared, true);
  assert.equal(rerendered, true);
  assert.equal(graphic.layers.some((layer) => layer.id === 'text-1'), false);
  assert.equal(graphic.layers.some((layer) => layer.id === 'text-2'), true);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('Designer Backspace keyboard shortcut removes selected layer when focus is safe', () => {
  const session = createDefaultSession('designer-key-backspace-layer');
  const event = createKeyboardEvent('Backspace');

  assert.equal(handleDesignerKeyboardShortcut(event, session, 'text-2', createDesignerKeyboardActions(session)), true);

  assert.equal(event.defaultPrevented, true);
  assert.equal(getGraphicById(session, 'lower-third-demo').layers.some((layer) => layer.id === 'text-2'), false);
});

test('Designer undo snapshot restores active graphic without mutating live surfaces', () => {
  const session = createDefaultSession('designer-undo-restore');
  applyGraphicsAction(session, { type: 'loadGraphicToPreview', graphicId: 'lower-third-demo' });
  applyGraphicsAction(session, { type: 'takePreview' });
  const snapshot = createDesignerUndoSnapshot(session, 'text-1');
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: {
      text: 'Edited',
      x: 99,
      y: 88,
      rotation: 12,
      color: '#123456',
      fontSize: 84
    }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: createDefaultRectangleLayer({ id: 'undo-rect' })
  }), true);

  assert.equal(applyGraphicsAction(session, {
    type: 'restoreDesignerGraphic',
    graphic: snapshot.graphic,
    activeDesignGraphicId: snapshot.activeDesignGraphicId
  }), true);

  const restored = getGraphicById(session, 'lower-third-demo');
  assert.deepEqual(restored, snapshot.graphic);
  assert.equal(snapshot.selectedLayerId, 'text-1');
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('Designer undo keyboard shortcut calls one-step undo when focus is safe', () => {
  const session = createDefaultSession('designer-key-undo-layer');
  const event = createKeyboardEvent('z', { metaKey: true });
  let undoCount = 0;

  assert.equal(handleDesignerKeyboardShortcut(event, session, 'text-1', createDesignerKeyboardActions(session), {
    undo: () => {
      undoCount += 1;
      return true;
    }
  }), true);

  assert.equal(event.defaultPrevented, true);
  assert.equal(undoCount, 1);
});

test('Designer copy paste keyboard shortcut duplicates selected text layer with offset and selection', () => {
  const session = createDefaultSession('designer-key-copy-paste-text');
  let copiedLayer = null;
  let selectedLayerId = null;
  let rerenderCount = 0;
  const actions = createDesignerKeyboardActions(session);
  const copyEvent = createKeyboardEvent('c', { metaKey: true });
  const pasteEvent = createKeyboardEvent('v', { metaKey: true });
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: {
      strokeColor: '#112233',
      strokeWidth: 3,
      rotation: 12
    }
  }), true);
  const textLayer = getGraphicById(session, 'lower-third-demo').layers.find((layer) => layer.id === 'text-1');

  assert.equal(handleDesignerKeyboardShortcut(copyEvent, session, 'text-1', actions, {
    setCopiedLayer: (layer) => {
      copiedLayer = structuredClone(layer);
    }
  }), true);
  assert.equal(copyEvent.defaultPrevented, true);
  assert.deepEqual(copiedLayer, textLayer);

  assert.equal(handleDesignerKeyboardShortcut(pasteEvent, session, 'text-1', actions, {
    getCopiedLayer: () => copiedLayer,
    createPastedLayerId: () => 'text-copy-layer',
    selectLayer: (layerId) => {
      selectedLayerId = layerId;
    },
    rerender: () => {
      rerenderCount += 1;
    }
  }), true);

  const graphic = getGraphicById(session, 'lower-third-demo');
  const pasted = graphic.layers.find((layer) => layer.id === 'text-copy-layer');
  assert.equal(pasteEvent.defaultPrevented, true);
  assert.equal(selectedLayerId, 'text-copy-layer');
  assert.equal(rerenderCount, 1);
  assert.equal(pasted.type, 'text');
  assert.equal(pasted.text, textLayer.text);
  assert.equal(pasted.fontFamily, textLayer.fontFamily);
  assert.equal(pasted.fontSize, textLayer.fontSize);
  assert.equal(pasted.fontWeight, textLayer.fontWeight);
  assert.equal(pasted.color, textLayer.color);
  assert.equal(pasted.strokeColor, textLayer.strokeColor);
  assert.equal(pasted.strokeWidth, textLayer.strokeWidth);
  assert.equal(pasted.rotation, textLayer.rotation);
  assert.equal(pasted.x, textLayer.x + 24);
  assert.equal(pasted.y, textLayer.y + 24);
});

test('Designer Ctrl copy paste shortcut duplicates selected layer for Windows Linux logic', () => {
  const session = createDefaultSession('designer-key-copy-paste-ctrl');
  let copiedLayer = null;
  let selectedLayerId = null;
  const actions = createDesignerKeyboardActions(session);
  const copyEvent = createKeyboardEvent('c', { ctrlKey: true });
  const pasteEvent = createKeyboardEvent('v', { ctrlKey: true });

  assert.equal(handleDesignerKeyboardShortcut(copyEvent, session, 'text-1', actions, {
    setCopiedLayer: (layer) => {
      copiedLayer = structuredClone(layer);
    }
  }), true);
  assert.equal(copyEvent.defaultPrevented, true);
  assert.equal(copiedLayer.id, 'text-1');

  assert.equal(handleDesignerKeyboardShortcut(pasteEvent, session, 'text-1', actions, {
    getCopiedLayer: () => copiedLayer,
    createPastedLayerId: () => 'ctrl-text-copy',
    selectLayer: (layerId) => {
      selectedLayerId = layerId;
    }
  }), true);

  const sourceLayer = getGraphicById(session, 'lower-third-demo').layers.find((layer) => layer.id === 'text-1');
  const pastedLayer = getGraphicById(session, 'lower-third-demo').layers.find((layer) => layer.id === 'ctrl-text-copy');
  assert.equal(pasteEvent.defaultPrevented, true);
  assert.equal(selectedLayerId, 'ctrl-text-copy');
  assert.equal(pastedLayer.text, sourceLayer.text);
  assert.equal(pastedLayer.x, sourceLayer.x + 24);
  assert.equal(pastedLayer.y, sourceLayer.y + 24);
});

test('Designer copy paste no-ops safely without selection or copied layer', () => {
  const session = createDefaultSession('designer-key-copy-paste-noop');
  const before = structuredClone(session);
  const copyEvent = createKeyboardEvent('c', { ctrlKey: true });
  const pasteEvent = createKeyboardEvent('v', { ctrlKey: true });

  assert.equal(handleDesignerKeyboardShortcut(copyEvent, session, null, createDesignerKeyboardActions(session), {
    setCopiedLayer: () => {
      throw new Error('should not copy');
    }
  }), false);
  assert.equal(copyEvent.defaultPrevented, false);
  assert.deepEqual(session, before);

  assert.equal(handleDesignerKeyboardShortcut(pasteEvent, session, 'text-1', createDesignerKeyboardActions(session), {
    getCopiedLayer: () => null
  }), false);
  assert.equal(pasteEvent.defaultPrevented, false);
  assert.deepEqual(session, before);
});

test('Designer copy paste shortcuts are suppressed while typing or editing text', () => {
  const editableTargets = [
    { tagName: 'input' },
    { tagName: 'textarea' },
    { tagName: 'select' },
    { tagName: 'div', isContentEditable: true },
    { tagName: 'span', closest: (selector) => selector === '[contenteditable="true"]' ? {} : null }
  ];

  for (const target of editableTargets) {
    const session = createDefaultSession('designer-copy-paste-suppressed');
    const before = structuredClone(session);
    const event = createKeyboardEvent('c', { metaKey: true, target });

    assert.equal(handleDesignerKeyboardShortcut(event, session, 'text-1', createDesignerKeyboardActions(session), {
      setCopiedLayer: () => {
        throw new Error('should not copy');
      }
    }), false);
    assert.equal(event.defaultPrevented, false);
    assert.deepEqual(session, before);
  }

  const session = createDefaultSession('designer-copy-paste-text-editing');
  const before = structuredClone(session);
  const pasteEvent = createKeyboardEvent('v', { metaKey: true });
  assert.equal(handleDesignerKeyboardShortcut(pasteEvent, session, 'text-1', createDesignerKeyboardActions(session), {
    isTextEditing: () => true,
    getCopiedLayer: () => getGraphicById(session, 'lower-third-demo').layers[0]
  }), false);
  assert.equal(pasteEvent.defaultPrevented, false);
  assert.deepEqual(session, before);
});

test('Designer layer keyboard deletion is suppressed while typing or editing', () => {
  const editableTargets = [
    { tagName: 'input' },
    { tagName: 'textarea' },
    { tagName: 'select' },
    { tagName: 'div', isContentEditable: true },
    { tagName: 'span', closest: (selector) => selector === '[contenteditable="true"]' ? {} : null }
  ];

  for (const target of editableTargets) {
    const session = createDefaultSession('designer-key-suppressed');
    const before = structuredClone(session);
    const event = createKeyboardEvent('Delete', { target });

    assert.equal(handleDesignerKeyboardShortcut(event, session, 'text-1', createDesignerKeyboardActions(session)), false);
    assert.equal(event.defaultPrevented, false);
    assert.deepEqual(session, before);
  }
});

test('Designer layer keyboard deletion is suppressed while canvas text editing is active', () => {
  const session = createDefaultSession('designer-key-text-editing');
  const before = structuredClone(session);
  const event = createKeyboardEvent('Delete');
  let cleared = false;
  let rerendered = false;

  assert.equal(handleDesignerKeyboardShortcut(event, session, 'text-1', createDesignerKeyboardActions(session), {
    isTextEditing: () => true,
    clearSelectedLayer: () => {
      cleared = true;
    },
    rerender: () => {
      rerendered = true;
    }
  }), false);

  assert.equal(event.defaultPrevented, false);
  assert.equal(cleared, false);
  assert.equal(rerendered, false);
  assert.deepEqual(session, before);
});

test('Designer text edit gesture tolerates rerendered browser double-click pointer events', () => {
  const now = Date.now();
  const lastPointerDown = {
    layerId: 'text-1',
    at: now - 120,
    clientX: 320,
    clientY: 240
  };

  assert.equal(isRepeatedTextLayerEditGesture({
    clientX: 323,
    clientY: 245
  }, lastPointerDown, 'text-1'), true);
  assert.equal(isRepeatedTextLayerEditGesture({
    clientX: 323,
    clientY: 245
  }, lastPointerDown, 'text-2'), false);
  assert.equal(isRepeatedTextLayerEditGesture({
    clientX: 350,
    clientY: 245
  }, lastPointerDown, 'text-1'), false);
  assert.equal(isRepeatedTextLayerEditGesture({
    clientX: 323,
    clientY: 245
  }, {
    ...lastPointerDown,
    at: now - 700
  }, 'text-1'), false);
});

test('Designer layer keyboard deletion no-ops safely without a selected layer', () => {
  const session = createDefaultSession('designer-key-no-selection');
  const before = structuredClone(session);
  const event = createKeyboardEvent('Delete');

  assert.equal(handleDesignerKeyboardShortcut(event, session, null, createDesignerKeyboardActions(session)), false);
  assert.equal(event.defaultPrevented, false);
  assert.deepEqual(session, before);
});

test('addTextLayer adds a text layer with default properties', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'text-new' }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers.at(-1);
  assert.equal(layer.id, 'text-new');
  assert.equal(layer.type, 'text');
  assert.equal(layer.text, 'Headline');
  assert.equal(layer.x, 288);
  assert.equal(layer.y, 808);
  assert.equal(layer.width, 880);
  assert.equal(layer.height, 96);
  assert.equal(layer.fontSize, 64);
  assert.equal(layer.fontFamily, 'Inter, system-ui, sans-serif');
  assert.equal(layer.fontWeight, '800');
  assert.equal(layer.fontStyle, 'normal');
  assert.equal(layer.textAlign, 'left');
  assert.equal(layer.color, '#ffffff');
  assert.equal(layer.strokeColor, '#000000');
  assert.equal(layer.strokeWidth, 0);
  assert.equal(layer.opacity, 1);
  assert.equal(layer.rotation, 0);
});

test('default layer factories include rotation defaults', () => {
  assert.equal(createDefaultTextLayer().rotation, 0);
  assert.equal(createDefaultImageLayer({ assetId: 'asset-logo' }).rotation, 0);
  assert.equal(createDefaultRectangleLayer().rotation, 0);
  assert.equal(createDefaultAccentStripLayer().rotation, 0);
  assert.equal(createDefaultPillLayer().rotation, 0);
  assert.equal(createDefaultBadgeLayer().rotation, 0);
  assert.equal(createDefaultStarLayer().rotation, 0);
  assert.equal('skewX' in createDefaultTextLayer(), false);
  assert.equal('skewX' in createDefaultImageLayer({ assetId: 'asset-logo' }), false);
  assert.equal(createDefaultRectangleLayer().skewX, 0);
  assert.equal(createDefaultRectangleLayer().skewY, 0);
  assert.equal(createDefaultAccentStripLayer().skewX, 0);
  assert.equal(createDefaultAccentStripLayer().skewY, 0);
  assert.equal(createDefaultPillLayer().skewX, 0);
  assert.equal(createDefaultPillLayer().skewY, 0);
  assert.equal(createDefaultBadgeLayer().skewX, 0);
  assert.equal(createDefaultBadgeLayer().skewY, 0);
  assert.equal(createDefaultStarLayer().skewX, 0);
  assert.equal(createDefaultStarLayer().skewY, 0);
  assert.equal(createDefaultRectangleLayer({ skewX: 45, skewY: -45 }).skewX, 30);
  assert.equal(createDefaultRectangleLayer({ skewX: 45, skewY: -45 }).skewY, -30);
  assert.equal(createDefaultStarLayer().points, 5);
  assert.equal(createDefaultStarLayer({ points: 7 }).points, 5);
  assert.equal(createDefaultStarLayer({ points: 4 }).points, 4);
});

test('default layer factories create fully opaque new layers', () => {
  assert.equal(createDefaultTextLayer().opacity, 1);
  assert.equal(createDefaultImageLayer({ assetId: 'asset-logo' }).opacity, 1);
  assert.equal(createDefaultRectangleLayer().opacity, 1);
  assert.equal(createDefaultAccentStripLayer().opacity, 1);
  assert.equal(createDefaultPillLayer().opacity, 1);
  assert.equal(createDefaultBadgeLayer().opacity, 1);
  assert.equal(createDefaultStarLayer().opacity, 1);
});

test('updating brand typography and text color affects new text layer defaults only', () => {
  const session = createDefaultSession('brand-typography');
  const existingTextBefore = structuredClone(getGraphicById(session, 'lower-third-demo').layers[0]);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandTypography',
    properties: {
      fontFamily: 'Georgia, serif',
      fontSize: 84,
      fontWeight: '500',
      fontStyle: 'italic'
    }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'text',
    color: '#3366ff'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'brand-text-new' }
  }), true);

  const graphic = getGraphicById(session, 'lower-third-demo');
  const existingText = graphic.layers.find((layer) => layer.id === existingTextBefore.id);
  const newText = graphic.layers.find((layer) => layer.id === 'brand-text-new');
  assert.deepEqual(existingText, existingTextBefore);
  assert.equal(newText.fontFamily, 'Georgia, serif');
  assert.equal(newText.fontSize, 84);
  assert.equal(newText.fontWeight, '500');
  assert.equal(newText.fontStyle, 'italic');
  assert.equal(newText.color, '#3366ff');
});

test('invalid Brand font sizes are repaired safely', () => {
  const session = createDefaultSession('brand-font-size-repair');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandTypography',
    properties: {
      fontSize: 0
    }
  }), true);
  assert.equal(session.brandSettings.typography.fontSize, 64);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandTypography',
    properties: {
      fontSize: '72'
    }
  }), true);
  assert.equal(session.brandSettings.typography.fontSize, 72);
});

test('Designer Brand UI commands update future layer defaults without mutating existing layers or live surfaces', () => {
  const session = createDefaultSession('brand-ui-commands');
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  const existingLayersBefore = structuredClone(getGraphicById(session, 'lower-third-demo').layers);
  const operatorSelectionBefore = session.selectedOperatorRundownItemId;
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));
  const actions = createBrandActions(session);

  assert.equal(handleDesignerBrandCommand({
    type: 'updateTypography',
    field: 'fontFamily',
    value: 'Georgia, serif'
  }, actions), true);
  assert.equal(handleDesignerBrandCommand({
    type: 'updateTypography',
    field: 'fontSize',
    value: '88'
  }, actions), true);
  assert.equal(handleDesignerBrandCommand({
    type: 'updateTypography',
    field: 'fontWeight',
    value: '700'
  }, actions), true);
  assert.equal(handleDesignerBrandCommand({
    type: 'updateTypography',
    field: 'fontStyle',
    value: 'italic'
  }, actions), true);
  assert.equal(handleDesignerBrandCommand({ type: 'updateElementColor', elementType: 'text', color: '#111111' }, actions), true);
  assert.equal(handleDesignerBrandCommand({ type: 'updateElementColor', elementType: 'rectangle', color: '#222222' }, actions), true);
  assert.equal(handleDesignerBrandCommand({ type: 'updateElementColor', elementType: 'accentStrip', color: '#333333' }, actions), true);
  assert.equal(handleDesignerBrandCommand({ type: 'updateElementColor', elementType: 'pill', color: '#444444' }, actions), true);
  assert.equal(handleDesignerBrandCommand({ type: 'updateElementColor', elementType: 'badge', color: '#555555' }, actions), true);
  assert.equal(handleDesignerBrandCommand({ type: 'updateElementColor', elementType: 'star', color: '#facc15' }, actions), true);

  const graphic = getGraphicById(session, 'lower-third-demo');
  assert.deepEqual(graphic.layers, existingLayersBefore);
  assert.equal(session.selectedOperatorRundownItemId, operatorSelectionBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
  assert.equal(session.brandSettings.elementDefaults.star.fill, '#facc15');

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'brand-ui-text' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'brand-ui-rect' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: createDefaultAccentStripLayer({
      id: 'brand-ui-strip',
      fill: session.brandSettings.elementDefaults.accentStrip.fill
    }, graphic.layers.length)
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: createDefaultPillLayer({
      id: 'brand-ui-pill',
      fill: session.brandSettings.elementDefaults.pill.fill
    }, graphic.layers.length)
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: createDefaultBadgeLayer({
      id: 'brand-ui-badge',
      fill: session.brandSettings.elementDefaults.badge.fill
    }, graphic.layers.length)
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addStarLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'brand-ui-star' }
  }), true);

  const layers = getGraphicById(session, 'lower-third-demo').layers;
  const text = layers.find((layer) => layer.id === 'brand-ui-text');
  const rect = layers.find((layer) => layer.id === 'brand-ui-rect');
  const strip = layers.find((layer) => layer.id === 'brand-ui-strip');
  const pill = layers.find((layer) => layer.id === 'brand-ui-pill');
  const badge = layers.find((layer) => layer.id === 'brand-ui-badge');
  const star = layers.find((layer) => layer.id === 'brand-ui-star');
  assert.equal(text.fontFamily, 'Georgia, serif');
  assert.equal(text.fontSize, 88);
  assert.equal(text.fontWeight, '700');
  assert.equal(text.fontStyle, 'italic');
  assert.equal(text.color, '#111111');
  assert.equal(rect.fill, '#222222');
  assert.equal(rect.borderRadius, 0);
  assert.equal(strip.fill, '#333333');
  assert.equal(pill.fill, '#444444');
  assert.equal(pill.borderRadius, 999);
  assert.equal(badge.fill, '#555555');
  assert.equal(badge.borderRadius, 999);
  assert.equal(star.fill, '#facc15');
  assert.equal(star.points, 5);
});

test('Designer Brand UI apply command updates selected compatible layer only', () => {
  const session = createDefaultSession('brand-ui-apply-command');
  const actions = createBrandActions(session);
  assert.equal(handleDesignerBrandCommand({
    type: 'updateElementColor',
    elementType: 'text',
    color: '#111111'
  }, actions), true);
  const brandBeforeApply = structuredClone(session.brandSettings);

  assert.equal(handleDesignerBrandCommand({
    type: 'applyElementColor',
    elementType: 'text',
    graphicId: 'lower-third-demo',
    layerId: 'text-1'
  }, actions), true);

  const graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(graphic.layers.find((layer) => layer.id === 'text-1').color, '#111111');
  assert.deepEqual(session.brandSettings, brandBeforeApply);
});

test('brand element defaults affect new shape layers only', () => {
  const session = createDefaultSession('brand-element-defaults');
  const existingLayersBefore = structuredClone(getGraphicById(session, 'lower-third-demo').layers);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'rectangle',
    color: '#3366ff'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'accentStrip',
    color: '#ef4444'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'pill',
    color: '#22c55e'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'badge',
    color: '#a855f7'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'star',
    color: '#facc15'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'image',
    color: '#ff0000'
  }), false);
  assert.equal(session.brandSettings.elementDefaults.star.fill, '#facc15');

  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'brand-rect-new' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: createDefaultAccentStripLayer({
      id: 'brand-strip-new',
      fill: session.brandSettings.elementDefaults.accentStrip.fill
    }, getGraphicById(session, 'lower-third-demo').layers.length)
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: createDefaultPillLayer({
      id: 'brand-pill-new',
      fill: session.brandSettings.elementDefaults.pill.fill
    }, getGraphicById(session, 'lower-third-demo').layers.length)
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: createDefaultBadgeLayer({
      id: 'brand-badge-new',
      fill: session.brandSettings.elementDefaults.badge.fill
    }, getGraphicById(session, 'lower-third-demo').layers.length)
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addStarLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'brand-star-new' }
  }), true);

  const graphic = getGraphicById(session, 'lower-third-demo');
  assert.deepEqual(graphic.layers.slice(0, existingLayersBefore.length), existingLayersBefore);
  const rect = graphic.layers.find((layer) => layer.id === 'brand-rect-new');
  const strip = graphic.layers.find((layer) => layer.id === 'brand-strip-new');
  const pill = graphic.layers.find((layer) => layer.id === 'brand-pill-new');
  const badge = graphic.layers.find((layer) => layer.id === 'brand-badge-new');
  const star = graphic.layers.find((layer) => layer.id === 'brand-star-new');
  assert.equal(rect.fill, '#3366ff');
  assert.equal(rect.borderRadius, 0);
  assert.equal(strip.fill, '#ef4444');
  assert.equal(pill.fill, '#22c55e');
  assert.equal(pill.borderRadius, 999);
  assert.equal(badge.fill, '#a855f7');
  assert.equal(badge.borderRadius, 999);
  assert.equal(badge.width, badge.height);
  assert.equal(star.fill, '#facc15');
  assert.equal(star.points, 5);
});

test('applying brand colors updates compatible selected text and shape layers safely', () => {
  const session = createDefaultSession('brand-apply-colors');
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'brand-rect' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: createDefaultAccentStripLayer({ id: 'brand-strip' })
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: createDefaultPillLayer({ id: 'brand-pill' })
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: createDefaultBadgeLayer({ id: 'brand-badge' })
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addStarLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'brand-star' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'text',
    color: '#000000'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'rectangle',
    color: '#3366ff'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'accentStrip',
    color: '#ef4444'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'pill',
    color: '#22c55e'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'badge',
    color: '#a855f7'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'star',
    color: '#facc15'
  }), true);
  const brandBeforeApply = structuredClone(session.brandSettings);

  assert.equal(applyGraphicsAction(session, {
    type: 'applyBrandColorToSelectedLayer',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    colorKey: 'text'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'applyBrandColorToSelectedLayer',
    graphicId: 'lower-third-demo',
    layerId: 'brand-rect',
    colorKey: 'rectangle'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'applyBrandColorToSelectedLayer',
    graphicId: 'lower-third-demo',
    layerId: 'brand-strip',
    colorKey: 'accentStrip'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'applyBrandColorToSelectedLayer',
    graphicId: 'lower-third-demo',
    layerId: 'brand-pill',
    colorKey: 'pill'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'applyBrandColorToSelectedLayer',
    graphicId: 'lower-third-demo',
    layerId: 'brand-badge',
    colorKey: 'badge'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'applyBrandColorToSelectedLayer',
    graphicId: 'lower-third-demo',
    layerId: 'brand-star',
    colorKey: 'star'
  }), true);

  const graphic = getGraphicById(session, 'lower-third-demo');
  assert.equal(graphic.layers.find((layer) => layer.id === 'text-1').color, '#000000');
  assert.equal(graphic.layers.find((layer) => layer.id === 'brand-rect').fill, '#3366ff');
  assert.equal(graphic.layers.find((layer) => layer.id === 'brand-strip').fill, '#ef4444');
  assert.equal(graphic.layers.find((layer) => layer.id === 'brand-pill').fill, '#22c55e');
  assert.equal(graphic.layers.find((layer) => layer.id === 'brand-badge').fill, '#a855f7');
  assert.equal(graphic.layers.find((layer) => layer.id === 'brand-star').fill, '#facc15');
  assert.deepEqual(session.brandSettings, brandBeforeApply);
});

test('applying mismatched brand colors no-ops without mutating layers or defaults', () => {
  const session = createDefaultSession('brand-mismatched-apply');
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'brand-rect' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'badge',
    color: '#ef4444'
  }), true);
  const graphicBefore = structuredClone(getGraphicById(session, 'lower-third-demo'));
  const brandBefore = structuredClone(session.brandSettings);

  assert.equal(applyGraphicsAction(session, {
    type: 'applyBrandColorToSelectedLayer',
    graphicId: 'lower-third-demo',
    layerId: 'brand-rect',
    colorKey: 'badge'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'applyBrandColorToSelectedLayer',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    colorKey: 'rectangle'
  }), true);

  assert.deepEqual(getGraphicById(session, 'lower-third-demo'), graphicBefore);
  assert.deepEqual(session.brandSettings, brandBefore);
});

test('applying brand color ignores images and missing selections safely', () => {
  const session = createDefaultSession('brand-image-noop');
  assert.equal(addTestImage(session), true);
  const beforeImageNoop = structuredClone(session);

  assert.equal(applyGraphicsAction(session, {
    type: 'applyBrandColorToSelectedLayer',
    graphicId: 'lower-third-demo',
    layerId: 'image-layer-logo',
    colorKey: 'accentStrip'
  }), true);
  assert.deepEqual(session, beforeImageNoop);

  assert.equal(applyGraphicsAction(session, {
    type: 'applyBrandColorToSelectedLayer',
    graphicId: 'lower-third-demo',
    layerId: null,
    colorKey: 'accentStrip'
  }), false);
  assert.deepEqual(session, beforeImageNoop);
});

test('brand actions do not mutate Operator selection Preview Program or Output', () => {
  const session = createDefaultSession('brand-isolation');
  applyGraphicsAction(session, { type: 'takePreview' });
  const operatorSelectionBefore = session.selectedOperatorRundownItemId;
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandTypography',
    properties: {
      fontFamily: 'Courier New, monospace',
      fontWeight: '400',
      fontStyle: 'normal'
    }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'accentStrip',
    color: '#22c55e'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'applyBrandColorToSelectedLayer',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    colorKey: 'accentStrip'
  }), true);

  assert.equal(session.selectedOperatorRundownItemId, operatorSelectionBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('addTextLayer does not mutate unrelated graphics', () => {
  const session = createDefaultSession('demo');
  const secondGraphic = {
    ...structuredClone(session.graphics[0]),
    id: 'second-graphic',
    name: 'Second Graphic'
  };
  session.graphics.push(secondGraphic);
  const secondBefore = structuredClone(secondGraphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'text-new' }
  }), true);

  assert.equal(getGraphicById(session, 'lower-third-demo').layers.length, 3);
  assert.deepEqual(getGraphicById(session, 'second-graphic'), secondBefore);
});

test('addTextLayer rejects invalid graphic ids cleanly', () => {
  const session = createDefaultSession('demo');
  const before = structuredClone(session);

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'missing',
    layer: { id: 'text-new' }
  }), false);
  assert.deepEqual(session, before);
});

test('addRectangleLayer adds a rectangle layer with default properties', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers.at(-1);
  assert.equal(layer.id, 'rect-new');
  assert.equal(layer.type, 'rectangle');
  assert.equal(layer.x, 240);
  assert.equal(layer.y, 824);
  assert.equal(layer.width, 980);
  assert.equal(layer.height, 132);
  assert.equal(layer.fill, '#0f766e');
  assert.equal(layer.opacity, 1);
  assert.equal(layer.borderRadius, 0);
  assert.equal(layer.strokeColor, '#ffffff');
  assert.equal(layer.strokeWidth, 0);
  assert.equal(layer.rotation, 0);
  assert.equal(layer.skewX, 0);
  assert.equal(layer.skewY, 0);
});

test('Designer accent strip shape creates an editable rectangle variant without touching live surfaces', () => {
  const session = createDefaultSession('designer-accent-strip-shape');
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  const selectedRundownBefore = session.selectedOperatorRundownItemId;
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));
  const strip = createDefaultAccentStripLayer({ id: 'strip-new' }, getGraphicById(session, 'lower-third-demo').layers.length);

  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: strip
  }), true);

  let layer = getGraphicById(session, 'lower-third-demo').layers.at(-1);
  assert.equal(layer.id, 'strip-new');
  assert.equal(layer.type, 'rectangle');
  assert.equal(layer.x, 296);
  assert.equal(layer.y, 744);
  assert.equal(layer.width, 760);
  assert.equal(layer.height, 32);
  assert.equal(layer.fill, '#14b8a6');
  assert.equal(layer.opacity, 1);
  assert.equal(layer.borderRadius, 999);
  assert.equal(layer.strokeColor, '#ffffff');
  assert.equal(layer.strokeWidth, 0);
  assert.equal(layer.rotation, 0);
  assert.equal(layer.skewX, 0);
  assert.equal(layer.skewY, 0);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'strip-new',
    properties: { x: 340, y: 720, width: 640, height: 24, fill: '#ff3366', opacity: 0.7, strokeColor: '#111827', strokeWidth: 4, skewX: -10 }
  }), true);
  layer = getGraphicById(session, 'lower-third-demo').layers.find((item) => item.id === 'strip-new');
  assert.equal(layer.x, 340);
  assert.equal(layer.y, 720);
  assert.equal(layer.width, 640);
  assert.equal(layer.height, 24);
  assert.equal(layer.fill, '#ff3366');
  assert.equal(layer.opacity, 0.7);
  assert.equal(layer.strokeColor, '#111827');
  assert.equal(layer.strokeWidth, 4);
  assert.equal(layer.skewX, -10);

  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'strip-new',
    direction: 'backward'
  }), true);
  assert.notEqual(getGraphicById(session, 'lower-third-demo').layers.at(-1).id, 'strip-new');

  assert.equal(applyGraphicsAction(session, {
    type: 'deleteLayer',
    graphicId: 'lower-third-demo',
    layerId: 'strip-new'
  }), true);
  assert.equal(getGraphicById(session, 'lower-third-demo').layers.some((item) => item.id === 'strip-new'), false);
  assert.equal(session.selectedOperatorRundownItemId, selectedRundownBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('Designer pill and badge shapes create editable rectangle variants without touching live surfaces', () => {
  const session = createDefaultSession('designer-pill-badge-shapes');
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  const selectedRundownBefore = session.selectedOperatorRundownItemId;
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));
  const graphic = getGraphicById(session, 'lower-third-demo');
  const pill = createDefaultPillLayer({ id: 'pill-new' }, graphic.layers.length);
  const badge = createDefaultBadgeLayer({ id: 'badge-new' }, graphic.layers.length + 1);

  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: pill
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: badge
  }), true);

  let layers = getGraphicById(session, 'lower-third-demo').layers;
  let pillLayer = layers.find((item) => item.id === 'pill-new');
  let badgeLayer = layers.find((item) => item.id === 'badge-new');
  assert.equal(pillLayer.type, 'rectangle');
  assert.equal(pillLayer.x, 300);
  assert.equal(pillLayer.y, 820);
  assert.equal(pillLayer.width, 460);
  assert.equal(pillLayer.height, 78);
  assert.equal(pillLayer.fill, '#2563eb');
  assert.equal(pillLayer.opacity, 1);
  assert.equal(pillLayer.borderRadius, 999);
  assert.equal(pillLayer.strokeColor, '#ffffff');
  assert.equal(pillLayer.strokeWidth, 0);
  assert.equal(pillLayer.rotation, 0);
  assert.equal(pillLayer.skewX, 0);
  assert.equal(pillLayer.skewY, 0);
  assert.equal(badgeLayer.type, 'rectangle');
  assert.equal(badgeLayer.x, 1534);
  assert.equal(badgeLayer.y, 186);
  assert.equal(badgeLayer.width, 156);
  assert.equal(badgeLayer.height, 156);
  assert.equal(badgeLayer.fill, '#f59e0b');
  assert.equal(badgeLayer.opacity, 1);
  assert.equal(badgeLayer.borderRadius, 999);
  assert.equal(badgeLayer.strokeColor, '#ffffff');
  assert.equal(badgeLayer.strokeWidth, 0);
  assert.equal(badgeLayer.rotation, 0);
  assert.equal(badgeLayer.skewX, 0);
  assert.equal(badgeLayer.skewY, 0);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'pill-new',
    properties: { width: 520, height: 92, fill: '#22c55e', opacity: 0.66, strokeColor: '#f8fafc', strokeWidth: 3, skewX: 10 }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'badge-new',
    properties: { x: 1420, y: 180, width: 132, height: 132, fill: '#ef4444', strokeColor: '#111827', strokeWidth: 5, skewX: 20 }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'badge-new',
    direction: 'backward'
  }), true);
  assert.equal(getGraphicById(session, 'lower-third-demo').layers.at(-1).id, 'pill-new');
  assert.equal(applyGraphicsAction(session, {
    type: 'deleteLayer',
    graphicId: 'lower-third-demo',
    layerId: 'pill-new'
  }), true);

  layers = getGraphicById(session, 'lower-third-demo').layers;
  pillLayer = layers.find((item) => item.id === 'pill-new');
  badgeLayer = layers.find((item) => item.id === 'badge-new');
  assert.equal(pillLayer, undefined);
  assert.equal(badgeLayer.x, 1420);
  assert.equal(badgeLayer.y, 180);
  assert.equal(badgeLayer.width, 132);
  assert.equal(badgeLayer.height, 132);
  assert.equal(badgeLayer.fill, '#ef4444');
  assert.equal(badgeLayer.strokeColor, '#111827');
  assert.equal(badgeLayer.strokeWidth, 5);
  assert.equal(badgeLayer.skewX, 20);
  assert.equal(session.selectedOperatorRundownItemId, selectedRundownBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('Designer star shape creates an editable shape without touching live surfaces', () => {
  const session = createDefaultSession('designer-star-shape');
  assert.equal(applyGraphicsAction(session, {
    type: 'updateBrandElementDefault',
    elementType: 'star',
    color: '#fde047'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  const selectedRundownBefore = session.selectedOperatorRundownItemId;
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));
  const graphic = getGraphicById(session, 'lower-third-demo');
  const star = createDefaultStarLayer({
    id: 'star-new',
    ...session.brandSettings.elementDefaults.star
  }, graphic.layers.length);

  assert.equal(applyGraphicsAction(session, {
    type: 'addStarLayer',
    graphicId: 'lower-third-demo',
    layer: star
  }), true);

  let layer = getGraphicById(session, 'lower-third-demo').layers.at(-1);
  assert.equal(layer.id, 'star-new');
  assert.equal(layer.type, 'star');
  assert.equal(layer.x, 1356);
  assert.equal(layer.y, 180);
  assert.equal(layer.width, 180);
  assert.equal(layer.height, 180);
  assert.equal(layer.fill, '#fde047');
  assert.equal(layer.opacity, 1);
  assert.equal(layer.strokeColor, '#ffffff');
  assert.equal(layer.strokeWidth, 0);
  assert.equal(layer.points, 5);
  assert.equal(layer.rotation, 0);
  assert.equal(layer.skewX, 0);
  assert.equal(layer.skewY, 0);

  for (const points of [3, 4, 5, 6]) {
    assert.equal(applyGraphicsAction(session, {
      type: 'updateLayerProperties',
      graphicId: 'lower-third-demo',
      layerId: 'star-new',
      properties: { points }
    }), true);
    assert.equal(getGraphicById(session, 'lower-third-demo').layers.find((item) => item.id === 'star-new').points, points);
  }
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'star-new',
    properties: { points: 7 }
  }), false);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'star-new',
    properties: {
      x: 1400,
      y: 220,
      width: 210,
      height: 190,
      fill: '#facc15',
      opacity: 0.68,
      strokeColor: '#111827',
      strokeWidth: 5,
      rotation: 24,
      skewX: -12
    }
  }), true);
  layer = getGraphicById(session, 'lower-third-demo').layers.find((item) => item.id === 'star-new');
  assert.equal(layer.x, 1400);
  assert.equal(layer.y, 220);
  assert.equal(layer.width, 210);
  assert.equal(layer.height, 190);
  assert.equal(layer.fill, '#facc15');
  assert.equal(layer.opacity, 0.68);
  assert.equal(layer.strokeColor, '#111827');
  assert.equal(layer.strokeWidth, 5);
  assert.equal(layer.rotation, 24);
  assert.equal(layer.skewX, -12);
  assert.equal(layer.points, 6);

  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'star-new',
    direction: 'backward'
  }), true);
  assert.notEqual(getGraphicById(session, 'lower-third-demo').layers.at(-1).id, 'star-new');

  assert.equal(applyGraphicsAction(session, {
    type: 'deleteLayer',
    graphicId: 'lower-third-demo',
    layerId: 'star-new'
  }), true);
  assert.equal(getGraphicById(session, 'lower-third-demo').layers.some((item) => item.id === 'star-new'), false);
  assert.equal(session.selectedOperatorRundownItemId, selectedRundownBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('addRectangleLayer does not mutate unrelated graphics', () => {
  const session = createDefaultSession('demo');
  const secondGraphic = {
    ...structuredClone(session.graphics[0]),
    id: 'second-graphic',
    name: 'Second Graphic'
  };
  session.graphics.push(secondGraphic);
  const secondBefore = structuredClone(secondGraphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  }), true);

  assert.equal(getGraphicById(session, 'lower-third-demo').layers.length, 3);
  assert.deepEqual(getGraphicById(session, 'second-graphic'), secondBefore);
});

test('addRectangleLayer rejects invalid graphic ids cleanly', () => {
  const session = createDefaultSession('demo');
  const before = structuredClone(session);

  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'missing',
    layer: { id: 'rect-new' }
  }), false);
  assert.deepEqual(session, before);
});

test('updateLayerProperties changes rectangle x and y', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'rect-new',
    properties: { x: 320, y: 640 }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers.at(-1);
  assert.equal(layer.x, 320);
  assert.equal(layer.y, 640);
});

test('updateLayerProperties changes rectangle size fill and stroke', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'rect-new',
    properties: { width: 640, height: 80, fill: '#ff3366', borderRadius: 12, strokeColor: '#111827', strokeWidth: 8 }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers.at(-1);
  assert.equal(layer.width, 640);
  assert.equal(layer.height, 80);
  assert.equal(layer.fill, '#ff3366');
  assert.equal(layer.borderRadius, 12);
  assert.equal(layer.strokeColor, '#111827');
  assert.equal(layer.strokeWidth, 8);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'rect-new',
    properties: { strokeWidth: 0 }
  }), true);
  assert.equal(layer.strokeWidth, 0);
});

test('updateLayerProperties updates and clamps shape skew only for supported shapes', () => {
  const session = createDefaultSession('shape-skew');

  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-skew' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: createDefaultPillLayer({ id: 'pill-skew' })
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addStarLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'star-skew' }
  }), true);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'rect-skew',
    properties: { skewX: -12 }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'pill-skew',
    properties: { skewX: 48 }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'star-skew',
    properties: { skewX: -48, skewY: 16 }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { skewX: 10 }
  }), false);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'rect-skew',
    properties: { skewX: 'not-a-number' }
  }), false);

  const layers = getGraphicById(session, 'lower-third-demo').layers;
  assert.equal(layers.find((layer) => layer.id === 'rect-skew').skewX, -12);
  assert.equal(layers.find((layer) => layer.id === 'rect-skew').skewY, 0);
  assert.equal(layers.find((layer) => layer.id === 'pill-skew').skewX, 30);
  assert.equal(layers.find((layer) => layer.id === 'star-skew').skewX, -30);
  assert.equal(layers.find((layer) => layer.id === 'star-skew').skewY, 16);
  assert.equal('skewX' in layers.find((layer) => layer.id === 'text-1'), false);
});

test('updateLayerProperties updates rectangle and shape rotation', () => {
  const session = createDefaultSession('shape-rotation');

  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-rotation' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: createDefaultPillLayer({ id: 'pill-rotation' })
  }), true);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'rect-rotation',
    properties: { rotation: -12 }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'pill-rotation',
    properties: { rotation: 33 }
  }), true);

  const layers = getGraphicById(session, 'lower-third-demo').layers;
  assert.equal(layers.find((layer) => layer.id === 'rect-rotation').rotation, -12);
  assert.equal(layers.find((layer) => layer.id === 'pill-rotation').rotation, 33);
});

test('updateLayerProperties clamps rectangle opacity', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'rect-new',
    properties: { opacity: 2 }
  }), true);
  assert.equal(getGraphicById(session, 'lower-third-demo').layers.at(-1).opacity, 1);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'rect-new',
    properties: { opacity: -1 }
  }), true);
  assert.equal(getGraphicById(session, 'lower-third-demo').layers.at(-1).opacity, 0);
});

test('addImageAssetAndLayer adds an image asset and layer', () => {
  const session = createDefaultSession('demo');

  assert.equal(addTestImage(session), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers.at(-1);
  assert.equal(session.assets.length, 1);
  assert.equal(session.assets[0].id, 'asset-logo');
  assert.equal(session.assets[0].mimeType, 'image/png');
  assert.equal(layer.id, 'image-layer-logo');
  assert.equal(layer.type, 'image');
  assert.equal(layer.assetId, 'asset-logo');
  assert.equal(layer.x, 160);
  assert.equal(layer.y, 160);
  assert.equal(layer.width, 600);
  assert.equal(layer.height, 300);
  assert.equal(layer.opacity, 1);
  assert.equal(layer.objectFit, 'contain');
  assert.equal(layer.preserveAspectRatio, true);
});

test('addImageAssetAndLayer rejects invalid input cleanly', () => {
  const session = createDefaultSession('demo');
  const before = structuredClone(session);

  assert.equal(addTestImage(session, { graphicId: 'missing' }), false);
  assert.deepEqual(session, before);

  assert.equal(addTestImage(session, {
    asset: {
      id: 'bad-asset',
      mimeType: 'text/plain',
      dataUrl: 'data:text/plain;base64,abc'
    }
  }), false);
  assert.deepEqual(session, before);
});

test('addImageLayerFromAsset reuses existing image asset without duplicating it', () => {
  const session = createDefaultSession('image-bin-reuse');

  assert.equal(addTestImage(session), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addImageLayerFromAsset',
    graphicId: 'lower-third-demo',
    assetId: 'asset-logo',
    layer: {
      id: 'image-layer-reused',
      x: 220,
      y: 150,
      width: 320,
      height: 180
    }
  }), true);

  const graphic = getGraphicById(session, 'lower-third-demo');
  const reused = graphic.layers.find((layer) => layer.id === 'image-layer-reused');
  assert.equal(session.assets.length, 1);
  assert.equal(reused.type, 'image');
  assert.equal(reused.assetId, 'asset-logo');
  assert.equal(reused.x, 220);
  assert.equal(reused.y, 150);
  assert.equal(reused.width, 320);
  assert.equal(reused.height, 180);
  assert.equal(reused.rotation, 0);
  assert.equal(reused.objectFit, 'contain');
});

test('Image Bin default reuse layer is visible and centered on the active graphic', () => {
  const session = createDefaultSession('image-bin-visible-reuse');
  const graphic = getGraphicById(session, 'lower-third-demo');
  const asset = createTestImageAsset({ width: 1200, height: 600 });
  const layer = createImageLayerFromAsset(asset, graphic.layers.length, graphic);

  assert.equal(layer.assetId, 'asset-logo');
  assert.equal(layer.width, 806);
  assert.equal(layer.height, 403);
  assert.equal(layer.x, 557);
  assert.equal(layer.y, 339);
  assert.equal(Math.abs((layer.x + layer.width / 2) - graphic.width / 2) <= 1, true);
  assert.equal(Math.abs((layer.y + layer.height / 2) - graphic.height / 2) <= 1, true);
});

test('Image Bin tiny source images are not inserted invisibly small', () => {
  const session = createDefaultSession('image-bin-tiny-visible');
  const graphic = getGraphicById(session, 'lower-third-demo');
  const asset = createTestImageAsset({ width: 12, height: 12 });
  const bounds = getDefaultImageLayerBounds(asset, graphic);

  assert.equal(bounds.width >= 160, true);
  assert.equal(bounds.height >= 129, true);
  assert.equal(bounds.x, Math.round((graphic.width - bounds.width) / 2));
  assert.equal(bounds.y, Math.round((graphic.height - bounds.height) / 2));
});

test('Image Bin reuse action can add a visible centered layer from existing asset', () => {
  const session = createDefaultSession('image-bin-action-visible');
  session.assets = [createTestImageAsset({ width: 1200, height: 600 })];
  const graphic = getGraphicById(session, 'lower-third-demo');
  const layer = createImageLayerFromAsset(session.assets[0], graphic.layers.length, graphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'addImageLayerFromAsset',
    graphicId: 'lower-third-demo',
    assetId: 'asset-logo',
    layer
  }), true);

  const reused = getGraphicById(session, 'lower-third-demo').layers.at(-1);
  assert.equal(session.assets.length, 1);
  assert.equal(reused.assetId, 'asset-logo');
  assert.equal(reused.width, 806);
  assert.equal(reused.height, 403);
  assert.equal(reused.x, 557);
  assert.equal(reused.y, 339);
});

test('addImageLayerFromAsset rejects missing graphics and assets cleanly', () => {
  const session = createDefaultSession('image-bin-reject');
  assert.equal(addTestImage(session), true);
  const before = structuredClone(session);

  assert.equal(applyGraphicsAction(session, {
    type: 'addImageLayerFromAsset',
    graphicId: 'missing-graphic',
    assetId: 'asset-logo',
    layer: { id: 'image-layer-missing-graphic' }
  }), false);
  assert.deepEqual(session, before);

  assert.equal(applyGraphicsAction(session, {
    type: 'addImageLayerFromAsset',
    graphicId: 'lower-third-demo',
    assetId: 'missing-asset',
    layer: { id: 'image-layer-missing-asset' }
  }), false);
  assert.deepEqual(session, before);
});

test('Image Bin reused layers remain editable and deletion keeps the source asset', () => {
  const session = createDefaultSession('image-bin-edit-delete');

  assert.equal(addTestImage(session), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'deleteLayer',
    graphicId: 'lower-third-demo',
    layerId: 'image-layer-logo'
  }), true);
  assert.equal(session.assets.length, 1);
  assert.match(renderDesignerImageBinMarkup(session), /data-image-bin-asset="asset-logo"/);

  assert.equal(applyGraphicsAction(session, {
    type: 'addImageLayerFromAsset',
    graphicId: 'lower-third-demo',
    assetId: 'asset-logo',
    layer: { id: 'image-layer-reused-after-delete' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'image-layer-reused-after-delete',
    properties: {
      objectFit: 'cover',
      opacity: 0.55,
      rotation: 18
    }
  }), true);

  let graphic = getGraphicById(session, 'lower-third-demo');
  let reused = graphic.layers.find((layer) => layer.id === 'image-layer-reused-after-delete');
  assert.equal(reused.assetId, 'asset-logo');
  assert.equal(reused.objectFit, 'cover');
  assert.equal(reused.opacity, 0.55);
  assert.equal(reused.rotation, 18);

  assert.equal(applyGraphicsAction(session, {
    type: 'deleteLayer',
    graphicId: 'lower-third-demo',
    layerId: 'image-layer-reused-after-delete'
  }), true);
  graphic = getGraphicById(session, 'lower-third-demo');
  reused = graphic.layers.find((layer) => layer.id === 'image-layer-reused-after-delete');
  assert.equal(reused, undefined);
  assert.equal(session.assets.length, 1);
  assert.equal(session.assets[0].id, 'asset-logo');
});

test('Image Bin asset reuse does not mutate Preview Program or Output', () => {
  const session = createDefaultSession('image-bin-live-isolation');

  assert.equal(addTestImage(session), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'deleteLayer',
    graphicId: 'lower-third-demo',
    layerId: 'image-layer-logo'
  }), true);

  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.equal(applyGraphicsAction(session, {
    type: 'addImageLayerFromAsset',
    graphicId: 'lower-third-demo',
    assetId: 'asset-logo',
    layer: { id: 'image-layer-reused-live-isolation' }
  }), true);

  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('createPastedDesignerLayerPayload offsets cloned layers without mutating the source', () => {
  const source = createDefaultStarLayer({
    id: 'star-source',
    x: 300,
    y: 220,
    fill: '#ffcc00',
    strokeColor: '#111111',
    strokeWidth: 4,
    points: 6,
    rotation: 18,
    skewX: 12
  });

  const pasted = createPastedDesignerLayerPayload(source, {
    id: 'star-pasted',
    offset: 32
  });

  assert.equal(pasted.id, 'star-pasted');
  assert.equal(pasted.x, 332);
  assert.equal(pasted.y, 252);
  assert.equal(pasted.fill, '#ffcc00');
  assert.equal(pasted.strokeColor, '#111111');
  assert.equal(pasted.strokeWidth, 4);
  assert.equal(pasted.points, 6);
  assert.equal(pasted.rotation, 18);
  assert.equal(pasted.skewX, 12);
  assert.equal(source.id, 'star-source');
  assert.equal(source.x, 300);
  assert.equal(source.y, 220);
});

test('pasteCopiedLayer duplicates rectangle strip pill badge and star layers with editable properties', () => {
  const session = createDefaultSession('paste-shapes');
  const graphic = getGraphicById(session, 'lower-third-demo');
  const shapeLayers = [
    createDefaultRectangleLayer({ id: 'rect-copy-source', x: 100, y: 100, fill: '#123456', opacity: 0.6, strokeColor: '#abcdef', strokeWidth: 3, rotation: 10, skewX: 8 }),
    createDefaultAccentStripLayer({ id: 'strip-copy-source', x: 120, y: 140, fill: '#654321', opacity: 0.7, strokeWidth: 2, rotation: 12, skewX: -8 }),
    createDefaultPillLayer({ id: 'pill-copy-source', x: 140, y: 180, fill: '#334455', opacity: 0.8, strokeWidth: 1, rotation: 14, skewX: 10 }),
    createDefaultBadgeLayer({ id: 'badge-copy-source', x: 160, y: 220, fill: '#aa5500', opacity: 0.9, strokeWidth: 4, rotation: 16, skewX: -10 }),
    createDefaultStarLayer({ id: 'star-copy-source', x: 180, y: 260, fill: '#eab308', opacity: 0.95, strokeWidth: 5, points: 4, rotation: 20, skewX: 12 })
  ];
  graphic.layers.push(...shapeLayers);

  for (const source of shapeLayers) {
    const pastedId = `${source.id}-pasted`;
    assert.equal(applyGraphicsAction(session, {
      type: 'pasteCopiedLayer',
      graphicId: 'lower-third-demo',
      layer: createPastedDesignerLayerPayload(source, { id: pastedId })
    }), true);
    const pasted = graphic.layers.find((layer) => layer.id === pastedId);
    assert.equal(pasted.type, source.type);
    assert.equal(pasted.x, source.x + 24);
    assert.equal(pasted.y, source.y + 24);
    assert.equal(pasted.fill, source.fill);
    assert.equal(pasted.opacity, source.opacity);
    assert.equal(pasted.strokeColor, source.strokeColor);
    assert.equal(pasted.strokeWidth, source.strokeWidth);
    assert.equal(pasted.rotation, source.rotation);
    assert.equal(pasted.skewX, source.skewX);
    if (source.type === 'rectangle') assert.equal(pasted.borderRadius, source.borderRadius);
    if (source.type === 'star') assert.equal(pasted.points, source.points);
  }
});

test('pasteCopiedLayer duplicates image layers by reusing the existing asset id', () => {
  const session = createDefaultSession('paste-image');
  assert.equal(addTestImage(session), true);
  const graphic = getGraphicById(session, 'lower-third-demo');
  const source = graphic.layers.find((layer) => layer.id === 'image-layer-logo');
  source.rotation = 15;
  source.opacity = 0.5;
  source.objectFit = 'cover';

  assert.equal(applyGraphicsAction(session, {
    type: 'pasteCopiedLayer',
    graphicId: 'lower-third-demo',
    layer: createPastedDesignerLayerPayload(source, { id: 'image-layer-pasted' })
  }), true);

  const pasted = graphic.layers.find((layer) => layer.id === 'image-layer-pasted');
  assert.equal(session.assets.length, 1);
  assert.equal(pasted.type, 'image');
  assert.equal(pasted.assetId, 'asset-logo');
  assert.equal(pasted.x, source.x + 24);
  assert.equal(pasted.y, source.y + 24);
  assert.equal(pasted.rotation, 15);
  assert.equal(pasted.opacity, 0.5);
  assert.equal(pasted.objectFit, 'cover');
});

test('pasteCopiedLayer does not mutate unrelated graphics Preview Program or Output', () => {
  const session = createDefaultSession('paste-live-isolation');
  addSecondGraphic(session, {
    layers: [createDefaultTextLayer({ id: 'second-text', text: 'Second', x: 20, y: 20 })]
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  const lowerThird = getGraphicById(session, 'lower-third-demo');
  const secondBefore = structuredClone(getGraphicById(session, 'second-graphic'));
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.equal(applyGraphicsAction(session, {
    type: 'pasteCopiedLayer',
    graphicId: 'lower-third-demo',
    layer: createPastedDesignerLayerPayload(lowerThird.layers[0], { id: 'text-paste-isolated' })
  }), true);

  assert.deepEqual(getGraphicById(session, 'second-graphic'), secondBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('updateLayerProperties changes image size opacity and fit', () => {
  const session = createDefaultSession('demo');

  addTestImage(session);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'image-layer-logo',
    properties: {
      width: 420,
      height: 240,
      opacity: 2,
      objectFit: 'cover'
    }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers.at(-1);
  assert.equal(layer.width, 420);
  assert.equal(layer.height, 240);
  assert.equal(layer.opacity, 1);
  assert.equal(layer.objectFit, 'cover');
  assert.equal(layer.rotation, 0);
});

test('updateLayerProperties updates image rotation', () => {
  const session = createDefaultSession('image-rotation');

  addTestImage(session);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'image-layer-logo',
    properties: { rotation: 27 }
  }), true);

  const layer = getGraphicById(session, 'lower-third-demo').layers.at(-1);
  assert.equal(layer.rotation, 27);
});

test('image layer edits do not mutate existing Operator Preview snapshot', () => {
  const session = createDefaultSession('demo');

  addTestImage(session);

  assert.equal(getGraphicById(session, 'lower-third-demo').layers.length, 3);
  assert.equal(session.operatorPreviewGraphic.graphic.layers.length, 2);
  assert.deepEqual(session.operatorPreviewGraphic.assets, {});
});

test('reorderLayer forward moves selected layer one index higher', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'text-2',
    direction: 'forward'
  }), true);

  assert.deepEqual(getLayerIds(session), ['text-1', 'rect-new', 'text-2']);
});

test('reorderLayer backward moves selected layer one index lower', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'text-2',
    direction: 'backward'
  }), true);

  assert.deepEqual(getLayerIds(session), ['text-2', 'text-1', 'rect-new']);
});

test('reorderLayer front moves selected layer to the render front', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    direction: 'front'
  }), true);

  assert.deepEqual(getLayerIds(session), ['text-2', 'rect-new', 'text-1']);
});

test('reorderLayer back moves selected layer to the render back', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'rect-new',
    direction: 'back'
  }), true);

  assert.deepEqual(getLayerIds(session), ['rect-new', 'text-1', 'text-2']);
});

test('reorderLayer at render boundaries no-ops safely', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  const before = getLayerIds(session);

  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    direction: 'backward'
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'rect-new',
    direction: 'front'
  }), true);

  assert.deepEqual(getLayerIds(session), before);
});

test('reorderLayer rejects invalid inputs cleanly', () => {
  const session = createDefaultSession('demo');
  const before = structuredClone(session);

  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'missing',
    layerId: 'text-1',
    direction: 'front'
  }), false);
  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'missing',
    direction: 'front'
  }), false);
  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    direction: 'sideways'
  }), false);
  assert.deepEqual(session, before);
});

test('reorderLayer does not mutate unrelated graphics', () => {
  const session = createDefaultSession('demo');
  const secondGraphic = {
    ...structuredClone(session.graphics[0]),
    id: 'second-graphic',
    name: 'Second Graphic'
  };
  session.graphics.push(secondGraphic);
  const secondBefore = structuredClone(secondGraphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    direction: 'front'
  }), true);

  assert.deepEqual(getGraphicById(session, 'second-graphic'), secondBefore);
});

test('reorderLayer preserves layer object data', () => {
  const session = createDefaultSession('demo');
  const layerBefore = structuredClone(getGraphicById(session, 'lower-third-demo').layers[0]);

  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    direction: 'front'
  }), true);

  assert.deepEqual(getGraphicById(session, 'lower-third-demo').layers.at(-1), layerBefore);
});

test('reorderLayer saved design does not mutate existing Operator Preview snapshot', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'rect-new',
    direction: 'back'
  }), true);

  assert.deepEqual(getLayerIds(session), ['rect-new', 'text-1', 'text-2']);
  assert.deepEqual(session.operatorPreviewGraphic.graphic.layers.map((layer) => layer.id), ['text-1', 'text-2']);
});

test('Layer Stack rows expose drag reorder affordances', () => {
  const controllerSource = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');
  const styles = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');

  assert.match(controllerSource, /item\.draggable = true/);
  assert.match(controllerSource, /item\.title = row\.title/);
  assert.match(controllerSource, /dataset\.layerStackItem/);
  assert.match(controllerSource, /dataset\.layerVisualType = row\.visualType/);
  assert.match(controllerSource, /class="layer-list-select"/);
  assert.match(controllerSource, /class="drag-reorder-handle layer-list-drag-handle"/);
  assert.match(controllerSource, /data-layer-drag-handle/);
  assert.match(controllerSource, /aria-label="Drag to reorder layer"/);
  assert.match(controllerSource, /getDesignerLayerStackPointerDropTarget/);
  assert.match(controllerSource, /class="layer-list-icon layer-list-icon--/);
  assert.match(controllerSource, /class="layer-list-delete"/);
  assert.match(controllerSource, /aria-label="Delete layer"/);
  assert.match(controllerSource, /data-layer-row-delete=/);
  assert.match(controllerSource, /event\.stopPropagation\(\)/);
  assert.match(controllerSource, /addEventListener\('pointerdown'/);
  assert.match(controllerSource, /addEventListener\('dragstart'/);
  assert.match(controllerSource, /addEventListener\('drop'/);
  assert.match(styles, /\.layer-list-select/);
  assert.match(styles, /\.drag-reorder-handle\s*\{[^}]*width:\s*26px;[^}]*height:\s*32px;/s);
  assert.match(styles, /\.layer-list\.is-pointer-reordering\s*\{[^}]*cursor:\s*grabbing;/s);
  assert.match(styles, /\.layer-list-drag-handle/);
  assert.match(styles, /\.layer-list-icon/);
  assert.match(styles, /\.layer-list-delete/);
  assert.match(styles, /\.layer-list-delete-icon/);
  assert.match(styles, /\.layer-list-icon--text/);
  assert.match(styles, /\.layer-list-icon--image/);
  assert.match(styles, /\.layer-list-icon--rectangle/);
  assert.match(styles, /\.layer-list-icon--accent-strip/);
  assert.match(styles, /\.layer-list-icon--pill/);
  assert.match(styles, /\.layer-list-icon--badge/);
  assert.match(styles, /\.layer-list-icon--star/);
  assert.match(styles, /\.layer-list-item\.is-drop-before,/);
  assert.match(styles, /\.layer-list-item\.is-drop-before::before/);
  assert.match(styles, /\.layer-list-item\.is-drop-after::after/);
});

test('Layer Stack row view model uses visual icons without technical prefixes', () => {
  const session = createDefaultSession('layer-row-icons');
  const graphic = getGraphicById(session, 'lower-third-demo');
  const layers = [
    { id: 'text-row', type: 'text', text: 'Player Name', width: 300, height: 80 },
    { id: 'image-row', type: 'image', assetId: 'asset-logo', width: 320, height: 180 },
    { id: 'rect-row', type: 'rectangle', width: 400, height: 140, borderRadius: 0 },
    createDefaultAccentStripLayer({ id: 'strip-row' }),
    createDefaultPillLayer({ id: 'pill-row' }),
    createDefaultBadgeLayer({ id: 'badge-row' }),
    createDefaultStarLayer({ id: 'star-row' })
  ];
  const assets = [createTestImageAsset({ id: 'asset-logo', fileName: 'logo-wide.png' })];

  layers.forEach((layer) => graphic.layers.push(layer));

  assert.equal(getLayerVisualType(layers[0]), 'text');
  assert.equal(getLayerVisualType(layers[1]), 'image');
  assert.equal(getLayerVisualType(layers[2]), 'rectangle');
  assert.equal(getLayerVisualType(layers[3]), 'accent-strip');
  assert.equal(getLayerVisualType(layers[4]), 'pill');
  assert.equal(getLayerVisualType(layers[5]), 'badge');
  assert.equal(getLayerVisualType(layers[6]), 'star');

  const models = layers.map((layer) => getLayerRowViewModel(layer, assets));
  assert.deepEqual(models.map((model) => model.visualType), ['text', 'image', 'rectangle', 'accent-strip', 'pill', 'badge', 'star']);
  assert.equal(models[0].iconText, 'T');
  assert.equal(models[0].label, 'Player Name');
  assert.equal(models[1].label, 'logo-wide.png');
  assert.equal(models[2].label, 'Rectangle 400x140');
  assert.equal(models[3].label, 'Accent Strip');
  assert.equal(models[4].label, 'Pill');
  assert.equal(models[5].label, 'Badge');
  assert.equal(models[6].label, 'Star 180x180');
  models.forEach((model) => {
    assert.doesNotMatch(model.label, /^(text|image|rectangle):/);
    assert.match(model.title, /layer:/);
    assert.match(model.title, /Drag to reorder layer\./);
  });
});

test('Designer Layer Stack lists front layers first to match visual stacking', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  const graphic = getGraphicById(session, 'lower-third-demo');

  assert.deepEqual(graphic.layers.map((layer) => layer.id), ['text-1', 'text-2', 'rect-new']);
  assert.deepEqual(getDesignerLayerStackLayers(graphic).map((layer) => layer.id), ['rect-new', 'text-2', 'text-1']);
});

test('handleDesignerLayerStackReorder maps stack before to render-front order', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  const graphic = getGraphicById(session, 'lower-third-demo');
  const selectedLayerId = 'text-1';

  assert.equal(handleDesignerLayerStackReorder(
    graphic,
    selectedLayerId,
    'rect-new',
    'before',
    createDesignerInspectorActions(session),
    { stackOrder: 'front-to-back' }
  ), true);

  assert.deepEqual(getLayerIds(session), ['text-2', 'rect-new', 'text-1']);
  assert.deepEqual(getDesignerLayerStackLayers(graphic).map((layer) => layer.id), ['text-1', 'rect-new', 'text-2']);
  assert.equal(selectedLayerId, 'text-1');
});

test('handleDesignerLayerStackReorder maps stack after to render-back order', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  const graphic = getGraphicById(session, 'lower-third-demo');

  assert.equal(handleDesignerLayerStackReorder(
    graphic,
    'rect-new',
    'text-1',
    'after',
    createDesignerInspectorActions(session),
    { stackOrder: 'front-to-back' }
  ), true);

  assert.deepEqual(getLayerIds(session), ['rect-new', 'text-1', 'text-2']);
  assert.deepEqual(getDesignerLayerStackLayers(graphic).map((layer) => layer.id), ['text-2', 'text-1', 'rect-new']);
});

test('handleDesignerLayerStackReorder default placement still follows render order', () => {
  const session = createDefaultSession('demo');
  const graphic = getGraphicById(session, 'lower-third-demo');

  assert.equal(handleDesignerLayerStackReorder(
    graphic,
    'text-1',
    'text-2',
    'after',
    createDesignerInspectorActions(session)
  ), true);

  assert.deepEqual(getLayerIds(session), ['text-2', 'text-1']);
});

test('Designer layer stack reorder supports upward downward top and bottom drops', () => {
  const session = createDefaultSession('designer-layer-reorder-edges');
  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-a' }
  });
  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-b' }
  });
  const graphic = getGraphicById(session, 'lower-third-demo');
  const actions = createDesignerInspectorActions(session);

  assert.deepEqual(getDesignerLayerStackLayers(graphic).map((layer) => layer.id), ['rect-b', 'rect-a', 'text-2', 'text-1']);

  assert.equal(handleDesignerLayerStackReorder(graphic, 'text-1', 'rect-b', 'before', actions, {
    stackOrder: 'front-to-back'
  }), true);
  assert.deepEqual(getDesignerLayerStackLayers(graphic).map((layer) => layer.id), ['text-1', 'rect-b', 'rect-a', 'text-2']);

  assert.equal(handleDesignerLayerStackReorder(graphic, 'text-1', 'text-2', 'after', actions, {
    stackOrder: 'front-to-back'
  }), true);
  assert.deepEqual(getDesignerLayerStackLayers(graphic).map((layer) => layer.id), ['rect-b', 'rect-a', 'text-2', 'text-1']);

  assert.equal(handleDesignerLayerStackReorder(graphic, 'text-2', 'rect-a', 'before', actions, {
    stackOrder: 'front-to-back'
  }), true);
  assert.deepEqual(getDesignerLayerStackLayers(graphic).map((layer) => layer.id), ['rect-b', 'text-2', 'rect-a', 'text-1']);

  assert.equal(handleDesignerLayerStackReorder(graphic, 'text-2', 'rect-a', 'after', actions, {
    stackOrder: 'front-to-back'
  }), true);
  assert.deepEqual(getDesignerLayerStackLayers(graphic).map((layer) => layer.id), ['rect-b', 'rect-a', 'text-2', 'text-1']);
});

test('Designer layer pointer drop target helper resolves top middle and bottom placements', () => {
  const rows = [
    { id: 'front', top: 100, height: 42 },
    { id: 'middle', top: 148, height: 42 },
    { id: 'back', top: 196, height: 42 }
  ];

  assert.deepEqual(getDesignerLayerStackPointerDropTarget(rows, 92, 'back'), {
    targetLayerId: 'front',
    placement: 'before'
  });
  assert.deepEqual(getDesignerLayerStackPointerDropTarget(rows, 171, 'back'), {
    targetLayerId: 'middle',
    placement: 'after'
  });
  assert.deepEqual(getDesignerLayerStackPointerDropTarget(rows, 260, 'front'), {
    targetLayerId: 'back',
    placement: 'after'
  });
});

test('reorderLayerRelative preserves layer object data', () => {
  const session = createDefaultSession('demo');
  const layerBefore = structuredClone(getGraphicById(session, 'lower-third-demo').layers[0]);

  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayerRelative',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    targetLayerId: 'text-2',
    placement: 'after'
  }), true);

  assert.deepEqual(getGraphicById(session, 'lower-third-demo').layers[1], layerBefore);
});

test('reorderLayerRelative does not mutate unrelated graphics', () => {
  const session = createDefaultSession('demo');
  const secondGraphic = {
    ...structuredClone(session.graphics[0]),
    id: 'second-graphic',
    name: 'Second Graphic'
  };
  session.graphics.push(secondGraphic);
  const secondBefore = structuredClone(secondGraphic);

  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayerRelative',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    targetLayerId: 'text-2',
    placement: 'after'
  }), true);

  assert.deepEqual(getGraphicById(session, 'second-graphic'), secondBefore);
});

test('reorderLayerRelative does not mutate Operator selection Preview Program or Output', () => {
  const session = createDefaultSession('demo');
  const operatorSelectionBefore = session.selectedOperatorRundownItemId;
  const previewBefore = structuredClone(session.operatorPreviewGraphic);
  const programBefore = structuredClone(session.operatorProgramGraphic);
  const outputBefore = structuredClone(getOutputRenderState(session));

  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayerRelative',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    targetLayerId: 'text-2',
    placement: 'after'
  }), true);

  assert.equal(session.selectedOperatorRundownItemId, operatorSelectionBefore);
  assert.deepEqual(session.operatorPreviewGraphic, previewBefore);
  assert.deepEqual(session.operatorProgramGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('reorderLayerRelative rejects invalid inputs cleanly', () => {
  const session = createDefaultSession('demo');
  const before = structuredClone(session);

  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayerRelative',
    graphicId: 'missing',
    layerId: 'text-1',
    targetLayerId: 'text-2',
    placement: 'after'
  }), false);
  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayerRelative',
    graphicId: 'lower-third-demo',
    layerId: 'missing',
    targetLayerId: 'text-2',
    placement: 'after'
  }), false);
  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayerRelative',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    targetLayerId: 'missing',
    placement: 'after'
  }), false);
  assert.equal(applyGraphicsAction(session, {
    type: 'reorderLayerRelative',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    targetLayerId: 'text-2',
    placement: 'middle'
  }), false);

  assert.deepEqual(session, before);
});

test('font edits do not mutate existing Operator Preview snapshot', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: {
      fontFamily: 'Impact, Haettenschweiler, Arial Narrow Bold, sans-serif',
      fontWeight: '800',
      fontStyle: 'italic',
      textAlign: 'right'
    }
  }), true);

  const savedLayer = getGraphicById(session, 'lower-third-demo').layers[0];
  const previewLayer = session.operatorPreviewGraphic.graphic.layers[0];
  assert.equal(savedLayer.fontWeight, '800');
  assert.equal(savedLayer.fontStyle, 'italic');
  assert.equal(savedLayer.textAlign, 'right');
  assert.equal(previewLayer.fontFamily, 'Inter, system-ui, sans-serif');
  assert.equal(previewLayer.fontWeight, '700');
  assert.equal(previewLayer.fontStyle, 'normal');
  assert.equal(previewLayer.textAlign, 'left');
});

test('text bounds edits do not mutate existing Operator Preview snapshot', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { width: 420, height: 160 }
  }), true);

  const savedLayer = getGraphicById(session, 'lower-third-demo').layers[0];
  const previewLayer = session.operatorPreviewGraphic.graphic.layers[0];
  assert.equal(savedLayer.width, 420);
  assert.equal(savedLayer.height, 160);
  assert.equal(previewLayer.width, 700);
  assert.equal(previewLayer.height, 90);
});

test('rotation edits do not mutate existing Operator Preview snapshot', () => {
  const session = createDefaultSession('rotation-preview-isolation');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { rotation: 24 }
  }), true);

  const savedLayer = getGraphicById(session, 'lower-third-demo').layers[0];
  const previewLayer = session.operatorPreviewGraphic.graphic.layers[0];
  assert.equal(savedLayer.rotation, 24);
  assert.equal(previewLayer.rotation, 0);
});

test('skew edits do not mutate existing Operator Preview or Program snapshots', () => {
  const session = createDefaultSession('skew-preview-isolation');
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'skew-isolated' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'skew-isolated',
    properties: { skewX: 24 }
  }), true);

  const savedLayer = getGraphicById(session, 'lower-third-demo').layers.find((layer) => layer.id === 'skew-isolated');
  const previewLayer = session.operatorPreviewGraphic.graphic.layers.find((layer) => layer.id === 'skew-isolated');
  const programLayer = session.programGraphic.graphic.layers.find((layer) => layer.id === 'skew-isolated');
  assert.equal(savedLayer.skewX, 24);
  assert.equal(previewLayer.skewX, 0);
  assert.equal(programLayer.skewX, 0);
});

test('loadGraphicToPreview reflects text font edits', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: {
      fontFamily: 'Courier New, monospace',
      fontWeight: '600',
      fontStyle: 'italic',
      textAlign: 'center'
    }
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);

  const previewLayer = session.operatorPreviewGraphic.graphic.layers[0];
  assert.equal(previewLayer.fontFamily, 'Courier New, monospace');
  assert.equal(previewLayer.fontWeight, '600');
  assert.equal(previewLayer.fontStyle, 'italic');
  assert.equal(previewLayer.textAlign, 'center');
});

test('loadGraphicToPreview reflects text bounds edits', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { width: 420, height: 160 }
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);

  const previewLayer = session.operatorPreviewGraphic.graphic.layers[0];
  assert.equal(previewLayer.width, 420);
  assert.equal(previewLayer.height, 160);
});

test('loadGraphicToPreview reflects layer rotation', () => {
  const session = createDefaultSession('preview-rotation');

  applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { rotation: 31 }
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);

  const previewLayer = session.operatorPreviewGraphic.graphic.layers[0];
  assert.equal(previewLayer.rotation, 31);
});

test('loadGraphicToPreview reflects shape skew', () => {
  const session = createDefaultSession('preview-skew');
  assert.equal(applyGraphicsAction(session, {
    type: 'addStarLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'star-preview-skew', skewX: 12 }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'star-preview-skew',
    properties: { skewX: -18 }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);

  const previewLayer = session.operatorPreviewGraphic.graphic.layers.find((layer) => layer.id === 'star-preview-skew');
  assert.equal(previewLayer.skewX, -18);
  assert.equal(previewLayer.skewY, 0);
});

test('loadGraphicToPreview and take reflect star layers as isolated snapshots', () => {
  const session = createDefaultSession('preview-star');
  assert.equal(applyGraphicsAction(session, {
    type: 'addStarLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'star-preview', points: 4, fill: '#facc15', rotation: 18 }
  }), true);

  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  let previewStar = session.operatorPreviewGraphic.graphic.layers.find((layer) => layer.id === 'star-preview');
  assert.equal(previewStar.type, 'star');
  assert.equal(previewStar.points, 4);
  assert.equal(previewStar.fill, '#facc15');
  assert.equal(previewStar.rotation, 18);

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  const programStar = session.programGraphic.graphic.layers.find((layer) => layer.id === 'star-preview');
  assert.equal(programStar.type, 'star');
  assert.equal(programStar.points, 4);
  assert.equal(getOutputRenderState(session).graphic.layers.some((layer) => layer.id === 'star-preview'), true);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'star-preview',
    properties: { fill: '#ef4444', points: 6 }
  }), true);
  previewStar = session.operatorPreviewGraphic.graphic.layers.find((layer) => layer.id === 'star-preview');
  assert.equal(previewStar.fill, '#facc15');
  assert.equal(previewStar.points, 4);
  assert.equal(programStar.fill, '#facc15');
  assert.equal(programStar.points, 4);
});

test('loadGraphicToPreview copies image assets used by the saved graphic', () => {
  const session = createDefaultSession('demo');

  addTestImage(session);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);

  const previewLayer = session.operatorPreviewGraphic.graphic.layers.at(-1);
  assert.equal(previewLayer.type, 'image');
  assert.equal(previewLayer.assetId, 'asset-logo');
  assert.equal(session.operatorPreviewGraphic.assets['asset-logo'].fileName, 'logo.png');
});

test('Operator Preview asset bundle is isolated from later Designer asset changes', () => {
  const session = createDefaultSession('demo');

  addTestImage(session);
  applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  });
  session.assets[0].dataUrl = 'data:image/png;base64,changed';
  session.assets[0].fileName = 'changed.png';

  assert.equal(session.operatorPreviewGraphic.assets['asset-logo'].dataUrl, 'data:image/png;base64,abc123');
  assert.equal(session.operatorPreviewGraphic.assets['asset-logo'].fileName, 'logo.png');
});

test('take reflects loaded text font edits in Program snapshot', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: {
      fontFamily: 'Verdana, Geneva, sans-serif',
      fontWeight: '500',
      fontStyle: 'italic',
      textAlign: 'right'
    }
  });
  applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  });
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  const programLayer = session.programGraphic.graphic.layers[0];
  assert.equal(programLayer.fontFamily, 'Verdana, Geneva, sans-serif');
  assert.equal(programLayer.fontWeight, '500');
  assert.equal(programLayer.fontStyle, 'italic');
  assert.equal(programLayer.textAlign, 'right');
});

test('take reflects loaded text bounds edits in Program snapshot', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { width: 420, height: 160 }
  });
  applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  });
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  const programLayer = session.programGraphic.graphic.layers[0];
  assert.equal(programLayer.width, 420);
  assert.equal(programLayer.height, 160);
});

test('take reflects loaded rotation in Program snapshot and Output state', () => {
  const session = createDefaultSession('program-rotation');

  applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { rotation: 42 }
  });
  applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  });
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  const programLayer = session.programGraphic.graphic.layers[0];
  assert.equal(programLayer.rotation, 42);
  assert.equal(getOutputRenderState(session).graphic.layers[0].rotation, 42);
});

test('take reflects loaded shape skew in Program snapshot and Output state', () => {
  const session = createDefaultSession('program-skew');

  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'program-skew-rect', skewX: 14 }
  }), true);
  applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  });
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  const programLayer = session.programGraphic.graphic.layers.find((layer) => layer.id === 'program-skew-rect');
  const outputLayer = getOutputRenderState(session).graphic.layers.find((layer) => layer.id === 'program-skew-rect');
  assert.equal(programLayer.skewX, 14);
  assert.equal(programLayer.skewY, 0);
  assert.equal(outputLayer.skewX, 14);
});

test('take copies Preview image asset bundle into Program snapshot', () => {
  const session = createDefaultSession('demo');

  addTestImage(session);
  applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  });
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  session.assets[0].dataUrl = 'data:image/png;base64,changed';
  session.operatorPreviewGraphic.assets['asset-logo'].dataUrl = 'data:image/png;base64,preview-changed';

  const programLayer = session.programGraphic.graphic.layers.at(-1);
  assert.equal(programLayer.type, 'image');
  assert.equal(programLayer.assetId, 'asset-logo');
  assert.equal(session.programGraphic.assets['asset-logo'].dataUrl, 'data:image/png;base64,abc123');
});

test('loadGraphicToPreview reflects improved default text and rectangle layers', () => {
  const session = createDefaultSession('creative-defaults-preview');

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'text-new' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);

  const previewText = session.operatorPreviewGraphic.graphic.layers.find((layer) => layer.id === 'text-new');
  const previewRect = session.operatorPreviewGraphic.graphic.layers.find((layer) => layer.id === 'rect-new');
  assert.equal(previewText.text, 'Headline');
  assert.equal(previewText.fontSize, 64);
  assert.equal(previewText.fontWeight, '800');
  assert.equal(previewText.width, 880);
  assert.equal(previewRect.fill, '#0f766e');
  assert.equal(previewRect.opacity, 1);
  assert.equal(previewRect.borderRadius, 0);
});

test('take reflects improved default text and rectangle layers in Program snapshot', () => {
  const session = createDefaultSession('creative-defaults-program');

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'text-new' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  const programText = session.programGraphic.graphic.layers.find((layer) => layer.id === 'text-new');
  const programRect = session.programGraphic.graphic.layers.find((layer) => layer.id === 'rect-new');
  assert.equal(programText.text, 'Headline');
  assert.equal(programText.color, '#ffffff');
  assert.equal(programRect.width, 980);
  assert.equal(programRect.height, 132);
  assert.equal(programRect.fill, '#0f766e');
});

test('loadGraphicToPreview reflects reordered saved design', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'rect-new',
    direction: 'back'
  });
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);

  assert.deepEqual(session.operatorPreviewGraphic.graphic.layers.map((layer) => layer.id), ['rect-new', 'text-1', 'text-2']);
});

test('take reflects reordered Preview in Program snapshot', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  });
  applyGraphicsAction(session, {
    type: 'reorderLayer',
    graphicId: 'lower-third-demo',
    layerId: 'rect-new',
    direction: 'back'
  });
  applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  });
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  assert.deepEqual(session.programGraphic.graphic.layers.map((layer) => layer.id), ['rect-new', 'text-1', 'text-2']);
});

test('Designer edits do not mutate existing Operator Preview snapshot', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { text: 'GFX Studio LIVE' }
  }), true);

  assert.equal(getGraphicById(session, 'lower-third-demo').layers[0].text, 'GFX Studio LIVE');
  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Dekorum');
});

test('addTextLayer does not mutate existing Operator Preview snapshot', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'text-new', text: 'New Layer Test' }
  }), true);

  assert.equal(getGraphicById(session, 'lower-third-demo').layers.length, 3);
  assert.equal(session.operatorPreviewGraphic.graphic.layers.length, 2);
});

test('addRectangleLayer does not mutate existing Operator Preview snapshot', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new' }
  }), true);

  assert.equal(getGraphicById(session, 'lower-third-demo').layers.length, 3);
  assert.equal(session.operatorPreviewGraphic.graphic.layers.length, 2);
});

test('loadGraphicToPreview refreshes Operator Preview from saved graphic', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { text: 'Loaded Edit' }
  }), true);
  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Dekorum');

  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);

  assert.equal(session.operatorPreviewGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Loaded Edit');
  assert.equal(session.operatorPreviewGraphic.playback.state, 'preview');
});

test('loadGraphicToPreview ignores invalid graphic ids without clearing live snapshots', () => {
  const session = createDefaultSession('demo');
  applyGraphicsAction(session, { type: 'takePreview' });
  const before = structuredClone(session);

  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'missing'
  }), true);
  assert.deepEqual(session, before);
});

test('take copies Operator Preview snapshot into Program snapshot', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { text: 'Loaded to Preview' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  assert.equal(session.programGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(session.programGraphic.graphic.layers[0].text, 'Loaded to Preview');
});

test('take includes newly loaded text layers in Program snapshot', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'text-new', text: 'New Layer Test' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  assert.equal(session.programGraphic.graphic.layers.at(-1).id, 'text-new');
  assert.equal(session.programGraphic.graphic.layers.at(-1).text, 'New Layer Test');
});

test('take includes newly loaded rectangle layers in Program snapshot', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new', fill: '#ff3366' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  }), true);
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);

  const layer = session.programGraphic.graphic.layers.at(-1);
  assert.equal(layer.id, 'rect-new');
  assert.equal(layer.type, 'rectangle');
  assert.equal(layer.fill, '#ff3366');
});

test('Designer edits after Take do not mutate Operator Preview or Program', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { text: 'Edited After Take' }
  }), true);

  assert.equal(getGraphicById(session, 'lower-third-demo').layers[0].text, 'Edited After Take');
  assert.equal(session.operatorPreviewGraphic.graphic.layers[0].text, 'Dekorum');
  assert.equal(session.programGraphic.graphic.layers[0].text, 'Dekorum');
});

test('Operator Preview and Program are isolated from text layers added after Take', () => {
  const session = createDefaultSession('demo');

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'addTextLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'text-after-take', text: 'After Take' }
  }), true);

  assert.equal(getGraphicById(session, 'lower-third-demo').layers.length, 3);
  assert.equal(session.operatorPreviewGraphic.graphic.layers.length, 2);
  assert.equal(session.programGraphic.graphic.layers.length, 2);
});

test('Program snapshot is isolated from rectangle edits after Take', () => {
  const session = createDefaultSession('demo');

  applyGraphicsAction(session, {
    type: 'addRectangleLayer',
    graphicId: 'lower-third-demo',
    layer: { id: 'rect-new', fill: '#1d4ed8' }
  });
  applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'lower-third-demo'
  });
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'rect-new',
    properties: { fill: '#ff3366', x: 500 }
  }), true);

  const savedLayer = getGraphicById(session, 'lower-third-demo').layers.find((layer) => layer.id === 'rect-new');
  const programLayer = session.programGraphic.graphic.layers.find((layer) => layer.id === 'rect-new');
  assert.equal(savedLayer.fill, '#ff3366');
  assert.equal(savedLayer.x, 500);
  assert.equal(programLayer.fill, '#1d4ed8');
  assert.equal(programLayer.x, 240);
});

test('Designer starter preset registry exposes the first starter graphics', () => {
  const presets = getDesignerStarterPresets();
  const presetIds = presets.map((preset) => preset.id);

  assert.deepEqual(presetIds, ['lower-third', 'title-card', 'sponsor-bug']);
  assert.equal(presets[0].name, 'Lower Third');
  assert.equal(presets[1].name, 'Title Card');
  assert.equal(presets[2].name, 'Sponsor Bug');
});

test('Designer starter presets create normal editable graphic payloads', () => {
  for (const presetId of ['lower-third', 'title-card', 'sponsor-bug']) {
    const graphic = createDesignerStarterGraphic(presetId, { id: `test-${presetId}` });
    const layerTypes = new Set(graphic.layers.map((layer) => layer.type));
    const textLayers = graphic.layers.filter((layer) => layer.type === 'text');
    const rectangleLayers = graphic.layers.filter((layer) => layer.type === 'rectangle');

    assert.equal(graphic.id, `test-${presetId}`);
    assert.equal(graphic.width, 1920);
    assert.equal(graphic.height, 1080);
    assert.equal(graphic.background, 'transparent');
    assert.equal(layerTypes.has('text'), true);
    assert.equal(layerTypes.has('rectangle'), true);
    assert.equal(layerTypes.has('image'), false);
    assert.equal(textLayers.every((layer) => layer.text && layer.fontSize && layer.color && layer.width && layer.height), true);
    assert.equal(rectangleLayers.every((layer) => layer.fill && layer.opacity >= 0 && layer.width && layer.height), true);
  }
});

test('Designer starter presets generate unique graphic ids when created repeatedly', () => {
  const first = createDesignerStarterGraphic('lower-third');
  const second = createDesignerStarterGraphic('lower-third');

  assert.notEqual(first.id, second.id);
  assert.equal(first.id.startsWith('graphic-preset-lower-third-'), true);
  assert.equal(second.id.startsWith('graphic-preset-lower-third-'), true);
});

test('Designer starter preset graphics can be saved and edited with existing actions', () => {
  const session = createDefaultSession('preset-save');
  const presetGraphic = createDesignerStarterGraphic('title-card', { id: 'preset-title-card' });

  assert.equal(applyGraphicsAction(session, {
    type: 'createGraphic',
    graphic: presetGraphic
  }), true);

  const savedGraphic = getGraphicById(session, 'preset-title-card');
  const textLayer = savedGraphic.layers.find((layer) => layer.type === 'text');
  const rectangleLayer = savedGraphic.layers.find((layer) => layer.type === 'rectangle');

  assert.equal(session.activeDesignGraphicId, 'preset-title-card');
  assert.equal(savedGraphic.name, 'Title Card');
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: savedGraphic.id,
    layerId: textLayer.id,
    properties: { text: 'Edited Title', color: '#fef3c7' }
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: savedGraphic.id,
    layerId: rectangleLayer.id,
    properties: { fill: '#0f172a', opacity: 0.72 }
  }), true);

  assert.equal(textLayer.text, 'Edited Title');
  assert.equal(textLayer.color, '#fef3c7');
  assert.equal(rectangleLayer.fill, '#0f172a');
  assert.equal(rectangleLayer.opacity, 0.72);
});

test('Designer starter preset creation preserves Operator selection and live output', () => {
  const session = createDefaultSession('preset-isolation');
  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  const selectedRundownItemId = session.selectedOperatorRundownItemId;
  const outputBefore = structuredClone(getOutputRenderState(session));
  const presetGraphic = createDesignerStarterGraphic('sponsor-bug', { id: 'preset-sponsor-bug' });

  assert.equal(applyGraphicsAction(session, {
    type: 'createGraphic',
    graphic: presetGraphic
  }), true);

  assert.equal(session.selectedOperatorRundownItemId, selectedRundownItemId);
  assert.equal(session.operatorPreviewGraphic.sourceGraphicId, 'lower-third-demo');
  assert.deepEqual(getOutputRenderState(session), outputBefore);
});

test('Designer starter preset graphics load and take as isolated snapshots', () => {
  const session = createDefaultSession('preset-live');
  const presetGraphic = createDesignerStarterGraphic('lower-third', { id: 'preset-lower-third' });

  assert.equal(applyGraphicsAction(session, {
    type: 'createGraphic',
    graphic: presetGraphic
  }), true);
  assert.equal(applyGraphicsAction(session, {
    type: 'loadGraphicToPreview',
    graphicId: 'preset-lower-third'
  }), true);

  const savedTextLayer = getGraphicById(session, 'preset-lower-third').layers.find((layer) => layer.type === 'text');
  const previewTextLayer = session.operatorPreviewGraphic.graphic.layers.find((layer) => layer.id === savedTextLayer.id);
  assert.equal(previewTextLayer.text, savedTextLayer.text);
  assert.notEqual(previewTextLayer, savedTextLayer);

  assert.equal(applyGraphicsAction(session, { type: 'takePreview' }), true);
  const programTextLayer = session.programGraphic.graphic.layers.find((layer) => layer.id === savedTextLayer.id);

  assert.equal(session.programGraphic.sourceGraphicId, 'preset-lower-third');
  assert.equal(programTextLayer.text, savedTextLayer.text);
  assert.notEqual(programTextLayer, savedTextLayer);

  assert.equal(applyGraphicsAction(session, {
    type: 'updateLayerProperties',
    graphicId: 'preset-lower-third',
    layerId: savedTextLayer.id,
    properties: { text: 'Edited After Take' }
  }), true);

  assert.equal(savedTextLayer.text, 'Edited After Take');
  assert.notEqual(session.operatorPreviewGraphic.graphic.layers.find((layer) => layer.id === savedTextLayer.id).text, 'Edited After Take');
  assert.notEqual(session.programGraphic.graphic.layers.find((layer) => layer.id === savedTextLayer.id).text, 'Edited After Take');
  assert.equal(getOutputRenderState(session).graphic.id, 'preset-lower-third');
});

test('default session recreation clears Program and restores default graphics', () => {
  const dirtySession = createDefaultSession('smoke-reset');

  applyGraphicsAction(dirtySession, { type: 'takePreview' });
  applyGraphicsAction(dirtySession, {
    type: 'updateLayerProperties',
    graphicId: 'lower-third-demo',
    layerId: 'text-1',
    properties: { text: 'Dirty State', x: 900, y: 100 }
  });

  const resetSession = createDefaultSessionModel('smoke-reset');

  assert.equal(resetSession.id, 'smoke-reset');
  assert.equal(resetSession.activeDesignGraphicId, 'lower-third-demo');
  assert.deepEqual(resetSession.operatorRundownItems, []);
  assert.equal(resetSession.selectedOperatorRundownItemId, null);
  assert.equal(resetSession.operatorPreviewGraphic, null);
  assert.equal(resetSession.programGraphic, null);
  assert.deepEqual(getOutputRenderState(resetSession), { graphic: null, assets: null });
  assert.equal(resetSession.graphics.length, 1);
  assert.equal(resetSession.graphics[0].layers[0].text, 'Dekorum');
  assert.equal(resetSession.graphics[0].layers[0].x, 120);
  assert.equal(resetSession.graphics[0].layers[0].y, 820);
});

test('repairSessionState allows explicit clear Operator Preview', () => {
  const raw = createDefaultSession('clear-preview');
  raw.operatorPreviewGraphic = null;

  const repaired = repairSessionState(raw, 'clear-preview');

  assert.equal(repaired.activeDesignGraphicId, 'lower-third-demo');
  assert.equal(repaired.operatorPreviewGraphic, null);
  assert.equal(repaired.graphics.length, 1);
});

test('repairSessionState adds safe Include in Show defaults to legacy graphics', () => {
  const raw = createDefaultSession('legacy-include-in-show');
  delete raw.graphics[0].includeInShow;
  raw.graphics.push({
    id: 'included-graphic',
    name: 'Included Graphic',
    includeInShow: true,
    layers: []
  });

  const repaired = repairSessionState(raw, 'legacy-include-in-show');

  assert.equal(getGraphicById(repaired, 'lower-third-demo').includeInShow, false);
  assert.equal(getGraphicById(repaired, 'included-graphic').includeInShow, true);
});

test('repairSessionState adds safe defaults to legacy text font fields', () => {
  const raw = createDefaultSession('legacy-fonts');
  delete raw.graphics[0].layers[0].fontWeight;
  delete raw.graphics[0].layers[0].fontStyle;
  delete raw.graphics[0].layers[0].textAlign;
  delete raw.graphics[0].layers[0].strokeColor;
  delete raw.graphics[0].layers[0].strokeWidth;
  delete raw.graphics[0].layers[0].rotation;
  raw.operatorPreviewGraphic = null;

  const repaired = repairSessionState(raw, 'legacy-fonts');
  const layer = repaired.graphics[0].layers[0];

  assert.equal(layer.fontWeight, '700');
  assert.equal(layer.fontStyle, 'normal');
  assert.equal(layer.textAlign, 'left');
  assert.equal(layer.strokeColor, '#000000');
  assert.equal(layer.strokeWidth, 0);
  assert.equal(layer.rotation, 0);
});

test('repairSessionState adds Designer brand settings to legacy sessions', () => {
  const raw = createDefaultSession('legacy-brand');
  delete raw.brandSettings;
  raw.operatorPreviewGraphic = null;

  const repaired = repairSessionState(raw, 'legacy-brand');

  assert.deepEqual(repaired.brandSettings, getDefaultBrandSettings());
});

test('repairSessionState preserves valid image assets and image layers', () => {
  const raw = createDefaultSession('image-repair');
  raw.assets = [createTestImageAsset()];
  raw.graphics[0].layers.push({
    id: 'image-layer-logo',
    type: 'image',
    assetId: 'asset-logo',
    x: 10,
    y: 20,
    width: 300,
    height: 200,
    opacity: 0.5,
    objectFit: 'cover',
    preserveAspectRatio: true
  });
  raw.operatorPreviewGraphic = null;

  const repaired = repairSessionState(raw, 'image-repair');
  const layer = repaired.graphics[0].layers.at(-1);

  assert.equal(repaired.assets.length, 1);
  assert.equal(repaired.assets[0].id, 'asset-logo');
  assert.equal(layer.type, 'image');
  assert.equal(layer.assetId, 'asset-logo');
  assert.equal(layer.objectFit, 'cover');
  assert.equal(layer.rotation, 0);
});

test('repairSessionState adds safe stroke defaults to legacy rectangle layers', () => {
  const raw = createDefaultSession('legacy-rectangle-stroke');
  raw.graphics[0].layers.push({
    id: 'legacy-rect',
    type: 'rectangle',
    x: 100,
    y: 100,
    width: 300,
    height: 120,
    fill: '#0f766e',
    opacity: 0.8,
    borderRadius: 0
  });
  raw.operatorPreviewGraphic = null;

  const repaired = repairSessionState(raw, 'legacy-rectangle-stroke');
  const layer = repaired.graphics[0].layers.find((item) => item.id === 'legacy-rect');

  assert.equal(layer.strokeColor, '#ffffff');
  assert.equal(layer.strokeWidth, 0);
  assert.equal(layer.rotation, 0);
  assert.equal(layer.skewX, 0);
  assert.equal(layer.skewY, 0);
});

test('repairSessionState adds safe opacity defaults to legacy layers with missing opacity', () => {
  const raw = createDefaultSession('legacy-opacity-defaults');
  raw.assets = [createTestImageAsset()];
  raw.graphics[0].layers = [
    createDefaultTextLayer({ id: 'legacy-text' }),
    createDefaultImageLayer({ id: 'legacy-image', assetId: 'asset-logo' }),
    createDefaultRectangleLayer({ id: 'legacy-rect' }),
    createDefaultAccentStripLayer({ id: 'legacy-strip' }),
    createDefaultPillLayer({ id: 'legacy-pill' }),
    createDefaultBadgeLayer({ id: 'legacy-badge' }),
    createDefaultStarLayer({ id: 'legacy-star' })
  ].map((layer) => {
    const copy = { ...layer };
    delete copy.opacity;
    return copy;
  });
  raw.operatorPreviewGraphic = null;
  raw.programGraphic = null;

  const repaired = repairSessionState(raw, 'legacy-opacity-defaults');
  const layers = repaired.graphics[0].layers;

  assert.equal(layers.length, 7);
  layers.forEach((layer) => {
    assert.equal(layer.opacity, 1);
  });
});

test('repairSessionState adds safe defaults to legacy star layers', () => {
  const raw = createDefaultSession('legacy-star');
  raw.graphics[0].layers.push({
    id: 'legacy-star',
    type: 'star',
    x: 100,
    y: 100,
    width: 180,
    height: 180,
    fill: '#eab308',
    opacity: 0.8,
    points: 9
  });
  raw.operatorPreviewGraphic = null;

  const repaired = repairSessionState(raw, 'legacy-star');
  const layer = repaired.graphics[0].layers.find((item) => item.id === 'legacy-star');

  assert.equal(layer.type, 'star');
  assert.equal(layer.strokeColor, '#ffffff');
  assert.equal(layer.strokeWidth, 0);
  assert.equal(layer.points, 5);
  assert.equal(layer.rotation, 0);
  assert.equal(layer.skewX, 0);
  assert.equal(layer.skewY, 0);
});

test('legacy previewGraphicId migrates to Design and Operator Preview', () => {
  const legacy = createDefaultSession('legacy-preview');
  legacy.previewGraphicId = 'lower-third-demo';
  delete legacy.activeDesignGraphicId;
  delete legacy.operatorPreviewGraphic;
  delete legacy.operatorPreviewGraphicId;

  const repaired = repairSessionState(legacy, 'legacy-preview');

  assert.equal(repaired.activeDesignGraphicId, 'lower-third-demo');
  assert.equal(repaired.operatorPreviewGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(repaired.operatorPreviewGraphic.graphic.layers[0].text, 'Dekorum');
  assert.equal('previewGraphicId' in repaired, false);
});

test('legacy operatorPreviewGraphicId migrates to Operator Preview snapshot', () => {
  const legacy = createDefaultSession('legacy-operator-preview');
  legacy.operatorPreviewGraphicId = 'lower-third-demo';
  delete legacy.operatorPreviewGraphic;

  const repaired = repairSessionState(legacy, 'legacy-operator-preview');

  assert.equal(repaired.activeDesignGraphicId, 'lower-third-demo');
  assert.equal(repaired.operatorPreviewGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(repaired.operatorPreviewGraphic.graphic.layers[0].text, 'Dekorum');
  assert.equal('operatorPreviewGraphicId' in repaired, false);
});

test('legacy programGraphicId migrates to a Program snapshot', () => {
  const legacy = createDefaultSession('legacy');
  legacy.programGraphicId = 'lower-third-demo';
  delete legacy.programGraphic;

  const repaired = repairSessionState(legacy, 'legacy');

  assert.equal(repaired.programGraphic.sourceGraphicId, 'lower-third-demo');
  assert.equal(repaired.programGraphic.graphic.layers[0].text, 'Dekorum');
  assert.equal('programGraphicId' in repaired, false);
});

test('invalid legacy programGraphicId becomes an empty Program', () => {
  const legacy = createDefaultSession('legacy');
  legacy.programGraphicId = 'missing';
  delete legacy.programGraphic;

  const repaired = repairSessionState(legacy, 'legacy');

  assert.equal(repaired.programGraphic, null);
  assert.equal('programGraphicId' in repaired, false);
});
