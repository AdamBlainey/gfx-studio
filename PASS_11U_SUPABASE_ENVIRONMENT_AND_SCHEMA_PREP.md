# Pass 11U - Supabase Environment And Schema Prep

## Summary

This pass prepares the Supabase setup for the future minimal auth + account-owned Project persistence implementation. It defines environment surfaces, tables, RLS posture, SQL draft, invite flow decisions, and smoke expectations, but does not implement auth or persistence code.

This is planning/prep only. It does not add Supabase dependencies, app code, `.env`, auth/login/accounts, invite system behavior, referral rewards, billing, telemetry, durable persistence code, production storage, Render config, landing page changes, or archive changes.

## Implementation Target

`Supabase Auth + invite allowlist + account-owned Project JSON persistence + export remains available`

Why:

- Supabase Auth gives tester identity.
- Invite allowlist keeps beta controlled.
- Project JSON persistence gives private account-owned Shows.
- `.gfxproject.json` remains portable.
- Preview/Program runtime remains separate and unsaved.

Official Supabase docs checked for this prep pass:

- Supabase Auth overview
- Supabase passwordless email / Magic Link docs
- Supabase API keys docs
- Supabase Row Level Security docs
- Supabase Storage docs

Do not make pricing, quota, or free-tier assumptions without rechecking current provider pages before implementation.

## Supabase Project Setup Checklist

- Create Supabase project.
- Record project URL.
- Record anon/publishable key.
- Record service-role/secret key for server-only use if needed.
- Confirm auth email settings.
- Decide magic-link/passwordless vs email/password.
- Configure allowed redirect URLs for local and staging.
- Configure site URL / redirect URLs.
- Add local development URL:
  - `http://localhost:8000`
- Add staging URL:
  - `https://gfx-studio.onrender.com`
- Later production/custom domains if needed.
- Decide invite-only behavior before exposing beta.
- Confirm no secret keys are committed.
- Add Render environment variables only after implementation starts.
- Add local `.env` only after implementation starts.
- Add `.env.example` later with placeholder names only.

## Environment Variable Plan

Client-safe:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` or `SUPABASE_PUBLISHABLE_KEY`, depending on current Supabase key naming

Server-only:

- `SUPABASE_SERVICE_ROLE_KEY` or equivalent secret key, only if admin/invite operations require it
- optional `SUPABASE_JWT_SECRET` only if server-side JWT verification is implemented directly

App-level:

- `AUTH_REQUIRED`
- `BETA_INVITE_REQUIRED`
- `APP_BASE_URL`
- `PUBLIC_APP_ENV` such as `local`, `staging`, or `production`

Clarifications:

- Browser bundle must never receive service-role/secret key.
- Server-only keys live in Render env vars and local `.env`.
- `.env` must not be committed.
- `.env.example` should contain only placeholders.
- Client-side public/publishable keys must still rely on RLS and server-side checks where appropriate; they are not authorization by themselves.

## Draft Schema

This SQL is a draft for review, not a migration to run in this pass.

### `beta_invites`

```sql
create table beta_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  status text not null default 'invited',
  invited_by_user_id uuid null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz null,
  expires_at timestamptz null,
  notes text null,
  constraint beta_invites_status_check
    check (status in ('invited', 'accepted', 'revoked', 'expired'))
);
```

Notes:

- Email should be normalized/lowercased by app/server logic.
- `invited_by_user_id` becomes important later for referral attribution, but no referral rewards now.
- Invite administration should be server/admin only until a safe accept flow is designed.

### `projects`

```sql
create table projects (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null,
  name text not null,
  project_json jsonb not null,
  schema_version text not null,
  source text not null default 'created',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_opened_at timestamptz null,
  archived_at timestamptz null,
  constraint projects_source_check
    check (source in ('created', 'imported', 'duplicated', 'unknown')),
  constraint projects_name_not_empty
    check (length(trim(name)) > 0)
);

create index projects_owner_user_id_idx on projects (owner_user_id);
create index projects_updated_at_idx on projects (updated_at);
create index projects_archived_at_idx on projects (archived_at);
create index projects_owner_archived_updated_idx
  on projects (owner_user_id, archived_at, updated_at desc);
```

Notes:

- `project_json` should store the current internal GFX Studio Project shape.
- `schema_version` should match the Project schema version stored inside `project_json`.
- `owner_user_id` should be tied to the authenticated Supabase user id.
- Do not use public slugs or session ids as security boundaries.

### Optional Later Tables

Describe but do not implement yet:

- `project_versions`
- `events`
- `assets`
- `asset_objects`
- `teams`
- `workspace_members`
- `entitlements`
- `referral_credits`

## RLS Policy Draft

Exact SQL must be reviewed before applying in Supabase. RLS tests are required during implementation.

### `projects`

Concept:

- Enable RLS.
- Authenticated users can select their own rows.
- Authenticated users can insert rows with `owner_user_id = auth.uid()`.
- Authenticated users can update/delete/archive their own rows.
- No public anonymous reads.

SQL skeleton:

```sql
alter table projects enable row level security;

create policy "projects_select_own"
on projects
for select
to authenticated
using (owner_user_id = auth.uid());

create policy "projects_insert_own"
on projects
for insert
to authenticated
with check (owner_user_id = auth.uid());

create policy "projects_update_own"
on projects
for update
to authenticated
using (owner_user_id = auth.uid())
with check (owner_user_id = auth.uid());

