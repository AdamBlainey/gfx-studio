import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  getAuthBootstrapDecision,
  renderAuthConfigurationStateMarkup,
  resolveAuthConfiguration,
  runAuthBootstrap,
  validatePublicAuthConfig
} from '../auth-bootstrap.js';
import { handleProjectPersistenceRequest } from '../project-persistence.js';
import { PROJECT_REQUEST_MAX_BYTES } from '../request-limits.js';
import { getAuthConfig } from '../supabase-client.js';
import { mountOutputView } from '../views.js';

const AUTH_ENV = {
  PROJECT_PERSISTENCE_ENABLED: 'true',
  AUTH_REQUIRED: 'true',
  BETA_INVITE_REQUIRED: 'true',
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'public-key',
  SUPABASE_SECRET_KEY: 'server-secret'
};

const PUBLIC_CONFIG = {
  authConfigured: false,
  authRequired: false,
  betaInviteRequired: false,
  publicAppEnv: 'local',
  publicAppBaseUrl: 'http://localhost:8000',
  publicSupabaseUrl: null,
  publicSupabaseKey: null,
  status: 'public-preview'
};

const REQUIRED_CONFIG = {
  authConfigured: true,
  authRequired: true,
  betaInviteRequired: true,
  publicAppEnv: 'test',
  publicAppBaseUrl: 'https://gfxstudio.mixup.live',
  publicSupabaseUrl: 'https://example.supabase.co',
  publicSupabaseKey: 'public-key',
  status: 'auth-required'
};

test('protected authoring stays blocked while auth configuration is unresolved', async () => {
  let resolveConfig;
  const configPromise = new Promise((resolve) => {
    resolveConfig = resolve;
  });
  const events = [];
  const bootstrap = runAuthBootstrap({
    isPublicOutput: false,
    loadConfig: () => configPromise,
    onPending: () => events.push('pending'),
    onUnavailable: () => events.push('unavailable'),
    onAuthRequired: () => events.push('auth-required'),
    onPublicAuthoring: () => events.push('authoring')
  });

  assert.deepEqual(events, ['pending']);
  const pendingMarkup = renderAuthConfigurationStateMarkup('pending');
  assert.match(pendingMarkup, /data-auth-config-pending/);
  assert.doesNotMatch(pendingMarkup, /data-gateway-root|data-designer-preview|saved Show|project-name-input/i);

  resolveConfig(PUBLIC_CONFIG);
  const result = await bootstrap;
  assert.equal(result.state, 'public-authoring');
  assert.deepEqual(events, ['pending', 'authoring']);
});

test('rejected non-2xx malformed incomplete and timed-out auth config all fail closed', async () => {
  const rejected = await resolveAuthConfiguration(async () => {
    throw new Error('network detail must remain internal');
  });
  const non2xx = await resolveAuthConfiguration(() => getAuthConfig(async () => ({
    ok: false,
    status: 503,
    async json() {
      return { internal: 'upstream body' };
    }
  }), { force: true }));
  const malformed = await resolveAuthConfiguration(() => getAuthConfig(async () => ({
    ok: true,
    status: 200,
    async json() {
      throw new SyntaxError('invalid json');
    }
  }), { force: true }));
  const incomplete = await resolveAuthConfiguration(async () => ({
    authRequired: false
  }));
  const timedOut = await resolveAuthConfiguration(() => new Promise(() => {}), {
    timeoutMs: 5
  });

  for (const result of [rejected, non2xx, malformed, incomplete, timedOut]) {
    assert.deepEqual(result, {
      ok: false,
      config: null,
      code: 'auth_config_unavailable'
    });
    assert.equal(getAuthBootstrapDecision(false, result), 'config-unavailable');
    assert.equal(JSON.stringify(result).includes('network detail'), false);
    assert.equal(JSON.stringify(result).includes('upstream body'), false);
  }

  const unavailableMarkup = renderAuthConfigurationStateMarkup('unavailable');
  assert.match(unavailableMarkup, /data-auth-config-unavailable/);
  assert.match(unavailableMarkup, /data-auth-config-retry/);
  assert.match(unavailableMarkup, /Access configuration is unavailable/);
  assert.doesNotMatch(unavailableMarkup, /503|invalid json|upstream|SUPABASE|environment variable/i);
});

