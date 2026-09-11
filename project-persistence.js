import { repairProject } from './project-schema.js';
import { repairSessionProjectBoundary } from './project-session-adapter.js';
import {
  checkInviteForAuthenticatedUser,
  createSupabaseServerClient,
  getAuthContext,
  getSupabaseServerConfig
} from './supabase-config.js';
import {
  PROJECT_ASSET_MAX_BYTES,
  PROJECT_DOCUMENT_MAX_BYTES,
  PROJECT_REQUEST_MAX_BYTES
} from './request-limits.js';

export {
  PROJECT_ASSET_MAX_BYTES,
  PROJECT_DOCUMENT_MAX_BYTES,
  PROJECT_REQUEST_MAX_BYTES
} from './request-limits.js';

const ALLOWED_PROJECT_SOURCES = new Set(['created', 'imported', 'duplicated', 'unknown']);
const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const PROJECT_ROW_SELECT = [
  'id',
  'owner_user_id',
  'name',
  'project_json',
  'schema_version',
  'source',
  'created_at',
  'updated_at',
  'last_opened_at',
  'archived_at',
  'document_bytes'
].join(',');

const AUTHORITY_OR_RUNTIME_KEYS = new Set([
  'owner_user_id',
  'ownerUserId',
  'owner',
  'project_id',
  'projectId',
  'supabaseProjectId',
  'rowId',
  'outputToken',
  'output_token',
  'outputTokenHash',
  'output_token_hash',
  'outputEnabled',
  'output_enabled',
  'auth',
  'session',
  'sessionToken',
  'accessToken',
  'refreshToken',
  'invite',
  'invites',
  'admin',
  'adminToken',
  'operatorPreviewGraphic',
  'previewGraphic',
  'preview',
  'operatorProgramGraphic',
  'programGraphic',
  'program',
  'output',
  'outputState',
  'liveSnapshots',
  'liveSnapshot',
  'activeRoute',
  'activeView',
  'selectedLayerId',
  'selectedGraphicId',
  'selectedOperatorRundownItemId',
  'lastLoadedPreviewRundownItemId',
  'lastTakenProgramRundownItemId',
  'undoStack',
  'redoStack',
  'clipboard',
  'copiedLayer',
  'dragState',
  'resizeState',
  'rotationState',
  'editingTextDraft',
  'isEditingText',
  'currentUser',
  'user',
  'jwt',
  'bearerToken',
  'magicLink'
]);

export function isProjectPersistenceEnabled(env = process.env) {
  return normalizeBoolean(env.PROJECT_PERSISTENCE_ENABLED, false);
}

export function normalizeProjectPersistenceName(value, fallback = 'Untitled Show') {
  const normalized = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  return normalized || fallback;
}

export function normalizeProjectPersistenceSource(value, fallback = 'created') {
  const source = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return ALLOWED_PROJECT_SOURCES.has(source) ? source : fallback;
}

export function sanitizeProjectDocument(input, options = {}) {
  const fallbackName = normalizeProjectPersistenceName(options.fallbackName, 'Untitled Show');
  const requestedName = normalizeProjectPersistenceName(options.name, '');
  const rawDocument = getProjectDocumentInput(input);
  const strippedInput = stripProjectAuthorityAndRuntime(rawDocument);
  const boundaryProject = looksLikeDurableProject(strippedInput)
    ? repairProject(strippedInput)
    : repairSessionProjectBoundary(strippedInput).project;
  const repaired = repairProject(stripProjectAuthorityAndRuntime(boundaryProject));
  const project = repairProject({
    ...repaired,
    name: requestedName || normalizeProjectPersistenceName(repaired.name, fallbackName),
    operatorSequences: dropMissingSequenceItems(repaired)
  });
  const assetResult = validateProjectAssets(project);
  if (!assetResult.ok) return assetResult;

  const documentJson = JSON.stringify(project);
  const documentBytes = Buffer.byteLength(documentJson, 'utf8');
  if (documentBytes > PROJECT_DOCUMENT_MAX_BYTES) {
    return createProjectValidationFailure(413, 'project_too_large', 'Project document is larger than 5 MB.');
  }

  return {
    ok: true,
    project,
    documentBytes,
    schemaVersion: Number(project.schemaVersion) || 1,
    name: project.name
  };
}

