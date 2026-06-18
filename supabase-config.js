import { createClient } from '@supabase/supabase-js';

const TRUE_VALUES = new Set(['1', 'true', 'yes', 'on']);

export function getSupabaseServerConfig(env = process.env) {
  const supabaseUrl = normalizeEnvValue(env.SUPABASE_URL);
  const publishableKey = normalizeEnvValue(env.SUPABASE_PUBLISHABLE_KEY);
  const secretKey = normalizeEnvValue(env.SUPABASE_SECRET_KEY);
  const authRequired = normalizeBoolean(env.AUTH_REQUIRED, false);
  const betaInviteRequired = normalizeBoolean(env.BETA_INVITE_REQUIRED, false);
  const publicAppEnv = normalizeEnvValue(env.PUBLIC_APP_ENV) || 'local';
  const appBaseUrl = normalizeEnvValue(env.APP_BASE_URL) || 'http://localhost:8000';
  const configured = Boolean(supabaseUrl && publishableKey && secretKey);
  const publicConfigured = Boolean(supabaseUrl && publishableKey);

  return {
    configured,
    publicConfigured,
    authRequired,
    betaInviteRequired,
    publicAppEnv,
    appBaseUrl,
    supabaseUrl,
    publishableKey,
    secretKey
  };
}

export function getPublicSupabaseConfig(env = process.env) {
  const config = getSupabaseServerConfig(env);

  return {
    authConfigured: config.publicConfigured,
    authRequired: config.authRequired,
    betaInviteRequired: config.betaInviteRequired,
    publicAppEnv: config.publicAppEnv,
    publicSupabaseUrl: config.publicConfigured ? config.supabaseUrl : null,
    publicSupabaseKey: config.publicConfigured ? config.publishableKey : null,
    status: getAuthStatus(config)
  };
}

export function isSupabaseConfigured(env = process.env) {
  return getSupabaseServerConfig(env).configured;
}

export function isAuthRequired(env = process.env) {
  return getSupabaseServerConfig(env).authRequired;
}

export function isBetaInviteRequired(env = process.env) {
  return getSupabaseServerConfig(env).betaInviteRequired;
}

export function createSupabaseServerClient(env = process.env) {
  const config = getSupabaseServerConfig(env);
  if (!config.configured) return null;

  return createClient(config.supabaseUrl, config.secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}

export function getDisabledProjectPersistencePayload(env = process.env) {
  const config = getSupabaseServerConfig(env);

  return {
    ok: false,
    status: config.authRequired && config.configured ? 'not_implemented' : 'disabled',
    message: config.authRequired && config.configured
      ? 'Authenticated project persistence is not enabled in this spike.'
      : 'Project persistence is disabled for the public preview.',
    authRequired: config.authRequired,
    authConfigured: config.publicConfigured
  };
}

function getAuthStatus(config) {
  if (!config.authRequired) return 'public-preview';
  if (!config.publicConfigured) return 'auth-required-unconfigured';
  return 'auth-required';
}

function normalizeBoolean(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  return TRUE_VALUES.has(String(value).trim().toLowerCase());
}

function normalizeEnvValue(value) {
  return typeof value === 'string' ? value.trim() : '';
}