test('valid explicit public and auth-required config preserve intended bootstrap decisions', async () => {
  assert.equal(validatePublicAuthConfig(PUBLIC_CONFIG), PUBLIC_CONFIG);
  assert.equal(validatePublicAuthConfig(REQUIRED_CONFIG), REQUIRED_CONFIG);
  assert.equal(validatePublicAuthConfig({ ...PUBLIC_CONFIG, authRequired: 'false' }), null);
  assert.equal(validatePublicAuthConfig({ ...PUBLIC_CONFIG, publicAppEnv: '' }), null);
  assert.equal(validatePublicAuthConfig({ ...PUBLIC_CONFIG, status: 'auth-required' }), null);
  assert.equal(validatePublicAuthConfig({ ...PUBLIC_CONFIG, betaInviteRequired: true }), null);
  const unconfiguredRequired = {
    ...REQUIRED_CONFIG,
    authConfigured: false,
    publicSupabaseUrl: null,
    publicSupabaseKey: null,
    status: 'auth-required-unconfigured'
  };
  assert.equal(validatePublicAuthConfig(unconfiguredRequired), unconfiguredRequired);
  assert.equal(validatePublicAuthConfig({ ...REQUIRED_CONFIG, publicSupabaseKey: null }), null);

  const publicEvents = [];
  const publicResult = await runAuthBootstrap({
    isPublicOutput: false,
    loadConfig: async () => PUBLIC_CONFIG,
    onPending: () => publicEvents.push('pending'),
    onPublicAuthoring: () => publicEvents.push('authoring')
  });
  const requiredEvents = [];
  const requiredResult = await runAuthBootstrap({
    isPublicOutput: false,
    loadConfig: async () => REQUIRED_CONFIG,
    onPending: () => requiredEvents.push('pending'),
    onAuthRequired: () => requiredEvents.push('auth-required')
  });

  assert.equal(publicResult.state, 'public-authoring');
  assert.deepEqual(publicEvents, ['pending', 'authoring']);
  assert.equal(requiredResult.state, 'auth-required');
  assert.deepEqual(requiredEvents, ['pending', 'auth-required']);
});

test('auth bootstrap rejects unsupported and malformed public application bases', () => {
  for (const publicAppBaseUrl of [
    'https://evil.example',
    'https://dekorum.mixup.live.example.com',
    'http://dekorum.mixup.live',
    'https://dekorum.mixup.live/path',
    'https://dekorum.mixup.live/?query=1',
    'https://user:password@dekorum.mixup.live',
    ''
  ]) {
    assert.equal(validatePublicAuthConfig({
      ...REQUIRED_CONFIG,
      publicAppBaseUrl
    }), null, publicAppBaseUrl);
  }

  assert.equal(validatePublicAuthConfig({
    ...REQUIRED_CONFIG,
    publicAppBaseUrl: 'https://dekorum.mixup.live'
  })?.publicAppBaseUrl, 'https://dekorum.mixup.live');
});

test('failed auth-config requests are not cached and retry only when requested again', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) throw new Error('first request failed');
    return {
      ok: true,
      status: 200,
      async json() { return PUBLIC_CONFIG; }
    };
  };

  await assert.rejects(getAuthConfig(fetchImpl, { force: true }));
  assert.equal(calls, 1);
  assert.deepEqual(await getAuthConfig(fetchImpl), PUBLIC_CONFIG);
  assert.equal(calls, 2);
});

test('Output bypasses unavailable auth config and remains chromeless render-only markup', async () => {
  let configCalls = 0;
  const events = [];
  const result = await runAuthBootstrap({
    isPublicOutput: true,
    loadConfig: async () => {
      configCalls += 1;
      throw new Error('unavailable');
    },
    onPending: () => events.push('pending'),
    onUnavailable: () => events.push('unavailable'),
    onPublicOutput: () => events.push('output')
  });
  const root = { innerHTML: '', querySelector: () => null };
  mountOutputView(root);

  assert.equal(result.state, 'public-output');
  assert.equal(configCalls, 0);
  assert.deepEqual(events, ['output']);
  assert.match(root.innerHTML, /data-output-root/);
  assert.match(root.innerHTML, /data-surface-section="output-program"/);
  assert.doesNotMatch(root.innerHTML, /auth-shell|data-auth-config|app-topbar|Designer|Operator/);
});

test('Project API rejects missing and invalid bearer tokens before entitlement or project queries', async () => {
  const missing = await callProjectRoute({
    method: 'GET',
    path: '/api/projects',
    requestHeaders: {}
  });
  const invalid = await callProjectRoute({
    method: 'GET',
    path: '/api/projects',
    authError: { message: 'invalid token upstream detail' }
  });

  assert.equal(missing.recorder.status, 401);
  assert.equal(missing.recorder.payload.code, 'auth_required');
  assert.equal(invalid.recorder.status, 401);
  assert.equal(invalid.recorder.payload.code, 'invalid_token');
  assert.equal(missing.supabase.calls.some((call) => call.table === 'beta_invites'), false);
  assert.equal(invalid.supabase.calls.some((call) => call.table === 'beta_invites'), false);
  assert.equal(JSON.stringify(invalid.recorder.payload).includes('upstream'), false);
});

