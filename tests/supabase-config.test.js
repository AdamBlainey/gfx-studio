import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  evaluateInviteForUser,
  getAuthContext,
  getBearerToken,
  getDisabledProjectPersistencePayload,
  getPublicSupabaseConfig,
  getSupabaseServerConfig,
  isSupabaseConfigured,
  normalizeInviteEmail
} from '../supabase-config.js';
import {
  checkDisabledProjectPersistence,
  createBrowserSupabaseClient,
  getAccessToken,
  getAuthConfig,
  getCurrentSession,
  normalizeAuthEmail,
  requestMagicLink,
  signOut
} from '../supabase-client.js';

test('Supabase public config never exposes server-only secret key', () => {
  const env = {
    SUPABASE_URL: 'https://your-project-ref.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_placeholder',
    SUPABASE_SECRET_KEY: 'sb_secret_your_server_only_secret_key',
    AUTH_REQUIRED: 'true',
    BETA_INVITE_REQUIRED: 'true',
    PUBLIC_APP_ENV: 'test'
  };

  const serverConfig = getSupabaseServerConfig(env);
  const publicConfig = getPublicSupabaseConfig(env);

  assert.equal(serverConfig.secretKey, 'sb_secret_your_server_only_secret_key');
  assert.equal(publicConfig.authConfigured, true);
  assert.equal(publicConfig.authRequired, true);
  assert.equal(publicConfig.betaInviteRequired, true);
  assert.equal(publicConfig.publicSupabaseUrl, 'https://your-project-ref.supabase.co');
  assert.equal(publicConfig.publicSupabaseKey, 'sb_publishable_placeholder');
  assert.equal(JSON.stringify(publicConfig).includes('sb_secret_your_server_only_secret_key'), false);
  assert.equal('secretKey' in publicConfig, false);
  assert.equal('SUPABASE_SECRET_KEY' in publicConfig, false);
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
});

test('Server and client auth spike stay gated and do not expose secrets', () => {
  const serverSource = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const risks = readFileSync(new URL('../KNOWN_RISKS.md', import.meta.url), 'utf8');
  const smoke = readFileSync(new URL('../SMOKE_TESTS.md', import.meta.url), 'utf8');

  assert.match(serverSource, /\/api\/auth\/config/);
  assert.match(serverSource, /\/api\/projects/);
  assert.match(serverSource, /getDisabledProjectPersistencePayload/);
  assert.match(appSource, /getAuthConfig/);
  assert.match(appSource, /if \(authConfig\.authRequired\)/);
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
    status: 'revoked'
  }, now).allowed, false);
  assert.equal(evaluateInviteForUser(user, {
    email: 'oscar@example.com',
    status: 'invited',
    expires_at: '2026-06-17T12:00:00Z'
  }, now).code, 'invite_expired');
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
  assert.match(serverSource, /getDisabledProjectPersistencePayload/);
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
  assert.match(appSource, /\['designer', 'operator'\]\.includes\(route\?\.view\)/);
  assert.match(appSource, /data-auth-app-sign-out/);
  assert.match(appSource, /await signOut\(authenticatedAppContext\.client\)/);
  assert.match(css, /\.topbar-auth-controls\s*\{/);
  assert.doesNotMatch(passDoc, /sb_secret_(?!your_server_only_secret_key)/);
  assert.doesNotMatch(appSource, /SUPABASE_SECRET_KEY/);
});