export function stripProjectAuthorityAndRuntime(value) {
  if (Array.isArray(value)) {
    return value.map(stripProjectAuthorityAndRuntime);
  }

  if (!isObject(value)) return value;

  const stripped = {};
  for (const [key, child] of Object.entries(value)) {
    if (AUTHORITY_OR_RUNTIME_KEYS.has(key)) continue;
    stripped[key] = stripProjectAuthorityAndRuntime(child);
  }
  return stripped;
}

export function validateProjectAssets(project) {
  const assets = Object.values(project?.assets || {});
  for (const asset of assets) {
    const mimeType = normalizeMimeType(asset?.mimeType || getDataUrlMimeType(asset?.dataUrl));
    const dataUrlMimeType = normalizeMimeType(getDataUrlMimeType(asset?.dataUrl));
    const detectedMimeType = dataUrlMimeType || mimeType;

    if (detectedMimeType && !ALLOWED_IMAGE_MIME_TYPES.has(detectedMimeType)) {
      return createProjectValidationFailure(400, 'unsupported_asset', 'Project contains an unsupported embedded asset.');
    }

    const assetBytes = getEmbeddedAssetBytes(asset);
    if (assetBytes > PROJECT_ASSET_MAX_BYTES) {
      return createProjectValidationFailure(413, 'project_too_large', 'Project contains an embedded asset larger than 2 MB.');
    }
  }

  return { ok: true };
}

export function createProjectSummary(row = {}) {
  const project = repairProject(stripProjectAuthorityAndRuntime(row.project_json || row.projectJson || {}));
  return {
    id: row.id,
    name: normalizeProjectPersistenceName(row.name || project.name, 'Untitled Show'),
    schemaVersion: Number(row.schema_version ?? row.schemaVersion ?? project.schemaVersion) || 1,
    source: normalizeProjectPersistenceSource(row.source, 'unknown'),
    updatedAt: row.updated_at || row.updatedAt || null,
    lastOpenedAt: row.last_opened_at || row.lastOpenedAt || null,
    graphicCount: project.savedGraphics.length,
    sequenceCount: project.operatorSequences.reduce((count, sequence) => (
      count + (Array.isArray(sequence.items) ? sequence.items.length : 0)
    ), 0),
    assetCount: Object.keys(project.assets || {}).length
  };
}

export function createProjectPayload(row = {}) {
  const sanitized = sanitizeProjectDocument(row.project_json || row.projectJson || {}, {
    name: row.name || row.project_json?.name,
    fallbackName: 'Untitled Show'
  });

  return {
    ...createProjectSummary(row),
    project: sanitized.ok ? sanitized.project : repairProject({ name: row.name })
  };
}