create policy "projects_delete_own"
on projects
for delete
to authenticated
using (owner_user_id = auth.uid());
```

Implementation note:

- Prefer soft archive in app behavior first. A delete policy may be unnecessary initially if the app only updates `archived_at`.

### `beta_invites`

Concept:

- Avoid direct client writes initially.
- Invite admin operations should be server-only.
- Invite accept/check flow needs careful design:
  - client may submit email/code to server
  - server checks invite table
  - server returns allowed/not allowed
- Do not expose full invite list to clients.

SQL skeleton direction:

```sql
alter table beta_invites enable row level security;
```

Do not add broad client policies until the invite acceptance flow is designed. Server-only operations can use privileged server credentials when needed, but those credentials must never ship to the browser.

## Auth Flow Options

### Magic-Link / Passwordless

Pros:

- low friction
- no password management
- good for invite-only testers

Cons:

- email deliverability/link friction
- redirect handling must be correct
- can be awkward for local testing

### Email / Password

Pros:

- straightforward mental model
- easier repeated local testing

Cons:

- password reset/security burden
- more account-management UX

Recommendation:

- Magic-link/passwordless as first candidate for beta testers.
- Email/password is acceptable if implementation/testing speed is more important.

Decision still required by Adam before implementation.

## Invite Gate Options

### Email Allowlist

- only invited emails can use app after auth
- simplest beta gate

### Invite Code

- user enters invite code
- must be bound to email/account to reduce sharing

### Invite Link / Token

- invite email contains token
- better UX
- more implementation

Recommendation:

- Start with email allowlist if using Supabase Auth.
- Keep referral attribution fields for later, but do not implement rewards.

## Project Persistence Behavior

### Create

- authenticated user creates new Project row
- `project_json` starts from current default Project/session export
- runtime Preview/Program empty

### Open

- authenticated user opens own Project
- app loads `project_json`
- session seed is hydrated
- Preview/Program cleared

### Save

- current editable Project source is serialized
- update `project_json`, `schema_version`, `name`, `updated_at`
- do not store Preview/Program as source

### Import

- validate imported `.gfxproject.json`
- create new Project row or replace current Project only with explicit user action
- clear Preview/Program

### Export

- export works as today
- available even after persistence

### Archive / Delete

- soft archive initially
- no hard delete until asset storage and recovery semantics are decided

## Current App Integration Map

Likely future code touch points:

- `server.js`
  - auth middleware/session validation later
  - project API routes later
  - invite check/admin routes later
- `session-store.js`
  - current `/api/sessions/:sessionId` remains for live session/runtime
  - future project load/save APIs may hydrate session
- `project-io.js`
  - keep export/import serialization as source of truth
- `project-schema.js`
  - schema version validation
- `project-session-adapter.js`
  - hydrate persisted Project JSON into session seed
- `gateway-show-model.js`
  - current in-memory Home becomes backed by account Projects later
- `view-controller.js`
  - Home create/open/import/export routes later
- `router.js`
  - auth-gated routes later
- `app.js`
  - auth state bootstrapping later

Do not implement these changes in 11U.

## Local / Staging Setup Notes

### Local

- `.env` with Supabase URL/key placeholders
- local redirect URL configured in Supabase
- run `npm start`
- verify auth callback returns to local app

### Staging

- Render env vars
- Supabase redirect URL for Render
- health check remains `/api/health`
- staging copy must disclose preview limitations

Do not add env vars in this pass.

## Smoke Plan For Future Implementation

### Auth

- unauthenticated user sees sign-in/request invite
- invited user can sign in
- non-invited user is blocked or sees pending state
- logout works
- refresh preserves auth state

### Projects

- authenticated user can create Project
- Project appears in Home
- Project can be opened
- Project can be saved
- Project can be reopened after refresh
- Import creates/restores Project
- Export still downloads `.gfxproject.json`
- Preview/Program are clear after open/import
- different users cannot see each other's Projects

### Security

- no service-role key in client bundle
- RLS blocks cross-user project access
- session URL alone does not expose private Project

### Output

- Output remains Program-only
- Designer edits still do not leak into Output
- Take remains explicit

## Rollback / Safety Plan

- Keep public staging export-only path working until auth branch is proven.
- Implement auth/persistence behind a feature flag or separate branch.
- Do not replace current public preview until smoke passes.
- Keep `.gfxproject.json` export available.
- Keep the ability to redeploy previous Render commit if auth breaks staging.

## Open Decisions Checklist

- Confirm Supabase as provider.
- Magic link vs email/password.
- Invite allowlist vs code/link.
- Auth and persistence together or split into phases.
- Explicit Save vs controlled autosave.
- Whether to create a separate staging Supabase project or use one project with env separation.
- What initial tester copy says about saved Projects.
- Whether to keep anonymous public preview in parallel during auth rollout.
- Who can administer invites.
- Whether `dash.mixup.live` needs its own Supabase access later or a separate metrics API.

## Recommended Next Pass

Recommended next pass:

`11V - Supabase Auth Project Persistence Implementation Spike`

Only start this after Adam confirms:

- Supabase provider choice
- auth method
- invite gate model
- whether implementation happens on a branch/feature flag
- Supabase project/env values are available

## Final Recommendation

Prepare Supabase with a minimal schema and strict RLS posture before writing app code.

The first implementation should preserve the current product doctrine:

- persist editable Project/Show source only
- keep Preview/Program runtime unsaved
- clear Preview/Program on open/import
- keep `.gfxproject.json` export/import portable
- keep Output Program-only
- keep service-role/secret keys out of the browser
