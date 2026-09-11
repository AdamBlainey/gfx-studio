import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { createGraphicsActions } from '../graphics-actions.js';
import { createProjectApiClient } from '../project-api-client.js';
import { importProjectToSessionSeed } from '../project-io.js';
import { handleProjectPersistenceRequest } from '../project-persistence.js';
import { repairProject } from '../project-schema.js';
import { createSessionStore } from '../session-store.js';
import { getGraphicById } from '../session-model.js';
import { createProjectSaveRequestPayload, getOutputRenderState } from '../view-controller.js';

const REPOSITORY_ROOT = fileURLToPath(new URL('..', import.meta.url));
const SESSION_ID = 'authority-regression-session';
const PROJECT_ID = 'project-authority-regression';
const GRAPHIC_ID = 'authority-graphic';
const LAYER_ID = 'authority-text';
const EDITED_TEXT = 'Authoritative text 8042';
const EDITED_X = 417;
const EDITED_Y = 263;

test('integrated action-to-save-to-reopen journey preserves Designer text and transform authority', {
  timeout: 30000
}, async (t) => {
  const server = await startTestServer(t);
  const projectBoundary = createInMemoryProjectBoundary();
  const browser = installBrowserSessionEnvironment(server.origin, projectBoundary.fetchImpl);
  t.after(browser.restore);

  const imported = importProjectToSessionSeed(createSyntheticProject());
  assert.equal(imported.ok, true);
  const seed = {
    ...imported.sessionSeed,
    meta: {
      ...imported.sessionSeed.meta,
      persistedProjectId: PROJECT_ID,
      persistedProjectName: imported.project.name,
      persistedProjectMode: 'account'
    }
  };
  const store = createSessionStore(SESSION_ID, {
    authorityMode: 'authenticated-project',
    deferRemoteHydration: true
  });
  assert.equal(await store.replaceSessionSeed(seed), true);
  assert.deepEqual(store.getAuthorityDiagnostics(), {
    revision: 1,
    hasPendingLocalState: false,
    localMutationToken: 1
  });
  assert.equal(await store.startRemoteSync(), true);
  assert.deepEqual(store.getAuthorityDiagnostics(), {
    revision: 1,
    hasPendingLocalState: false,
    localMutationToken: 1
  });
  assert.equal(store.getState().id, SESSION_ID);
  assert.equal(store.getState().meta.persistedProjectId, PROJECT_ID);

  const actions = createGraphicsActions(store);
  assert.equal(await actions.loadGraphicToPreview(GRAPHIC_ID), true);
  assert.equal(store.getRevision(), 2);
  assert.equal(await actions.takePreview(), true);
  assert.equal(store.getRevision(), 3);
  const previewBefore = structuredClone(store.getState().operatorPreviewGraphic);
  const programBefore = structuredClone(store.getState().programGraphic);
  const outputBefore = structuredClone(getOutputRenderState(store.getState()));
  const unrelatedBefore = structuredClone(getGraphicById(store.getState(), 'unrelated-graphic'));

  assert.equal(await actions.updateLayerProperties(GRAPHIC_ID, LAYER_ID, {
    text: EDITED_TEXT
  }), true);
  assert.equal(store.getRevision(), 4);
  assert.equal(getLayer(store.getState()).text, EDITED_TEXT);
  const serverAfterText = await getServerSession(server.origin);
  assert.equal(serverAfterText.revision, 4);
  assert.equal(getLayer(serverAfterText.state).text, EDITED_TEXT);

  assert.equal(await actions.updateLayerProperties(GRAPHIC_ID, LAYER_ID, {
    x: EDITED_X,
    y: EDITED_Y
  }), true);
  assert.deepEqual(store.getAuthorityDiagnostics(), {
    revision: 5,
    hasPendingLocalState: false,
    localMutationToken: 1
  });
  assert.equal(getLayer(store.getState()).x, EDITED_X);
  assert.equal(getLayer(store.getState()).y, EDITED_Y);
  const serverAfterTransform = await getServerSession(server.origin);
  assert.equal(serverAfterTransform.revision, 5);
  assert.equal(getLayer(serverAfterTransform.state).text, EDITED_TEXT);
  assert.equal(getLayer(serverAfterTransform.state).x, EDITED_X);
  assert.equal(getLayer(serverAfterTransform.state).y, EDITED_Y);
  assert.deepEqual(store.getState().operatorPreviewGraphic, previewBefore);
  assert.deepEqual(store.getState().programGraphic, programBefore);
  assert.deepEqual(getOutputRenderState(store.getState()), outputBefore);
  assert.deepEqual(getGraphicById(store.getState(), 'unrelated-graphic'), unrelatedBefore);

  const savePayload = createProjectSaveRequestPayload(store.getState());
  const savedLayer = getProjectLayer(savePayload.project);
  assert.equal(savedLayer.text, EDITED_TEXT);
  assert.equal(savedLayer.x, EDITED_X);
  assert.equal(savedLayer.y, EDITED_Y);

  const projectApi = createProjectApiClient(createSyntheticAuthClient(), {
    fetchImpl: projectBoundary.fetchImpl
  });
  const saved = await projectApi.saveProject(PROJECT_ID, savePayload);
  assert.equal(saved.ok, true);
  assert.equal(getProjectLayer(saved.project.project).text, EDITED_TEXT);
  assert.equal(getProjectLayer(saved.project.project).x, EDITED_X);
  assert.equal(getProjectLayer(saved.project.project).y, EDITED_Y);

  const reopened = await projectApi.openProject(PROJECT_ID);
  assert.equal(reopened.ok, true);
  const reopenedImport = importProjectToSessionSeed(reopened.project.project);
  assert.equal(reopenedImport.ok, true);
  const reopenedLayer = getLayer(reopenedImport.sessionSeed);
  assert.equal(reopenedLayer.text, EDITED_TEXT);
  assert.equal(reopenedLayer.x, EDITED_X);
  assert.equal(reopenedLayer.y, EDITED_Y);
  assert.equal(reopenedImport.sessionSeed.meta.projectName, 'Authority Regression Show');
  assert.equal(reopenedImport.sessionSeed.operatorPreviewGraphic, null);
  assert.equal(reopenedImport.sessionSeed.programGraphic, null);
  assert.deepEqual(getGraphicById(reopenedImport.sessionSeed, 'unrelated-graphic'), unrelatedBefore);

  assert.equal(browser.actionEnvelopes.filter(({ action }) => (
    action.type === 'updateLayerProperties'
    && Object.hasOwn(action.properties || {}, 'text')
  )).length, 1);
  assert.equal(browser.actionEnvelopes.filter(({ action }) => (
    action.type === 'updateLayerProperties'
    && Object.hasOwn(action.properties || {}, 'x')
    && Object.hasOwn(action.properties || {}, 'y')
  )).length, 1);
  assert.ok(browser.actionEnvelopes.every(({ clientId }) => typeof clientId === 'string' && clientId.length > 0));
  assert.equal(new Set(browser.actionEnvelopes.map(({ clientId }) => clientId)).size, 1);
  assert.deepEqual(browser.actionEnvelopes.at(-2).action, {
    type: 'updateLayerProperties',
    graphicId: GRAPHIC_ID,
    layerId: LAYER_ID,
    properties: { text: EDITED_TEXT }
  });
  assert.deepEqual(browser.actionEnvelopes.at(-1).action, {
    type: 'updateLayerProperties',
    graphicId: GRAPHIC_ID,
    layerId: LAYER_ID,
    properties: { x: EDITED_X, y: EDITED_Y }
  });
  assert.equal(projectBoundary.projectSaveCount, 1);
  assert.equal(projectBoundary.lastSaveEnvelope.name, 'Authority Regression Show');
  assert.equal(getProjectLayer(projectBoundary.lastSaveEnvelope.project).text, EDITED_TEXT);

  const staleProjectBoundary = createInMemoryProjectBoundary({ discardProjectUpdate: true });
  const staleProjectApi = createProjectApiClient(createSyntheticAuthClient(), {
    fetchImpl: staleProjectBoundary.fetchImpl
  });
  const unconfirmedSave = await staleProjectApi.saveProject(PROJECT_ID, savePayload);
  assert.equal(unconfirmedSave.ok, false);
  assert.equal(unconfirmedSave.code, 'project_write_unconfirmed');
});