export async function handleProjectPersistenceRequest(request, response, url, options = {}) {
  const env = options.env || process.env;
  const sendJson = options.sendJson;
  const readJsonBody = options.readJsonBody;
  const config = getSupabaseServerConfig(env);

  if (typeof sendJson !== 'function' || typeof readJsonBody !== 'function') {
    throw new Error('Project persistence route requires sendJson and readJsonBody helpers.');
  }

  if (!isProjectPersistenceEnabled(env)) {
    if (config.authRequired) {
      const disabledAuthContext = await getProjectRequestAccessContext(request, {
        ...options,
        env,
        supabaseClient: options.supabaseClient || createSupabaseServerClient(env)
      });
      if (!disabledAuthContext.ok) {
        return sendJson(response, disabledAuthContext.status, disabledAuthContext);
      }
    }

    return sendProjectError(sendJson, response, 503, 'persistence_disabled', 'Project persistence is disabled.');
  }

  if (!config.configured) {
    return sendProjectError(sendJson, response, 503, 'persistence_unconfigured', 'Project persistence is not configured.');
  }

  const supabaseClient = options.supabaseClient || createSupabaseServerClient(env);
  const authContext = await getProjectRequestAccessContext(request, {
    ...options,
    env,
    supabaseClient
  });
  if (!authContext.ok) {
    return sendJson(response, authContext.status, authContext);
  }

  if (!supabaseClient?.from) {
    return sendProjectError(sendJson, response, 503, 'persistence_unconfigured', 'Project persistence is not configured.');
  }

  const segments = url.pathname.split('/').filter(Boolean);
  const projectId = segments[2] || '';
  const action = segments[3] || '';
  const userId = authContext.user.id;

  try {
    if (segments.length === 2 && request.method === 'GET') {
      return listProjects({ response, sendJson, supabaseClient, userId });
    }

    if (segments.length === 2 && request.method === 'POST') {
      const body = await readProjectRequestBody(request, readJsonBody);
      return createProject({ response, sendJson, supabaseClient, userId, body, sourceFallback: 'created' });
    }

    if (segments.length === 3 && projectId === 'import' && request.method === 'POST') {
      const body = await readProjectRequestBody(request, readJsonBody);
      return createProject({ response, sendJson, supabaseClient, userId, body, sourceFallback: 'imported', imported: true });
    }

    if (segments.length === 3 && request.method === 'GET') {
      return openProject({ response, sendJson, supabaseClient, userId, projectId });
    }

    if (segments.length === 3 && request.method === 'PUT') {
      const body = await readProjectRequestBody(request, readJsonBody);
      return saveProject({ response, sendJson, supabaseClient, userId, projectId, body });
    }

    if (segments.length === 3 && request.method === 'PATCH') {
      const body = await readProjectRequestBody(request, readJsonBody);
      return patchProject({ response, sendJson, supabaseClient, userId, projectId, body });
    }

    if (segments.length === 4 && action === 'export' && request.method === 'GET') {
      return exportProject({ response, sendJson, supabaseClient, userId, projectId });
    }

    return sendProjectError(sendJson, response, 405, 'method_not_allowed', 'Method not allowed.');
  } catch (error) {
    if (error?.code === 'project_too_large') {
      return sendProjectError(sendJson, response, 413, 'project_too_large', error.message);
    }
    if (error?.code === 'invalid_project') {
      return sendProjectError(sendJson, response, 400, 'invalid_project', 'Project payload is invalid.');
    }
    return sendProjectError(sendJson, response, 500, 'project_query_failed', 'Project request failed.');
  }
}

export async function getProjectRequestAccessContext(request, options = {}) {
  const env = options.env || process.env;
  const supabaseClient = options.supabaseClient || createSupabaseServerClient(env);
  const authContext = await (options.getAuthContext || getAuthContext)(request, {
    env,
    supabaseClient
  });
  if (!authContext.ok) return authContext;

  try {
    const entitlement = await (options.checkInviteForAuthenticatedUser || checkInviteForAuthenticatedUser)(
      authContext.user,
      supabaseClient,
      options.now
    );
    if (entitlement?.allowed === true) return authContext;
  } catch {
    // Project access remains closed when entitlement cannot be confirmed.
  }

  return {
    ok: false,
    status: 403,
    code: 'project_access_denied',
    message: 'Project access denied.'
  };
}

async function listProjects({ response, sendJson, supabaseClient, userId }) {
  const { data, error } = await supabaseClient
    .from('projects')
    .select(PROJECT_ROW_SELECT)
    .eq('owner_user_id', userId)
    .is('archived_at', null)
    .order('updated_at', { ascending: false });

  if (error) return sendProjectError(sendJson, response, 500, 'project_query_failed', 'Project list failed.');

  return sendJson(response, 200, {
    ok: true,
    projects: (Array.isArray(data) ? data : []).map(createProjectSummary)
  });
}

async function createProject({ response, sendJson, supabaseClient, userId, body, sourceFallback, imported = false }) {
  const projectInput = body?.project ?? body?.document ?? body ?? {};
  const source = imported
    ? 'imported'
    : normalizeProjectPersistenceSource(body?.source, sourceFallback);
  const sanitized = sanitizeProjectDocument(projectInput, {
    name: body?.name || projectInput?.name,
    fallbackName: imported ? 'Imported Show' : 'Untitled Show'
  });

  if (!sanitized.ok) return sendProjectValidationError(sendJson, response, sanitized);

  const row = createProjectInsertRow({
    ownerUserId: userId,
    name: sanitized.name,
    project: sanitized.project,
    schemaVersion: sanitized.schemaVersion,
    source,
    documentBytes: sanitized.documentBytes
  });

  const { data, error } = await supabaseClient
    .from('projects')
    .insert(row)
    .select(PROJECT_ROW_SELECT)
    .single();

  if (error || !data) return sendProjectError(sendJson, response, 500, 'project_query_failed', 'Project create failed.');

  return sendJson(response, 201, {
    ok: true,
    project: createProjectPayload(data)
  });
}