test('Project API denies missing pending revoked expired malformed and failed entitlement safely', async () => {
  const cases = [
    { label: 'missing', inviteRow: null },
    { label: 'pending', inviteRow: invite('pending') },
    { label: 'revoked', inviteRow: invite('revoked') },
    { label: 'expired-status', inviteRow: invite('expired') },
    { label: 'expired-time', inviteRow: invite('invited', '2026-01-01T00:00:00.000Z') },
    { label: 'malformed-expiry', inviteRow: invite('invited', 'not-a-date') },
    { label: 'malformed-email', authUser: { id: 'auth-user-1', email: '' }, inviteRow: invite('invited') },
    { label: 'lookup-failed', inviteError: { message: 'database detail' }, inviteRow: invite('invited') }
  ];

  for (const testCase of cases) {
    const result = await callProjectRoute({
      method: 'GET',
      path: '/api/projects',
      ...testCase
    });
    const serialized = JSON.stringify(result.recorder.payload);
    assert.equal(result.recorder.status, 403, testCase.label);
    assert.deepEqual(result.recorder.payload, {
      ok: false,
      status: 403,
      code: 'project_access_denied',
      message: 'Project access denied.'
    }, testCase.label);
    assert.equal(result.supabase.calls.some((call) => call.table === 'projects'), false, testCase.label);
    assert.equal(/tester@example|pending|revoked|expired|database detail|server-secret/i.test(serialized), false, testCase.label);
  }
});

test('Project API allows invited and accepted entitlement with normalized trusted email', async () => {
  for (const status of ['invited', 'accepted']) {
    const result = await callProjectRoute({
      method: 'GET',
      path: '/api/projects',
      authUser: { id: 'auth-user-1', email: ' TESTER@Example.COM ' },
      inviteRow: invite(status)
    });
    const inviteQuery = result.supabase.calls.find((call) => call.table === 'beta_invites');
    assert.equal(result.recorder.status, 200, status);
    assert.equal(inviteQuery.filters.find((filter) => filter.column === 'email').value, 'tester@example.com');
  }
});

test('every account-owned Project route rechecks entitlement before dispatch', async () => {
  const routes = [
    ['GET', '/api/projects', 200],
    ['POST', '/api/projects', 201],
    ['POST', '/api/projects/import', 201],
    ['GET', '/api/projects/project-one', 200],
    ['PUT', '/api/projects/project-one', 200],
    ['PATCH', '/api/projects/project-one', 200],
    ['GET', '/api/projects/project-one/export', 200]
  ];

  for (const [method, path, expectedStatus] of routes) {
    const allowed = await callProjectRoute({ method, path, inviteRow: invite('invited') });
    assert.equal(allowed.recorder.status, expectedStatus, `${method} ${path}`);
    assert.equal(allowed.supabase.calls.filter((call) => call.table === 'beta_invites').length, 1, `${method} ${path}`);
    assert.equal(allowed.supabase.calls.some((call) => call.table === 'projects'), true, `${method} ${path}`);
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      assert.deepEqual(allowed.bodyReadLimits, [PROJECT_REQUEST_MAX_BYTES], `${method} ${path}`);
    }

    const denied = await callProjectRoute({ method, path, inviteRow: invite('revoked') });
    assert.equal(denied.recorder.status, 403, `${method} ${path}`);
    assert.equal(denied.supabase.calls.filter((call) => call.table === 'beta_invites').length, 1, `${method} ${path}`);
    assert.equal(denied.supabase.calls.some((call) => call.table === 'projects'), false, `${method} ${path}`);
    assert.equal(denied.bodyReads, 0, `${method} ${path}`);
  }
});

test('client identity fields cannot influence entitlement and ownership stays isolated', async () => {
  const denied = await callProjectRoute({
    method: 'POST',
    path: '/api/projects',
    inviteRow: null,
    body: {
      email: 'tester@example.com',
      owner_user_id: 'auth-user-1',
      status: 'accepted',
      project: { name: 'Client claim' }
    }
  });
  assert.equal(denied.recorder.status, 403);
  assert.equal(denied.bodyReads, 0);

  const crossUser = await callProjectRoute({
    method: 'GET',
    path: '/api/projects/project-one',
    inviteRow: invite('accepted'),
    rows: [projectRow({ owner_user_id: 'different-owner' })]
  });
  assert.equal(crossUser.recorder.status, 404);
  assert.equal(crossUser.recorder.payload.code, 'project_not_found');
  assert.equal(JSON.stringify(crossUser.recorder.payload).includes('different-owner'), false);
});

