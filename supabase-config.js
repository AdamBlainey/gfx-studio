import { createClient } from '@supabase/supabase-js';
import {
  CANONICAL_BETA_ORIGIN,
  LOCAL_DEVELOPMENT_ORIGIN,
  getSupportedApplicationOrigin
} from './origin-policy.js';

const TRUE_VALUES = new Set(['1', 'true', 'yes', 'on']);
const HOSTED_APP_ENVIRONMENTS = new Set(['production', 'staging']);

export function getSupabaseServerConfig(env = process.env) {
  const supabaseUrl = normalizeEnvValue(env.SUPABASE_URL);
  const publishableKey = normalizeEnvValue(env.SUPABASE_PUBLISHABLE_KEY);
  const secretKey = normalizeEnvValue(env.SUPABASE_SECRET_KEY);
  const authRequired = normalizeBoolean(env.AUTH_REQUIRED, false);
  const betaInviteRequired = normalizeBoolean(env.BETA_INVITE_REQUIRED, false);
  const projectPersistenceEnabled = normalizeBoolean(env.PROJECT_PERSISTENCE_ENABLED, false);
  const publicAppEnv = normalizeEnvValue(env.PUBLIC_APP_ENV) || 'local';
  const appBaseUrlConfigured = Object.hasOwn(env, 'APP_BASE_URL');
  const configuredAppBaseUrl = appBaseUrlConfigured
    ? getSupportedApplicationOrigin(normalizeEnvValue(env.APP_BASE_URL))
    : '';
  const appBaseUrl = appBaseUrlConfigured
    ? configuredAppBaseUrl
    : HOSTED_APP_ENVIRONMENTS.has(publicAppEnv.toLowerCase())
      ? CANONICAL_BETA_ORIGIN
      : LOCAL_DEVELOPMENT_ORIGIN;
  const appBaseUrlValid = Boolean(appBaseUrl);
  const configured = Boolean(supabaseUrl && publishableKey && secretKey);
  const publicConfigured = Boolean(supabaseUrl && publishableKey);

  return {
    configured,
    publicConfigured,
    authRequired,
    betaInviteRequired,
    projectPersistenceEnabled,
    publicAppEnv,
    appBaseUrl,
    appBaseUrlConfigured,
    appBaseUrlValid,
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
    publicAppBaseUrl: config.appBaseUrl,
    publicSupabaseUrl: config.publicConfigured ? config.supabaseUrl : null,
    publicSupabaseKey: config.publicConfigured ? config.publishableKey : null,
    status: getAuthStatus(config)
  };
}

export function shouldSendAccessRequestNotification(env = process.env) {
  return normalizeBoolean(env.ACCESS_REQUEST_NOTIFY_ENABLED, false)
    && Boolean(normalizeEnvValue(env.ACCESS_REQUEST_NOTIFY_TO))
    && Boolean(normalizeEnvValue(env.ACCESS_REQUEST_NOTIFY_FROM))
    && Boolean(normalizeEnvValue(env.RESEND_API_KEY));
}

