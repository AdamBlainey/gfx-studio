# Pass 12C - Supabase Invite Allowlist DB Check

## Summary

This pass connects the authenticated Supabase user to the `beta_invites` allowlist check. The invite gate is server-side, uses the validated Supabase user email, and keeps Project persistence disabled.

No real Supabase values, tester emails, or Project data are recorded. No Project create/save/open persistence is enabled.

## Current State

- Magic-link auth works locally.
- Signed-in state exists.
- Sign out exists.
- Project persistence remains disabled.
- Invite allowlist was design/scaffold only before this pass.
- This pass implements invite DB checking but not Project persistence.

## Security Posture

- The server validates the bearer token first.
- Invite check uses `authContext.user.email`.
- Client-supplied email is ignored for authenticated allowlist decisions.
- Invite responses avoid email enumeration.
- `SUPABASE_SECRET_KEY` remains server-only.
- No real env values are recorded.
- No Project data is saved.

## Supabase Table Requirement

The expected `beta_invites` table comes from `supabase/migrations/0001_auth_projects.sql`.

Expected fields:

- `email`
- `status`
- `expires_at`
- `accepted_at`
- `created_at`

Allowed statuses:

- `invited`
- `accepted`

Blocked:

- no row
- revoked status
- expired status
- mismatched email
- expired timestamp

If the migration has not been applied to Supabase yet, local live invite smoke cannot pass. This pass can be tested with mocks in CI; live smoke requires applying the schema manually and adding a test invite row.

## Server-Side Invite Lookup

The server invite helper:

- normalizes the authenticated user's email server-side
- queries `beta_invites` for that normalized email
- selects only `email,status,expires_at,accepted_at`
- limits the result with `maybeSingle`
- evaluates `invited` and `accepted` as allowed
- blocks missing, revoked, expired, and mismatched invites
- returns only allow/block status to the route

It does not expose the invite list, return invite row data, implement referral rewards, or accept a client-provided email as authority.

## Route Behavior

`/api/beta-invites/check` is separate from `/api/projects`.

When `AUTH_REQUIRED=false`:

- route returns allowed/not-required for public preview safety

When `AUTH_REQUIRED=true`:

- missing bearer token returns `401 auth_required`
- invalid bearer token returns `401 invalid_token`
- validated bearer token resolves server-side user id/email

When `BETA_INVITE_REQUIRED=false`:

- validated users are allowed
- response says invite is not required

When `BETA_INVITE_REQUIRED=true`:

- invited/accepted users are allowed
- missing/revoked users receive generic `invite_required`
- expired users receive generic `invite_expired`
- responses do not include email values or invite row details

`/api/projects` remains disabled. A valid bearer token can pass the auth boundary, but Project persistence still returns authenticated-but-not-implemented status.

## Auth Shell Integration

When signed in:

- if invite gating is off, the existing signed-in state and Continue to Studio flow remains
- if invite gating is on, the app calls `/api/beta-invites/check` with the bearer token
- allowed users see Continue to Studio
- blocked users see an invite-required state and Sign out
- server or network invite-check failure fails closed when invite gating is required

The client never sends or chooses the allowlist email. The server uses the authenticated Supabase user email.

## Manual Supabase Setup

Do not record real values in repo docs.

In Supabase SQL editor, apply:

```txt
supabase/migrations/0001_auth_projects.sql
```

Then add a test invite row with a placeholder email:

```sql
insert into beta_invites (email, status)
values ('tester@example.com', 'invited')
on conflict (email) do update set status = 'invited';
```

## Manual Local Smoke

Local `.env`:

```txt
AUTH_REQUIRED=true
BETA_INVITE_REQUIRED=true
```

Run:

```bash
node --env-file=.env server.js
```

Smoke:

- signed-in invited tester can continue to Home
- sign out works
- non-invited account is blocked if available
- `/api/beta-invites/check` with a valid token returns allowed
- `/api/beta-invites/check` without token returns `401`
- `/api/projects` still returns persistence disabled after valid auth
- no secrets appear in responses

Live DB smoke has not been performed in this pass.

## What Was Not Implemented

- Project create/save/open persistence
- RLS live Project smoke
- invite admin UI
- referral rewards
- billing or Stripe
- workspaces or teams
- production asset storage
- telemetry
- `dash.mixup.live` integration
- OGraf export
- social comments
- NDI
- WebM/video support
- multi-output
- FAK assignment
- landing page changes
- Render config changes

## Next Recommended Pass

Apply the Supabase schema in the live project, add a test invite row privately, run live invite DB smoke, and then run RLS Project smoke before enabling any Project persistence route.
