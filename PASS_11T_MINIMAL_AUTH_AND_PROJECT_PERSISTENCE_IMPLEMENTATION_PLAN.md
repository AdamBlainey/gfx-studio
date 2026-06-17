# Pass 11T - Minimal Auth And Project Persistence Implementation Plan

## Summary

GFX Studio needs a minimal auth + account-owned Project persistence layer before a wider beta cohort. The first implementation should provide controlled beta access and a private Project/Show boundary without pretending the product has full production SaaS maturity.

This is a planning document only. It does not implement Supabase code, auth, login, accounts, invite systems, referral rewards, billing, entitlements, telemetry instrumentation, `dash.mixup.live` integration, durable persistence code, workspaces/teams, production storage, OGraf, comments/social, NDI, WebM/video, multi-output, Fast Access Keys, app behavior changes, landing page changes, Render config changes, or archive changes.

## Recommended Path

`Supabase Auth + invite allowlist + account-owned Project JSON persistence + export remains available`

Why:

- Supabase Auth creates tester/account identity.
- Invite allowlist keeps beta controlled.
- Project JSON persistence gives users private saved work.
- `.gfxproject.json` export/import remains portable and visible.
- Preview/Program runtime state remains runtime-only.
- Asset/object storage is future unless explicitly scoped.

This path follows 11S: export-only may work for a handful of trusted testers, but a broader beta likely needs account identity plus minimal account-owned Project/Show persistence.

Official Supabase docs checked for this planning pass:

- Supabase Auth overview
- Supabase passwordless email / Magic Link docs
- Supabase API keys docs
- Supabase Row Level Security docs
- Supabase Storage docs

Do not make pricing, quota, or free-tier assumptions without rechecking current provider pages before implementation.

## Scope For First Implementation

Smallest useful implementation scope:

- Add Supabase environment configuration.
- Add auth client/server boundary.
- Add invite-only access gate.
- Add login/logout UI.
- Add authenticated user identity.
- Add account-owned Project/Show list.
- Persist current Project JSON for each account-owned Show.
- Load account-owned Project JSON into the existing session model.
- Preserve Export Show / Import Show.
- Keep temporary/export-to-keep messaging until persistence is proven.
- Add basic error states.
- Add smoke tests/docs for auth + persistence.

## Non-Goals For First Implementation

- billing/Stripe
- referral/free-month rewards
- workspaces/teams
- roles/permissions beyond owner
- production asset storage
- object/CDN asset uploads
- collaboration
- advanced telemetry
- `dash.mixup.live` metrics implementation
- OGraf/GDD export
- H2R-inspired modules
- social comments
- NDI
- WebM/video
- multi-output
- Fast Access Key assignment

## Proposed Supabase Setup

### Environment Variables

