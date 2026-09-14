import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  CANONICAL_BETA_ORIGIN,
  LOCAL_DEVELOPMENT_ORIGIN,
  PLANNED_DEKORUM_ORIGIN
} from '../origin-policy.js';

import {
  checkInviteForAuthenticatedUser,
  createAccessRequestNotificationPayload,
  evaluateInviteForUser,
  formatInviteFunnelRow,
  getAuthContext,
  getBearerToken,
  getDisabledProjectPersistencePayload,
  getInviteFunnelAdminPayload,
  getPublicSupabaseConfig,
  getSupabaseServerConfig,
  getInviteFunnelCounts,
  isSupabaseConfigured,
  normalizeBetaInviteRequest,
  normalizeInviteEmail,
  sendAccessRequestNotification,
  shouldSendAccessRequestNotification,
  submitBetaInviteRequest,
  validateAdminDashboardRequest
} from '../supabase-config.js';
import {
  checkBetaInviteStatus,
  checkDisabledProjectPersistence,
  createBrowserSupabaseClient,
  getAccessToken,
  getAuthConfig,
  getCurrentSession,
  normalizeAuthEmail,
  normalizeSupabaseAuthCallbackLocation,
  normalizeSupabaseAuthHash,
  requestBetaInviteAccess,
  requestMagicLink,
  signOut
} from '../supabase-client.js';
import {
  createProjectApiClient,
  getProjectApiStatusMessage,
  isProjectPersistenceFallback
} from '../project-api-client.js';

test('Supabase public config never exposes server-only secret key', () => {
  const env = {
    SUPABASE_URL: 'https://your-project-ref.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_placeholder',
    SUPABASE_SECRET_KEY: 'sb_secret_your_server_only_secret_key',
    AUTH_REQUIRED: 'true',
    BETA_INVITE_REQUIRED: 'true',
    PUBLIC_APP_ENV: 'test',
    ACCESS_REQUEST_NOTIFY_ENABLED: 'true',
    ACCESS_REQUEST_NOTIFY_TO: 'notify@example.com',
    ACCESS_REQUEST_NOTIFY_FROM: 'GFX Studio <notifications@mixup.live>',
    RESEND_API_KEY: 're_server_only_key'
  };

  const serverConfig = getSupabaseServerConfig(env);
  const publicConfig = getPublicSupabaseConfig(env);

  assert.equal(serverConfig.secretKey, 'sb_secret_your_server_only_secret_key');
  assert.equal(publicConfig.authConfigured, true);
  assert.equal(publicConfig.authRequired, true);
  assert.equal(publicConfig.betaInviteRequired, true);
  assert.equal(publicConfig.publicAppBaseUrl, 'http://localhost:8000');
  assert.equal(publicConfig.publicSupabaseUrl, 'https://your-project-ref.supabase.co');
  assert.equal(publicConfig.publicSupabaseKey, 'sb_publishable_placeholder');
  assert.equal(JSON.stringify(publicConfig).includes('sb_secret_your_server_only_secret_key'), false);
  assert.equal('secretKey' in publicConfig, false);
  assert.equal('SUPABASE_SECRET_KEY' in publicConfig, false);
  assert.equal('RESEND_API_KEY' in publicConfig, false);
  assert.equal('ACCESS_REQUEST_NOTIFY_TO' in publicConfig, false);
  assert.equal('ACCESS_REQUEST_NOTIFY_FROM' in publicConfig, false);
  assert.equal(JSON.stringify(publicConfig).includes('notify@example.com'), false);
  assert.equal(JSON.stringify(publicConfig).includes('notifications@mixup.live'), false);
});

test('hosted public base defaults to the current canonical origin and accepts planned Dekorum configuration', () => {
  const current = getSupabaseServerConfig({ PUBLIC_APP_ENV: 'staging' });
  const planned = getSupabaseServerConfig({
    PUBLIC_APP_ENV: 'staging',
    APP_BASE_URL: PLANNED_DEKORUM_ORIGIN
  });
  const local = getSupabaseServerConfig({ PUBLIC_APP_ENV: 'local' });

  assert.equal(current.appBaseUrl, CANONICAL_BETA_ORIGIN);
  assert.equal(current.appBaseUrlConfigured, false);
  assert.equal(current.appBaseUrlValid, true);
  assert.equal(planned.appBaseUrl, PLANNED_DEKORUM_ORIGIN);
  assert.equal(planned.appBaseUrlConfigured, true);
  assert.equal(planned.appBaseUrlValid, true);
  assert.equal(getPublicSupabaseConfig({
    PUBLIC_APP_ENV: 'staging',
    APP_BASE_URL: PLANNED_DEKORUM_ORIGIN
  }).publicAppBaseUrl, PLANNED_DEKORUM_ORIGIN);
  assert.equal(local.appBaseUrl, LOCAL_DEVELOPMENT_ORIGIN);
});

test('explicit invalid application base configuration fails closed without fallback', () => {
  for (const value of [
    'https://evil.example',
    'http://gfxstudio.mixup.live',
    'http://dekorum.mixup.live',
    'https://dekorum.mixup.live/path',
    'https://dekorum.mixup.live/?query=1',
    'https://dekorum.mixup.live/#fragment',
    'https://user:password@dekorum.mixup.live',
    'not a url',
    ''
  ]) {
    const config = getSupabaseServerConfig({
      PUBLIC_APP_ENV: 'staging',
      APP_BASE_URL: value
    });
    assert.equal(config.appBaseUrlConfigured, true, value);
    assert.equal(config.appBaseUrlValid, false, value);
    assert.equal(config.appBaseUrl, '', value);
    assert.equal(getPublicSupabaseConfig({
      PUBLIC_APP_ENV: 'staging',
      APP_BASE_URL: value
    }).publicAppBaseUrl, '', value);
  }
});

test('Missing Supabase env keeps public preview safe when auth is disabled', () => {
  const publicConfig = getPublicSupabaseConfig({});
  const disabledPayload = getDisabledProjectPersistencePayload({});

  assert.equal(isSupabaseConfigured({}), false);
  assert.equal(publicConfig.authConfigured, false);
  assert.equal(publicConfig.authRequired, false);
  assert.equal(publicConfig.status, 'public-preview');
  assert.equal(disabledPayload.status, 'disabled');
  assert.match(disabledPayload.message, /disabled for the public preview/);
});

test('AUTH_REQUIRED true without config produces safe unconfigured auth state', () => {
  const publicConfig = getPublicSupabaseConfig({ AUTH_REQUIRED: 'true' });

  assert.equal(publicConfig.authRequired, true);
  assert.equal(publicConfig.authConfigured, false);
  assert.equal(publicConfig.status, 'auth-required-unconfigured');
  assert.equal(publicConfig.publicSupabaseUrl, null);
  assert.equal(publicConfig.publicSupabaseKey, null);
});

test('Supabase env example uses placeholders and keeps env files ignored', () => {
  const envExample = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
  const gitignore = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');

  assert.match(envExample, /SUPABASE_URL=https:\/\/your-project-ref\.supabase\.co/);
  assert.match(envExample, /SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_publishable_key/);
  assert.match(envExample, /SUPABASE_SECRET_KEY=sb_secret_your_server_only_secret_key/);
  assert.match(envExample, /AUTH_REQUIRED=false/);
  assert.match(envExample, /PROJECT_PERSISTENCE_ENABLED=false/);
  assert.match(envExample, /ADMIN_DASHBOARD_TOKEN=replace-with-private-admin-token/);
  assert.match(envExample, /ACCESS_REQUEST_NOTIFY_ENABLED=false/);
  assert.match(envExample, /ACCESS_REQUEST_NOTIFY_TO=beta@mixup\.live/);
  assert.match(envExample, /ACCESS_REQUEST_NOTIFY_FROM=GFX Studio <notifications@mixup\.live>/);
  assert.match(envExample, /RESEND_API_KEY=re_server_only_resend_api_key/);
  assert.match(envExample, /Never commit a real `\.env` file/);
  assert.match(envExample, /server-only/);
  assert.match(gitignore, /^\.env$/m);
  assert.match(gitignore, /^\.env\.\*$/m);
  assert.match(gitignore, /^!\.env\.example$/m);
  assert.match(gitignore, /^node_modules\/$/m);
});

