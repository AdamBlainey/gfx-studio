import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createDefaultSession, repairSessionState } from './session-model.js';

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

  if (request.method === 'PUT' && segments.length === 3) {
    const body = await readJsonBody(request);
    const entry = getOrCreateSession(sessionId);
    entry.revision += 1;
    entry.state = repairSessionState(body?.state, sessionId);
    entry.state.meta.updatedAt = Date.now();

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