export function shouldNotifyForInviteRequestResult(result) {
  return ['created', 'duplicate_or_existing'].includes(result?.internalStatus);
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

export async function submitBetaInviteRequest(payload, supabaseClient, options = {}) {
  const logger = options.logger || console;
  const request = normalizeBetaInviteRequest(payload);
  if (!request.ok) {
    return {
      ...request,
      message: request.message || 'Enter a valid email address.'
    };
  }

  if (!supabaseClient?.from) {
    logInviteRequestWarning(logger, 'beta invite request skipped: supabase server client unavailable');
    return createInviteRequestSuccess('skipped_no_client');
  }

  try {
    const insertPayload = {
      email: request.email,
      status: 'pending'
    };

    if (request.notes) insertPayload.notes = request.notes;

    const { error } = await supabaseClient
      .from('beta_invites')
      .insert(insertPayload);

    if (error) {
      if (isDuplicateInviteRequestError(error)) {
        return createInviteRequestSuccess('duplicate_or_existing');
      }
      logInviteRequestWarning(
        logger,
        `beta invite request insert failed: code=${sanitizeDiagnosticValue(error.code || 'unknown')} message=${sanitizeDiagnosticValue(error.message || 'unknown')}`
      );
      return createInviteRequestSuccess('insert_failed');
    }
  } catch {
    logInviteRequestWarning(logger, 'beta invite request insert failed: code=exception message=request failed');
    return createInviteRequestSuccess('insert_exception');
  }

  return createInviteRequestSuccess('created');
}

export function createAccessRequestNotificationPayload(requestData = {}, context = {}, env = process.env) {
  const request = normalizeBetaInviteRequest(requestData);
  if (!request.ok) return null;

  const name = normalizeRequestText(requestData.name, 80);
  const requestContext = normalizeRequestText(
    requestData.context || requestData.company || requestData.useCase || requestData.use_case,
    240
  );
  const timestamp = normalizeEnvValue(context.timestamp) || new Date().toISOString();
  const environment = normalizeRequestText(context.environment || context.envLabel || env.PUBLIC_APP_ENV || 'unknown', 80);
  const origin = normalizeRequestText(context.origin || context.requestOrigin || '', 240);
  const lines = [
    'New Dekorum access request',
    '',
    `Email: ${request.email}`,
    name ? `Name: ${name}` : 'Name: (not provided)',
    requestContext ? `Context: ${requestContext}` : 'Context: (not provided)',
    `Environment: ${environment || 'unknown'}`,
    `Submitted: ${timestamp}`,
    origin ? `Request origin: ${origin}` : '',
    '',
    'Review the request in Supabase beta_invites / invite requests.'
  ].filter(Boolean);

  return {
    from: normalizeEnvValue(env.ACCESS_REQUEST_NOTIFY_FROM),
    to: [normalizeEnvValue(env.ACCESS_REQUEST_NOTIFY_TO)],
    subject: 'New Dekorum access request',
    text: lines.join('\n')
  };
}

export async function sendAccessRequestNotification(requestData = {}, context = {}, options = {}) {
  const env = options.env || process.env;
  const logger = options.logger || console;
  const fetchImpl = options.fetch || globalThis.fetch;

  if (!shouldSendAccessRequestNotification(env)) {
    logInviteRequestInfo(logger, 'access request notification skipped: Resend notification is not configured');
    return { ok: true, skipped: true, reason: 'not_configured' };
  }

  if (typeof fetchImpl !== 'function') {
    logInviteRequestWarning(logger, 'access request notification skipped: fetch unavailable');
    return { ok: true, skipped: true, reason: 'fetch_unavailable' };
  }

  const payload = createAccessRequestNotificationPayload(requestData, context, env);
  if (!payload) {
    logInviteRequestWarning(logger, 'access request notification skipped: invalid request payload');
    return { ok: true, skipped: true, reason: 'invalid_request' };
  }

  try {
    const response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${normalizeEnvValue(env.RESEND_API_KEY)}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response?.ok) {
      const status = Number(response?.status) || 0;
      logInviteRequestWarning(logger, `access request notification failed: status=${status || 'unknown'}`);
      return { ok: true, skipped: true, reason: 'send_failed' };
    }

    return { ok: true, sent: true };
  } catch {
    logInviteRequestWarning(logger, 'access request notification failed: request exception');
    return { ok: true, skipped: true, reason: 'send_exception' };
  }
}

export const INVITE_FUNNEL_ADMIN_SCHEMA_VERSION = 2;
export const INVITE_FUNNEL_ADMIN_PAGE_SIZE = 100;
export const INVITE_FUNNEL_ADMIN_MAX_PAGES = 100;

export async function getInviteFunnelAdminPayload(supabaseClient, options = {}) {
  const pageSize = normalizeAdminPageSize(options.pageSize, INVITE_FUNNEL_ADMIN_PAGE_SIZE);
  const maxPages = normalizeAdminMaxPages(options.maxPages, INVITE_FUNNEL_ADMIN_MAX_PAGES);
  const now = normalizeAdminNow(options.now);
  if (!supabaseClient?.from) {
    return createAdminFailure(503, 'admin_unavailable', 'Admin invite funnel is unavailable.');
  }

  try {
    const rows = [];
    let expectedCount = null;

    for (let page = 0; page < maxPages; page += 1) {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      const { data, error, count } = await supabaseClient
        .from('beta_invites')
        .select('email,status,notes,created_at,accepted_at,expires_at', { count: 'exact' })
        .order('created_at', { ascending: false })
        .order('email', { ascending: true })
        .range(from, to);

      if (error || !Array.isArray(data) || !Number.isSafeInteger(count) || count < 0) {
        return createAdminFailure(503, 'admin_query_failed', 'Admin invite funnel is unavailable.');
      }

      if (expectedCount === null) {
        expectedCount = count;
        if (expectedCount > pageSize * maxPages) {
          return createAdminFailure(503, 'admin_result_too_large', 'Admin invite funnel is unavailable.');
        }
      } else if (count !== expectedCount) {
        return createAdminFailure(503, 'admin_data_changed', 'Admin invite funnel is unavailable.');
      }

      const expectedPageLength = Math.max(0, Math.min(pageSize, expectedCount - from));
      if (data.length !== expectedPageLength) {
        return createAdminFailure(503, 'admin_incomplete', 'Admin invite funnel is unavailable.');
      }

      rows.push(...data);
      if (rows.length === expectedCount) break;
    }

    if (expectedCount === null || rows.length !== expectedCount) {
      return createAdminFailure(503, 'admin_incomplete', 'Admin invite funnel is unavailable.');
    }

    const records = rows
      .map((row) => formatInviteAccessRecord(row, now))
      .sort(compareInviteAccessRecords);

    return {
      ok: true,
      schema_version: INVITE_FUNNEL_ADMIN_SCHEMA_VERSION,
      complete: true,
      refreshed_at: new Date(now).toISOString(),
      summary: getInviteAccessSummary(records),
      counts: getInviteFunnelCounts(rows),
      recent: rows.slice(0, 50).map(formatInviteFunnelRow),
      records
    };
  } catch {
    return createAdminFailure(503, 'admin_query_failed', 'Admin invite funnel is unavailable.');
  }
}

