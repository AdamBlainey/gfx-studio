# Pass 14A - Project Persistence Architecture Plan

## 1. Executive Summary

Pass 14A defines the first account-owned Project persistence milestone for GFX Studio. It is a planning pass only: no runtime behavior, migrations, API handlers, auth logic, Output behavior, or persistence endpoints are implemented here.

The first persistence implementation should let an authenticated trusted-preview user create a Project/Show, edit Designer graphics, build an Operator Sequence, refresh, sign out, sign back in, and reopen the same Project with the durable authoring work intact.

The first pass should persist saved Project authoring state, not live broadcast state. Operator Preview, Operator Program, and clean Output should reset on Project open/reopen/import so nothing goes on-air accidentally. `.gfxproject.json` export remains portable, and importing a file creates a new owned Project copy.

Recommended first implementation posture:

- Persist one canonical Project document per owned Project.
- Save Project/Show name, saved graphics, Designer layers/properties, Brand state, Include in Show metadata, assets allowed by first-pass limits, and Operator Sequence rows/order.
- Do not persist Preview, Program, Output, transient selected UI state, active route, auth data, owner identifiers from imports, or Output tokens.
- Keep `/api/projects` authenticated and owner-scoped.
- Use Supabase RLS as a second line of defense while the server still derives `owner_user_id` from the verified JWT.
- Defer per-Project render-only Output tokens and Supabase Storage/CDN to later phases, but design the schema so both can be added without breaking Project documents.

## 2. JTBD And Acceptance Definition

Core JTBD:

As a trusted preview user, I want to create a Show, design graphics, build an Operator Sequence, leave or refresh the app, sign out/sign back in, and later reopen the same Show with my work intact, so I can confidently use GFX Studio for real recurring production work.

14B-14E persistence is accepted when:

- A signed-in user can create, list, open, rename, save, import, and export their own Projects.
- Work survives refresh, browser tab close/reopen, sign out, and sign in.
- A user cannot list, open, update, rename, archive, delete, or import authority into another user's Projects.
- Opening a Project restores saved graphics, Brand state, Include in Show metadata, image assets within accepted limits, and Operator Sequence order.
- Opening/reopening/importing a Project clears Operator Preview and Program runtime snapshots.
- Output is blank until Operator explicitly loads/takes a Program snapshot.
- Export remains portable and does not include owner authority, Supabase identifiers, Output tokens, or live runtime state.
- Import creates a new owned Project copy for the signed-in user.
- Error states are clear enough that users understand whether work is saved, saving, or not saved.

## 3. Current State And Constraints

Current state:

- Auth gate works.
- Magic link via Resend works.
- Request Access works and pending requests appear in the admin dashboard.
- OBS-safe Output currently bypasses interactive auth for `?view=output`.
- `/api/projects` remains protected/disabled for persistence.
- Export `.gfxproject.json` is the current keep-work path.
- Designer, Operator, and Output are usable surfaces.
- Pass 13G/13H/13I repaired Designer reachability, safe margins, one-step undo, shape mark clarity, and Preview/Program visual colors.

Constraints:

- Do not treat the old session id as an account-owned Project id.
- Do not persist live Preview/Program/Output state in the first pass.
- Do not trust client-provided `owner_user_id`.
- Do not leak secrets, tokens, tester emails, invite rows, Project data, cookies, or magic-link URLs in logs, docs, or responses.
- Do not make Output follow the user's currently open Project once Projects are durable; that would be unsafe for encoder links.

## 4. Proposed Persistence Model

Use an account-owned Project model:

- `projects.id` is a Supabase UUID.
- `projects.owner_user_id` is derived server-side from the verified Supabase JWT.
- `projects.name` is the user-facing Show/Project name.
- `projects.project_json` stores durable authoring state in the same conceptual shape as `.gfxproject.json`.
- `projects.schema_version` records the Project document schema version.
- `projects.source` records created/imported/duplicated.
- `projects.updated_at` supports Home sorting.
- `projects.last_opened_at` supports recency UX without changing authoring state.
- `projects.archived_at` supports soft delete.