async function openProject({ response, sendJson, supabaseClient, userId, projectId }) {
  const result = await getOwnedProjectRow(supabaseClient, userId, projectId);
  if (!result.ok) return sendProjectError(sendJson, response, result.status, result.code, result.message);

  await supabaseClient
    .from('projects')
    .update({ last_opened_at: new Date().toISOString() })
    .eq('id', projectId)
    .eq('owner_user_id', userId);

  return sendJson(response, 200, {
    ok: true,
    project: createProjectPayload(result.row)
  });
}

async function saveProject({ response, sendJson, supabaseClient, userId, projectId, body }) {
  const sanitized = sanitizeProjectDocument(body?.project ?? body ?? {}, {
    name: body?.name,
    fallbackName: 'Untitled Show'
  });

  if (!sanitized.ok) return sendProjectValidationError(sendJson, response, sanitized);

  const updatePayload = {
    name: sanitized.name,
    project_json: sanitized.project,
    schema_version: sanitized.schemaVersion,
    document_bytes: sanitized.documentBytes,
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabaseClient
    .from('projects')
    .update(updatePayload)
    .eq('id', projectId)
    .eq('owner_user_id', userId)
    .is('archived_at', null)
    .select(PROJECT_ROW_SELECT)
    .maybeSingle();

  if (error) return sendProjectError(sendJson, response, 500, 'project_query_failed', 'Project save failed.');
  if (!data) return sendProjectError(sendJson, response, 404, 'project_not_found', 'Project not found.');
  if (!doesProjectRowConfirmAcceptedDocument(data, sanitized)) {
    return sendProjectError(sendJson, response, 500, 'project_write_unconfirmed', 'Project save could not be confirmed.');
  }

  return sendJson(response, 200, {
    ok: true,
    project: createProjectPayload(data)
  });
}

export function doesProjectRowConfirmAcceptedDocument(row, acceptedDocument) {
  if (!row || !acceptedDocument?.ok || !isObject(row.project_json)) return false;
  const stored = sanitizeProjectDocument(row.project_json, {
    name: row.name,
    fallbackName: acceptedDocument.name
  });
  if (!stored.ok) return false;
  return stored.name === acceptedDocument.name
    && areJsonValuesEqual(stored.project, acceptedDocument.project);
}

function areJsonValuesEqual(left, right) {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left)
      && Array.isArray(right)
      && left.length === right.length
      && left.every((value, index) => areJsonValuesEqual(value, right[index]));
  }
  if (!isObject(left) || !isObject(right)) return false;
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  return leftKeys.length === rightKeys.length
    && leftKeys.every((key, index) => (
      key === rightKeys[index]
      && areJsonValuesEqual(left[key], right[key])
    ));
}

async function patchProject({ response, sendJson, supabaseClient, userId, projectId, body }) {
  const updatePayload = { updated_at: new Date().toISOString() };

  if (Object.hasOwn(body || {}, 'name')) {
    updatePayload.name = normalizeProjectPersistenceName(body.name, 'Untitled Show');
  }

  if (body?.archived === true) {
    updatePayload.archived_at = new Date().toISOString();
  } else if (body?.archived === false) {
    updatePayload.archived_at = null;
  }

  if (Object.keys(updatePayload).length <= 1) {
    return sendProjectError(sendJson, response, 400, 'invalid_project', 'Project metadata update is invalid.');
  }

  const { data, error } = await supabaseClient
    .from('projects')
    .update(updatePayload)
    .eq('id', projectId)
    .eq('owner_user_id', userId)
    .select(PROJECT_ROW_SELECT)
    .maybeSingle();

  if (error) return sendProjectError(sendJson, response, 500, 'project_query_failed', 'Project update failed.');
  if (!data) return sendProjectError(sendJson, response, 404, 'project_not_found', 'Project not found.');

  return sendJson(response, 200, {
    ok: true,
    project: createProjectPayload(data)
  });
}