test('Supabase schema draft includes project ownership RLS and invite safety', () => {
  const schema = readFileSync(
    new URL('../supabase/migrations/0001_auth_projects.sql', import.meta.url),
    'utf8'
  );

  assert.match(schema, /create table if not exists beta_invites/i);
  assert.match(schema, /create table if not exists projects/i);
  assert.match(schema, /alter table beta_invites enable row level security/i);
  assert.match(schema, /alter table projects enable row level security/i);
  assert.match(schema, /owner_user_id uuid not null references auth\.users\(id\)/i);
  assert.match(schema, /owner_user_id = auth\.uid\(\)/);
  assert.match(schema, /Do not add a broad client SELECT policy on beta_invites/);
  assert.doesNotMatch(schema, new RegExp('sb_' + 'secret_'));

  const requestMigration = readFileSync(
    new URL('../supabase/migrations/0002_beta_invite_requests.sql', import.meta.url),
    'utf8'
  );
  assert.match(requestMigration, /'pending'/);
  assert.match(requestMigration, /grant select, insert on table public\.beta_invites to service_role/);
  assert.match(requestMigration, /Do not grant beta_invites read access to anon or authenticated/);
});

test('Pass 14B Project persistence migration grants API roles without anon access', () => {
  const migration = readFileSync(
    new URL('../supabase/migrations/0003_project_persistence_foundation.sql', import.meta.url),
    'utf8'
  );

  assert.match(migration, /alter table public\.projects enable row level security/);
  assert.match(migration, /owner_user_id = auth\.uid\(\)/);
  assert.match(migration, /grant usage on schema public to service_role/);
  assert.match(migration, /grant select, insert, update, delete on table public\.projects to service_role/);
  assert.match(migration, /grant usage on schema public to authenticated/);
  assert.match(migration, /grant select, insert, update, delete on table public\.projects to authenticated/);
  assert.match(migration, /service_role[\s\S]*server-only[\s\S]*bypasses RLS/);
  assert.match(migration, /notify pgrst, 'reload schema'/);
  assert.doesNotMatch(migration, /grant .*public\.projects to anon/);
});

