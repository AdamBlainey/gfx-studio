import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createDefaultSession, repairSessionState } from './session-model.js';
import { applyGameAction } from './game-logic.js';
import { applySportAction } from './sport-modules.js';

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
const trace = (...args) => console.log('[gfx-trace][server]', ...args);

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);

    if (url.pathname === '/api/health') {
      return sendJson(response, 200, { ok: true });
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

async function handleSessionRequest(request, response, url) {
  const segments = url.pathname.split('/').filter(Boolean);
  const sessionId = sanitizeSessionId(segments[2] || 'demo');

  if (segments[3] === 'events' && request.method === 'GET') {
    return openEventStream(response, sessionId, url.searchParams.get('clientId') || '');
  }

  if (request.method === 'GET' && segments.length === 3) {
    const entry = getOrCreateSession(sessionId);
    return sendJson(response, 200, {
      revision: entry.revision,
      state: entry.state
    });
  }

  if (request.method === 'PATCH' && segments.length === 4 && segments[3] === 'layout') {
    const body = await readJsonBody(request);
    const entry = getOrCreateSession(sessionId);
    const clientRevision = Number(body?.revision);
    trace('layout request received', {
      sessionId,
      revisionBefore: entry.revision,
      clientRevision,
      body
    });

    if (!Number.isFinite(clientRevision) || clientRevision !== entry.revision) {
      return sendJson(response, 409, {
        error: 'Layout patch revision mismatch',
        revision: entry.revision,
        state: entry.state
      });
    }

    const patch = sanitizeLayoutPatch(body?.patch);
    const now = Date.now();

    entry.revision += 1;
    entry.state = repairSessionState({
      ...entry.state,
      meta: {
        ...entry.state.meta,
        ...(patch.meta || {})
      },
      layout: patch.layout || entry.state.layout,
      ui: patch.ui || entry.state.ui
    }, sessionId);
    entry.state.meta.updatedAt = now;
    trace('layout request applied', {
      sessionId,
      revisionBefore: entry.revision - 1,
      revisionAfter: entry.revision
    });

    broadcastSession(sessionId, {
      clientId: String(body?.clientId || ''),
      revision: entry.revision,
      state: entry.state
    });

    return sendJson(response, 200, {
      revision: entry.revision,
      state: entry.state
    });
  }

  if (request.method === 'POST' && segments.length === 4 && segments[3] === 'game-actions') {
    const body = await readJsonBody(request);
    const entry = getOrCreateSession(sessionId);
    const now = Date.now();
    trace('game action received', {
      sessionId,
      revisionBefore: entry.revision,
      action: body?.action
    });
    const applied = applyGameAction(entry.state, body?.action, now);
    trace('game action reducer result', {
      sessionId,
      revisionBefore: entry.revision,
      applied,
      action: body?.action
    });

    if (!applied) {
      return sendJson(response, 400, { error: 'Game action rejected' });
    }

    entry.revision += 1;
    entry.state = repairSessionState(entry.state, sessionId);
    entry.state.meta.updatedAt = now;
    trace('game action applied', {
      sessionId,
      revisionBefore: entry.revision - 1,
      revisionAfter: entry.revision,
      action: body?.action
    });

    broadcastSession(sessionId, {
      clientId: String(body?.clientId || ''),
      revision: entry.revision,
      state: entry.state
    });

    return sendJson(response, 200, {
      revision: entry.revision,
      state: entry.state
    });
  }

  if (request.method === 'POST' && segments.length === 4 && segments[3] === 'sport-actions') {
    const body = await readJsonBody(request);
    const entry = getOrCreateSession(sessionId);
    trace('sport action received', {
      sessionId,
      revisionBefore: entry.revision,
      action: body?.action
    });
    const applied = applySportAction(entry.state, body?.action, Date.now());
    trace('sport action reducer result', {
      sessionId,
      revisionBefore: entry.revision,
      applied,
      action: body?.action
    });

    if (!applied) {
      return sendJson(response, 400, { error: 'Sport action rejected' });
    }

    entry.revision += 1;
    entry.state = repairSessionState(entry.state, sessionId);
    entry.state.meta.updatedAt = Date.now();
    trace('sport action applied', {
      sessionId,
      revisionBefore: entry.revision - 1,
      revisionAfter: entry.revision,
      action: body?.action
    });

    broadcastSession(sessionId, {
      clientId: String(body?.clientId || ''),
      revision: entry.revision,
      state: entry.state
    });

    return sendJson(response, 200, {
      revision: entry.revision,
      state: entry.state
    });
  }

  if (request.method === 'PUT' && segments.length === 3) {
    const entry = getOrCreateSession(sessionId);
    return sendJson(response, 405, {
      error: 'Full session overwrite disabled during stabilization',
      revision: entry.revision,
      state: entry.state
    });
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
  response.write(`event: session\n`);
  response.write(`data: ${JSON.stringify({ clientId: '', revision: entry.revision, state: entry.state })}\n\n`);

  const keepAlive = setInterval(() => {
    response.write(': keepalive\n\n');
  }, 15000);

  response.on('close', () => {
    clearInterval(keepAlive);
    listeners.delete(subscriber);
    if (!listeners.size) subscribers.delete(sessionId);
  });
}

function broadcastSession(sessionId, payload) {
  const listeners = subscribers.get(sessionId);
  if (!listeners?.size) return;

  const message = `event: session\ndata: ${JSON.stringify(payload)}\n\n`;
  listeners.forEach(({ response }) => {
    response.write(message);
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

async function readJsonBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function sanitizeSessionId(raw) {
  return String(raw || 'demo').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'demo';
}

function sanitizeLayoutPatch(rawPatch) {
  const patch = rawPatch && typeof rawPatch === 'object' ? rawPatch : {};
  return {
    meta: sanitizeLayoutMetaPatch(patch.meta),
    layout: patch.layout && typeof patch.layout === 'object' ? patch.layout : null,
    ui: patch.ui && typeof patch.ui === 'object' ? patch.ui : null
  };
}

function sanitizeLayoutMetaPatch(rawMeta) {
  if (!rawMeta || typeof rawMeta !== 'object') return {};
  const meta = {};
  if (typeof rawMeta.layoutName === 'string') {
    meta.layoutName = rawMeta.layoutName;
  }
  return meta;
}