First-pass persistence should be explicit save or conservative autosave, but it should not silently imply production durability before errors are handled. Recommended: implement save-on-change with debouncing only after the manual save path and visible status model work.

Suggested save lifecycle:

- `local-clean`: current client state matches the last persisted version.
- `local-dirty`: user changed Project after last successful save.
- `saving`: a save request is in flight.
- `saved`: last save succeeded with server `updated_at`.
- `save-error`: save failed; user can retry/export.
- `offline/unknown`: server unavailable; export remains the fallback.

## 5. Proposed Project Document Shape

The durable Project document should remain portable and authority-free. It should be accepted from export/import after repair and sanitization.

Suggested top-level document:

```json
{
  "schemaVersion": 1,
  "project": {
    "name": "Friday Night Show",
    "createdAt": "client-or-server-safe-timestamp",
    "updatedAt": "client-or-server-safe-timestamp"
  },
  "brandSettings": {},
  "savedGraphics": [],
  "assets": [],
  "operatorSequence": []
}
```

Persist:

- Project/Show name.
- Saved graphics and layer order.
- Designer layer properties: text, image references, shape properties, rotation, skew, opacity, text stroke, typography, bounds, and background.
- Brand settings/default styling currently represented in Project export.
- Include in Show / show composition metadata currently represented by export.
- Operator Sequence rows and ordering, with references to saved graphics.
- Image asset metadata/data only within first-pass asset limits.

Reset/not persisted:

- Operator Preview snapshot.
- Operator Program snapshot.
- Output render state.
- selected Designer layer, active drag/resize/editing state, direct text-edit draft, undo stack, copied layer.
- selected Operator row if it is purely UI selection; if the current model treats selected row as necessary for sequence operation, decide whether to persist it as a convenience only after confirming it cannot load Preview or Program.
- active route/view.
- session id.
- owner_user_id from imported files.
- Supabase project id from imported files.
- Output token fields from imported/exported files.
- beta invite/auth/admin data.

Document repair rules:

- Unknown safe metadata may be preserved only inside explicitly safe metadata containers.
- Runtime state is stripped on save/import.
- Missing graphics/assets/sequence arrays repair to empty arrays.
- Sequence rows referencing missing graphics should either be dropped on import or marked missing but never load live output.
- IDs inside the Project document are local document ids, not authority.

## 6. Proposed Supabase Schema / Migration Plan

The existing `supabase/migrations/0001_auth_projects.sql` has an early `projects` table draft. Before implementation, create a reviewed follow-up migration rather than silently relying on the draft.

Recommended `projects` table:

```sql
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  project_json jsonb not null,
  schema_version integer not null default 1,
  source text not null default 'created',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_opened_at timestamptz null,
  archived_at timestamptz null,
  document_bytes integer null,
  constraint projects_source_check
    check (source in ('created', 'imported', 'duplicated', 'unknown')),
  constraint projects_name_not_empty
    check (length(trim(name)) > 0),
  constraint projects_document_size_check
    check (document_bytes is null or document_bytes <= 5242880)
);
```

Recommended indexes:

```sql
create index if not exists projects_owner_archived_updated_idx
  on public.projects (owner_user_id, archived_at, updated_at desc);

create index if not exists projects_owner_last_opened_idx
  on public.projects (owner_user_id, last_opened_at desc);
```

Future Output token columns, not required for first persistence pass:

```sql
alter table public.projects
  add column output_enabled boolean not null default false,
  add column output_token_hash text null,
  add column output_token_version integer not null default 0,
  add column output_revoked_at timestamptz null,
  add column output_last_rotated_at timestamptz null;
```

Notes:

- Store hashes for Output tokens, not raw tokens.
- Do not expose Output token fields in normal Project list/open responses.
- `document_bytes` can be computed server-side from the sanitized JSON string before insert/update.
- Consider an `updated_by_user_id` field later if team/workspace editing is introduced.

## 7. Proposed API Endpoints And Request / Response Shapes