Suggested names:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` or future publishable browser key, depending on current Supabase key format
- `SUPABASE_SERVICE_ROLE_KEY` or future secret key only if server-only admin operations are needed
- `SUPABASE_JWT_SECRET` only if needed for server verification, depending on chosen approach

Security notes:

- The client should never receive the service-role/secret key.
- Browser code should use only public/publishable key material intended for client use.
- Server/admin invite operations should run through server routes if they require secret credentials.
- Render env vars are required for staging.
- Local `.env` should not be committed.
- Add `.env.example` later if implementation starts.

### Auth Method

Recommended first candidate:

- magic-link/passwordless email, because it reduces password setup friction for invite-only testers

Acceptable alternative:

- email+password if it is simpler to test and support

Later:

- optional Google OAuth if tester convenience or MixUp ecosystem needs justify it

Decisions still needed:

- magic link vs email/password for first implementation
- whether login lives inside GFX Studio app or the landing page forwards to app login
- whether invite acceptance is code-based, email allowlist, or token link
- whether new signups are blocked unless email is invited

## Proposed Database Shape

This is conceptual. Exact SQL should be written in the implementation pass after the Supabase project and auth flow are chosen.

### `beta_invites`

Suggested columns:

- `id`
- `email`
- `status` such as `invited`, `accepted`, or `revoked`
- `invited_by_user_id` nullable
- `created_at`
- `accepted_at`
- `expires_at` nullable
- `notes` nullable

Purpose:

- control wider beta entry
- record invite state
- support future invite attribution without implementing referral rewards

### `projects`

Suggested columns:

- `id`
- `owner_user_id`
- `name`
- `project_json`
- `schema_version`
- `created_at`
- `updated_at`
- `last_opened_at`
- `archived_at` nullable

Optional later:

- `thumbnail_state` or `summary_json`
- `source` such as `created` or `imported`
- `slug` only if needed, but avoid public security reliance

Purpose:

- account-owned Show/Project list
- latest saved editable source
- storage of the current `.gfxproject.json` Project shape as JSONB/document-like data

### `project_versions`

Optional later.

Use if version history becomes important. Do not add version history to the first implementation unless the save model requires rollback.

### `events`

Optional later.

Use for content-free telemetry event counts that can feed `dash.mixup.live` after consent/disclosure. Do not store creative content, text, uploads, Project JSON, data URLs, raw inputs, or keystrokes in telemetry.

### `assets`

Later only.

Do not implement production asset storage yet. Current `.gfxproject.json` and session/local image handling remains the near-term bridge until asset storage is deliberately scoped.

## RLS / Security Posture

Conceptual posture:

- Projects are owned by user id.
- Users can select/insert/update/delete only their own Projects.
- Invites are readable/writeable only by server/admin logic unless a safe accept flow is defined.
- Session ids are not security boundaries.
- Public URLs should not expose private Projects.
- Project JSON may contain creative content, so it must be protected as user data.
- Avoid storing service-role/secret keys client-side.

RLS direction:

- Enable Row Level Security on account-owned tables.
- Use authenticated user identity to scope Project rows to the owner.
- Use server-only admin credentials only for invite administration or privileged maintenance flows.
- Treat RLS policy tests as part of the implementation definition of done.

Do not write exact SQL in this pass. Exact policies should be reviewed carefully in the implementation plan/spike.

## App Architecture Changes Needed Later

### Current

- session id from URL
- `session-store.js` fetches `/api/sessions/:sessionId`
- `server.js` keeps sessions in memory
- Home/Gateway has local in-memory multi-Show list
- export/import handles `.gfxproject.json`
- browser local cache is convenience, not durable persistence

### Future Minimum

- auth state determines current user
- account-owned Projects list replaces or backs Home/Gateway list
- opening Project loads `project_json` into active working session
- saving Project writes current Project JSON to Supabase
- Export still downloads `.gfxproject.json`
- Import can create a new account-owned Project or replace/update current one
- Preview/Program runtime state should be cleared on Project load/import and not saved as source

Important architecture decision:

Decide whether live session state remains in memory even after Project persistence.

Recommended:

- keep durable Project source and live Operator runtime separate
- use persisted Project JSON as editable source
- keep Preview/Program as runtime/session state
- clear Preview/Program on Project open/import unless a future restore-live-state design explicitly says otherwise

## Route And UX Changes Needed Later

Likely UI states:

- unauthenticated landing inside app
- sign in / request invite
- invite pending / not allowed
- authenticated Home
- Project/Show list
- create Project
- import Project
- open Designer / Operator / Output
- logout
- preview limitations note

Clarifications:

- landing page at `mixup.live/gfx-studio` can still be marketing entry
- Render/GFX app should handle auth-gated app state
- no login/signup language on the public landing page until auth is actually implemented
- do not claim autosave or durable Projects until the save path is real
- Output remains Program-only and UI-free

## Persistence Workflow Design

### Create New Project

- user clicks Create New Show
- app creates account-owned Project row
- Project row stores Project JSON
- app opens Designer
- Export remains visible

### Save / Update Project

Options to evaluate:

- explicit Save button
- autosave debounce
- save-on-navigation
- manual "Save to account" button

Recommendation:

- start explicit Save or controlled autosave with visible saved state
- do not silently claim autosave until reliable
- show errors if save fails
- keep `.gfxproject.json` export visible as an escape hatch

### Import `.gfxproject.json`

- validate with current import logic
- create new Project row from imported JSON
- clear Preview/Program runtime state
- keep export available

### Export `.gfxproject.json`

- export from current active Project/session as today
- do not require persistence to use export
- preserve the current portable Project schema

### Open Project

- fetch `project_json` for authenticated owner
- hydrate session seed with existing Project/session conversion helpers
- clear Preview/Program
- route to Designer or Home

### Delete / Archive Project

- soft archive preferred initially
- do not hard-delete assets until asset storage is planned
- archived Projects should not appear by default in Home

## Migration / Compatibility

- Existing `.gfxproject.json` remains compatible.
- Project schema version should be stored.
- Existing session-store/local flows should remain available for dev/test until auth implementation is stable.
- Import/export should be regression-protected by tests.
- Do not break current public preview while building auth.
- The current internal Project schema remains GFX Studio's source format, not OGraf.

## Telemetry And dash.mixup.live Later

- Auth gives tester identity for aggregate metrics.
- GFX Studio should emit safe event counts only after consent/disclosure.
- `dash.mixup.live` displays beta metrics later.
- Events should reference user/project ids but not content.
- Do not build telemetry in the first auth implementation unless explicitly scoped.

## Implementation Phases

### Phase 0 - Final Preflight

- create Supabase project
- decide auth method
- decide invite accept flow
- decide save model
- add env variable plan
- create `.env.example` later
- verify current Supabase docs/pricing/limits before implementation

### Phase 1 - Auth Shell

- Supabase client/server setup
- login/logout
- invite allowlist check
- gated app shell
- no Project persistence yet, unless combined

### Phase 2 - Account-Owned Projects

- Projects table
- Project list in Home
- create/open/import/export
- save Project JSON
- RLS policies
- tests

### Phase 3 - Beta Hardening

- staging smoke
- copy/privacy update
- feedback intake
- error handling
- optional telemetry event plan

### Phase 4 - Later

- assets
- teams/workspaces
- billing
- referrals
- dash metrics
- roadmap modules

## Key Decisions Before Coding

- Supabase confirmed or switch to Clerk/Firebase?
- Magic link vs email/password?
- Invite allowlist model?
- Explicit save vs autosave?
- Export-only bridge still available?
- Does auth + persistence ship together or split?
- What copy tells users about saved work?
- Who can access dash metrics later?
- What is out of scope for first beta?

## Recommended Next Pass

`11U - Supabase Environment And Schema Prep`

This should still avoid app behavior until Adam confirms provider choice and creates Supabase project/env values.

That pass should define:

- exact Supabase project setup checklist
- env var names and deployment surfaces
- draft table schema
- draft RLS policy approach
- local/staging setup notes
- smoke plan

## Final Recommendation

Use Supabase as the first implementation target unless Adam decides polished auth speed should outrank integrated persistence.

The safest first implementation path is:

`Supabase Auth + invite allowlist + account-owned Project JSON persistence + export remains available`

Keep Preview/Program runtime separate from saved Project source, keep `.gfxproject.json` portable, defer asset/object storage until explicitly scoped, and avoid claiming production-grade persistence until the save/open/import/export paths are proven in staging.