async function exportProject({ response, sendJson, supabaseClient, userId, projectId }) {
  const result = await getOwnedProjectRow(supabaseClient, userId, projectId);
  if (!result.ok) return sendProjectError(sendJson, response, result.status, result.code, result.message);

  const project = createProjectPayload(result.row).project;
  return sendJson(response, 200, {
    ok: true,
    project,
    fileName: `${safeFileName(project.name)}.gfxproject.json`
  });
}

async function getOwnedProjectRow(supabaseClient, userId, projectId) {
  const { data, error } = await supabaseClient
    .from('projects')
    .select(PROJECT_ROW_SELECT)
    .eq('id', projectId)
    .eq('owner_user_id', userId)
    .is('archived_at', null)
    .maybeSingle();

  if (error) {
    return { ok: false, status: 500, code: 'project_query_failed', message: 'Project query failed.' };
  }

  if (!data) {
    return { ok: false, status: 404, code: 'project_not_found', message: 'Project not found.' };
  }

  return { ok: true, row: data };
}

export function createProjectInsertRow({ ownerUserId, name, project, schemaVersion, source, documentBytes }) {
  return {
    owner_user_id: ownerUserId,
    name: normalizeProjectPersistenceName(name, 'Untitled Show'),
    project_json: project,
    schema_version: Number(schemaVersion) || 1,
    source: normalizeProjectPersistenceSource(source, 'created'),
    document_bytes: documentBytes
  };
}

function getProjectDocumentInput(input) {
  if (isObject(input?.project)) return input.project;
  if (isObject(input?.document)) return input.document;
  return isObject(input) ? input : {};
}

function looksLikeDurableProject(input) {
  return isObject(input)
    && (
      input.schemaVersion !== undefined
      || Array.isArray(input.savedGraphics)
      || Array.isArray(input.operatorSequences)
      || isObject(input.assets)
      || Array.isArray(input.assetOrder)
      || isObject(input.brandSettings)
      || isObject(input.defaultCanvas)
    );
}

function dropMissingSequenceItems(project) {
  const graphicIds = new Set((project.savedGraphics || []).map((graphic) => graphic.id));
  return (project.operatorSequences || []).map((sequence) => ({
    ...sequence,
    items: (sequence.items || []).filter((item) => !item.graphicId || graphicIds.has(item.graphicId))
  }));
}

function getEmbeddedAssetBytes(asset) {
  const dataUrl = typeof asset?.dataUrl === 'string' ? asset.dataUrl : '';
  if (dataUrl) return Buffer.byteLength(dataUrl, 'utf8');
  const size = Number(asset?.size);
  return Number.isFinite(size) ? size : 0;
}

function getDataUrlMimeType(dataUrl) {
  if (typeof dataUrl !== 'string') return '';
  const match = dataUrl.match(/^data:([^;,]+)[;,]/i);
  return match ? match[1].toLowerCase() : '';
}

function normalizeMimeType(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function createProjectValidationFailure(status, code, message) {
  return {
    ok: false,
    status,
    code,
    message
  };
}

function sendProjectValidationError(sendJson, response, result) {
  return sendProjectError(sendJson, response, result.status || 400, result.code || 'invalid_project', result.message || 'Project payload is invalid.');
}

function sendProjectError(sendJson, response, status, code, message) {
  return sendJson(response, status, {
    ok: false,
    code,
    message
  });
}

async function readProjectRequestBody(request, readJsonBody) {
  try {
    return await readJsonBody(request, PROJECT_REQUEST_MAX_BYTES);
  } catch (error) {
    if (String(error?.message || '').toLowerCase().includes('large')) {
      const tooLarge = new Error('Project document is larger than 5 MB.');
      tooLarge.code = 'project_too_large';
      throw tooLarge;
    }
    const invalid = new Error('Project payload is invalid.');
    invalid.code = 'invalid_project';
    throw invalid;
  }
}

function safeFileName(value) {
  return normalizeProjectPersistenceName(value, 'project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'project';
}

function normalizeBoolean(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).trim().toLowerCase());
}

function isObject(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}
