# Pass 14E - Hosted Persistence Enablement Plan

## Summary

Pass 14E plans the safe hosted enablement of account-owned Project persistence on Render staging:

- [https://gfx-studio.onrender.com](https://gfx-studio.onrender.com)

This is a planning, documentation, and risk pass only. It does not change runtime behavior, Render environment variables, Supabase schema, auth, Output, Designer, Operator, Home UI, or Project API code.

## Current Local State

Local persistence now supports the signed-in trusted-preview flow behind explicit configuration:

- Signed-in Home Project list.
- Create New Show creates an owned Project row.
- Open Designer, Operator, and Output from saved Show cards.
- Import creates an account-owned copy.
- Export returns portable authority-free `.gfxproject.json`.
- Archive removes a Show from the active Home list.
- Explicit `Save Show` persists durable authoring state.
- Dirty state distinguishes saved authoring changes from live runtime commands.
- Designer and Operator topbars expose editable Show name, Save Show, Show menu, and Account menu.

Runtime-safe boundaries are already implemented locally:

- Preview, Program, and Output state are not persisted.
- Opening/reopening a Project clears Preview and Program.
- Output remains Program-only and chrome-free.
- Project documents strip owner authority, Project row ids, auth/session/admin/invite data, Output tokens, live snapshots, undo, clipboard, and transient UI state.

## Hosted Goal

When hosted persistence is intentionally enabled on Render staging:

- Invited tester signs in through the hosted magic-link flow.
- Home calls `GET /api/projects`.
- Home shows `Saved to account`.
- Create New Show creates an owned Supabase `projects` row.
- Open saved Show loads durable authoring state.
- Designer edits plus `Save Show` survive refresh, sign out, and sign in.
- Operator Sequence edits plus `Save Show` survive refresh, sign out, and sign in.
- Rename plus `Save Show` survives refresh, sign out, and sign in.
- Import creates an account-owned copy.
- Export remains authority-free and runtime-free.
- Archive removes the Show from the active Home list.
- Render sleep, restart, or deploy does not lose saved Shows.

## Required Render Environment

Required private Render environment variables:

```dotenv
AUTH_REQUIRED=true
BETA_INVITE_REQUIRED=true
PROJECT_PERSISTENCE_ENABLED=true
SUPABASE_URL=<private configured value>
SUPABASE_PUBLISHABLE_KEY=<private configured value>
SUPABASE_SECRET_KEY=<private service-role value>
PUBLIC_APP_ENV=staging
```

Required posture:

- `SUPABASE_SECRET_KEY` must be a service-role key and must stay server-only.
- `SUPABASE_SECRET_KEY` must not appear in browser config, logs, docs, screenshots, test output, or client bundles.
- `SUPABASE_PUBLISHABLE_KEY` may be exposed through public auth config.
- `AUTH_REQUIRED=true` and `BETA_INVITE_REQUIRED=true` should stay enabled for hosted staging.
- `PROJECT_PERSISTENCE_ENABLED=true` should be flipped only after Supabase schema, grants, and RLS checks pass.

## Required Supabase State

The hosted Supabase database must have the existing persistence migration applied:

- `supabase/migrations/0003_project_persistence_foundation.sql`

Required `public.projects` posture:

- `projects.id` is a Supabase UUID primary key.
- `projects.owner_user_id` references `auth.users(id)` with cascade delete.
- `projects.project_json` stores sanitized durable authoring state.
- `projects.name` is the authoritative account-list and Home card name.
- `projects.schema_version`, `source`, `created_at`, `updated_at`, `last_opened_at`, `archived_at`, and `document_bytes` exist.
- `document_bytes` is constrained to the 5 MB first-pass cap.
- Indexes support owner-scoped active list and last-opened queries.

Required grants:

```sql
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.projects to service_role;

grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.projects to authenticated;
```

Do not grant `anon` access to `public.projects`.

If PostgREST has stale schema cache after migration/grants:

```sql
notify pgrst, 'reload schema';
```

## RLS Posture

RLS must be enabled on `public.projects`.

Authenticated policies must restrict users to their own rows with `owner_user_id = auth.uid()` for:

- select
- insert
- update
- delete

The server still derives `owner_user_id` from the verified Supabase bearer token and ignores client authority. RLS is the second line of defense, not the only owner check.

The service-role key bypasses RLS and is used only by the server. It must never be exposed to client-side code.

## Deployment Risks

- Render may deploy with `PROJECT_PERSISTENCE_ENABLED=true` before the hosted Supabase migration or grants are applied, causing `503 persistence_unconfigured` or query failures.
- PostgREST schema cache may be stale until a reload, making newly granted table access appear broken.
- Render sleep/cold start may look like auth or persistence failure during smoke; verify `/api/health` first.
- A partial deploy could show a client expecting persistence while the server is disabled. Home should fail closed into temporary/local fallback or a clear safe error.
- Browser session state may hold old client JavaScript across deploy; hard-refresh during smoke before reporting persistence failures.

## Security Risks

- Cross-user access is the highest-risk hosted check. User A must not list, open, save, rename, export, archive, or infer User B's Projects.
- Missing or malformed bearer tokens must return `401`, never Project data.
- Missing/cross-user Project ids should return `404 project_not_found` rather than revealing existence.
- List responses must remain summaries only and must not include full `project_json`.
- Project import must not carry owner ids, Supabase row ids, Output token fields, auth/session/admin/invite fields, Preview, Program, Output, or live snapshots.
- Server logs must not include bearer tokens, magic links, service keys, tester emails beyond existing safe auth behavior, invite rows, or full Project JSON.
- Output must remain OBS-safe and Program-only; enabling Project persistence must not create Project-specific Output authority.

## Data And Privacy Risks

- Tester Project data becomes durable hosted data once persistence is enabled.
- The first pass stores allowed embedded image data in `project_json` within strict size limits; Supabase Storage/CDN is still deferred.
- Testers should treat staging data as preview data, not production archival storage.
- Rollback by disabling persistence hides account Projects from the UI but does not delete Supabase rows.
- Manual Supabase cleanup, if ever needed, must be owner-scoped and should not be done from client paths.

## Hosted Smoke Plan

Preflight:

- Confirm Render has the required private env vars.
- Confirm `supabase/migrations/0003_project_persistence_foundation.sql` is applied.
- Confirm `public.projects` has no `anon` grant.
- Confirm RLS is enabled and owner policies are present.
- Confirm PostgREST schema has been reloaded after grants.
- Confirm `/api/health` returns `{"ok":true}`.
- Confirm `/api/projects` without bearer token returns `401 auth_required`.

Single-user smoke:

- Sign in through hosted magic link as an invited tester.
- Confirm Home enters persisted mode and calls `GET /api/projects`.
- Confirm Home shows `Saved to account`.
- Create New Show.
- Open Designer from the saved Show.
- Add or edit a text layer.
- Rename the Show in the topbar.
- Click `Save Show`.
- Refresh, sign out, sign in, and reopen the same Show.
- Confirm the edit and renamed Show persist in Home and the topbar.
- Export and confirm the filename/JSON use the saved Show name.
- Confirm exported JSON has no owner id, Project id, Output token, Preview, Program, Output, auth, invite, or admin data.
- Open Operator from the saved Show.
- Add or reorder Sequence rows.
- Click `Save Show`.
- Refresh and reopen the same Show.
- Confirm Sequence edits persist.
- Confirm Preview and Program are clear after reopen.
- Take a graphic to Program and confirm Output updates only from Program.
- Archive the Show and confirm it disappears from the active Home list.

Import/export smoke:

- Export a saved Show.
- Import the `.gfxproject.json`.
- Confirm import creates a new owned Show rather than overwriting or carrying authority.
- Save imported edits.
- Sign out, sign in, and confirm the imported copy remains available.

Cross-user smoke:

- Create a Project as User A and record only the Project id locally for the smoke.
- Sign out.
- Sign in as User B.
- Confirm User B's Home list does not show User A's Project.
- Attempt direct API open/save/archive/export for User A's Project id with User B's bearer token.
- Confirm each attempt returns `404 project_not_found` or an equivalent safe not-found response.
- Confirm no response body includes User A Project content, tester email, owner id, or full Project JSON.

Failure-mode smoke:

- Temporarily test a staging-like environment with `PROJECT_PERSISTENCE_ENABLED=false`.
- Confirm signed-in Home/Designer/Operator fall back to temporary/export-to-keep behavior.
- Confirm Output route still bypasses interactive auth and remains chrome-free.

## Rollback Plan

Fast rollback:

- Set `PROJECT_PERSISTENCE_ENABLED=false` on Render.
- Redeploy or restart the Render service.
- Confirm `/api/projects` without bearer token still returns `401 auth_required`.
- Confirm signed-in Home falls back to temporary/local mode or safe persistence-disabled messaging.
- Confirm `.gfxproject.json` export remains the keep-work path.
- Confirm Output remains available and Program-only.

Code rollback:

- Revert the latest persistence UI/API commits only if the flag rollback is insufficient.
- Do not drop `public.projects` as a first response; preserve tester data for inspection and possible recovery.

Data rollback:

- Keep Supabase `projects` rows in place unless a deliberate owner-scoped cleanup is required.
- If cleanup is required, export a private backup first and avoid putting Project JSON or tester emails into public docs or logs.

## Go / No-Go Checklist

Go only if all are true:

- [ ] Render env vars are set privately with `PROJECT_PERSISTENCE_ENABLED=true`.
- [ ] `SUPABASE_SECRET_KEY` is server-only and not exposed by `/api/auth/config`.
- [ ] Migration `0003_project_persistence_foundation.sql` is applied.
- [ ] `public.projects` grants include `service_role` and `authenticated`.
- [ ] `public.projects` has no `anon` grant.
- [ ] RLS is enabled and owner policies are present.
- [ ] PostgREST schema has been reloaded after grants.
- [ ] `/api/health` returns ok.
- [ ] `/api/projects` without bearer token returns `401 auth_required`.
- [ ] Cross-user direct API checks are blocked.
- [ ] Single-user create/open/save/rename/import/export/archive smoke passes.
- [ ] Reopen after refresh/sign out/sign in clears Preview/Program and preserves durable authoring state.
- [ ] Output remains chrome-free and Program-only.
- [ ] Rollback owner and timing are known before flipping the flag.

No-go if any are true:

- [ ] Project routes expose data without a valid bearer token.
- [ ] User B can see or mutate User A's Project.
- [ ] Export includes owner authority, Output tokens, Preview, Program, Output, auth, invite, or admin fields.
- [ ] Render logs include secrets, bearer tokens, magic links, invite rows, tester lists, or full Project JSON.
- [ ] Output changes behavior before Operator Program changes.
- [ ] Persistence errors leave users thinking unsaved work is safely stored.

## Non-Goals

- No runtime code changes.
- No Render env changes in this pass.
- No Supabase schema change in this pass.
- No Home UI change.
- No Designer, Operator, or Output UX change.
- No autosave.
- No teams, groups, workspaces, billing, or monetized templates.
- No per-Project Output tokens.
- No Supabase Storage/CDN.
- No change to auth gate, Request Access, invite logic, Resend, admin dashboard, or landing page behavior.
- No changes to `archive/sports-timer-prototype`.
