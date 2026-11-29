import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { applyGraphicsAction } from './graphics-actions.js';
import {
  AUTHORITY_DIAGNOSTICS_SCHEMA_VERSION,
  isLoopbackAuthorityDiagnosticsRequest,
  isLoopbackRequest
} from './authority-diagnostics.js';
import { handleProjectPersistenceRequest } from './project-persistence.js';
import { getSupportedApplicationOrigin } from './origin-policy.js';
import {
  DEFAULT_JSON_REQUEST_MAX_BYTES,
  SESSION_SEED_REQUEST_MAX_BYTES
} from './request-limits.js';
import { createDefaultSession, repairSessionState } from './session-model.js';
import {
  checkInviteForAuthenticatedUser,
  createSupabaseServerClient,
  getInviteFunnelAdminPayload,
  getAuthContext,
  getPublicSupabaseConfig,
  getSupabaseServerConfig,
  sendAccessRequestNotification,
  shouldNotifyForInviteRequestResult,
  submitBetaInviteRequest,
  validateAdminDashboardRequest
} from './supabase-config.js';

const HOST = '0.0.0.0';
const PORT = Number(process.env.PORT || 8000);
const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SERVER_STARTED_AT = new Date().toISOString();
const ROBOTS_DIRECTIVES = 'noindex, nofollow';
const ROBOTS_META = `<meta name="robots" content="${ROBOTS_DIRECTIVES}">`;

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8'
};

const sessions = new Map();
const subscribers = new Map();