All `/api/projects` endpoints require a valid Supabase bearer token except future render-only Output endpoints.

Common server behavior:

- Validate JWT server-side.
- Derive `owner_user_id` from JWT subject.
- Ignore or reject client-provided `owner_user_id`.
- Validate payload size before parsing large JSON.
- Repair/sanitize Project documents using existing Project import/export helpers where possible.
- Strip runtime state and authority fields.
- Return generic errors without exposing secrets, tokens, invite state, or other users' data.

Endpoints:

### `GET /api/projects`

Lists the signed-in user's non-archived Projects.

Response:

```json
{
  "ok": true,
  "projects": [
    {
      "id": "uuid",
      "name": "Friday Show",
      "schemaVersion": 1,
      "source": "created",
      "updatedAt": "2026-07-03T00:00:00.000Z",
      "lastOpenedAt": "2026-07-03T00:00:00.000Z",
      "graphicCount": 4,
      "sequenceCount": 6,
      "assetCount": 2
    }
  ]
}
```

### `POST /api/projects`

Creates a new owned Project from a blank/default seed or sanitized import.

Request:

```json
{
  "name": "Untitled Show",
  "project": {},
  "source": "created"
}
```

Response:

```json
{
  "ok": true,
  "project": {
    "id": "uuid",
    "name": "Untitled Show",
    "project": {},
    "updatedAt": "timestamp"
  }
}
```

### `GET /api/projects/:projectId`

Opens one owned Project. Should update `last_opened_at` only after ownership validation.

Response includes sanitized Project document, not live Preview/Program snapshots.

### `PUT /api/projects/:projectId`

Saves/replaces the Project document and possibly name.

Request:

```json
{
  "name": "Friday Show",
  "project": {},
  "clientRevision": 12
}
```

First pass can use last-write-wins with visible save status. If there is any realistic multi-tab editing, add `updatedAt` or revision conflict checks in the same phase.

### `PATCH /api/projects/:projectId`

Renames or archives a Project without sending the full document.

Request examples:

```json
{ "name": "Saturday Show" }
```

```json
{ "archived": true }
```

### `POST /api/projects/import`

Creates a new owned Project from `.gfxproject.json`.

Request:

```json
{
  "fileName": "show.gfxproject.json",
  "project": {}
}
```

Server strips authority/runtime fields and sets `source = 'imported'`.

### `GET /api/projects/:projectId/export`

Optional convenience endpoint. It returns the same portable `.gfxproject.json` document as the client export path, stripped of authority/runtime state. It should not include Supabase ids or Output token material.

## 8. Proposed RLS / Security Model

RLS policies:

```sql
alter table public.projects enable row level security;

create policy "projects_select_own"
on public.projects
for select
to authenticated
using (owner_user_id = auth.uid());

create policy "projects_insert_own"
on public.projects
for insert
to authenticated
with check (owner_user_id = auth.uid());

create policy "projects_update_own"
on public.projects
for update
to authenticated
using (owner_user_id = auth.uid())
with check (owner_user_id = auth.uid());

create policy "projects_delete_own"
on public.projects
for delete
to authenticated
using (owner_user_id = auth.uid());
```

Server rules:

- Prefer server-side ownership filtering even with RLS enabled.
- Use Service Role only on the server and never expose it to browser code.
- Do not log bearer tokens.
- Do not return raw Supabase errors to the client if they include implementation detail.
- Do not allow user-supplied filters that bypass owner scope.
- Project ids are identifiers, not authorization.
- Import files are data only; they never carry access.

Expected negative tests:

- Unauthenticated `GET /api/projects` returns `401`.
- Missing/invalid bearer token returns `401`.
- User A cannot list/open/update/archive User B's Project.
- User A cannot import a file that sets `owner_user_id` to User B.
- Client-provided `owner_user_id` is ignored or rejected.
- Project id guessing does not grant access.
- Oversized Project JSON is rejected before database write.

## 9. Home UX Changes

When signed in and persistence is enabled:

