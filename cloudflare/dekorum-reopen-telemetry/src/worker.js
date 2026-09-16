const ALLOWED_ORIGIN = 'https://dekorum.mixup.live';
const RELEASE = Object.freeze({ app_version: '0.1.0', build: '1', tier: 'free' });
const HASH_PREFIX = 'dekorum-reopen-v1:';
const MAX_BODY_BYTES = 512;
const SUPPRESSION_SECONDS = 60;
const MAX_VERSION_ROWS = 100;
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const UPSERT_INSTALLATION_SQL = `
  INSERT INTO installation_summaries (
    installation_hash,
    first_seen,
    last_seen,
    last_counted_reopen,
    reopen_count,
    last_app_version,
    last_build,
    tier
  ) VALUES (?, ?, ?, ?, 1, ?, ?, ?)
  ON CONFLICT(installation_hash) DO UPDATE SET
    last_seen = excluded.last_seen,
    last_app_version = excluded.last_app_version,
    last_build = excluded.last_build,
    tier = excluded.tier,
    reopen_count = CASE
      WHEN excluded.last_seen - installation_summaries.last_counted_reopen >= ${SUPPRESSION_SECONDS}
      THEN installation_summaries.reopen_count + 1
      ELSE installation_summaries.reopen_count
    END,
    last_counted_reopen = CASE
      WHEN excluded.last_seen - installation_summaries.last_counted_reopen >= ${SUPPRESSION_SECONDS}
      THEN excluded.last_seen
      ELSE installation_summaries.last_counted_reopen
    END
`;

const SUMMARY_SQL = `
  SELECT
    COUNT(*) AS unique_installations,
    SUM(CASE WHEN reopen_count >= 2 THEN 1 ELSE 0 END) AS returning_installations,
    SUM(CASE WHEN tier = 'free' THEN 1 ELSE 0 END) AS free_installations,
    SUM(CASE WHEN tier = 'professional' THEN 1 ELSE 0 END) AS professional_installations
  FROM installation_summaries
`;

const VERSION_SQL = `
  SELECT
    last_app_version AS app_version,
    last_build AS build,
    COUNT(*) AS installations
  FROM installation_summaries
  GROUP BY last_app_version, last_build
  ORDER BY installations DESC, app_version ASC, build ASC
  LIMIT ${MAX_VERSION_ROWS}
`;

export default {
  fetch(request, env) {
    return handleRequest(request, env);
  },
  scheduled(event, env, ctx) {
    ctx.waitUntil(cleanupInactiveInstallations(env, event.scheduledTime));
  }
};

export async function handleRequest(request, env = {}, options = {}) {
  const url = new URL(request.url);
  if (url.pathname === '/v1/reopen') {
    if (url.search) return request.headers.get('Origin') === ALLOWED_ORIGIN
      ? corsResponse(400, 'Invalid request.')
      : genericResponse(403, 'Request rejected.');
    return handleReopen(request, env, options);
  }
  if (url.pathname === '/v1/metrics') {
    if (url.search) return genericResponse(400, 'Invalid request.');
    return handleMetrics(request, env);
  }
  return genericResponse(404, 'Not found.');
}

export async function handleReopen(request, env = {}, options = {}) {
  const origin = request.headers.get('Origin');
  if (origin !== ALLOWED_ORIGIN) return genericResponse(403, 'Request rejected.');
  if (request.method === 'OPTIONS') return handlePreflight(request);
  if (request.method !== 'POST') return corsResponse(405, 'Method not allowed.');
  if (request.headers.has('Authorization') || request.headers.has('Cookie')) {
    return corsResponse(400, 'Invalid request.');
  }
  if (request.headers.get('Content-Type') !== 'application/json') {
    return corsResponse(415, 'Invalid request.');
  }

  const lengthHeader = request.headers.get('Content-Length');
  if (lengthHeader !== null) {
    const contentLength = Number(lengthHeader);
    if (!Number.isSafeInteger(contentLength) || contentLength < 0 || contentLength > MAX_BODY_BYTES) {
      return corsResponse(413, 'Invalid request.');
    }
  }

  let bytes;
  try {
    bytes = new Uint8Array(await request.arrayBuffer());
  } catch {
    return corsResponse(400, 'Invalid request.');
  }
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_BODY_BYTES) return corsResponse(413, 'Invalid request.');

  let payload;
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    payload = JSON.parse(text);
  } catch {
    return corsResponse(400, 'Invalid request.');
  }
  if (!isValidPayload(payload)) return corsResponse(400, 'Invalid request.');

  if (env.TELEMETRY_WRITES_ENABLED !== 'true') return emptyCorsResponse();
  if (!env.DB?.prepare) return corsResponse(503, 'Temporarily unavailable.');

  try {
    const installationHash = await hashInstallationId(payload.installation_id);
    const nowSeconds = Math.floor(Number(options.nowMs ?? Date.now()) / 1000);
    await env.DB.prepare(UPSERT_INSTALLATION_SQL).bind(
      installationHash,
      nowSeconds,
      nowSeconds,
      nowSeconds,
      payload.app_version,
      payload.build,
      payload.tier
    ).run();
    return emptyCorsResponse();
  } catch {
    return corsResponse(503, 'Temporarily unavailable.');
  }
}

