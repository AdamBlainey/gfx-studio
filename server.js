import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { applyGraphicsAction } from './graphics-actions.js';
import { handleProjectPersistenceRequest } from './project-persistence.js';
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
  try {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);

    if (url.pathname === '/api/health') {
      return sendJson(response, 200, { ok: true });
    }

    if (url.pathname === '/api/auth/config' && request.method === 'GET') {
      return sendJson(response, 200, getPublicSupabaseConfig());
    }

    if (url.pathname === '/api/beta-invites/check') {
      return sendBetaInviteCheckResponse(request, response);
    }

    if (url.pathname === '/api/beta-invites/request') {
      return sendBetaInviteRequestResponse(request, response);
    }

    if (url.pathname === '/api/admin/invite-funnel') {
      return sendAdminInviteFunnelResponse(request, response);
    }

    if (url.pathname === '/api/projects' || url.pathname.startsWith('/api/projects/')) {
      return handleProjectPersistenceRequest(request, response, url, {
        sendJson,
        readJsonBody
      });
    }

    if (url.pathname.startsWith('/api/sessions/')) {
      return handleSessionRequest(request, response, url);
    }

    return serveStatic(request, response, url);
  } catch (error) {
    console.error(error);
    return sendJson(response, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`GFX Studio server listening on http://localhost:${PORT}`);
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
      origin: getRequestOrigin(request)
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
    return openEventStream(response, sessionId, url.searchParams.get('clientId') || '');
  }

  if (request.method === 'GET' && segments.length === 3) {
    const entry = getOrCreateSession(sessionId);
    return sendSession(response, entry);
  }

  if (request.method === 'PATCH' && segments.length === 4 && segments[3] === 'state') {
    const body = await readJsonBody(request);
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
    const body = await readJsonBody(request);
    const entry = getOrCreateSession(sessionId);
    const applied = applyGraphicsAction(entry.state, body?.action);

    if (!applied) {
      return sendJson(response, 400, { error: 'Action rejected' });
    }

    entry.revision += 1;
    entry.state = repairSessionState(entry.state, sessionId);
    entry.state.meta.updatedAt = Date.now();
    broadcastSession(sessionId, body?.clientId, entry);
    return sendSession(response, entry);
  }

  if (request.method === 'POST' && segments.length === 4 && segments[3] === 'reset') {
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

function openEventStream(response, sessionId, clientId) {
  response.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'Access-Control-Allow-Origin': '*'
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

function sendSession(response, entry) {
  return sendJson(response, 200, {
    revision: entry.revision,
    state: entry.state
  });
}

async function serveStatic(request, response, url) {
  const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
  const safePath = path.normalize(path.join(ROOT_DIR, pathname));

  if (!safePath.startsWith(ROOT_DIR)) {
    return sendJson(response, 403, { error: 'Forbidden' });
  }

  try {
    const file = await readFile(safePath);
    const ext = path.extname(safePath);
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

async function readJsonBody(request, maxBytes = 1024 * 1024) {
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > maxBytes) throw new Error('Request body too large');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function sanitizeSessionId(raw) {
  return String(raw || 'demo').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'demo';
}

function getRequestOrigin(request) {
  const origin = request?.headers?.origin || request?.headers?.Origin || '';
  if (origin) return origin;
  const host = request?.headers?.host || request?.headers?.Host || '';
  return host ? `https://${host}` : '';
}
