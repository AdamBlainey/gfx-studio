import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

import {
  INVITE_FUNNEL_ADMIN_SCHEMA_VERSION,
  compareInviteAccessRecords,
  formatInviteAccessRecord,
  getInviteAccessSummary,
  getInviteFunnelAdminPayload
} from '../supabase-config.js';

const FIXED_NOW = Date.parse('2026-09-13T12:00:00.000Z');

function inviteRow(index, overrides = {}) {
  const day = String((index % 27) + 1).padStart(2, '0');
  return {
    email: `person-${String(index).padStart(3, '0')}@example.com`,
    status: 'invited',
    notes: `Name: Person ${index}\nContext: Fictional production ${index}`,
    created_at: `2026-08-${day}T10:00:00.000Z`,
    accepted_at: null,
    expires_at: '2026-12-01T00:00:00.000Z',
    ...overrides
  };
}

function createPagedInviteClient(sourceRows, options = {}) {
  const orderedRows = [...sourceRows].sort((left, right) => {
    const timeDifference = Date.parse(right.created_at) - Date.parse(left.created_at);
    return timeDifference || String(left.email).localeCompare(String(right.email));
  });
  const calls = [];
  let rangeCall = 0;
  const client = {
    get auth() {
      throw new Error('admin funnel must not query auth.users');
    },
    from(table) {
      calls.push(['from', table]);
      const query = {
        select(columns, selectOptions) {
          calls.push(['select', columns, selectOptions]);
          return query;
        },
        order(column, orderOptions) {
          calls.push(['order', column, orderOptions]);
          return query;
        },
        async range(from, to) {
          const page = rangeCall;
          rangeCall += 1;
          calls.push(['range', from, to]);
          if (options.failPage === page) {
            return {
              data: null,
              count: orderedRows.length,
              error: { message: `private detail person-${page}@example.com` }
            };
          }
          const count = options.counts?.[page] ?? orderedRows.length;
          const data = orderedRows.slice(from, to + 1);
          if (options.shortPage === page && data.length) data.pop();
          return { data, count, error: null };
        }
      };
      return query;
    }
  };
  return { client, calls };
}

test('admin classification separates request status, current entitlement, and denied review states', () => {
  const cases = [
    [inviteRow(1, { status: 'pending', expires_at: null }), 'pending', 'pending_request'],
    [inviteRow(2, { status: 'invited' }), 'current_access', 'invited'],
    [inviteRow(3, { status: 'accepted', accepted_at: '2026-08-03T11:00:00Z' }), 'current_access', 'legacy_accepted'],
    [inviteRow(4, { status: 'invited', expires_at: '2026-09-01T00:00:00Z' }), 'needs_review', 'expired'],
    [inviteRow(5, { status: 'accepted', expires_at: '2026-09-01T00:00:00Z' }), 'needs_review', 'expired'],
    [inviteRow(6, { status: 'accepted', expires_at: 'not-a-date' }), 'needs_review', 'malformed_expiry'],
    [inviteRow(7, { status: 'revoked', expires_at: null }), 'revoked', 'revoked'],
    [inviteRow(8, { status: 'revoked', expires_at: '2026-09-01T00:00:00Z' }), 'revoked', 'revoked'],
    [inviteRow(9, { status: 'revoked', expires_at: 'not-a-date' }), 'revoked', 'revoked'],
    [inviteRow(10, { status: 'expired', expires_at: null }), 'needs_review', 'stored_expired'],
    [inviteRow(11, { status: 'unexpected', expires_at: null }), 'needs_review', 'unknown_status'],
    [inviteRow(12, { email: 'invalid', expires_at: null }), 'needs_review', 'invalid_record']
  ];

  const records = cases.map(([row, state, reason]) => {
    const record = formatInviteAccessRecord(row, FIXED_NOW);
    assert.equal(record.access_state, state);
    assert.equal(record.access_reason, reason);
    return record;
  });

  assert.deepEqual(getInviteAccessSummary(records), {
    pending_requests: 1,
    current_access: 2,
    revoked: 3,
    expired_needs_review: 6
  });
});

