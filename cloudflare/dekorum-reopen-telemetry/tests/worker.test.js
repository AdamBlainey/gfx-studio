import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  WORKER_CONTRACT,
  cleanupInactiveInstallations,
  getInactiveCutoffSeconds,
  handleRequest,
  hashInstallationId,
  isValidPayload
} from '../src/worker.js';

const ORIGIN = 'https://dekorum.mixup.live';
const UUID = '00000000-0000-4000-8000-000000000001';
const NOW_MS = Date.parse('2026-09-15T12:00:00.000Z');

function payload(overrides = {}) {
  return { installation_id: UUID, app_version: '0.1.0', build: '1', tier: 'free', ...overrides };
}

function reopenRequest(body = payload(), options = {}) {
  const headers = new Headers({ Origin: ORIGIN, 'Content-Type': 'application/json', ...(options.headers || {}) });
  const method = options.method || 'POST';
  return new Request(options.url || 'https://telemetry.example/v1/reopen', {
    method,
    headers,
    body: method === 'POST' ? (body instanceof Uint8Array ? body : JSON.stringify(body)) : undefined
  });
}

class FakeD1 {
  constructor() { this.rows = new Map(); this.fail = false; }
  prepare(sql) { return new FakeStatement(this, sql); }
}

class FakeStatement {
  constructor(db, sql) { this.db = db; this.sql = sql; this.args = []; }
  bind(...args) { this.args = args; return this; }
  async run() {
    if (this.db.fail) throw new Error(`fictional private failure ${UUID}`);
    if (/INSERT INTO installation_summaries/.test(this.sql)) {
      const [hash, firstSeen, lastSeen, lastCounted, version, build, tier] = this.args;
      const existing = this.db.rows.get(hash);
      if (!existing) {
        this.db.rows.set(hash, {
          installation_hash: hash, first_seen: firstSeen, last_seen: lastSeen,
          last_counted_reopen: lastCounted, reopen_count: 1,
          last_app_version: version, last_build: build, tier
        });
      } else {
        existing.last_seen = lastSeen;
        existing.last_app_version = version;
        existing.last_build = build;
        existing.tier = tier;
        if (lastSeen - existing.last_counted_reopen >= 60) {
          existing.reopen_count += 1;
          existing.last_counted_reopen = lastSeen;
        }
      }
    } else if (/DELETE FROM installation_summaries/.test(this.sql)) {
      const [cutoff] = this.args;
      for (const [hash, row] of this.db.rows) {
        if (row.last_seen < cutoff) this.db.rows.delete(hash);
      }
    }
    return { success: true };
  }
  async first() {
    if (this.db.fail) throw new Error(`fictional private failure ${UUID}`);
    const rows = [...this.db.rows.values()];
    return {
      unique_installations: rows.length,
      returning_installations: rows.filter((row) => row.reopen_count >= 2).length,
      free_installations: rows.filter((row) => row.tier === 'free').length,
      professional_installations: rows.filter((row) => row.tier === 'professional').length
    };
  }
  async all() {
    if (this.db.fail) throw new Error(`fictional private failure ${UUID}`);
    const grouped = new Map();
    for (const row of this.db.rows.values()) {
      const key = `${row.last_app_version}\0${row.last_build}`;
      const current = grouped.get(key) || { app_version: row.last_app_version, build: row.last_build, installations: 0 };
      current.installations += 1;
      grouped.set(key, current);
    }
    return { results: [...grouped.values()] };
  }
}

test('preflight permits only exact canonical origin, POST, and Content-Type', async () => {
  const request = reopenRequest(null, {
    method: 'OPTIONS',
    headers: {
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'Content-Type'
    }
  });
  const response = await handleRequest(request, {});
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal(response.headers.get('access-control-allow-methods'), 'POST');
  assert.equal(response.headers.get('access-control-allow-credentials'), null);

  for (const headers of [
    { 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'Content-Type' },
    { 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'Content-Type, Authorization' }
  ]) {
    assert.equal((await handleRequest(reopenRequest(null, { method: 'OPTIONS', headers }), {})).status, 400);
  }
});

test('ingestion rejects old, Render, localhost, preview, arbitrary, and absent origins without CORS', async () => {
  for (const origin of [
    'https://gfxstudio.mixup.live', 'https://gfx-studio.onrender.com',
    'http://localhost:8000', 'http://127.0.0.1:8000',
    'https://branch.pages.dev', 'https://arbitrary.example', null
  ]) {
    const headers = { 'Content-Type': 'application/json' };
    if (origin) headers.Origin = origin;
    const request = new Request('https://telemetry.example/v1/reopen', { method: 'POST', headers, body: JSON.stringify(payload()) });
    const response = await handleRequest(request, {});
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  }
});