test('Server and client auth spike stay gated and do not expose secrets', () => {
  const serverSource = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');

  assert.match(serverSource, /\/api\/auth\/config/);
  assert.match(serverSource, /\/api\/projects/);
  assert.match(serverSource, /handleProjectPersistenceRequest/);
  assert.match(appSource, /getAuthConfig/);
  assert.match(appSource, /runAuthBootstrap/);
  assert.match(appSource, /onAuthRequired: \(authConfig\) => renderAuthGate\(authConfig\)/);
  assert.match(appSource, /onUnavailable: renderAuthConfigurationUnavailable/);
  assert.match(appSource, /view-auth/);
  assert.match(readme, /auth and Project persistence spike is intentionally feature-gated/);
  assert.match(readme, /No real secrets are committed/);
  assert.match(readme, /public preview remains export-only unless auth is explicitly enabled/);
  assert.match(risks, /Auth\/Persistence Spike Leaks Secrets Or Fakes Security/);
  assert.match(smoke, /\/api\/auth\/config` returns only public auth configuration/);
  assert.match(smoke, /Cross-user Project access is blocked/);
  assert.doesNotMatch(serverSource, /SUPABASE_SECRET_KEY.*sendJson/);
  assert.doesNotMatch(appSource, /SUPABASE_SECRET_KEY/);
});

test('Signed-in auth gate can enter Home for persisted Show list wiring', () => {
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

  assert.match(appSource, /\['gateway', 'designer', 'operator', 'output'\]\.includes\(nextRoute\?\.view\)/);
  assert.match(appSource, /projectApi: createProjectApiClient\(authClient\)/);
  assert.match(appSource, /onSignOut: signOutAuthenticatedApp/);
  assert.match(appSource, /async function signOutAuthenticatedApp/);
  const viewControllerSource = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');
  assert.match(viewControllerSource, /data-gateway-sign-out/);
  assert.match(viewControllerSource, /appContext\.onSignOut\(\)/);
  assert.match(viewControllerSource, /projectApi\.saveProject\(projectId/);
  assert.match(viewControllerSource, /commitProjectNameInputBeforeSave/);
  assert.match(viewControllerSource, /getProjectDirtyFingerprint/);
  assert.match(viewControllerSource, /Imported\. Save Show to update account copy\./);
});

test('Bearer token extraction accepts only Authorization bearer tokens', () => {
  assert.equal(getBearerToken({ headers: {} }), null);
  assert.equal(getBearerToken({ headers: { authorization: 'Basic abc' } }), null);
  assert.equal(getBearerToken({ headers: { authorization: 'Bearer   ' } }), null);
  assert.equal(getBearerToken({ headers: { authorization: 'Bearer abc' } }), 'abc');
  assert.equal(getBearerToken({ headers: new Headers({ Authorization: 'Bearer token-123' }) }), 'token-123');
});

test('Auth context fails safely for missing token and missing Supabase config', async () => {
  const missingToken = await getAuthContext({ headers: {} }, { env: { AUTH_REQUIRED: 'true' } });
  const missingConfig = await getAuthContext(
    { headers: { authorization: 'Bearer test-token' } },
    { env: { AUTH_REQUIRED: 'true' } }
  );

  assert.equal(missingToken.ok, false);
  assert.equal(missingToken.status, 401);
  assert.equal(missingToken.code, 'auth_required');
  assert.equal(JSON.stringify(missingToken).includes('test-token'), false);
  assert.equal(missingConfig.ok, false);
  assert.equal(missingConfig.status, 503);
  assert.equal(missingConfig.code, 'auth_unconfigured');
});

test('Auth context uses mocked Supabase validation and returns only safe user identity', async () => {
  const env = {
    SUPABASE_URL: 'https://your-project-ref.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_placeholder',
    SUPABASE_SECRET_KEY: 'sb_secret_your_server_only_secret_key',
    AUTH_REQUIRED: 'true'
  };
  const supabaseClient = {
    auth: {
      async getUser(token) {
        assert.equal(token, 'valid-token');
        return {
          data: {
            user: {
              id: 'user-123',
              email: 'TESTER@Example.COM'
            }
          },
          error: null
        };
      }
    }
  };

  const context = await getAuthContext(
    { headers: { authorization: 'Bearer valid-token' } },
    { env, supabaseClient }
  );

  assert.equal(context.ok, true);
  assert.deepEqual(context.user, {
    id: 'user-123',
    email: 'tester@example.com'
  });
  assert.equal(JSON.stringify(context).includes('valid-token'), false);
  assert.equal('owner_user_id' in context, false);
});

test('Auth context rejects failed Supabase validation without returning raw token data', async () => {
  const env = {
    SUPABASE_URL: 'https://your-project-ref.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_placeholder',
    SUPABASE_SECRET_KEY: 'sb_secret_your_server_only_secret_key',
    AUTH_REQUIRED: 'true'
  };
  const supabaseClient = {
    auth: {
      async getUser() {
        return {
          data: { user: null },
          error: { message: 'invalid' }
        };
      }
    }
  };

  const context = await getAuthContext(
    { headers: { authorization: 'Bearer invalid-token' } },
    { env, supabaseClient }
  );

  assert.equal(context.ok, false);
  assert.equal(context.status, 401);
  assert.equal(context.code, 'invalid_token');
  assert.equal(JSON.stringify(context).includes('invalid-token'), false);
});

test('Invite gate normalizes email and allows only active matching invite rows', () => {
  const now = Date.parse('2026-06-18T12:00:00Z');
  const user = { email: 'OSCAR@Example.COM' };

  assert.equal(normalizeInviteEmail('  Oscar@Example.COM  '), 'oscar@example.com');
  assert.equal(evaluateInviteForUser(user, {
    email: 'oscar@example.com',
    status: 'invited'
  }, now).allowed, true);
  assert.equal(evaluateInviteForUser(user, {
    email: 'oscar@example.com',
    status: 'accepted',
    expires_at: '2026-06-19T12:00:00Z'
  }, now).allowed, true);
  assert.equal(evaluateInviteForUser(user, {
    email: 'other@example.com',
    status: 'invited'
  }, now).allowed, false);
  assert.equal(evaluateInviteForUser(user, {
    email: 'oscar@example.com',
    status: 'pending'
  }, now).allowed, false);
  assert.equal(evaluateInviteForUser(user, {
    email: 'oscar@example.com',
    status: 'revoked'
  }, now).allowed, false);
  assert.equal(evaluateInviteForUser(user, {
    email: 'oscar@example.com',
    status: 'invited',
    expires_at: '2026-06-17T12:00:00Z'
  }, now).code, 'invite_expired');
  assert.equal(evaluateInviteForUser(user, {
    email: 'oscar@example.com',
    status: 'invited',
    expires_at: 'not-a-date'
  }, now).allowed, false);
});

test('Invite DB helper checks only authenticated email and returns safe allow block status', async () => {
  const now = Date.parse('2026-06-18T12:00:00Z');
  const requestedEmails = [];
  const createMockInviteClient = (row, error = null) => ({
    from(table) {
      assert.equal(table, 'beta_invites');
      return {
        select(columns) {
          assert.equal(columns, 'email,status,expires_at,accepted_at');
          return {
            eq(column, value) {
              assert.equal(column, 'email');
              requestedEmails.push(value);
              return {
                async maybeSingle() {
                  return { data: row, error };
                }
              };
            }
          };
        }
      };
    }
  });

  const invited = await checkInviteForAuthenticatedUser(
    { email: ' TESTER@Example.COM ' },
    createMockInviteClient({ email: 'tester@example.com', status: 'invited' }),
    now
  );
  const accepted = await checkInviteForAuthenticatedUser(
    { email: 'tester@example.com' },
    createMockInviteClient({ email: 'tester@example.com', status: 'accepted' }),
    now
  );
  const revoked = await checkInviteForAuthenticatedUser(
    { email: 'tester@example.com' },
    createMockInviteClient({ email: 'tester@example.com', status: 'revoked' }),
    now
  );
  const expiredStatus = await checkInviteForAuthenticatedUser(
    { email: 'tester@example.com' },
    createMockInviteClient({ email: 'tester@example.com', status: 'expired' }),
    now
  );
  const expiredTimestamp = await checkInviteForAuthenticatedUser(
    { email: 'tester@example.com' },
    createMockInviteClient({
      email: 'tester@example.com',
      status: 'invited',
      expires_at: '2026-06-17T12:00:00Z'
    }),
    now
  );
  const malformedExpiry = await checkInviteForAuthenticatedUser(
    { email: 'tester@example.com' },
    createMockInviteClient({
      email: 'tester@example.com',
      status: 'invited',
      expires_at: 'not-a-date'
    }),
    now
  );
  const missing = await checkInviteForAuthenticatedUser(
    { email: 'tester@example.com' },
    createMockInviteClient(null),
    now
  );
  const mismatched = await checkInviteForAuthenticatedUser(
    { email: 'tester@example.com' },
    createMockInviteClient({ email: 'other@example.com', status: 'invited' }),
    now
  );

  assert.equal(invited.allowed, true);
  assert.equal(accepted.allowed, true);
  assert.equal(revoked.allowed, false);
  assert.equal(expiredStatus.allowed, false);
  assert.equal(expiredTimestamp.code, 'invite_expired');
  assert.equal(malformedExpiry.allowed, false);
  assert.equal(missing.allowed, false);
  assert.equal(mismatched.allowed, false);
  assert.deepEqual(requestedEmails, [
    'tester@example.com',
    'tester@example.com',
    'tester@example.com',
    'tester@example.com',
    'tester@example.com',
    'tester@example.com',
    'tester@example.com',
    'tester@example.com'
  ]);
  assert.equal(JSON.stringify(revoked).includes('tester@example.com'), false);
});

test('Invite request helper creates pending requests without accepting client status', async () => {
  const inserted = [];
  const warnings = [];
  const client = {
    from(table) {
      assert.equal(table, 'beta_invites');
      return {
        async insert(payload) {
          inserted.push(payload);
          return { error: null };
        }
      };
    }
  };

  const normalized = normalizeBetaInviteRequest({
    email: ' NEW@Example.COM ',
    name: '  Ada   Producer  ',
    context: ' Friday show ',
    status: 'invited',
    accepted_at: '2026-06-18T12:00:00Z',
    expires_at: '2026-06-18T12:00:00Z'
  });
  const invalid = normalizeBetaInviteRequest({ email: 'not-an-email' });
  const result = await submitBetaInviteRequest({
    email: ' NEW@Example.COM ',
    name: '  Ada   Producer  ',
    context: ' Friday show ',
    status: 'invited',
    accepted_at: '2026-06-18T12:00:00Z'
  }, client, { logger: { warn: (message) => warnings.push(message) } });

  assert.equal(normalized.ok, true);
  assert.equal(normalized.email, 'new@example.com');
  assert.match(normalized.notes, /Name: Ada Producer/);
  assert.match(normalized.notes, /Context: Friday show/);
  assert.equal(invalid.ok, false);
  assert.equal(result.ok, true);
  assert.equal(result.message, 'Request received. If approved, you’ll be able to sign in with this email.');
  assert.equal(result.internalStatus, 'created');
  assert.equal(JSON.stringify(result).includes('created'), false);
  assert.deepEqual(inserted, [{
    email: 'new@example.com',
    status: 'pending',
    notes: 'Name: Ada Producer\nContext: Friday show'
  }]);
  assert.equal('accepted_at' in inserted[0], false);
  assert.equal('expires_at' in inserted[0], false);
  assert.deepEqual(warnings, []);
});

test('Invite request helper returns generic success for duplicate existing rows', async () => {
  const duplicateClient = {
    from(table) {
      assert.equal(table, 'beta_invites');
      return {
        async insert(payload) {
          assert.equal(payload.status, 'pending');
          return { error: { code: '23505', message: 'duplicate key value violates unique constraint' } };
        }
      };
    }
  };

  for (const label of ['pending', 'invited', 'accepted', 'revoked']) {
    const result = await submitBetaInviteRequest({ email: `${label}@example.com` }, duplicateClient);
    assert.equal(result.ok, true);
    assert.equal(result.message, 'Request received. If approved, you’ll be able to sign in with this email.');
    assert.equal(JSON.stringify(result).includes(label), false);
  }
});

test('Invite request helper logs safe diagnostics without exposing request details', async () => {
  const warnings = [];
  const missingClient = await submitBetaInviteRequest(
    { email: 'tester@example.com' },
    null,
    { logger: { warn: (message) => warnings.push(message) } }
  );
  const failedInsert = await submitBetaInviteRequest(
    { email: 'tester@example.com' },
    {
      from(table) {
        assert.equal(table, 'beta_invites');
        return {
          async insert() {
            return {
              error: {
                code: '42501',
                message: 'permission denied for tester@example.com at https://your-project-ref.supabase.co with sb_secret_value'
              }
            };
          }
        };
      }
    },
    { logger: { warn: (message) => warnings.push(message) } }
  );

  assert.equal(missingClient.ok, true);
  assert.equal(missingClient.internalStatus, 'skipped_no_client');
  assert.equal(failedInsert.ok, true);
  assert.equal(failedInsert.internalStatus, 'insert_failed');
  assert.match(warnings[0], /supabase server client unavailable/);
  assert.match(warnings[1], /beta invite request insert failed: code=42501/);
  assert.doesNotMatch(warnings.join('\n'), /tester@example\.com/);
  assert.doesNotMatch(warnings.join('\n'), /your-project-ref/);
  assert.doesNotMatch(warnings.join('\n'), /sb_secret/);
});

test('Access request Resend notification is skipped safely when not configured', async () => {
  const messages = [];
  const result = await sendAccessRequestNotification(
    { email: 'requester@example.com', name: 'Requester' },
    { timestamp: '2026-07-09T12:00:00.000Z' },
    {
      env: {},
      logger: { info: (message) => messages.push(message) },
      fetch: () => {
        throw new Error('fetch should not be called');
      }
    }
  );

  assert.equal(shouldSendAccessRequestNotification({}), false);
  assert.deepEqual(result, { ok: true, skipped: true, reason: 'not_configured' });
  assert.match(messages.join('\n'), /not configured/);
});

test('Access request Resend notification sends safe payload when configured', async () => {
  const env = {
    ACCESS_REQUEST_NOTIFY_ENABLED: 'true',
    ACCESS_REQUEST_NOTIFY_TO: 'beta@mixup.live',
    ACCESS_REQUEST_NOTIFY_FROM: 'GFX Studio <notifications@mixup.live>',
    RESEND_API_KEY: 're_test_server_only_key',
    PUBLIC_APP_ENV: 'staging'
  };
  const calls = [];
  const result = await sendAccessRequestNotification(
    {
      email: ' Requester@Example.COM ',
      name: ' Ada\nProducer ',
      context: ' Friday show\r\nneeds live lower thirds ',
      status: 'invited',
      token: 'bearer-token-fixture',
      cookie: 'session-cookie-fixture',
      project_json: { name: 'Private Project' },
      SUPABASE_SECRET_KEY: 'sb_secret_fixture'
    },
    {
      timestamp: '2026-07-09T12:00:00.000Z',
      origin: 'https://gfx-studio.onrender.com',
      environment: 'staging'
    },
    {
      env,
      fetch: async (url, init) => {
        calls.push({ url, init });
        return { ok: true, status: 200 };
      }
    }
  );

  assert.equal(shouldSendAccessRequestNotification(env), true);
  assert.deepEqual(result, { ok: true, sent: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.resend.com/emails');
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer re_test_server_only_key');

  const payload = JSON.parse(calls[0].init.body);
  assert.equal(payload.from, 'GFX Studio <notifications@mixup.live>');
  assert.deepEqual(payload.to, ['beta@mixup.live']);
  assert.equal(payload.subject, 'New Dekorum access request');
  assert.match(payload.text, /New Dekorum access request/);
  assert.match(payload.text, /Email: requester@example\.com/);
  assert.match(payload.text, /Name: Ada Producer/);
  assert.match(payload.text, /Context: Friday show needs live lower thirds/);
  assert.match(payload.text, /Environment: staging/);
  assert.match(payload.text, /Submitted: 2026-07-09T12:00:00\.000Z/);
  assert.match(payload.text, /Request origin: https:\/\/gfx-studio\.onrender\.com/);
  assert.match(payload.text, /Review the request in Supabase beta_invites \/ invite requests\./);
  assert.doesNotMatch(JSON.stringify(payload), /bearer-token-fixture/);
  assert.doesNotMatch(JSON.stringify(payload), /session-cookie-fixture/);
  assert.doesNotMatch(JSON.stringify(payload), /sb_secret_fixture/);
  assert.doesNotMatch(JSON.stringify(payload), /Private Project/);
  assert.doesNotMatch(JSON.stringify(payload), /invited/);
});

test('Access request Resend failure does not fail Request Access semantics', async () => {
  const warnings = [];
  const env = {
    ACCESS_REQUEST_NOTIFY_ENABLED: 'true',
    ACCESS_REQUEST_NOTIFY_TO: 'beta@mixup.live',
    ACCESS_REQUEST_NOTIFY_FROM: 'GFX Studio <notifications@mixup.live>',
    RESEND_API_KEY: 're_test_server_only_key'
  };
  const notifyResult = await sendAccessRequestNotification(
    { email: 'requester@example.com' },
    { timestamp: '2026-07-09T12:00:00.000Z' },
    {
      env,
      logger: { warn: (message) => warnings.push(message) },
      fetch: async () => ({ ok: false, status: 500 })
    }
  );
  const requestResult = await submitBetaInviteRequest({ email: 'requester@example.com' }, {
    from(table) {
      assert.equal(table, 'beta_invites');
      return {
        async insert(payload) {
          assert.equal(payload.email, 'requester@example.com');
          return { error: null };
        }
      };
    }
  });

  assert.deepEqual(notifyResult, { ok: true, skipped: true, reason: 'send_failed' });
  assert.equal(requestResult.ok, true);
  assert.equal(requestResult.message, 'Request received. If approved, you’ll be able to sign in with this email.');
  assert.match(warnings.join('\n'), /access request notification failed: status=500/);
  assert.doesNotMatch(warnings.join('\n'), /requester@example\.com/);
  assert.doesNotMatch(warnings.join('\n'), /re_test/);
});

test('Access request notification payload is null for invalid request email', () => {
  assert.equal(createAccessRequestNotificationPayload({ email: 'bad' }, {
    timestamp: '2026-07-09T12:00:00.000Z'
  }, {
    ACCESS_REQUEST_NOTIFY_FROM: 'GFX Studio <notifications@mixup.live>',
    ACCESS_REQUEST_NOTIFY_TO: 'beta@mixup.live'
  }), null);
});

test('Admin dashboard token validation fails closed and accepts only bearer token match', () => {
  const env = { ADMIN_DASHBOARD_TOKEN: 'private-admin-token' };

  assert.deepEqual(validateAdminDashboardRequest({ headers: {} }, {}), {
    ok: false,
    status: 503,
    code: 'admin_unconfigured',
    message: 'Admin invite funnel is not configured.'
  });
  assert.equal(validateAdminDashboardRequest({ headers: {} }, env).status, 401);
  assert.equal(validateAdminDashboardRequest({
    headers: { authorization: 'Bearer wrong-token' }
  }, env).status, 403);
  assert.deepEqual(validateAdminDashboardRequest({
    headers: { authorization: 'Bearer private-admin-token' }
  }, env), { ok: true });
});

test('Admin invite funnel payload returns complete versioned counts and safe identified rows', async () => {
  const queried = [];
  const rows = [
    {
      email: 'Pending@Example.COM',
      status: 'pending',
      notes: 'Name: Tester Name\nContext: Morning Show',
      created_at: '2026-06-30T10:00:00Z',
      accepted_at: '2026-06-30T10:01:00Z',
      secret: 'do-not-return'
    },
    {
      email: 'invited@example.com',
      status: 'invited',
      notes: '',
      created_at: '2026-06-29T10:00:00Z',
      accepted_at: '2026-06-29T10:01:00Z'
    },
    {
      email: 'accepted@example.com',
      status: 'accepted',
      notes: '',
      created_at: '2026-06-28T10:00:00Z',
      accepted_at: '2026-06-28T10:01:00Z'
    },
    {
      email: 'revoked@example.com',
      status: 'revoked',
      notes: '',
      created_at: '2026-06-27T10:00:00Z',
      accepted_at: '2026-06-27T10:01:00Z'
    }
  ];
  const supabaseClient = {
    from(table) {
      queried.push(['from', table]);
      const query = {
        select(columns, options) {
          queried.push(['select', columns, options]);
          return query;
        },
        order(column, options) {
          queried.push(['order', column, options]);
          return query;
        },
        async range(from, to) {
          queried.push(['range', from, to]);
          return { data: rows.slice(from, to + 1), count: rows.length, error: null };
        }
      };
      return query;
    }
  };

  assert.deepEqual(getInviteFunnelCounts(rows), {
    pending: 1,
    invited: 1,
    accepted: 1,
    revoked: 1
  });
  assert.deepEqual(formatInviteFunnelRow(rows[0]), {
    email: 'pending@example.com',
    name: 'Tester Name',
    context: 'Morning Show',
    status: 'pending',
    created_at: '2026-06-30T10:00:00Z',
    accepted_at: '2026-06-30T10:01:00Z'
  });

  const payload = await getInviteFunnelAdminPayload(supabaseClient, {
    pageSize: 20,
    now: Date.parse('2026-07-01T00:00:00.000Z')
  });
  assert.equal(payload.ok, true);
  assert.equal(payload.schema_version, 2);
  assert.equal(payload.complete, true);
  assert.equal(payload.refreshed_at, '2026-07-01T00:00:00.000Z');
  assert.deepEqual(payload.summary, {
    pending_requests: 1,
    current_access: 2,
    revoked: 1,
    expired_needs_review: 0
  });
  assert.deepEqual(payload.counts, {
    pending: 1,
    invited: 1,
    accepted: 1,
    revoked: 1
  });
  assert.equal(payload.records.length, 4);
  assert.equal(payload.recent.length, 4);
  assert.deepEqual(payload.records[0], {
    email: 'pending@example.com',
    name: 'Tester Name',
    context: 'Morning Show',
    requested_at: '2026-06-30T10:00:00.000Z',
    access_state: 'pending',
    access_reason: 'pending_request',
    stored_status: 'pending',
    expires_at: null,
    accepted_status_at: '2026-06-30T10:01:00.000Z'
  });
  assert.equal('secret' in payload.records[0], false);
  assert.deepEqual(queried, [
    ['from', 'beta_invites'],
    ['select', 'email,status,notes,created_at,accepted_at,expires_at', { count: 'exact' }],
    ['order', 'created_at', { ascending: false }],
    ['order', 'email', { ascending: true }],
    ['range', 0, 19]
  ]);
});

test('Admin invite funnel payload fails safely when Supabase query is unavailable', async () => {
  const missing = await getInviteFunnelAdminPayload(null);
  const failed = await getInviteFunnelAdminPayload({
    from() {
      const query = {
        select() { return query; },
        order() { return query; },
        async range() {
          return { data: null, count: null, error: { message: 'not allowed' } };
        }
      };
      return query;
    }
  });

  assert.equal(missing.ok, false);
  assert.equal(missing.status, 503);
  assert.equal(failed.ok, false);
  assert.equal(failed.code, 'admin_query_failed');
});

test('Pass 11Y docs and route boundary keep persistence disabled until secure validation', () => {
  const passDoc = readFileSync(
    new URL('../PASS_11Y_SUPABASE_JWT_VALIDATION_AND_INVITE_GATE.md', import.meta.url),
    'utf8'
  );
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const workflow = readFileSync(new URL('../WORKFLOW.md', import.meta.url), 'utf8');
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');
  const serverSource = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const helperSource = readFileSync(new URL('../supabase-config.js', import.meta.url), 'utf8');

  assert.match(passDoc, /Authorization: Bearer <supabase access token>/);
  assert.match(passDoc, /auth\.getUser\(token\)/);
  assert.match(passDoc, /Never accept `owner_user_id` from the client/);
  assert.match(passDoc, /Project persistence remains disabled/);
  assert.match(passDoc, /Live Supabase testing has not yet been performed/);
  assert.match(readme, /PASS_11Y_SUPABASE_JWT_VALIDATION_AND_INVITE_GATE\.md/);
  assert.match(workflow, /must not trust client-supplied ownership fields/);
  assert.match(risks, /Fake Auth Validation Enables Private Data Exposure/);
  assert.match(smoke, /Auth-required Project routes reject missing or malformed bearer tokens/);
  assert.match(serverSource, /getAuthContext/);
  assert.match(serverSource, /handleProjectPersistenceRequest/);
  assert.match(helperSource, /auth\.getUser\(token\)/);
  assert.doesNotMatch(helperSource, /owner_user_id/);
});

test('Pass 11Z records local Supabase auth smoke without secrets or persistence claims', () => {
  const passDoc = readFileSync(
    new URL('../PASS_11Z_LOCAL_SUPABASE_AUTH_SMOKE.md', import.meta.url),
    'utf8'
  );
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');

  assert.match(passDoc, /node --env-file=\.env server\.js/);
  assert.match(passDoc, /curl \/api\/auth\/config/);
  assert.match(passDoc, /authConfigured`: `true/);
  assert.match(passDoc, /status`: `auth-required/);
  assert.match(passDoc, /value redacted/);
  assert.match(passDoc, /No real Supabase URL or key values are recorded/);
  assert.match(passDoc, /Magic-link delivery/);
  assert.match(passDoc, /Real bearer-token validation/);
  assert.match(passDoc, /Project persistence remained disabled/);
  assert.match(passDoc, /12A - Supabase Magic Link Request And Callback/);
  assert.match(readme, /PASS_11Z_LOCAL_SUPABASE_AUTH_SMOKE\.md/);
  assert.match(readme, /magic-link handling and Project persistence are still deferred/);
  assert.match(risks, /public Supabase URL and publishable key as client-visible config by design/);
  assert.match(smoke, /Local Supabase Auth Smoke Status/);
  assert.match(smoke, /Project persistence remains disabled/);
  assert.doesNotMatch(passDoc, /sb_secret_(?!your_server_only_secret_key)/);
});

test('Browser Supabase helper creates client only from public config', async () => {
  const missingClient = await createBrowserSupabaseClient({ authConfigured: false });
  const createdClient = { auth: {} };
  const configuredClient = await createBrowserSupabaseClient({
    authConfigured: true,
    publicSupabaseUrl: 'https://your-project-ref.supabase.co',
    publicSupabaseKey: 'sb_publishable_placeholder'
  }, {
    createClient(url, key, options) {
      assert.equal(url, 'https://your-project-ref.supabase.co');
      assert.equal(key, 'sb_publishable_placeholder');
      assert.equal(options.auth.detectSessionInUrl, true);
      return createdClient;
    }
  });

  assert.equal(missingClient, null);
  assert.equal(configuredClient, createdClient);
});

test('Supabase magic-link callback hash normalization handles hosted double hash', async () => {
  const tokenHash = '#access_token=fake-access-token&refresh_token=fake-refresh-token&type=magiclink';
  const doubleTokenHash = '##access_token=fake-access-token&refresh_token=fake-refresh-token&type=magiclink';

  assert.equal(normalizeSupabaseAuthHash(tokenHash), tokenHash);
  assert.equal(normalizeSupabaseAuthHash(doubleTokenHash), tokenHash);
  assert.equal(normalizeSupabaseAuthHash('#view=designer'), '#view=designer');
  assert.equal(normalizeSupabaseAuthHash(''), '');

  const replacements = [];
  const locationLike = {
    pathname: '/',
    search: '?view=designer&session=preview',
    hash: doubleTokenHash
  };
  const result = normalizeSupabaseAuthCallbackLocation(locationLike, {
    replaceState(state, title, url) {
      replacements.push({ state, title, url });
    }
  });

  assert.deepEqual(result, {
    changed: true,
    hash: tokenHash
  });
  assert.deepEqual(replacements, [{
    state: null,
    title: '',
    url: '/?view=designer&session=preview#access_token=fake-access-token&refresh_token=fake-refresh-token&type=magiclink'
  }]);

  const unchanged = normalizeSupabaseAuthCallbackLocation({
    pathname: '/',
    search: '?view=designer',
    hash: '#view=designer'
  }, {
    replaceState() {
      assert.fail('non-auth hashes should not be rewritten');
    }
  });

  assert.deepEqual(unchanged, {
    changed: false,
    hash: '#view=designer'
  });
  assert.equal(JSON.stringify({ tokenHash, doubleTokenHash }).includes('eyJ'), false);
});

test('Browser Supabase helper normalizes callback hash before creating client', async () => {
  const createdClient = { auth: {} };
  const replacements = [];
  const locationLike = {
    pathname: '/',
    search: '?view=designer&session=preview',
    hash: '##access_token=fake-access-token&refresh_token=fake-refresh-token&type=magiclink'
  };
  const configuredClient = await createBrowserSupabaseClient({
    authConfigured: true,
    publicSupabaseUrl: 'https://your-project-ref.supabase.co',
    publicSupabaseKey: 'sb_publishable_placeholder'
  }, {
    location: locationLike,
    history: {
      replaceState(state, title, url) {
        replacements.push({ state, title, url });
      }
    },
    createClient(url, key, options) {
      assert.equal(replacements.length, 1);
      assert.equal(replacements[0].url, '/?view=designer&session=preview#access_token=fake-access-token&refresh_token=fake-refresh-token&type=magiclink');
      assert.equal(url, 'https://your-project-ref.supabase.co');
      assert.equal(key, 'sb_publishable_placeholder');
      assert.equal(options.auth.detectSessionInUrl, true);
      return createdClient;
    }
  });

  assert.equal(configuredClient, createdClient);
});

test('Magic-link request normalizes email and never calls Supabase for empty email', async () => {
  let calls = 0;
  const client = {
    auth: {
      async signInWithOtp(payload) {
        calls += 1;
        assert.deepEqual(payload, {
          email: 'tester@example.com',
          options: {
            emailRedirectTo: 'http://localhost:8000/?view=designer'
          }
        });
        return { error: null };
      }
    }
  };

  const empty = await requestMagicLink(client, '   ', 'http://localhost:8000');
  const success = await requestMagicLink(
    client,
    ' Tester@Example.COM ',
    'http://localhost:8000/?view=designer'
  );

  assert.equal(normalizeAuthEmail(' Tester@Example.COM '), 'tester@example.com');
  assert.equal(empty.ok, false);
  assert.equal(empty.code, 'email_required');
  assert.equal(success.ok, true);
  assert.equal(success.email, 'tester@example.com');
  assert.equal(calls, 1);
});

test('Magic-link request reports generic failure without exposing provider details', async () => {
  const client = {
    auth: {
      async signInWithOtp() {
        return { error: { message: 'provider secret-ish detail' } };
      }
    }
  };

  const result = await requestMagicLink(client, 'tester@example.com', 'http://localhost:8000');

  assert.equal(result.ok, false);
  assert.equal(result.code, 'magic_link_failed');
  assert.equal(result.message, 'Could not send magic link.');
  assert.equal(JSON.stringify(result).includes('provider secret-ish detail'), false);
});

test('Browser session helpers expose safe session state sign out and disabled persistence smoke', async () => {
  const session = {
    access_token: 'mock-access-token',
    user: {
      email: 'tester@example.com'
    }
  };
  const client = {
    auth: {
      async getSession() {
        return { data: { session }, error: null };
      },
      async signOut() {
        return { error: null };
      }
    }
  };
  const current = await getCurrentSession(client);
  const signedOut = await signOut(client);
  const smoke = await checkDisabledProjectPersistence('mock-access-token', async (url, options) => {
    assert.equal(url, '/api/projects');
    assert.equal(options.headers.Authorization, 'Bearer mock-access-token');
    return {
      ok: false,
      status: 501,
      async json() {
        return {
          ok: false,
          status: 'not_implemented',
          authenticated: true,
          message: 'Authenticated project persistence is not enabled in this spike.'
        };
      }
    };
  });

  assert.equal(current.ok, true);
  assert.equal(current.user.email, 'tester@example.com');
  assert.equal(getAccessToken(current.session), 'mock-access-token');
  assert.equal(signedOut.ok, true);
  assert.equal(smoke.authenticated, true);
  assert.equal(smoke.status, 'not_implemented');
  assert.equal(JSON.stringify(smoke).includes('mock-access-token'), false);
});

test('Browser Project API client sends bearer token and keeps list summaries JSON-light', async () => {
  const client = {
    auth: {
      async getSession() {
        return {
          data: {
            session: {
              access_token: 'mock-project-token',
              user: { email: 'tester@example.com' }
            }
          },
          error: null
        };
      }
    }
  };
  const calls = [];
  const projectApi = createProjectApiClient(client, {
    async fetchImpl(url, options) {
      calls.push({ url, options });
      assert.equal(options.headers.Authorization, 'Bearer mock-project-token');
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            ok: true,
            projects: [{
              id: 'project-one',
              name: 'Friday Show',
              graphicCount: 2,
              sequenceCount: 1,
              assetCount: 0
            }]
          };
        }
      };
    }
  });

  const result = await projectApi.listProjects();

  assert.equal(calls[0].url, '/api/projects');
  assert.equal(result.ok, true);
  assert.equal(result.projects[0].name, 'Friday Show');
  assert.equal('project_json' in result.projects[0], false);
  assert.equal(JSON.stringify(result).includes('mock-project-token'), false);
});

test('Browser Project API client posts lifecycle requests and maps fallback errors safely', async () => {
  const client = {
    auth: {
      async getSession() {
        return {
          data: {
            session: {
              access_token: 'mock-project-token',
              user: { email: 'tester@example.com' }
            }
          },
          error: null
        };
      }
    }
  };
  const calls = [];
  const projectApi = createProjectApiClient(client, {
    async fetchImpl(url, options) {
      calls.push({ url, options });
      return {
        ok: url !== '/api/projects',
        status: url === '/api/projects' ? 503 : 200,
        async json() {
          if (url === '/api/projects') {
            return {
              ok: false,
              code: 'persistence_disabled',
              message: 'Project persistence is disabled.'
            };
          }
          return {
            ok: true,
            project: { id: 'project-one', name: 'Friday Show' }
          };
        }
      };
    }
  });

  const create = await projectApi.createProject({ name: 'Friday Show', project: { name: 'Friday Show' } });
  const rename = await projectApi.patchProject('project-one', { name: 'Renamed Show' });
  const archive = await projectApi.patchProject('project-one', { archived: true });
  const imported = await projectApi.importProject({ name: 'Imported Show', project: { name: 'Imported Show' } });
  const fallback = await projectApi.listProjects();

  assert.equal(create.ok, false);
  assert.equal(rename.ok, true);
  assert.equal(archive.ok, true);
  assert.equal(imported.ok, true);
  assert.equal(calls[0].url, '/api/projects');
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[1].url, '/api/projects/project-one');
  assert.equal(calls[1].options.method, 'PATCH');
  assert.deepEqual(JSON.parse(calls[2].options.body), { archived: true });
  assert.equal(calls[3].url, '/api/projects/import');
  assert.equal(isProjectPersistenceFallback(fallback), true);
  assert.match(getProjectApiStatusMessage(fallback), /Temporary local mode/);
});

test('Browser invite status helper sends bearer token without rendering token details', async () => {
  const missing = await checkBetaInviteStatus('');
  const allowed = await checkBetaInviteStatus('mock-access-token', async (url, options) => {
    assert.equal(url, '/api/beta-invites/check');
    assert.equal(options.headers.Authorization, 'Bearer mock-access-token');
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          ok: true,
          allowed: true,
          inviteRequired: true
        };
      }
    };
  });
  const blocked = await checkBetaInviteStatus('mock-access-token', async () => ({
    ok: false,
    status: 403,
    async json() {
      return {
        ok: false,
        allowed: false,
        code: 'invite_required',
        message: 'Invite required.'
      };
    }
  }));

  assert.equal(missing.code, 'auth_required');
  assert.equal(allowed.allowed, true);
  assert.equal(allowed.inviteRequired, true);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.code, 'invite_required');
  assert.equal(JSON.stringify(blocked).includes('mock-access-token'), false);
  assert.equal(JSON.stringify(blocked).includes('tester@example.com'), false);
});

test('Browser invite request helper posts generic access request without privileged fields', async () => {
  let calls = 0;
  const empty = await requestBetaInviteAccess({ email: '   ' });
  const success = await requestBetaInviteAccess({
    email: ' TESTER@Example.COM ',
    name: 'Ada',
    context: 'Friday show',
    status: 'invited'
  }, async (url, options) => {
    calls += 1;
    assert.equal(url, '/api/beta-invites/request');
    assert.equal(options.method, 'POST');
    const body = JSON.parse(options.body);
    assert.deepEqual(body, {
      email: 'tester@example.com',
      name: 'Ada',
      context: 'Friday show'
    });
    assert.equal('status' in body, false);
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          ok: true,
          message: 'Request received. If approved, you’ll be able to sign in with this email.'
        };
      }
    };
  });

  assert.equal(empty.ok, false);
  assert.equal(empty.code, 'email_required');
  assert.equal(success.ok, true);
  assert.equal(success.message, 'Request received. If approved, you’ll be able to sign in with this email.');
  assert.equal(calls, 1);
});

test('Auth config helper fetches only safe public config shape', async () => {
  const config = await getAuthConfig(async (url, options) => {
    assert.equal(url, '/api/auth/config');
    assert.equal(options.headers.Accept, 'application/json');
    return {
      ok: true,
      async json() {
        return {
          authConfigured: true,
          authRequired: true,
          publicSupabaseUrl: 'https://your-project-ref.supabase.co',
          publicSupabaseKey: 'sb_publishable_placeholder',
          status: 'auth-required'
        };
      }
    };
  });

  assert.equal(config.authConfigured, true);
  assert.equal(config.status, 'auth-required');
  assert.equal('SUPABASE_SECRET_KEY' in config, false);
});

test('Pass 12A docs and app wiring keep magic-link auth smoke scoped', () => {
  const passDoc = readFileSync(
    new URL('../PASS_12A_SUPABASE_MAGIC_LINK_AND_CALLBACK.md', import.meta.url),
    'utf8'
  );
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const clientSource = readFileSync(new URL('../supabase-client.js', import.meta.url), 'utf8');

  assert.match(passDoc, /minimal Supabase magic-link request and callback\/session handling/);
  assert.match(passDoc, /Project persistence remains disabled/);
  assert.match(passDoc, /SUPABASE_SECRET_KEY` stays server-only/);
  assert.match(passDoc, /node --env-file=\.env server\.js/);
  assert.match(passDoc, /Do not claim live smoke passed unless it is manually performed/);
  assert.match(readme, /PASS_12A_SUPABASE_MAGIC_LINK_AND_CALLBACK\.md/);
  assert.match(readme, /Project persistence remains disabled/);
  assert.match(risks, /Magic-Link UX Implies Durable Saved Projects Too Early/);
  assert.match(smoke, /Local Supabase Magic-Link Smoke/);
  assert.match(appSource, /requestMagicLink/);
  assert.match(appSource, /data-authenticated-shell/);
  assert.match(appSource, /checkDisabledProjectPersistence/);
  assert.match(clientSource, /signInWithOtp/);
  assert.match(clientSource, /detectSessionInUrl: true/);
  assert.doesNotMatch(appSource, /SUPABASE_SECRET_KEY/);
  assert.doesNotMatch(clientSource, /SUPABASE_SECRET_KEY/);
});