export function formatInviteAccessRecord(row = {}, now = Date.now()) {
  const source = row && typeof row === 'object' && !Array.isArray(row) ? row : {};
  const email = normalizeAdminEmail(source.email);
  const storedStatus = normalizeStoredInviteStatus(source.status);
  const requestedAt = normalizeAdminTimestamp(source.created_at);
  const acceptedStatusAt = normalizeAdminTimestamp(source.accepted_at);
  const expiry = evaluateAdminExpiry(source.expires_at, now);
  const notesValid = source.notes == null || typeof source.notes === 'string';
  const acceptedAtValid = source.accepted_at == null || source.accepted_at === '' || Boolean(acceptedStatusAt);
  const structuralValid = Boolean(email && isValidInviteRequestEmail(email) && requestedAt && notesValid && acceptedAtValid);
  let accessState = 'needs_review';
  let accessReason = 'invalid_record';

  if (structuralValid && storedStatus === 'revoked') {
    accessState = 'revoked';
    accessReason = 'revoked';
  } else if (structuralValid && expiry.state === 'malformed') {
    accessReason = 'malformed_expiry';
  } else if (structuralValid && expiry.state === 'expired') {
    accessReason = 'expired';
  } else if (structuralValid && storedStatus === 'expired') {
    accessReason = 'stored_expired';
  } else if (structuralValid && !['pending', 'invited', 'accepted', 'revoked'].includes(storedStatus)) {
    accessReason = 'unknown_status';
  } else if (structuralValid && storedStatus === 'pending') {
    accessState = 'pending';
    accessReason = 'pending_request';
  } else if (structuralValid && storedStatus === 'invited') {
    accessState = 'current_access';
    accessReason = 'invited';
  } else if (structuralValid && storedStatus === 'accepted') {
    accessState = 'current_access';
    accessReason = 'legacy_accepted';
  }

  const notes = parseInviteRequestNotes(source.notes);
  return {
    email: email || null,
    name: notes.name || null,
    context: notes.context || null,
    requested_at: requestedAt,
    access_state: accessState,
    access_reason: accessReason,
    stored_status: storedStatus || null,
    expires_at: expiry.timestamp,
    accepted_status_at: acceptedStatusAt
  };
}

export function getInviteAccessSummary(records = []) {
  const summary = {
    pending_requests: 0,
    current_access: 0,
    revoked: 0,
    expired_needs_review: 0
  };

  for (const record of Array.isArray(records) ? records : []) {
    if (record?.access_state === 'pending') summary.pending_requests += 1;
    else if (record?.access_state === 'current_access') summary.current_access += 1;
    else if (record?.access_state === 'revoked') summary.revoked += 1;
    else summary.expired_needs_review += 1;
  }

  return summary;
}

export function compareInviteAccessRecords(left = {}, right = {}) {
  const priority = { pending: 0, current_access: 1, needs_review: 2, revoked: 3 };
  const stateDifference = (priority[left.access_state] ?? 4) - (priority[right.access_state] ?? 4);
  if (stateDifference) return stateDifference;

  const leftTime = Date.parse(left.requested_at || '') || 0;
  const rightTime = Date.parse(right.requested_at || '') || 0;
  if (leftTime !== rightTime) return rightTime - leftTime;
  return String(left.email || '').localeCompare(String(right.email || ''));
}

export function getInviteFunnelCounts(rows = []) {
  const counts = {
    pending: 0,
    invited: 0,
    accepted: 0,
    revoked: 0
  };

  for (const row of Array.isArray(rows) ? rows : []) {
    const status = normalizeInviteStatus(row?.status);
    if (status in counts) counts[status] += 1;
  }

  return counts;
}

export function formatInviteFunnelRow(row = {}) {
  const notes = parseInviteRequestNotes(row.notes);
  return {
    email: normalizeInviteEmail(row.email),
    name: notes.name,
    context: notes.context,
    status: normalizeInviteStatus(row.status) || 'pending',
    created_at: normalizeNullableString(row.created_at),
    accepted_at: normalizeNullableString(row.accepted_at)
  };
}