test('version 2 retains the legacy counts and capped recent fields for a GFX-first rollout', async () => {
  const rows = Array.from({ length: 61 }, (_, index) => inviteRow(index, {
    status: index % 2 === 0 ? 'pending' : 'invited',
    expires_at: null
  }));
  const { client } = createPagedInviteClient(rows);
  const payload = await getInviteFunnelAdminPayload(client, { now: FIXED_NOW });

  assert.equal(payload.schema_version, 2);
  assert.equal(payload.complete, true);
  assert.equal(payload.records.length, 61);
  assert.equal(payload.recent.length, 50);
  assert.deepEqual(payload.counts, { pending: 31, invited: 30, accepted: 0, revoked: 0 });
  assert.deepEqual(Object.keys(payload.recent[0]).sort(), [
    'accepted_at', 'context', 'created_at', 'email', 'name', 'status'
  ]);
});

test('null optional fields remain null and accepted_at is labelled only as a stored-status timestamp', () => {
  const record = formatInviteAccessRecord(inviteRow(1, {
    notes: null,
    accepted_at: null,
    expires_at: null
  }), FIXED_NOW);

  assert.equal(record.name, null);
  assert.equal(record.context, null);
  assert.equal(record.expires_at, null);
  assert.equal(record.accepted_status_at, null);
  assert.equal('first_sign_in_at' in record, false);
  assert.equal('last_sign_in_at' in record, false);
  assert.equal('activated_at' in record, false);
});

test('complete admin pagination exceeds 50 rows and crosses multiple ordinary page boundaries', async () => {
  const rows = Array.from({ length: 151 }, (_, index) => inviteRow(index, {
    status: index % 4 === 0 ? 'pending' : index % 4 === 1 ? 'invited' : index % 4 === 2 ? 'accepted' : 'revoked',
    expires_at: null
  }));
  const { client, calls } = createPagedInviteClient(rows);
  const payload = await getInviteFunnelAdminPayload(client, {
    maxPages: 10,
    now: FIXED_NOW
  });

  assert.equal(payload.ok, true);
  assert.equal(payload.schema_version, INVITE_FUNNEL_ADMIN_SCHEMA_VERSION);
  assert.equal(payload.complete, true);
  assert.equal(payload.records.length, 151);
  assert.equal(Object.values(payload.summary).reduce((sum, value) => sum + value, 0), 151);
  assert.deepEqual(calls.filter(([name]) => name === 'range'), [
    ['range', 0, 99],
    ['range', 100, 199]
  ]);
  assert.deepEqual(new Set(calls.filter(([name]) => name === 'from').map(([, table]) => table)), new Set(['beta_invites']));
});

test('admin rows use deterministic state priority then recent-first and email ordering', async () => {
  const rows = [
    inviteRow(1, { email: 'zulu@example.com', status: 'revoked', created_at: '2026-08-10T10:00:00Z', expires_at: null }),
    inviteRow(2, { email: 'bravo@example.com', status: 'invited', created_at: '2026-08-11T10:00:00Z', expires_at: null }),
    inviteRow(3, { email: 'alpha@example.com', status: 'pending', created_at: '2026-08-09T10:00:00Z', expires_at: null }),
    inviteRow(4, { email: 'charlie@example.com', status: 'pending', created_at: '2026-08-12T10:00:00Z', expires_at: null }),
    inviteRow(5, { email: 'review@example.com', status: 'expired', created_at: '2026-08-13T10:00:00Z', expires_at: null })
  ];
  const { client } = createPagedInviteClient(rows);
  const payload = await getInviteFunnelAdminPayload(client, { pageSize: 2, now: FIXED_NOW });

  assert.deepEqual(payload.records.map(({ email }) => email), [
    'charlie@example.com',
    'alpha@example.com',
    'bravo@example.com',
    'review@example.com',
    'zulu@example.com'
  ]);
  assert.ok(payload.records.every((record, index, records) => index === 0 || compareInviteAccessRecords(records[index - 1], record) <= 0));
});