- Home becomes the account Project list.
- Show cards are loaded from `GET /api/projects`.
- Create New Show creates an owned Project.
- Import Show creates a new owned Project copy.
- Open Designer/Operator opens the selected owned Project.
- Rename updates the Project row and Project document name.
- Duplicate can be deferred; if included, it creates a new owned Project copy and strips live state.
- Delete should be soft archive first.
- The current Temporary / Export-to-keep language changes to saved-account language, while export remains visible as a portability/backup action.

When auth is disabled locally:

- Keep current local/session behavior.
- Do not pretend local mode is account persistence.

Recommended empty state:

- "No Shows yet."
- Primary action: "Create Show"
- Secondary action: "Import `.gfxproject.json`"

Recommended card metadata:

- Updated time.
- Saved graphics count.
- Sequence row count.
- Asset count if relevant.
- Source: Created / Imported.

## 10. Save-State UX

Designer and Operator topbars should show a compact save state:

- `Saved` after the latest successful write.
- `Saving...` while a save is in flight.
- `Unsaved changes` after edits before save completes.
- `Save failed` with retry/export path.
- `Project saving disabled` only in persistence-disabled builds.

Recommended behavior:

- Manual Save button for first implementation, plus explicit dirty state.
- Add debounced autosave only after manual save is reliable.
- Save failures should not block export.
- On navigation away with dirty state, warn or attempt save with clear fallback.
- Save status should not crowd Designer/Operator navigation at common desktop widths.

Edits that mark dirty:

- Designer layer add/delete/reorder/property changes.
- Brand defaults changes.
- Project rename.
- Include in Show changes.
- Graphic create/rename/duplicate/delete.
- Image asset changes within supported limits.
- Operator Sequence add/delete/reorder/duplicate/label changes.

Edits that should not mark Project dirty:

- Loading Preview.
- Taking Program.
- Swapping Preview/Program.
- Clearing Preview/Program.
- Selecting rows/layers unless persisted as a deliberate convenience.
- Opening Output.

## 11. Import / Export Semantics

Export:

- Remains portable `.gfxproject.json`.
- Exports durable Project document only.
- Excludes owner_user_id, Supabase Project id, Output tokens, auth data, invite data, live runtime state, Preview, Program, and Output.
- Can be used as a backup even when account save fails.

Import:

- Requires signed-in user when persistence is enabled.
- Creates a new owned Project copy.
- Strips/ignores imported authority fields:
  - `owner_user_id`
  - `project_id`
  - Supabase row ids
  - Output token fields
  - live runtime state
  - Preview/Program snapshots
- Preserves graphics, layers, Brand settings, Include in Show metadata, assets within limits, and Operator Sequence.
- Repairs malformed but safe Project data; rejects unrepairable or oversized files.
- Does not put imported content on Program or Output.

## 12. Output Isolation And Future Per-Project Token Plan

Current OBS-safe Output bypass is acceptable for private-preview session rendering, but it is not the durable Project model.

First persistence pass:

- Keep current Output behavior unchanged unless explicitly scoped in a later implementation pass.
- Opening/reopening/importing a Project must clear Program so Output is blank until Take.
- Do not implement per-Project Output tokens in first persistence unless security review decides they are required before any hosted persistence smoke.

Future model:

- Each Project can have a render-only Output link.
- Output link is scoped to one Project.
- Token is revocable/regenerable.
- Token grants render-only access.
- Token does not grant Designer, Operator, Home, Project API, or admin access.
- Project A token never renders Project B.
- Switching Shows in the app does not change what an old encoder URL can see.

Possible URL:

```text
?view=output&project=<project_id>&outputToken=<token>
```

Later route:

```text
/output/<project_id>?token=<token>
```

Future token fields:

- `output_enabled`
- `output_token_hash`
- `output_token_version`
- `output_revoked_at`
- `output_last_rotated_at`

Future render API:

- Server validates Project id and token hash.
- Server returns render-only Program state for that Project's live channel, not editable Project document.
- Token response never includes owner data, Project list, auth session, or admin data.

Open design question:

- Durable Projects store authoring state, but live Program state may need a separate `project_live_state` table later. This avoids putting live broadcast snapshots inside the editable Project document while allowing Output tokens to render a stable Program for one Project.

## 13. Image Asset Strategy: Now Vs Later

Do not implement Supabase Storage/CDN in the first persistence pass. Plan for it.

### Option A: Temporarily Persist Embedded Image Assets With Strict Limits

What it means:

- Continue using data URL assets inside `project_json.assets`.
- Persist only small image assets inside the Project document.
- Enforce server-side size limits.

Pros:

- Uploaded images survive refresh/sign-in immediately.
- Matches current export behavior if export already includes data URL assets.
- No Storage/CDN work needed for first persistence.

Cons:

- JSON rows can become large.
- Database bloat and bandwidth can grow quickly.
- Not appropriate for production media libraries.
- Harder to cache efficiently.

Recommended if chosen:

- Allowed MIME: `image/png`, `image/jpeg`, `image/webp`.
- Reject SVG, GIF, video, HEIC, TIFF, PDF, executable/content-sniffed mismatches.
- Max per-image upload: keep current 5 MB client cap, but consider 2 MB persisted cap for hosted preview.
- Max Project document JSON: 5 MB initial hard cap.
- Max total embedded image bytes per Project: 3-5 MB.
- Reject files with clear user-facing message: "This image is too large for account saving. Use export or choose a smaller image."
- Track `document_bytes` and reject before database write.

### Option B: Do Not Persist Uploaded Image Assets Yet

What it means:

- Persist graphics/layers that reference images only if assets are absent or export-only.
- Uploaded images remain session/export caveat until Storage is implemented.

Pros:

- Avoids cost and database bloat.
- Keeps first persistence focused on Project documents.

Cons:

- Violates user expectation that "my Show is saved" includes uploaded logos.
- Requires caveats and missing-image UI.
- Less useful for recurring production work.

Recommended only if implementation risk forces asset deferral. If chosen, Home/save UX must say uploaded images are not account-saved yet.

### Option C: Future Supabase Storage Bucket With Per-User / Per-Project Paths

What it means:

- Store media in Supabase Storage or a CDN-backed object store.
- Project document stores asset metadata and storage keys/URLs, not data URLs.

Future path shape:

```text
users/<owner_user_id>/projects/<project_id>/assets/<asset_id>/<filename>
```

Future requirements:

- MIME validation server-side.
- File size limits.
- Per-user/project quotas.
- Storage RLS/policies or signed URL strategy.
- Immutable asset versions for live Preview/Program snapshot isolation.
- Cleanup job for orphaned assets.
- CDN/cache strategy.

Recommendation:

- First persistence may use Option A only with strict limits if current export already embeds image data and tester usefulness depends on logos surviving reopen.
- Move to Option C before broad beta or larger media workflows.
- Document Option B as fallback, not preferred UX.

## 14. Phased Implementation Plan

### 14B: Schema / API / RLS Foundation

- Review existing `0001_auth_projects.sql`.
- Add or revise migration for final `projects` table, indexes, size metadata, and RLS.
- Keep `/api/projects` authenticated.
- Implement list/create/open/save/rename/archive endpoints behind auth.
- Add server-side Project repair/sanitize helpers.
- Add payload size guards.
- Add RLS negative tests.
- Do not change Home UX yet except internal API smoke if needed.

### 14C: Home Persisted Projects UX

- Signed-in Home lists owned Projects.
- Create New Show creates an owned Project.
- Open Project loads saved authoring document and clears Preview/Program.
- Rename updates owned Project.
- Archive/delete is soft by default.
- Persistence-disabled/local mode remains honest.

### 14D: Save / Open / Import / Export Integration

- Wire Designer/Operator Project edits to dirty/save state.
- Add manual Save and visible save indicators.
- Optionally add debounced autosave after manual Save is reliable.
- Import `.gfxproject.json` creates new owned Project copy.
- Export remains portable and authority-free.
- Opening/importing clears live runtime state.
- Add image-asset limit handling per chosen Option A or B.