test('method, credentials, exact content type, and bounded body restrictions fail generically', async () => {
  assert.equal((await handleRequest(reopenRequest(null, { method: 'GET' }), {})).status, 405);
  assert.equal((await handleRequest(reopenRequest(payload(), { url: 'https://telemetry.example/v1/reopen?identity=no' }), {})).status, 400);
  assert.equal((await handleRequest(reopenRequest(payload(), { headers: { Authorization: 'Bearer fictional' } }), {})).status, 400);
  assert.equal((await handleRequest(reopenRequest(payload(), { headers: { Cookie: 'fictional=value' } }), {})).status, 400);
  assert.equal((await handleRequest(reopenRequest(payload(), { headers: { 'Content-Type': 'application/json; charset=utf-8' } }), {})).status, 415);
  assert.equal((await handleRequest(reopenRequest({ value: 'x'.repeat(600) }), {})).status, 413);
});

test('payload validation requires four string fields, UUID v4, and locked release values', () => {
  assert.equal(isValidPayload(payload()), true);
  for (const invalid of [
    null, [], { ...payload(), extra: 'no' }, { ...payload(), tier: 1 },
    { ...payload(), installation_id: 'not-a-uuid' },
    { ...payload(), installation_id: '00000000-0000-3000-8000-000000000001' },
    { ...payload(), app_version: '0.1' }, { ...payload(), app_version: '0.1.1' },
    { ...payload(), build: '01' }, { ...payload(), build: 1 }, { ...payload(), tier: 'professional' }
  ]) assert.equal(isValidPayload(invalid), false);
});