test('public and separately protected server route composition remains unchanged', () => {
  const serverSource = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const projectSource = readFileSync(new URL('../project-persistence.js', import.meta.url), 'utf8');
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

  assert.match(serverSource, /url\.pathname === '\/api\/health'/);
  assert.match(serverSource, /url\.pathname === '\/api\/auth\/config'/);
  assert.match(serverSource, /url\.pathname === '\/api\/beta-invites\/request'/);
  assert.match(serverSource, /url\.pathname === '\/api\/admin\/invite-funnel'/);
  assert.match(serverSource, /validateAdminDashboardRequest/);
  assert.match(projectSource, /checkInviteForAuthenticatedUser/);
  assert.match(projectSource, /project_access_denied/);
  assert.match(appSource, /isPublicOutput: isCurrentRoutePublicOutput\(\)/);
  assert.doesNotMatch(projectSource, /ADMIN_DASHBOARD_TOKEN|RESEND_API_KEY/);
});

function invite(status = 'invited', expiresAt = null) {
  return {
    email: 'tester@example.com',
    status,
    expires_at: expiresAt,
    accepted_at: status === 'accepted' ? '2026-08-01T00:00:00.000Z' : null
  };
}

function projectRow(overrides = {}) {
  return {
    id: 'project-one',
    owner_user_id: 'auth-user-1',
    name: 'Test Show',
    project_json: { name: 'Test Show', savedGraphics: [], operatorSequences: [] },
    schema_version: 1,
    source: 'created',
    created_at: '2026-08-01T00:00:00.000Z',
    updated_at: '2026-08-01T00:00:00.000Z',
    last_opened_at: null,
    archived_at: null,
    document_bytes: 100,
    ...overrides
  };
}

async function callProjectRoute(options = {}) {
  const recorder = { status: null, payload: null };
  const supabase = createProjectSupabase(options);
  let bodyReads = 0;
  const bodyReadLimits = [];
  await handleProjectPersistenceRequest({
    method: options.method || 'GET',
    headers: options.requestHeaders || { authorization: 'Bearer test-token' }
  }, {}, new URL(`http://localhost${options.path || '/api/projects'}`), {
    env: AUTH_ENV,
    supabaseClient: supabase,
    sendJson(_response, status, payload) {
      recorder.status = status;
      recorder.payload = payload;
      return payload;
    },
    async readJsonBody(_request, maxBytes) {
      bodyReads += 1;
      bodyReadLimits.push(maxBytes);
      return options.body || {
        name: 'Test Show',
        project: { name: 'Test Show', savedGraphics: [], operatorSequences: [] },
        archived: true
      };
    }
  });
  return {
    recorder,
    supabase,
    bodyReadLimits,
    get bodyReads() { return bodyReads; }
  };
}

function createProjectSupabase(options = {}) {
  const calls = [];
  const rows = options.rows || [projectRow()];
  const inviteRow = Object.hasOwn(options, 'inviteRow') ? options.inviteRow : invite('invited');

  function from(table) {
    const builder = {
      table,
      filters: [],
      insertPayload: null,
      updatePayload: null,
      select() {
        return this;
      },
      eq(column, value) {
        this.filters.push({ column, value });
        return this;
      },
      is(column, value) {
        this.filters.push({ column, value });
        return this;
      },
      insert(payload) {
        this.insertPayload = payload;
        return this;
      },
      update(payload) {
        this.updatePayload = payload;
        return this;
      },
      async order() {
        return { data: rows, error: null };
      },
      async single() {
        return {
          data: projectRow({ id: 'project-created', ...this.insertPayload }),
          error: null
        };
      },
      async maybeSingle() {
        if (table === 'beta_invites') {
          return { data: inviteRow, error: options.inviteError || null };
        }
        const id = this.filters.find((filter) => filter.column === 'id')?.value;
        const owner = this.filters.find((filter) => filter.column === 'owner_user_id')?.value;
        const row = rows.find((candidate) => (
          (!id || candidate.id === id) && (!owner || candidate.owner_user_id === owner)
        ));
        return { data: row ? { ...row, ...this.updatePayload } : null, error: null };
      }
    };
    calls.push(builder);
    return builder;
  }

  return {
    calls,
    auth: {
      async getUser() {
        if (options.authError) return { data: { user: null }, error: options.authError };
        return {
          data: {
            user: options.authUser || { id: 'auth-user-1', email: 'tester@example.com' }
          },
          error: null
        };
      }
    },
    from
  };
}