const server = http.createServer(async (request, response) => {
  response.setHeader('X-Robots-Tag', ROBOTS_DIRECTIVES);
  try {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);

    if (url.pathname === '/robots.txt' && (request.method === 'GET' || request.method === 'HEAD')) {
      response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      return response.end('User-agent: *\nAllow: /\n');
    }

    if (url.pathname === '/api/health') {
      return sendJson(response, 200, { ok: true });
    }

    if (url.pathname === '/api/local-authority-diagnostics' && request.method === 'GET') {
      if (!isLoopbackAuthorityDiagnosticsRequest(request, url)) {
        return sendJson(response, 404, { error: 'Not found' });
      }
      return sendJson(response, 200, {
        enabled: true,
        schemaVersion: AUTHORITY_DIAGNOSTICS_SCHEMA_VERSION,
        pid: process.pid,
        startedAt: SERVER_STARTED_AT,
        uptimeSeconds: Math.floor(process.uptime())
      });
    }

    if (url.pathname === '/api/auth/config' && request.method === 'GET') {
      return sendJson(response, 200, getPublicSupabaseConfig());
    }

    if (url.pathname === '/api/beta-invites/check') {
      return await sendBetaInviteCheckResponse(request, response);
    }

    if (url.pathname === '/api/beta-invites/request') {
      return await sendBetaInviteRequestResponse(request, response);
    }

    if (url.pathname === '/api/admin/invite-funnel') {
      return await sendAdminInviteFunnelResponse(request, response);
    }

    if (url.pathname === '/api/projects' || url.pathname.startsWith('/api/projects/')) {
      return await handleProjectPersistenceRequest(request, response, url, {
        sendJson,
        readJsonBody
      });
    }

    if (url.pathname.startsWith('/api/sessions/')) {
      return await handleSessionRequest(request, response, url);
    }

    return await serveStatic(request, response, url);
  } catch (error) {
    console.error(error);
    if (response.headersSent) {
      response.end();
      return;
    }
    return sendJson(response, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, HOST, () => {
  const address = server.address();
  const activePort = typeof address === 'object' && address ? address.port : PORT;
  console.log(`Dekorum server listening on http://localhost:${activePort}`);
});

async function sendBetaInviteCheckResponse(request, response) {
  const config = getSupabaseServerConfig();

  if (!config.authRequired) {
    return sendJson(response, 200, {
      ok: true,
      allowed: true,
      inviteRequired: false,
      status: 'public-preview'
    });
  }

  const supabaseClient = createSupabaseServerClient();
  const authContext = await getAuthContext(request, { supabaseClient });
  if (!authContext.ok) {
    return sendJson(response, authContext.status, authContext);
  }

  if (!config.betaInviteRequired) {
    return sendJson(response, 200, {
      ok: true,
      allowed: true,
      inviteRequired: false,
      authenticated: true
    });
  }

  const inviteResult = await checkInviteForAuthenticatedUser(authContext.user, supabaseClient);
  if (inviteResult.allowed) {
    return sendJson(response, 200, {
      ok: true,
      allowed: true,
      inviteRequired: true,
      authenticated: true
    });
  }

  const code = inviteResult.code === 'invite_expired' ? 'invite_expired' : 'invite_required';
  return sendJson(response, 403, {
    ok: false,
    allowed: false,
    inviteRequired: true,
    code,
    message: 'Invite required.'
  });
}

async function sendBetaInviteRequestResponse(request, response) {
  if (request.method !== 'POST') {
    return sendJson(response, 405, { error: 'Method not allowed' });
  }

  const requestOrigin = getRequestOrigin(request);
  if (!requestOrigin) {
    return sendJson(response, 403, {
      ok: false,
      code: 'origin_not_allowed',
      message: 'Could not send request.'
    });
  }

  let body = {};
  try {
    body = await readJsonBody(request, 4096);
  } catch {
    return sendJson(response, 400, {
      ok: false,
      code: 'invalid_request',
      message: 'Enter a valid email address.'
    });
  }

  const result = await submitBetaInviteRequest(body, createSupabaseServerClient());
  if (result.ok && shouldNotifyForInviteRequestResult(result)) {
    await sendAccessRequestNotification(body, {
      environment: getSupabaseServerConfig().publicAppEnv,
      origin: requestOrigin
    });
  }

  return sendJson(response, result.ok ? 200 : 400, {
    ok: result.ok,
    code: result.code,
    message: result.message
  });
}

async function sendAdminInviteFunnelResponse(request, response) {
  if (request.method !== 'GET') {
    return sendJson(response, 405, { error: 'Method not allowed' });
  }

  const adminContext = validateAdminDashboardRequest(request);
  if (!adminContext.ok) {
    return sendJson(response, adminContext.status, adminContext);
  }

  const payload = await getInviteFunnelAdminPayload(createSupabaseServerClient());
  return sendJson(response, payload.ok ? 200 : payload.status, payload);
}

async function handleSessionRequest(request, response, url) {
  const segments = url.pathname.split('/').filter(Boolean);
  const sessionId = sanitizeSessionId(segments[2] || 'demo');

  if (segments[3] === 'events' && request.method === 'GET') {
    const corsHeaders = getEventStreamCorsHeaders(request);
    if (corsHeaders === null) {
      return sendJson(response, 403, { error: 'Origin not allowed' });
    }
    return openEventStream(response, sessionId, url.searchParams.get('clientId') || '', corsHeaders);
  }

  if (request.method === 'GET' && segments.length === 3) {
    const entry = getOrCreateSession(sessionId);
    return sendSession(response, entry);
  }

  if (request.method === 'PATCH' && segments.length === 4 && segments[3] === 'state') {
    const bodyResult = await readSessionRequestBody(request, SESSION_SEED_REQUEST_MAX_BYTES);
    if (!bodyResult.ok) return sendJson(response, bodyResult.status, bodyResult.payload);
    const body = bodyResult.body;
    const entry = getOrCreateSession(sessionId);
    const clientRevision = Number(body?.revision);

    if (!Number.isFinite(clientRevision) || clientRevision !== entry.revision) {
      return sendJson(response, 409, {
        error: 'Session revision mismatch',
        revision: entry.revision,
        state: entry.state
      });
    }

    entry.revision += 1;
    entry.state = repairSessionState(body?.state, sessionId);
    entry.state.meta.updatedAt = Date.now();
    broadcastSession(sessionId, body?.clientId, entry);
    return sendSession(response, entry);
  }

  if (request.method === 'POST' && segments.length === 4 && segments[3] === 'actions') {
    const bodyResult = await readSessionRequestBody(request, DEFAULT_JSON_REQUEST_MAX_BYTES);
    if (!bodyResult.ok) return sendJson(response, bodyResult.status, bodyResult.payload);
    const body = bodyResult.body;
    const entry = getOrCreateSession(sessionId);
    const serverRevisionBefore = entry.revision;
    const applied = applyGraphicsAction(entry.state, body?.action);

    if (!applied) {
      return sendJson(response, 400, {
        error: 'Action rejected',
        ...(isLoopbackAuthorityDiagnosticsRequest(request, url) ? {
          code: 'action_rejected',
          authorityDiagnostics: {
            serverRevisionBefore,
            serverRevisionAfter: entry.revision,
            reducerContainsIntended: false,
            currentSessionMatchesResponse: entry.state?.id === sessionId
          }
        } : {})
      });
    }

    entry.revision += 1;
    entry.state = repairSessionState(entry.state, sessionId);
    entry.state.meta.updatedAt = Date.now();
    broadcastSession(sessionId, body?.clientId, entry);
    return sendSession(response, entry, isLoopbackAuthorityDiagnosticsRequest(request, url) ? {
      serverRevisionBefore,
      serverRevisionAfter: entry.revision,
      reducerContainsIntended: doesSessionContainActionProperties(entry.state, body?.action),
      currentSessionMatchesResponse: entry.state?.id === sessionId
    } : null);
  }

  if (request.method === 'POST' && segments.length === 4 && segments[3] === 'reset') {
    if (!isLoopbackRequest(request, url)) {
      return sendJson(response, 404, { error: 'Not found' });
    }
    const body = await readJsonBody(request);
    const entry = getOrCreateSession(sessionId);
    entry.revision += 1;
    entry.state = createDefaultSession(sessionId);
    entry.state.meta.updatedAt = Date.now();
    broadcastSession(sessionId, body?.clientId, entry);
    return sendSession(response, entry);
  }

  return sendJson(response, 405, { error: 'Method not allowed' });
}

function getOrCreateSession(sessionId) {
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, {
      revision: 0,
      state: createDefaultSession(sessionId)
    });
  }

  return sessions.get(sessionId);
}