export function handlePreflight(request) {
  const requestedMethod = request.headers.get('Access-Control-Request-Method');
  const requestedHeaders = (request.headers.get('Access-Control-Request-Headers') || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  if (requestedMethod !== 'POST' || requestedHeaders.length !== 1 || requestedHeaders[0] !== 'content-type') {
    return corsResponse(400, 'Invalid request.');
  }
  return new Response(null, {
    status: 204,
    headers: corsHeaders({
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '600'
    })
  });
}

export function isValidPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
  const keys = Object.keys(payload).sort();
  const expected = ['app_version', 'build', 'installation_id', 'tier'];
  if (keys.length !== expected.length || keys.some((key, index) => key !== expected[index])) return false;
  if (!Object.values(payload).every((value) => typeof value === 'string')) return false;
  return payload.installation_id.length === 36
    && UUID_V4_PATTERN.test(payload.installation_id)
    && payload.app_version.length <= 20
    && /^\d+\.\d+\.\d+$/.test(payload.app_version)
    && payload.app_version === RELEASE.app_version
    && payload.build.length <= 20
    && /^\d+$/.test(payload.build)
    && payload.build === RELEASE.build
    && payload.tier.length <= 20
    && payload.tier === RELEASE.tier;
}

export async function hashInstallationId(installationId) {
  const bytes = new TextEncoder().encode(`${HASH_PREFIX}${installationId.toLowerCase()}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function handleMetrics(request, env = {}) {
  if (request.method !== 'GET') return genericResponse(405, 'Method not allowed.');
  const configuredToken = typeof env.DEKORUM_METRICS_TOKEN === 'string' ? env.DEKORUM_METRICS_TOKEN : '';
  const suppliedToken = readBearerToken(request.headers.get('Authorization'));
  if (!configuredToken || !suppliedToken || !constantTimeEqual(configuredToken, suppliedToken)) {
    return genericResponse(401, 'Unauthorized.');
  }
  if (!env.DB?.prepare) return genericJsonError(503);

  try {
    const [summary, versionsResult] = await Promise.all([
      env.DB.prepare(SUMMARY_SQL).first(),
      env.DB.prepare(VERSION_SQL).all()
    ]);
    const payload = {
      ok: true,
      unique_installations: normalizeCount(summary?.unique_installations),
      returning_installations: normalizeCount(summary?.returning_installations),
      free_installations: normalizeCount(summary?.free_installations),
      professional_installations: normalizeCount(summary?.professional_installations),
      versions: (Array.isArray(versionsResult?.results) ? versionsResult.results : []).slice(0, MAX_VERSION_ROWS).map((row) => ({
        app_version: typeof row.app_version === 'string' ? row.app_version : '',
        build: typeof row.build === 'string' ? row.build : '',
        installations: normalizeCount(row.installations)
      }))
    };
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
      }
    });
  } catch {
    return genericJsonError(503);
  }
}

export async function cleanupInactiveInstallations(env = {}, nowMs = Date.now()) {
  if (!env.DB?.prepare) return { ok: false };
  const cutoff = getInactiveCutoffSeconds(nowMs);
  try {
    await env.DB.prepare('DELETE FROM installation_summaries WHERE last_seen < ?').bind(cutoff).run();
    return { ok: true, cutoff };
  } catch {
    return { ok: false };
  }
}

export function getInactiveCutoffSeconds(nowMs) {
  const cutoff = new Date(Number(nowMs));
  cutoff.setUTCMonth(cutoff.getUTCMonth() - 24);
  return Math.floor(cutoff.getTime() / 1000);
}

function emptyCorsResponse() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

function corsResponse(status, message) {
  return new Response(message, { status, headers: corsHeaders() });
}

function corsHeaders(additional = {}) {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    Vary: 'Origin',
    'Cache-Control': 'no-store',
    ...additional
  };
}

function genericResponse(status, message) {
  return new Response(message, { status, headers: { 'Cache-Control': 'no-store' } });
}

function genericJsonError(status) {
  return new Response(JSON.stringify({ ok: false, error: 'unavailable' }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}

function readBearerToken(header) {
  if (typeof header !== 'string' || !header.startsWith('Bearer ')) return '';
  return header.slice(7);
}

function constantTimeEqual(left, right) {
  const leftBytes = new TextEncoder().encode(left);
  const rightBytes = new TextEncoder().encode(right);
  const length = Math.max(leftBytes.length, rightBytes.length);
  let mismatch = leftBytes.length ^ rightBytes.length;
  for (let index = 0; index < length; index += 1) {
    mismatch |= (leftBytes[index] || 0) ^ (rightBytes[index] || 0);
  }
  return mismatch === 0;
}

function normalizeCount(value) {
  const count = Number(value);
  return Number.isSafeInteger(count) && count >= 0 ? count : 0;
}

export const WORKER_CONTRACT = Object.freeze({
  allowedOrigin: ALLOWED_ORIGIN,
  release: RELEASE,
  hashPrefix: HASH_PREFIX,
  maxBodyBytes: MAX_BODY_BYTES,
  suppressionSeconds: SUPPRESSION_SECONDS,
  returningThreshold: 2,
  maxVersionRows: MAX_VERSION_ROWS,
  upsertSql: UPSERT_INSTALLATION_SQL
});