### 14E: Hosted Smoke / Security Hardening

- Smoke on hosted Render with invited account.
- Verify refresh/sign out/sign in survival.
- Verify cross-user denial.
- Verify oversized payload rejection.
- Verify no secrets/tokens/Project data leak in server logs or responses.
- Verify Output remains Program-only and blank after reopen until Take.

### Later: Per-Project Output Tokens

- Add token fields.
- Add token create/revoke/rotate endpoints.
- Add render-only Output route/API.
- Add separate live state model if needed.
- Ensure Project A token cannot render Project B.

### Later: Asset Storage / CDN

- Add Storage bucket.
- Add upload endpoint.
- Add MIME/size/quota validation.
- Move Project documents from embedded data URLs to asset references/storage keys.
- Add cleanup and asset versioning.

## 15. Human Smoke Test Checklist

- Sign in as invited user A.
- Home shows an empty Project list or only user A's Projects.
- Create a new Show.
- Rename the Show.
- In Designer, create text, rectangle, strip, pill, badge, star, and image layers.
- Change Brand defaults and confirm future layers inherit them.
- Upload an allowed image within limits and use it in a graphic.
- Create multiple saved graphics.
- Build an Operator Sequence and reorder rows.
- Save the Project.
- Refresh the browser.
- Confirm saved graphics, Brand state, assets within limits, and Sequence rows return.
- Confirm Preview is empty.
- Confirm Program is empty.
- Confirm Output is blank.
- Load a row to Preview and Take to Program.
- Confirm Output changes only after Take.
- Sign out.
- Sign back in as the same user.
- Reopen the Show and confirm durable state survived.
- Export `.gfxproject.json`.
- Import the exported file and confirm it creates a new owned Project copy.
- Sign in as user B and confirm user A's Project does not appear.
- Try a copied Project URL from user A while signed in as user B and confirm access is denied.
- Confirm oversized images or Project JSON show clear errors and do not partially save.

## 16. Technical Smoke Test Checklist

- `npm test` passes.
- `git diff --check` passes.
- `git status --short archive/sports-timer-prototype` is clean.
- Unauthenticated `/api/projects` returns `401`.
- Missing bearer token returns `401`.
- Invalid bearer token returns `401`.
- Valid user can list only own Projects.
- Valid user can create Project; server sets `owner_user_id`.
- Client-provided `owner_user_id` is rejected or ignored.
- Open Project strips Preview/Program/Output.
- Save Project strips runtime state.
- Save Project rejects oversized document.
- Import strips owner ids, Project ids, Output tokens, and runtime state.
- RLS blocks cross-user select/update/delete if API bug attempts it.
- Server logs do not include bearer tokens, magic links, invite rows, tester emails, Project JSON, or Output tokens.
- Export response excludes authority/runtime fields.
- Output remains chrome-free and Program-only.
- Opening/reopening/importing a Project leaves Output blank until explicit Take.

## 17. Risks And Explicit Non-Goals

Risks:

- Persisting embedded images in JSON can create cost and performance problems.
- Users may assume account saving includes all media assets; first-pass limits must be explicit.
- Autosave without clear conflict/error UX can create false confidence.
- The current OBS-safe Output bypass can become unsafe if durable Projects make encoder URLs follow the active user session.
- RLS misconfiguration can expose cross-user Project data; server checks and RLS both matter.
- Import files can smuggle authority-like fields unless sanitized.
- Multi-tab last-write-wins can overwrite work; conflict detection may be needed sooner than expected.

Explicit non-goals for the first persistence implementation:

- No team/workspace sharing.
- No billing.
- No production media library.
- No Supabase Storage/CDN unless separately scoped.
- No per-Project Output tokens in 14B-14E unless security review requires moving it earlier.
- No direct-to-Program or Read Program behavior.
- No live state persistence.
- No changes to OBS-safe Output behavior without a dedicated Output pass.
- No changes to auth gate, Request Access, invite logic, Resend, admin dashboard, or beta invite administration beyond using existing JWT validation.
- No use of `archive/sports-timer-prototype`.