function openEventStream(response, sessionId, clientId, corsHeaders = {}) {
  response.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    ...corsHeaders
  });

  response.write(': connected\n\n');

  const listeners = subscribers.get(sessionId) || new Set();
  const subscriber = { response, clientId };
  listeners.add(subscriber);
  subscribers.set(sessionId, listeners);

  const entry = getOrCreateSession(sessionId);
  writeSessionEvent(response, '', entry);

  const keepAlive = setInterval(() => {
    response.write(': keepalive\n\n');
  }, 15000);

  response.on('close', () => {
    clearInterval(keepAlive);
    listeners.delete(subscriber);
    if (!listeners.size) subscribers.delete(sessionId);
  });
}

function broadcastSession(sessionId, clientId, entry) {
  const listeners = subscribers.get(sessionId);
  if (!listeners?.size) return;

  listeners.forEach(({ response }) => writeSessionEvent(response, clientId, entry));
}

function writeSessionEvent(response, clientId, entry) {
  response.write('event: session\n');
  response.write(`data: ${JSON.stringify({ clientId: String(clientId || ''), revision: entry.revision, state: entry.state })}\n\n`);
}

function sendSession(response, entry, authorityDiagnostics = null) {
  return sendJson(response, 200, {
    revision: entry.revision,
    state: entry.state,
    ...(authorityDiagnostics ? { authorityDiagnostics } : {})
  });
}

function doesSessionContainActionProperties(state, action) {
  if (action?.type !== 'updateLayerProperties') return true;
  const graphic = state?.graphics?.find((item) => item.id === action.graphicId);
  const layer = graphic?.layers?.find((item) => item.id === action.layerId);
  if (!layer) return false;
  return Object.entries(action.properties || {}).every(([property, value]) => Object.is(layer[property], value));
}

async function serveStatic(request, response, url) {
  const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
  const safePath = path.normalize(path.join(ROOT_DIR, pathname));

  if (!safePath.startsWith(ROOT_DIR)) {
    return sendJson(response, 403, { error: 'Forbidden' });
  }

  try {
    const ext = path.extname(safePath);
    let file = await readFile(safePath);
    if (ext === '.html') {
      const html = file.toString('utf8');
      // Apply the same policy to standalone HTML files served outside the SPA shell.
      if (!html.includes(ROBOTS_META)) {
        file = html.replace(/<head\b[^>]*>/i, (head) => `${head}\n    ${ROBOTS_META}`);
      }
    }
    response.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'no-store'
    });
    response.end(file);
  } catch {
    if (pathname !== '/index.html' && request.method === 'GET' && !path.extname(pathname)) {
      return serveStatic(request, response, new URL('/index.html', url));
    }
    return sendJson(response, 404, { error: 'Not found' });
  }
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  response.end(JSON.stringify(payload));
}

async function readSessionRequestBody(request, maxBytes) {
  try {
    return {
      ok: true,
      body: await readJsonBody(request, maxBytes)
    };
  } catch (error) {
    if (error?.code === 'request_too_large') {
      return {
        ok: false,
        status: 413,
        payload: { ok: false, code: 'request_too_large', message: 'Session request is too large.' }
      };
    }
    return {
      ok: false,
      status: 400,
      payload: { ok: false, code: 'invalid_request', message: 'Session request is invalid.' }
    };
  }
}

async function readJsonBody(request, maxBytes = DEFAULT_JSON_REQUEST_MAX_BYTES) {
  const chunks = [];
  let totalBytes = 0;
  let tooLarge = false;
  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > maxBytes) {
      tooLarge = true;
      continue;
    }
    chunks.push(chunk);
  }
  if (tooLarge) {
    const error = new Error('Request body too large');
    error.code = 'request_too_large';
    throw error;
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    const error = new Error('Invalid JSON request body');
    error.code = 'invalid_json';
    throw error;
  }
}

function sanitizeSessionId(raw) {
  return String(raw || 'demo').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'demo';
}

function getRequestOrigin(request) {
  const explicitOrigin = getRequestHeader(request, 'origin');
  if (explicitOrigin) return getSupportedApplicationOrigin(explicitOrigin);

  const host = getRequestHeader(request, 'host');
  if (!host) return '';
  return getSupportedApplicationOrigin(`http://${host}`)
    || getSupportedApplicationOrigin(`https://${host}`);
}

function getEventStreamCorsHeaders(request) {
  const explicitOrigin = getRequestHeader(request, 'origin');
  if (!explicitOrigin) return {};
  const origin = getSupportedApplicationOrigin(explicitOrigin);
  if (!origin) return null;
  return {
    'Access-Control-Allow-Origin': origin,
    Vary: 'Origin'
  };
}

function getRequestHeader(request, name) {
  const value = request?.headers?.[name] ?? request?.headers?.[name.toLowerCase()] ?? '';
  return Array.isArray(value) ? String(value[0] || '') : String(value || '');
}
