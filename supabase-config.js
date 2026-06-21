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

export function getBearerToken(request) {
  const authorization = getHeaderValue(request, 'authorization');
  if (!authorization) return null;

  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;

  const token = match[1].trim();
  return token || null;
}

export async function getAuthContext(request, options = {}) {
  const env = options.env || process.env;
  const token = getBearerToken(request);
  if (!token) return createAuthFailure(401, 'auth_required', 'Authentication required.');

  const config = getSupabaseServerConfig(env);
  if (!config.configured) {
    return createAuthFailure(503, 'auth_unconfigured', 'Authentication is not configured.');
  }

  const supabase = options.supabaseClient || createSupabaseServerClient(env);
  if (!supabase?.auth?.getUser) {
    return createAuthFailure(503, 'auth_unavailable', 'Authentication is unavailable.');
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    const user = data?.user;
    if (error || !user?.id) {
      return createAuthFailure(401, 'invalid_token', 'Authentication token is invalid.');
    }

    return {
      ok: true,
      user: {
        id: String(user.id),
        email: normalizeInviteEmail(user.email)
      }
    };
  } catch {
    return createAuthFailure(401, 'invalid_token', 'Authentication token is invalid.');
  }
}

export async function checkInviteForAuthenticatedUser(user, supabaseClient, now = Date.now()) {
  const email = normalizeInviteEmail(user?.email);
  if (!email || !supabaseClient?.from) return createInviteFailure('invite_required');

  try {
    const { data, error } = await supabaseClient
      .from('beta_invites')
      .select('email,status,expires_at,accepted_at')
      .eq('email', email)
      .maybeSingle();

    if (error || !data) return createInviteFailure('invite_required');
    return evaluateInviteForUser({ email }, data, now);
  } catch {
    return createInviteFailure('invite_required');
  }
}

export function normalizeInviteEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

export function evaluateInviteForUser(user, invite, now = Date.now()) {
  const userEmail = normalizeInviteEmail(user?.email);
  const inviteEmail = normalizeInviteEmail(invite?.email);
  const status = typeof invite?.status === 'string' ? invite.status.trim().toLowerCase() : '';
  const expiresAt = invite?.expires_at || invite?.expiresAt || null;

  if (!userEmail || !inviteEmail || userEmail !== inviteEmail) {
    return createInviteFailure('invite_required');
  }

  if (!['invited', 'accepted'].includes(status)) {
    return createInviteFailure('invite_required');
  }

  if (expiresAt && Date.parse(expiresAt) <= now) {
    return createInviteFailure('invite_expired');
  }

  return { ok: true, allowed: true };
}

export function getDisabledProjectPersistencePayload(env = process.env, options = {}) {
  const config = getSupabaseServerConfig(env);

  return {
    ok: false,
    status: config.authRequired && config.configured ? 'not_implemented' : 'disabled',
    message: config.authRequired && config.configured
      ? 'Authenticated project persistence is not enabled in this spike.'
      : 'Project persistence is disabled for the public preview.',
    authRequired: config.authRequired,
    authConfigured: config.publicConfigured,
    authenticated: Boolean(options.authenticated),
    inviteRequired: config.betaInviteRequired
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

function getHeaderValue(request, name) {
  const headers = request?.headers;
  if (!headers) return '';
  if (typeof headers.get === 'function') return headers.get(name) || '';
  return headers[name] || headers[name.toLowerCase()] || headers[name.toUpperCase()] || '';
}

function createAuthFailure(status, code, message) {
  return {
    ok: false,
    status,
    code,
    message
  };
}

function createInviteFailure(code) {
  return {
    ok: false,
    allowed: false,
    code
  };
}
