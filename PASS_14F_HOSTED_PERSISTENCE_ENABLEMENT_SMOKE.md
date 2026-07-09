# Pass 14F - Hosted Persistence Enablement And Smoke

## Summary

Pass 14F is a hosted enablement and smoke documentation pass for account-owned Project persistence on Render staging:

- [https://gfx-studio.onrender.com](https://gfx-studio.onrender.com)

Outcome: blocked before signed-in persistence smoke.

Local repo preflight passed, and unauthenticated hosted smoke confirmed the app is healthy, invite-gated, and OBS-safe Output remains chrome-free. Hosted persistence is not yet enabled/configured for the current Render deployment: the rendered auth gate still says Project saving is not enabled, and `/api/auth/config` reports a non-staging public app environment. The signed-in Project lifecycle smoke, import/export smoke, and cross-user smoke remain pending until Adam applies/confirms Supabase schema posture and Render env posture.

No secrets, tester emails, bearer tokens, cookies, magic links, Supabase project refs, raw Project JSON, or private env values are recorded here.

## Hosted URL

- Hosted staging URL: [https://gfx-studio.onrender.com](https://gfx-studio.onrender.com)
- Smoke session used for unauthenticated checks: `hosted-persistence-smoke`

## Local Preflight

Passed before hosted notes were written:

- `npm test`: 459 passing
- `git diff --check`: clean
- `git status --short archive/sports-timer-prototype`: clean
- `git status --short`: clean before 14F doc/test edits

## Render Env Posture

All environment references in this section are redacted or placeholders.

Expected private Render env vars for hosted persistence:

```dotenv
AUTH_REQUIRED=true
BETA_INVITE_REQUIRED=true
PROJECT_PERSISTENCE_ENABLED=true
SUPABASE_URL=<private configured value>
SUPABASE_PUBLISHABLE_KEY=<private configured value>
SUPABASE_SECRET_KEY=<private service-role value>
PUBLIC_APP_ENV=staging
```

Observed unauthenticated hosted posture:

- `/api/auth/config` returns `authConfigured: true`.
- `/api/auth/config` returns `authRequired: true`.
- `/api/auth/config` returns `betaInviteRequired: true`.
- `/api/auth/config` does not expose `SUPABASE_SECRET_KEY`.
- `/api/auth/config` reports the public app environment as non-staging, so `PUBLIC_APP_ENV=staging` is not active in the current hosted response.
- Render private env values were not inspected by Codex. Adam needs to verify them in Render.

Required Adam action before retrying signed-in persistence smoke:

- Confirm `PROJECT_PERSISTENCE_ENABLED=true` is set privately on Render.
- Confirm `PUBLIC_APP_ENV=staging` is set privately on Render.
- Confirm `SUPABASE_SECRET_KEY` is the service-role key and remains server-only.
- Restart/redeploy Render after env changes.

## Supabase Migration, Grants, And RLS Posture

Expected migration:

- `supabase/migrations/0003_project_persistence_foundation.sql`

Codex could not inspect hosted Supabase database state without private admin access. Adam needs to confirm the following in Supabase:

- `public.projects` exists.
- `public.projects` has the expected Pass 14B columns.
- RLS is enabled on `public.projects`.
- Policies restrict `select`, `insert`, `update`, and `delete` with `owner_user_id = auth.uid()`.
- `service_role` has usage plus select/insert/update/delete access.
- `authenticated` has usage plus select/insert/update/delete access.
- `anon` does not have project grants.
- PostgREST schema has been reloaded.

Safe SQL to apply/reapply the migration and reload schema:

```sql
-- Paste the contents of supabase/migrations/0003_project_persistence_foundation.sql
-- into the Supabase SQL editor for the hosted project, then run:
notify pgrst, 'reload schema';
```

Safe grant posture from the migration:

```sql
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.projects to service_role;

grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.projects to authenticated;

notify pgrst, 'reload schema';
```

Do not grant `anon` access to `public.projects`.

## Unauthenticated Hosted Smoke Results

Passed:

- `GET /api/health` returned `200` with `{"ok":true}`.
- `GET /api/auth/config` returned auth configured/required and beta invite required.
- `GET /api/auth/config` did not expose the server-only secret key.
- `GET /api/projects` without bearer token returned `401 auth_required`.
- Home route rendered the private-preview auth gate.
- Output route rendered `body.view-output`.
- Output route had no auth gate text.
- Output route had no Designer/Operator/Save Show chrome.
- Output route had no buttons or inputs.

Blocked/not passed:

- Home auth gate still showed Project saving is not enabled.
- Hosted response reported a non-staging public app environment.

## Signed-In Single-User Smoke Results

Status: pending/blocker.

Reason:

- Hosted persistence does not appear enabled in the current Render deployment.
- Codex did not have an invited tester session or bearer token, and should not record private auth material in docs.

Pending checklist after Adam enables hosted persistence:

- Hosted magic-link sign-in works.
- Home calls `GET /api/projects`.
- Home shows `Saved to account`.
- Create New Show creates an owned Supabase `projects` row.
- Open saved Show in Designer.
- Status starts as `Saved`.
- Edit a text layer.
- Status becomes `Unsaved changes`.
- Rename Show in topbar.
- Click `Save Show`.
- Status becomes `Saving...` then `Saved`.
- Refresh, sign out, sign in, and reopen the same Show.
- Text edit persists.
- Renamed Show persists in Home card and topbar.
- Export from Show menu uses the saved Show name.
- Exported JSON contains no owner id, Project id, Supabase id, Output token, Preview, Program, Output state, auth/session, invite/admin data, or `metadata.sourceSessionId`.
- Open Operator.
- Add or reorder Sequence rows.
- Save Show.
- Refresh/reopen.
- Sequence changes persist.
- Load Preview, Take, Swap, and Clear.
- Reopen saved Show.
- Preview and Program are clear.
- Output remains blank until Take.
- Archive removes Show from active Home list.

## Import / Export Smoke Results

Status: pending/blocker.

Reason:

- Requires signed-in hosted persistence mode.

Pending checklist:

- Export a saved hosted Show.
- Import the `.gfxproject.json`.
- Import creates a new owned Show, not an overwrite.
- Imported Show does not carry account authority from the file.
- Save imported edits.
- Sign out/sign in and confirm imported Show remains available.

## Cross-User Smoke Results

Status: pending/blocker before broader beta traffic.

Reason:

- Requires hosted persistence enabled and a second invited tester account.

Pending checklist:

- User A creates a Show.
- Record only the Project id privately for the smoke.
- Sign out.
- Sign in as User B.
- User B Home list does not show User A's Show.
- Using User B bearer token, direct requests for User A's Project id return safe not-found for open, save, rename, archive, and export.
- Responses do not expose User A Project content, tester email, owner id, or full Project JSON.

## Rollback Plan / Result

Rollback was not executed. Do not run rollback smoke unless Adam explicitly approves.

Fast rollback steps:

- Set Render `PROJECT_PERSISTENCE_ENABLED=false`.
- Restart/redeploy Render.
- Confirm signed-in Home/Designer/Operator fallback to temporary/export-to-keep behavior.
- Confirm existing Supabase Project rows remain intact.
- Confirm `/api/projects` without bearer token still returns `401 auth_required`.
- Confirm authenticated Project routes return `503 persistence_disabled`.
- Confirm Output route remains chrome-free.

Data posture:

- Do not drop `public.projects` as a first rollback step.
- Preserve hosted Project rows for inspection/recovery unless Adam explicitly chooses an owner-scoped cleanup.

## Known Issues

- Hosted persistence is not yet enabled/visible in the current Render deployment.
- Hosted public app environment currently reports as non-staging rather than `staging`.
- Hosted Supabase migration/grants/RLS posture is unconfirmed from Codex because it requires private database/admin access.
- Signed-in single-user persistence smoke is pending.
- Import/export persistence smoke is pending.
- Cross-user smoke is pending and should block broader beta traffic.

## 14F-A Callback Fix Note

Hosted smoke later found a magic-link callback URL issue where Supabase could return a fragment beginning with `##access_token` instead of `#access_token`. The app now normalizes that double-hash callback form before Supabase parses the URL, while preserving the existing single-hash callback behavior. The callback path still relies on the existing Supabase session handling to clean token fragments from the displayed URL after successful login.

## 14F-B Import Owned Copy Fix Note

Hosted smoke later found that importing a `.gfxproject.json` from the Designer/Operator Show menu while a persisted Show was open replaced the current working session instead of creating a duplicate owned Show card on Home. The root cause was that the Show-menu import path preserved the currently open `persistedProjectId`, so a later `Save Show` could target the previously open Project row.

14F-B changes the signed-in persisted Show-menu import path to call `POST /api/projects/import`, switch the working session to the newly returned Project id, start the imported Show in `Saved` state, and clear Preview/Program. Temporary/local fallback import behavior remains unchanged.

Hosted smoke retry:

- Sign in on Render.
- Open an existing saved Show in Designer.
- Use the Show menu to import `hosted-smoke-14f.gfxproject.json`.
- Confirm Home shows a separate imported Show card in addition to the original Show.
- Open the imported Show and confirm the topbar shows the imported Show name.
- Confirm status starts as `Saved`.
- Click `Save Show` after an edit and confirm it updates the imported Project, not the original.
- Reopen the original Show and confirm it was not overwritten.
- Confirm Preview and Program are clear after opening the imported Show.
- Confirm Output remains blank until Take.

## 14F-C Persisted Home Badge Clarity Note

Hosted imported-copy smoke showed that persisted Home cards could display redundant badges such as `Saved | Saved to account | Saved`, and imported copies were hard to distinguish from original saved Shows. 14F-C clarifies persisted card labels without changing persistence behavior.

Expected persisted Home card labels:

- Created saved Show: kicker `Saved Show`, badges `Saved to account`, plus `Current` when active.
- Imported saved Show: kicker `Imported Show`, badges `Imported` and `Saved to account`, plus `Current` when active.
- Local fallback cards still communicate `Temporary` and `Export to keep`.

Hosted smoke retry:

- Open Home while signed in with at least one created saved Show and one imported saved Show.
- Confirm created saved Show cards do not show duplicate standalone `Saved` badges.
- Confirm imported Show cards show `Imported Show` and an `Imported` badge.
- Confirm all persisted cards still show `Saved to account`.
- Confirm the active/open Show still shows `Current`.
- Confirm temporary/local fallback cards still say `Temporary` and `Export to keep`.

## Go / No-Go Outcome

No-go for broader hosted persistence beta traffic.

Go criteria still required:

- Render env posture confirmed with `PROJECT_PERSISTENCE_ENABLED=true` and `PUBLIC_APP_ENV=staging`.
- Hosted Supabase migration, grants, RLS policies, and PostgREST reload confirmed.
- Single-user hosted persistence lifecycle smoke passes.
- Import/export hosted smoke passes.
- Cross-user hosted smoke passes or is explicitly risk-accepted for a narrower private smoke.
- Output remains chrome-free and Program-only.

## Non-Goals

- No new product features.
- No autosave.
- No teams, groups, or workspaces.
- No per-Project Output tokens.
- No Supabase Storage/CDN.
- No billing or templates.
- No Output UI/chrome.
- No runtime persistence for Preview, Program, or Output.
- No changes to `archive/sports-timer-prototype`.