export function validateAdminDashboardRequest(request, env = process.env) {
  const expectedToken = normalizeEnvValue(env.ADMIN_DASHBOARD_TOKEN);
  if (!expectedToken) {
    return createAdminFailure(503, 'admin_unconfigured', 'Admin invite funnel is not configured.');
  }

  const token = getBearerToken(request);
  if (!token) {
    return createAdminFailure(401, 'admin_auth_required', 'Admin authorization required.');
  }

  if (token !== expectedToken) {
    return createAdminFailure(403, 'admin_forbidden', 'Admin authorization failed.');
  }

  return { ok: true };
}

export function normalizeBetaInviteRequest(payload = {}) {
  const email = normalizeInviteEmail(payload.email);
  if (!isValidInviteRequestEmail(email)) {
    return {
      ok: false,
      code: 'invalid_email',
      message: 'Enter a valid email address.'
    };
  }

  const name = normalizeRequestText(payload.name, 80);
  const context = normalizeRequestText(payload.context || payload.company || payload.useCase || payload.use_case, 240);
  const notes = [
    name ? `Name: ${name}` : '',
    context ? `Context: ${context}` : ''
  ].filter(Boolean).join('\n');

  return {
    ok: true,
    email,
    notes
  };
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

  if (expiresAt) {
    const expiresAtTime = Date.parse(expiresAt);
    if (!Number.isFinite(expiresAtTime)) return createInviteFailure('invite_required');
    if (expiresAtTime <= now) return createInviteFailure('invite_expired');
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
    inviteRequired: config.betaInviteRequired,
    projectPersistenceEnabled: config.projectPersistenceEnabled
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

function createInviteRequestSuccess(internalStatus = 'ok') {
  const response = {
    ok: true,
    message: 'Request received. If approved, you’ll be able to sign in with this email.'
  };
  Object.defineProperty(response, 'internalStatus', {
    value: internalStatus,
    enumerable: false
  });
  return response;
}

function createAdminFailure(status, code, message) {
  return {
    ok: false,
    status,
    code,
    message
  };
}

function normalizeInviteStatus(status) {
  const normalized = typeof status === 'string' ? status.trim().toLowerCase() : '';
  return ['pending', 'invited', 'accepted', 'revoked', 'expired'].includes(normalized) ? normalized : '';
}

function normalizeStoredInviteStatus(status) {
  return typeof status === 'string' ? status.trim().toLowerCase().slice(0, 40) : '';
}

function normalizeAdminEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase().slice(0, 320) : '';
}

function normalizeAdminTimestamp(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

function evaluateAdminExpiry(value, now) {
  if (value == null || value === '') return { state: 'none', timestamp: null };
  const timestamp = normalizeAdminTimestamp(value);
  if (!timestamp) return { state: 'malformed', timestamp: null };
  return Date.parse(timestamp) <= now
    ? { state: 'expired', timestamp }
    : { state: 'valid', timestamp };
}

function normalizeAdminPageSize(value, fallback) {
  const pageSize = Number(value);
  if (!Number.isSafeInteger(pageSize)) return fallback;
  return Math.max(1, Math.min(1000, pageSize));
}

function normalizeAdminMaxPages(value, fallback) {
  const maxPages = Number(value);
  if (!Number.isSafeInteger(maxPages)) return fallback;
  return Math.max(1, Math.min(1000, maxPages));
}

function normalizeAdminNow(value) {
  const now = Number(value);
  return Number.isFinite(now) ? now : Date.now();
}

function parseInviteRequestNotes(notes) {
  const result = { name: '', context: '' };
  if (typeof notes !== 'string') return result;

  for (const line of notes.split(/\r?\n/)) {
    const [label, ...rest] = line.split(':');
    const key = label.trim().toLowerCase();
    const value = rest.join(':').trim();
    if (key === 'name') result.name = normalizeRequestText(value, 80);
    if (key === 'context') result.context = normalizeRequestText(value, 240);
  }

  return result;
}

function normalizeNullableString(value) {
  return typeof value === 'string' ? value : null;
}

function isValidInviteRequestEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function normalizeRequestText(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

function isDuplicateInviteRequestError(error) {
  return error?.code === '23505' || /duplicate key/i.test(String(error?.message || ''));
}

function logInviteRequestWarning(logger, message) {
  if (typeof logger?.warn === 'function') logger.warn(message);
}

function logInviteRequestInfo(logger, message) {
  if (typeof logger?.info === 'function') logger.info(message);
}

function sanitizeDiagnosticValue(value) {
  return String(value || 'unknown')
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[redacted-email]')
    .replace(/https?:\/\/[^\s]+/g, '[redacted-url]')
    .replace(/\b[a-f0-9-]{24,}\b/gi, '[redacted-id]')
    .replace(/sb_(publishable|secret)_[a-z0-9_-]+/gi, '[redacted-key]')
    .slice(0, 180);
}