test('malformed JSON and malformed UTF-8 are rejected without parser leakage', async () => {
  const malformedJson = new Request('https://telemetry.example/v1/reopen', {
    method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json' }, body: '{private'
  });
  const malformedUnicode = reopenRequest(new Uint8Array([0xc3, 0x28]));
  for (const request of [malformedJson, malformedUnicode]) {
    const response = await handleRequest(request, {});
    assert.equal(response.status, 400);
    assert.equal(await response.text(), 'Invalid request.');
  }
});

test('write-disable defaults closed while valid ingestion still returns an empty 204', async () => {
  for (const value of [undefined, '', 'false', 'TRUE', '1']) {
    const db = new FakeD1();
    const response = await handleRequest(reopenRequest(), { DB: db, TELEMETRY_WRITES_ENABLED: value }, { nowMs: NOW_MS });
    assert.equal(response.status, 204);
    assert.equal(await response.text(), '');
    assert.equal(db.rows.size, 0);
  }
});

test('valid enabled ingestion stores only product-prefixed SHA-256 hash and summary fields', async () => {
  const db = new FakeD1();
  const response = await handleRequest(reopenRequest(), { DB: db, TELEMETRY_WRITES_ENABLED: 'true' }, { nowMs: NOW_MS });
  assert.equal(response.status, 204);
  assert.equal(await response.text(), '');
  assert.equal(db.rows.size, 1);
  const [hash, row] = [...db.rows.entries()][0];
  assert.equal(hash, await hashInstallationId(UUID));
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.doesNotMatch(JSON.stringify(row), new RegExp(UUID));
  assert.deepEqual(Object.keys(row).sort(), [
    'first_seen', 'installation_hash', 'last_app_version', 'last_build',
    'last_counted_reopen', 'last_seen', 'reopen_count', 'tier'
  ]);
});

test('atomic upsert suppresses same-install requests within 60 seconds and increments at 60 seconds', async () => {
  const db = new FakeD1();
  const env = { DB: db, TELEMETRY_WRITES_ENABLED: 'true' };
  await handleRequest(reopenRequest(), env, { nowMs: NOW_MS });
  await handleRequest(reopenRequest(), env, { nowMs: NOW_MS + 59_000 });
  assert.equal([...db.rows.values()][0].reopen_count, 1);
  assert.equal([...db.rows.values()][0].last_seen, Math.floor((NOW_MS + 59_000) / 1000));
  await handleRequest(reopenRequest(), env, { nowMs: NOW_MS + 60_000 });
  assert.equal([...db.rows.values()][0].reopen_count, 2);
  assert.match(WORKER_CONTRACT.upsertSql, /ON CONFLICT\(installation_hash\) DO UPDATE/);
  assert.match(WORKER_CONTRACT.upsertSql, /reopen_count = CASE/);
});

test('concurrent duplicate requests cannot create rows or increments beyond the atomic suppression rule', async () => {
  const db = new FakeD1();
  const env = { DB: db, TELEMETRY_WRITES_ENABLED: 'true' };
  await Promise.all(Array.from({ length: 12 }, () => handleRequest(reopenRequest(), env, { nowMs: NOW_MS })));
  assert.equal(db.rows.size, 1);
  assert.equal([...db.rows.values()][0].reopen_count, 1);
  await Promise.all(Array.from({ length: 12 }, () => handleRequest(reopenRequest(), env, { nowMs: NOW_MS + 60_000 })));
  assert.equal([...db.rows.values()][0].reopen_count, 2);
});

test('D1 failure is generic and leaks no UUID, hash, SQL, or database detail', async () => {
  const db = new FakeD1();
  db.fail = true;
  const response = await handleRequest(reopenRequest(), { DB: db, TELEMETRY_WRITES_ENABLED: 'true' }, { nowMs: NOW_MS });
  assert.equal(response.status, 503);
  assert.equal(await response.text(), 'Temporarily unavailable.');
});

test('24-month inactivity cutoff retains just-under and exact-threshold rows and deletes older rows idempotently', async () => {
  const db = new FakeD1();
  const cutoff = getInactiveCutoffSeconds(NOW_MS);
  db.rows.set('newer', { last_seen: cutoff + 1 });
  db.rows.set('exact', { last_seen: cutoff });
  db.rows.set('older', { last_seen: cutoff - 1 });
  assert.deepEqual(await cleanupInactiveInstallations({ DB: db }, NOW_MS), { ok: true, cutoff });
  assert.deepEqual([...db.rows.keys()].sort(), ['exact', 'newer']);
  assert.deepEqual(await cleanupInactiveInstallations({ DB: db }, NOW_MS), { ok: true, cutoff });
  assert.deepEqual([...db.rows.keys()].sort(), ['exact', 'newer']);
});

test('metrics require a dedicated token, have no browser CORS, and return only bounded aggregates', async () => {
  const db = new FakeD1();
  const env = { DB: db, TELEMETRY_WRITES_ENABLED: 'true' };
  await handleRequest(reopenRequest(), env, { nowMs: NOW_MS });
  await handleRequest(reopenRequest(), env, { nowMs: NOW_MS + 60_000 });
  const secondUuid = '00000000-0000-4000-8000-000000000002';
  await handleRequest(reopenRequest(payload({ installation_id: secondUuid })), env, { nowMs: NOW_MS });

  const url = 'https://telemetry.example/v1/metrics';
  assert.equal((await handleRequest(new Request(url), { DB: db })).status, 401);
  assert.equal((await handleRequest(new Request(url, { headers: { Authorization: 'Bearer wrong' } }), { DB: db, DEKORUM_METRICS_TOKEN: 'right' })).status, 401);
  const response = await handleRequest(new Request(url, { headers: { Authorization: 'Bearer fictional-metrics-token', Origin: ORIGIN } }), {
    DB: db,
    DEKORUM_METRICS_TOKEN: 'fictional-metrics-token'
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('access-control-allow-origin'), null);
  const data = await response.json();
  assert.deepEqual(data, {
    ok: true,
    unique_installations: 2,
    returning_installations: 1,
    free_installations: 2,
    professional_installations: 0,
    versions: [{ app_version: '0.1.0', build: '1', installations: 2 }]
  });
  assert.doesNotMatch(JSON.stringify(data), /00000000|installation_hash|first_seen|last_seen/);
});

test('metrics database failure is generic and non-ingestion routes inherit no CORS', async () => {
  const db = new FakeD1();
  db.fail = true;
  const response = await handleRequest(new Request('https://telemetry.example/v1/metrics', {
    headers: { Authorization: 'Bearer fictional-metrics-token', Origin: ORIGIN }
  }), { DB: db, DEKORUM_METRICS_TOKEN: 'fictional-metrics-token' });
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('access-control-allow-origin'), null);
  assert.deepEqual(await response.json(), { ok: false, error: 'unavailable' });
  const missing = await handleRequest(new Request('https://telemetry.example/unknown', { headers: { Origin: ORIGIN } }), {});
  assert.equal(missing.status, 404);
  assert.equal(missing.headers.get('access-control-allow-origin'), null);
  const query = await handleRequest(new Request('https://telemetry.example/v1/metrics?detail=true', {
    headers: { Authorization: 'Bearer fictional-metrics-token' }
  }), { DB: db, DEKORUM_METRICS_TOKEN: 'fictional-metrics-token' });
  assert.equal(query.status, 400);
});

test('Worker source and migration contain no raw event, identity, account, invite, Project, or logging storage', () => {
  const source = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../migrations/0001_installation_summaries.sql', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /console\.|request\.cf|user-agent|referer|supabase|auth\.users|beta_invites|project_id|session_id/i);
  assert.doesNotMatch(migration, /event|email|account|invite|project|session|content|ip_address|user_agent|uuid/i);
  assert.match(migration, /installation_hash TEXT PRIMARY KEY/);
  assert.match(migration, /reopen_count INTEGER NOT NULL/);
});
