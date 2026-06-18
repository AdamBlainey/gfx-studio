import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  getDisabledProjectPersistencePayload,
  getPublicSupabaseConfig,
  getSupabaseServerConfig,
  isSupabaseConfigured
} from '../supabase-config.js';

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
  assert.match(appSource, /fetch\('\/api\/auth\/config'/);
  assert.match(appSource, /authConfig\.authRequired/);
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