function createSyntheticProject() {
  return repairProject({
    id: PROJECT_ID,
    name: 'Authority Regression Show',
    savedGraphics: [{
      id: GRAPHIC_ID,
      name: 'Authority Graphic',
      width: 1920,
      height: 1080,
      background: 'transparent',
      layers: [{
        id: LAYER_ID,
        type: 'text',
        text: 'Original authoritative text',
        x: 120,
        y: 820,
        width: 700,
        height: 90,
        fontSize: 64
      }]
    }, {
      id: 'unrelated-graphic',
      name: 'Unrelated Graphic',
      width: 1920,
      height: 1080,
      background: 'transparent',
      layers: [{
        id: 'unrelated-text',
        type: 'text',
        text: 'Must remain unchanged',
        x: 40,
        y: 50,
        width: 400,
        height: 80
      }]
    }],
    operatorSequences: []
  });
}

function getLayer(session) {
  return getGraphicById(session, GRAPHIC_ID)?.layers.find((layer) => layer.id === LAYER_ID);
}

function getProjectLayer(project) {
  return project?.savedGraphics?.find((graphic) => graphic.id === GRAPHIC_ID)
    ?.layers?.find((layer) => layer.id === LAYER_ID);
}

function createSyntheticAuthClient() {
  return {
    auth: {
      async getSession() {
        return {
          data: {
            session: {
              access_token: 'synthetic-test-token',
              user: { id: 'synthetic-user' }
            }
          },
          error: null
        };
      }
    }
  };
}

