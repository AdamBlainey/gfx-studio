import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { request as httpRequest } from 'node:http';
import { fileURLToPath } from 'node:url';

import {
  CANONICAL_BETA_ORIGIN,
  PLANNED_DEKORUM_ORIGIN
} from '../origin-policy.js';

const REPOSITORY_ROOT = fileURLToPath(new URL('..', import.meta.url));
const DECEPTIVE_ORIGINS = [
  'https://dekorum.mixup.live.example.com',
  'https://gfxstudio.mixup.live.example.com',
  'https://dekorum-mixup.live',
  'https://gfxstudio-mixup.live',
  'http://dekorum.mixup.live',
  'http://gfxstudio.mixup.live',
  'https://evil.example'
];

test('real HTTP boundary exposes planned config and accepts Request Access only from exact approved origins', {
  timeout: 30000
}, async (t) => {
  const server = await startTestServer(t);
  const configResponse = await fetch(`${server.origin}/api/auth/config`);
  const config = await configResponse.json();
  assert.equal(configResponse.status, 200);
  assert.equal(config.publicAppBaseUrl, PLANNED_DEKORUM_ORIGIN);
  assert.equal(config.authRequired, true);
  assert.equal(JSON.stringify(config).includes('secret'), false);

  for (const origin of [CANONICAL_BETA_ORIGIN, PLANNED_DEKORUM_ORIGIN]) {
    const response = await requestJson(server, {
      path: '/api/beta-invites/request',
      method: 'POST',
      headers: { Origin: origin },
      body: { email: 'hostname-readiness@example.test' }
    });
    assert.equal(response.status, 200, origin);
    assert.equal(response.body.ok, true, origin);
  }

  for (const origin of DECEPTIVE_ORIGINS) {
    const response = await requestJson(server, {
      path: '/api/beta-invites/request',
      method: 'POST',
      headers: { Origin: origin },
      body: { email: 'hostname-readiness@example.test' }
    });
    assert.equal(response.status, 403, origin);
    assert.equal(response.body.code, 'origin_not_allowed', origin);
  }

  const forwardedOnly = await requestJson(server, {
    path: '/api/beta-invites/request',
    method: 'POST',
    headers: {
      Host: 'evil.example',
      'X-Forwarded-Host': 'dekorum.mixup.live',
      'X-Forwarded-Proto': 'https'
    },
    body: { email: 'hostname-readiness@example.test' }
  });
  assert.equal(forwardedOnly.status, 403);

  const approvedHost = await requestJson(server, {
    path: '/api/beta-invites/request',
    method: 'POST',
    headers: {
      Host: 'gfxstudio.mixup.live',
      'X-Forwarded-Host': 'evil.example',
      'X-Forwarded-Proto': 'http'
    },
    body: { email: 'hostname-readiness@example.test' }
  });
  assert.equal(approvedHost.status, 200);

  const noCredentialBridge = await requestJson(server, {
    path: '/api/projects',
    headers: { Origin: PLANNED_DEKORUM_ORIGIN }
  });
  assert.equal(noCredentialBridge.status, 401);
  assert.equal(noCredentialBridge.body.code, 'auth_required');
});

test('real session event CORS is exact, bounded, and never wildcarded', {
  timeout: 30000
}, async (t) => {
  const server = await startTestServer(t);

  for (const origin of [CANONICAL_BETA_ORIGIN, PLANNED_DEKORUM_ORIGIN]) {
    const response = await fetch(`${server.origin}/api/sessions/hostname-cors/events?clientId=test`, {
      headers: { Origin: origin }
    });
    assert.equal(response.status, 200, origin);
    assert.equal(response.headers.get('access-control-allow-origin'), origin, origin);
    assert.equal(response.headers.get('access-control-allow-origin') === '*', false, origin);
    await response.body.cancel();
  }

  const sameOrigin = await fetch(`${server.origin}/api/sessions/hostname-cors/events?clientId=same-origin`);
  assert.equal(sameOrigin.status, 200);
  assert.equal(sameOrigin.headers.get('access-control-allow-origin'), null);
  await sameOrigin.body.cancel();

  for (const origin of DECEPTIVE_ORIGINS) {
    const response = await fetch(`${server.origin}/api/sessions/hostname-cors/events?clientId=rejected`, {
      headers: { Origin: origin }
    });
    assert.equal(response.status, 403, origin);
    assert.equal(response.headers.get('access-control-allow-origin'), null, origin);
  }
});

test('current and planned static and Output routes are served without automatic redirects', {
  timeout: 30000
}, async (t) => {
  const server = await startTestServer(t);
  for (const host of ['gfxstudio.mixup.live', 'dekorum.mixup.live']) {
    for (const path of ['/', '/?view=output&session=existing-source']) {
      const response = await requestText(server, {
        path,
        headers: {
          Host: host,
          'X-Forwarded-Host': 'evil.example',
          'X-Forwarded-Proto': 'http'
        }
      });
      assert.equal(response.status, 200, `${host}${path}`);
      assert.equal(response.headers.location, undefined, `${host}${path}`);
      assert.match(response.body, /<title>Dekorum<\/title>/, `${host}${path}`);
    }
  }
});

async function startTestServer(t) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: REPOSITORY_ROOT,
    env: {
      PORT: '0',
      PUBLIC_APP_ENV: 'staging',
      APP_BASE_URL: PLANNED_DEKORUM_ORIGIN,
      AUTH_REQUIRED: 'true',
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

  return { port, origin: `http://127.0.0.1:${port}` };
}

function requestJson(server, options = {}) {
  return request(server, options).then((response) => ({
    ...response,
    body: JSON.parse(response.body || '{}')
  }));
}

function requestText(server, options = {}) {
  return request(server, options);
}

function request(server, options = {}) {
  return new Promise((resolve, reject) => {
    const body = options.body === undefined ? '' : JSON.stringify(options.body);
    const headers = {
      ...(body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } : {}),
      ...options.headers
    };
    const req = httpRequest({
      hostname: '127.0.0.1',
      port: server.port,
      path: options.path || '/',
      method: options.method || 'GET',
      headers
    }, (response) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => resolve({
        status: response.statusCode,
        headers: response.headers,
        body: Buffer.concat(chunks).toString('utf8')
      }));
    });
    req.once('error', reject);
    if (body) req.write(body);
    req.end();
  });
}