test('required-page failure, changing counts, short pages, and defensive maximum fail the complete refresh generically', async () => {
  const rows = Array.from({ length: 5 }, (_, index) => inviteRow(index));
  const scenarios = [
    [createPagedInviteClient(rows, { failPage: 1 }).client, { pageSize: 2, maxPages: 3 }, 'admin_query_failed'],
    [createPagedInviteClient(rows, { counts: [5, 6] }).client, { pageSize: 2, maxPages: 3 }, 'admin_data_changed'],
    [createPagedInviteClient(rows, { shortPage: 1 }).client, { pageSize: 2, maxPages: 3 }, 'admin_incomplete'],
    [createPagedInviteClient(rows).client, { pageSize: 2, maxPages: 2 }, 'admin_result_too_large']
  ];

  for (const [client, options, code] of scenarios) {
    const payload = await getInviteFunnelAdminPayload(client, { ...options, now: FIXED_NOW });
    assert.equal(payload.ok, false);
    assert.equal(payload.status, 503);
    assert.equal(payload.code, code);
    assert.equal(payload.message, 'Admin invite funnel is unavailable.');
    assert.doesNotMatch(JSON.stringify(payload), /person-|private detail|example\.com/i);
    assert.equal('records' in payload, false);
    assert.equal('summary' in payload, false);
  }
});

test('admin response exposes only invite administration fields and never queries auth, Projects, sessions, or telemetry', async () => {
  const { client, calls } = createPagedInviteClient([inviteRow(1, {
    owner_user_id: 'not-returned',
    project_json: { secret: 'not-returned' },
    session_id: 'not-returned',
    telemetry_id: 'not-returned'
  })]);
  const payload = await getInviteFunnelAdminPayload(client, { now: FIXED_NOW });

  assert.equal(payload.ok, true);
  assert.deepEqual(Object.keys(payload).sort(), [
    'complete', 'counts', 'ok', 'recent', 'records', 'refreshed_at', 'schema_version', 'summary'
  ]);
  assert.deepEqual(Object.keys(payload.records[0]).sort(), [
    'accepted_status_at', 'access_reason', 'access_state', 'context', 'email',
    'expires_at', 'name', 'requested_at', 'stored_status'
  ]);
  assert.doesNotMatch(JSON.stringify(payload), /owner_user_id|project_json|session_id|telemetry_id|not-returned/);
  assert.ok(calls.every((call) => call[0] !== 'from' || call[1] === 'beta_invites'));
});

test('real admin HTTP boundary fails closed and returns no-store without leaking credentials', async (t) => {
  const server = await startServer(t);
  const missing = await fetch(`${server.origin}/api/admin/invite-funnel`);
  const invalid = await fetch(`${server.origin}/api/admin/invite-funnel`, {
    headers: { Authorization: 'Bearer fictional-wrong-token' }
  });
  const unavailable = await fetch(`${server.origin}/api/admin/invite-funnel`, {
    headers: { Authorization: 'Bearer fictional-admin-token' }
  });

  assert.equal(missing.status, 401);
  assert.equal(invalid.status, 403);
  assert.equal(unavailable.status, 503);
  for (const response of [missing, invalid, unavailable]) {
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.doesNotMatch(await response.text(), /fictional-(wrong-)?token|SUPABASE|database|example\.com/i);
  }
});

async function startServer(t) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url),
    env: {
      PORT: '0',
      ADMIN_DASHBOARD_TOKEN: 'fictional-admin-token'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const port = await new Promise((resolve, reject) => {
    let stdout = '';
    const timer = setTimeout(() => reject(new Error(`server start timeout: ${stderr}`)), 5000);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
      const match = stdout.match(/localhost:(\d+)/);
      if (!match) return;
      clearTimeout(timer);
      resolve(Number(match[1]));
    });
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`server exited before listening: ${code} ${stderr}`));
    });
  });
  t.after(() => {
    if (!child.killed) child.kill('SIGTERM');
  });
  return { origin: `http://127.0.0.1:${port}` };
}