function createInMemoryProjectBoundary(options = {}) {
  let row = {
    id: PROJECT_ID,
    owner_user_id: 'synthetic-user',
    name: 'Authority Regression Show',
    project_json: createSyntheticProject(),
    schema_version: 1,
    source: 'created',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    last_opened_at: null,
    archived_at: null,
    document_bytes: 0
  };
  const boundary = {
    projectSaveCount: 0,
    lastSaveEnvelope: null,
    async fetchImpl(path, requestOptions = {}) {
      const recorder = {};
      const requestBody = requestOptions.body ? JSON.parse(requestOptions.body) : {};
      if (requestOptions.method === 'PUT') boundary.lastSaveEnvelope = structuredClone(requestBody);
      await handleProjectPersistenceRequest({
        method: requestOptions.method || 'GET',
        headers: requestOptions.headers || {}
      }, recorder, new URL(path, 'http://project-boundary.test'), {
        env: {
          PROJECT_PERSISTENCE_ENABLED: 'true',
          AUTH_REQUIRED: 'true',
          BETA_INVITE_REQUIRED: 'true',
          SUPABASE_URL: 'https://synthetic.supabase.invalid',
          SUPABASE_PUBLISHABLE_KEY: 'synthetic-public-key',
          SUPABASE_SECRET_KEY: 'synthetic-server-key'
        },
        supabaseClient: {
          from() {
            return createProjectQuery();
          }
        },
        getAuthContext: async () => ({
          ok: true,
          user: { id: 'synthetic-user', email: 'synthetic@example.invalid' }
        }),
        checkInviteForAuthenticatedUser: async () => ({ allowed: true }),
        readJsonBody: async () => requestBody,
        sendJson(_response, status, payload) {
          recorder.status = status;
          recorder.payload = payload;
        }
      });
      return {
        ok: recorder.status >= 200 && recorder.status < 300,
        status: recorder.status,
        async json() {
          return recorder.payload;
        }
      };
    }
  };

  function createProjectQuery() {
    let updatePayload = null;
    const query = {
      select() { return query; },
      eq() { return query; },
      is() { return query; },
      update(payload) {
        updatePayload = structuredClone(payload);
        if (Object.hasOwn(payload, 'project_json')) boundary.projectSaveCount += 1;
        return query;
      },
      async maybeSingle() {
        if (updatePayload && !options.discardProjectUpdate) {
          row = { ...row, ...updatePayload };
          if (row.project_json) row.project_json = reorderJsonObjectKeys(row.project_json);
        }
        return { data: structuredClone(row), error: null };
      },
      then(resolve, reject) {
        return Promise.resolve({ data: null, error: null }).then(resolve, reject);
      }
    };
    return query;
  }

  return boundary;
}

function reorderJsonObjectKeys(value) {
  if (Array.isArray(value)) return value.map(reorderJsonObjectKeys);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value).reverse().map((key) => [key, reorderJsonObjectKeys(value[key])])
  );
}

function installBrowserSessionEnvironment(origin, projectFetch) {
  const originalWindow = globalThis.window;
  const originalLocalStorage = globalThis.localStorage;
  const originalFetch = globalThis.fetch;
  const originalEventSource = globalThis.EventSource;
  const values = new Map();
  const actionEnvelopes = [];
  globalThis.localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  class SyntheticEventSource {
    addEventListener() {}
  }
  globalThis.EventSource = SyntheticEventSource;
  globalThis.window = {
    location: { href: `${origin}/?view=designer&session=${SESSION_ID}` },
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    crypto: globalThis.crypto,
    EventSource: SyntheticEventSource
  };
  globalThis.fetch = (path, options = {}) => {
    if (String(path).startsWith('/api/projects')) return projectFetch(path, options);
    if (String(path).includes('/actions') && options.body) {
      actionEnvelopes.push(structuredClone(JSON.parse(options.body)));
    }
    return originalFetch(new URL(String(path), origin), options);
  };

  return {
    actionEnvelopes,
    restore() {
      globalThis.window = originalWindow;
      globalThis.localStorage = originalLocalStorage;
      globalThis.fetch = originalFetch;
      globalThis.EventSource = originalEventSource;
    }
  };
}

async function getServerSession(origin) {
  const response = await fetch(`${origin}/api/sessions/${encodeURIComponent(SESSION_ID)}`);
  assert.equal(response.ok, true);
  return response.json();
}

async function startTestServer(t) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: REPOSITORY_ROOT,
    env: {
      PORT: '0',
      AUTH_REQUIRED: 'false',
      BETA_INVITE_REQUIRED: 'false',
      PROJECT_PERSISTENCE_ENABLED: 'false'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  t.after(async () => {
    if (child.exitCode === null) child.kill('SIGTERM');
    await new Promise((resolve) => {
      if (child.exitCode !== null) return resolve();
      child.once('exit', resolve);
    });
  });

  const port = await new Promise((resolve, reject) => {
    let stdout = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
      const match = stdout.match(/localhost:(\d+)/);
      if (match) resolve(Number(match[1]));
    });
    child.once('exit', (code) => reject(new Error(`Test server exited with ${code}: ${stderr}`)));
    child.once('error', reject);
  });
  return { origin: `http://127.0.0.1:${port}` };
}