test('Pass 12B records live auth smoke and keeps post-auth UX scoped', () => {
  const passDoc = readFileSync(
    new URL('../PASS_12B_SUPABASE_AUTH_UX_SMOKE_POLISH.md', import.meta.url),
    'utf8'
  );
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');

  assert.match(passDoc, /Adam performed live local smoke with private `\.env` values/);
  assert.match(passDoc, /Magic link sent\. Check your email/);
  assert.match(passDoc, /Signed-in state appeared/);
  assert.match(passDoc, /No secret key exposure was reported/);
  assert.match(passDoc, /Project persistence remained disabled/);
  assert.match(passDoc, /Continue to Studio opens Home\/Gateway/);
  assert.match(readme, /PASS_12B_SUPABASE_AUTH_UX_SMOKE_POLISH\.md/);
  assert.match(readme, /post-auth Continue now defaults to Home/);
  assert.match(risks, /Send authenticated users to Home\/Gateway after sign-in/);
  assert.match(smoke, /Live local email-link verification has passed/);
  assert.match(smoke, /Continue to Studio opens Home\/Gateway after auth/);
  assert.match(appSource, /buildAuthenticatedGatewayUrl/);
  assert.match(appSource, /buildViewUrl\('gateway', currentRoute\.sessionId \|\| 'auth-smoke'\)/);
  assert.match(appSource, /function hasExplicitViewRequest/);
  assert.match(appSource, /return hasExplicitViewRequest\(\) && \['gateway', 'designer', 'operator', 'output'\]\.includes\(nextRoute\?\.view\)/);
  assert.match(appSource, /\['designer', 'operator'\]\.includes\(route\?\.view\)/);
  assert.match(appSource, /data-auth-app-sign-out/);
  assert.match(appSource, /await signOutAuthenticatedApp\(\)/);
  assert.match(appSource, /await signOut\(authenticatedAppContext\.client\)/);
  assert.match(css, /\.topbar-auth-controls\s*\{/);
  assert.doesNotMatch(passDoc, /sb_secret_(?!your_server_only_secret_key)/);
  assert.doesNotMatch(appSource, /SUPABASE_SECRET_KEY/);
});

test('Pass 12C invite allowlist docs and route keep Project persistence disabled', () => {
  const passDoc = readFileSync(
    new URL('../PASS_12C_SUPABASE_INVITE_ALLOWLIST_DB_CHECK.md', import.meta.url),
    'utf8'
  );
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');
  const serverSource = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const helperSource = readFileSync(new URL('../supabase-config.js', import.meta.url), 'utf8');
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const clientSource = readFileSync(new URL('../supabase-client.js', import.meta.url), 'utf8');

  assert.match(passDoc, /authenticated Supabase user email/);
  assert.match(passDoc, /Client-supplied email is ignored/);
  assert.match(passDoc, /Project persistence remains disabled/);
  assert.match(passDoc, /Live DB smoke has not been performed/);
  assert.match(readme, /PASS_12C_SUPABASE_INVITE_ALLOWLIST_DB_CHECK\.md/);
  assert.match(readme, /uses the authenticated Supabase user email/);
  assert.match(risks, /Invite Gate Leaks Tester Emails Or Enables Enumeration/);
  assert.match(smoke, /Local Supabase Invite Allowlist Smoke/);
  assert.match(smoke, /Live invite allowlist database smoke/);
  assert.match(serverSource, /sendBetaInviteCheckResponse/);
  assert.match(serverSource, /checkInviteForAuthenticatedUser\(authContext\.user, supabaseClient\)/);
  assert.match(serverSource, /handleProjectPersistenceRequest/);
  assert.match(helperSource, /from\('beta_invites'\)/);
  assert.match(helperSource, /eq\('email', email\)/);
  assert.match(helperSource, /select\('email,status,expires_at,accepted_at'\)/);
  assert.match(appSource, /checkBetaInviteStatus/);
  assert.match(appSource, /data-auth-invite-blocked/);
  assert.match(appSource, /Invite required/);
  assert.match(clientSource, /\/api\/beta-invites\/check/);
  assert.doesNotMatch(serverSource, /owner_user_id/);
  assert.doesNotMatch(appSource, /SUPABASE_SECRET_KEY/);
  assert.doesNotMatch(clientSource, /SUPABASE_SECRET_KEY/);
  assert.doesNotMatch(passDoc, /sb_secret_(?!your_server_only_secret_key)/);
});

test('Auth-required invited sessions can reach clean Output without authenticated gateway chrome', () => {
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const routerSource = readFileSync(new URL('../router.js', import.meta.url), 'utf8');
  const viewControllerSource = readFileSync(new URL('../view-controller.js', import.meta.url), 'utf8');
  const serverSource = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const outputMarkup = readFileSync(new URL('../views.js', import.meta.url), 'utf8');

  assert.match(routerSource, /'output'/);
  assert.match(viewControllerSource, /route\.view === 'output'/);
  assert.match(appSource, /const currentRoute = getRoute\(\)/);
  assert.match(appSource, /renderInviteCheckingGate\(authClient, email, currentRoute\)/);
  assert.match(appSource, /shouldRenderAuthenticatedSurface\(currentRoute\)/);
  assert.match(appSource, /function stopPublicPreviewApp/);
  assert.match(appSource, /root\.removeEventListener\('click', handleInternalNavigation\)/);
  assert.match(appSource, /window\.removeEventListener\('popstate', handlePopState\)/);
  assert.match(appSource, /function isExplicitOutputTarget/);
  assert.match(appSource, /document\.body\.className = 'view-output'/);
  assert.match(appSource, /root\.innerHTML = ''/);
  assert.match(appSource, /return hasExplicitViewRequest\(\) && \['gateway', 'designer', 'operator', 'output'\]\.includes\(nextRoute\?\.view\)/);
  assert.match(appSource, /return hasExplicitViewRequest\(\) && nextRoute\?\.view === 'output'/);
  assert.match(appSource, /function isCurrentRoutePublicOutput/);
  assert.match(appSource, /OBS Browser Source does not share the authenticated app session\/cookies/);
  assert.match(appSource, /startPublicPreviewApp\(\{\s*authenticatedAppContext:/s);
  assert.match(appSource, /\['designer', 'operator'\]\.includes\(route\?\.view\)/);
  assert.doesNotMatch(appSource, /\['designer', 'operator', 'output'\]\.includes\(route\?\.view\)/);
  assert.match(appSource, /data-auth-invite-blocked/);
  assert.match(serverSource, /sendBetaInviteCheckResponse/);
  assert.match(serverSource, /checkInviteForAuthenticatedUser\(authContext\.user, supabaseClient\)/);
  assert.match(serverSource, /handleProjectPersistenceRequest/);
  assert.match(outputMarkup, /data-output-root/);
  assert.doesNotMatch(outputMarkup, /data-authenticated-shell/);
  assert.doesNotMatch(outputMarkup, /data-auth-sign-out/);
});

test('Pass 13B OBS-safe output bypasses auth gate without weakening app or API routes', () => {
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const serverSource = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const passDoc = readFileSync(
    new URL('../PASS_13B_OBS_SAFE_OUTPUT_ACCESS.md', import.meta.url),
    'utf8'
  );
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

  assert.match(appSource, /isPublicOutput: isCurrentRoutePublicOutput\(\)/);
  assert.match(appSource, /onPublicOutput: \(\) => startPublicPreviewApp\(\)/);
  assert.match(appSource, /onAuthRequired: \(authConfig\) => renderAuthGate\(authConfig\)/);
  assert.match(appSource, /return getRoute\(\)\.view === 'output'/);
  assert.match(appSource, /data-auth-request-form/);
  assert.match(appSource, /Dekorum Private Preview/);
  assert.match(serverSource, /\/api\/beta-invites\/check/);
  assert.match(serverSource, /\/api\/projects/);
  assert.match(serverSource, /handleProjectPersistenceRequest/);
  assert.match(passDoc, /OBS Browser Source/);
  assert.match(passDoc, /render-only/);
  assert.match(passDoc, /does not bypass Designer, Operator, Home, API routes, invite checks, or Project persistence/);
  assert.match(smoke, /OBS-Safe Output Smoke/);
  assert.match(smoke, /view=output&session=preview/);
  assert.match(smoke, /no auth gate/);
  assert.match(risks, /OBS-Compatible Output Links Are Public Render-Only URLs/);
  assert.match(readme, /PASS_13B_OBS_SAFE_OUTPUT_ACCESS\.md/);
  assert.doesNotMatch(appSource, /SUPABASE_SECRET_KEY/);
});

test('Pass 13D auth gate product framing keeps login request access and output boundaries', () => {
  const passDoc = readFileSync(
    new URL('../PASS_13D_AUTH_GATE_PRODUCT_FRAMING_POLISH.md', import.meta.url),
    'utf8'
  );
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const cssSource = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const outputMarkup = readFileSync(new URL('../views.js', import.meta.url), 'utf8');
  const serverSource = readFileSync(new URL('../server.js', import.meta.url), 'utf8');

  assert.match(passDoc, /Live graphics for modern streams/);
  assert.match(passDoc, /Designer — create graphics and layouts/);
  assert.match(passDoc, /Operator — load, preview, take, and clear live graphics/);
  assert.match(passDoc, /Output — render the Program feed as a clean browser source/);
  assert.match(passDoc, /Project persistence remains disabled/);
  assert.match(appSource, /Live graphics for modern streams/);
  assert.match(appSource, /Design broadcast graphics, operate them live/);
  assert.match(appSource, /Designer/);
  assert.match(appSource, /Operator/);
  assert.match(appSource, /Output/);
  assert.match(appSource, /Enter Dekorum/);
  assert.match(appSource, /Already invited\? Enter your invited email to receive a magic link/);
  assert.match(appSource, /Not invited yet\? Request access and Adam will review it manually/);
  assert.match(appSource, /Project saving is not enabled yet/);
  assert.match(appSource, /\.gfxproject\.json/);
  assert.match(appSource, /data-auth-form/);
  assert.match(appSource, /data-auth-request-form/);
  assert.match(cssSource, /\.auth-layout/);
  assert.match(cssSource, /\.auth-hero/);
  assert.match(cssSource, /\.auth-workflow/);
  assert.match(smoke, /Auth Gate Product Framing Smoke/);
  assert.match(smoke, /Live graphics for modern streams/);
  assert.match(smoke, /Enter Dekorum/);
  assert.match(readme, /PASS_13D_AUTH_GATE_PRODUCT_FRAMING_POLISH\.md/);
  assert.match(serverSource, /\/api\/beta-invites\/check/);
  assert.match(serverSource, /\/api\/projects/);
  assert.doesNotMatch(outputMarkup, /Live graphics for modern streams/);
  assert.doesNotMatch(outputMarkup, /data-auth-request-form/);
  assert.doesNotMatch(outputMarkup, /data-auth-sign-out/);
  assert.doesNotMatch(appSource, /SUPABASE_SECRET_KEY/);
});

test('Pass 13E invite funnel admin endpoint is token protected read only and documented', () => {
  const passDoc = readFileSync(
    new URL('../PASS_13E_INVITE_FUNNEL_ADMIN_DASHBOARD.md', import.meta.url),
    'utf8'
  );
  const serverSource = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const helperSource = readFileSync(new URL('../supabase-config.js', import.meta.url), 'utf8');
  const envExample = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

  assert.match(envExample, /ADMIN_DASHBOARD_TOKEN=replace-with-private-admin-token/);
  assert.match(serverSource, /\/api\/admin\/invite-funnel/);
  assert.match(serverSource, /sendAdminInviteFunnelResponse/);
  assert.match(serverSource, /validateAdminDashboardRequest\(request\)/);
  assert.match(serverSource, /getInviteFunnelAdminPayload\(createSupabaseServerClient\(\)\)/);
  assert.match(helperSource, /ADMIN_DASHBOARD_TOKEN/);
  assert.match(helperSource, /select\('email,status,notes,created_at,accepted_at,expires_at', \{ count: 'exact' \}\)/);
  assert.match(helperSource, /order\('created_at', \{ ascending: false \}\)/);
  assert.match(helperSource, /order\('email', \{ ascending: true \}\)/);
  assert.match(helperSource, /\.range\(from, to\)/);
  assert.match(helperSource, /complete: true/);
  assert.match(helperSource, /summary: getInviteAccessSummary\(records\)/);
  assert.match(helperSource, /recent: rows\.slice\(0, 50\)\.map\(formatInviteFunnelRow\)/);
  assert.match(helperSource, /records/);
  assert.match(passDoc, /GET \/api\/admin\/invite-funnel/);
  assert.match(passDoc, /read-only/);
  assert.match(passDoc, /No status mutation is performed/);
  assert.match(smoke, /Invite Funnel Admin Endpoint Smoke/);
  assert.match(risks, /Private-Preview Dashboard Exposes Identified Access Records/);
  assert.match(readme, /PASS_13E_INVITE_FUNNEL_ADMIN_DASHBOARD\.md/);
  assert.match(serverSource, /\/api\/beta-invites\/check/);
  assert.match(serverSource, /\/api\/projects/);
  assert.doesNotMatch(serverSource, /SUPABASE_SECRET_KEY.*sendJson/);
  assert.doesNotMatch(passDoc, /sb_secret_(?!your_server_only_secret_key)/);
});

test('Pass 12H auth gate request access stays branded scoped and non-enumerating', () => {
  const passDoc = readFileSync(
    new URL('../PASS_12H_AUTH_GATE_REQUEST_ACCESS.md', import.meta.url),
    'utf8'
  );
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');
  const serverSource = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const helperSource = readFileSync(new URL('../supabase-config.js', import.meta.url), 'utf8');
  const clientSource = readFileSync(new URL('../supabase-client.js', import.meta.url), 'utf8');
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const cssSource = readFileSync(new URL('../surfaces.css', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../supabase/migrations/0002_beta_invite_requests.sql', import.meta.url), 'utf8');

  assert.match(passDoc, /GFX Studio Private Preview/);
  assert.match(passDoc, /Project persistence remains disabled/);
  assert.match(passDoc, /non-enumerating/);
  assert.match(readme, /PASS_12H_AUTH_GATE_REQUEST_ACCESS\.md/);
  assert.match(risks, /Invite Request Flow Becomes An Approval Or Enumeration Endpoint/);
  assert.match(smoke, /Auth Gate Request Access Smoke/);
  assert.match(serverSource, /\/api\/beta-invites\/request/);
  assert.match(serverSource, /submitBetaInviteRequest\(body, createSupabaseServerClient\(\)\)/);
  assert.match(serverSource, /ok: result\.ok/);
  assert.match(serverSource, /message: result\.message/);
  assert.doesNotMatch(serverSource, /internalStatus/);
  assert.match(helperSource, /status: 'pending'/);
  assert.match(helperSource, /beta invite request insert failed/);
  assert.match(helperSource, /sanitizeDiagnosticValue/);
  assert.match(helperSource, /isDuplicateInviteRequestError/);
  assert.match(clientSource, /requestBetaInviteAccess/);
  assert.match(clientSource, /\/api\/beta-invites\/request/);
  assert.match(appSource, /Dekorum Private Preview/);
  assert.match(appSource, /data-auth-request-form/);
  assert.match(appSource, /Request access/);
  assert.match(cssSource, /body\.view-auth[\s\S]*background: #030407/);
  assert.match(cssSource, /\.auth-request/);
  assert.match(migration, /'pending'/);
  assert.match(migration, /grant select, insert on table public\.beta_invites to service_role/);
  assert.doesNotMatch(serverSource, /owner_user_id/);
  assert.doesNotMatch(appSource, /SUPABASE_SECRET_KEY/);
  assert.doesNotMatch(clientSource, /SUPABASE_SECRET_KEY/);
});
