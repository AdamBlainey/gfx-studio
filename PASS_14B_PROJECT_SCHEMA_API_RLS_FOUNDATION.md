# Pass 14B - Project Schema, API, and RLS Foundation

## What Changed

Pass 14B adds the first backend-only foundation for account-owned Project persistence. It does not wire Home, Designer, Operator, or Output to persisted Projects yet.

Implemented:

- Follow-up Supabase migration for `public.projects`.
- Explicit `PROJECT_PERSISTENCE_ENABLED=true` server flag.
- Server-side Project document sanitation and validation helpers.
- Authenticated `/api/projects` API routes.
- Owner-scoped Supabase queries that derive `owner_user_id` from the verified bearer token.
- Authority/runtime stripping for saved/imported/exported Project documents.
- 5 MB total persisted JSON cap and conservative embedded image asset validation.
- Disabled/unconfigured fail-closed behavior.

## Migration

Migration file:

- `supabase/migrations/0003_project_persistence_foundation.sql`

The migration aligns `public.projects` with the first persistence model:

- `id`
- `owner_user_id`
- `name`
- `project_json`
- `schema_version`
- `source`
- `created_at`
- `updated_at`
- `last_opened_at`
- `archived_at`
- `document_bytes`

RLS is enabled with authenticated owner policies for select, insert, update, and delete. The API prefers archive through `archived_at`; physical delete is not exposed in this pass.

The migration also grants `public.projects` access to `service_role` and `authenticated` and reloads the PostgREST schema. Local API smoke found these grants were required for future setup to work without manual SQL. RLS still restricts authenticated users to their own rows, while `service_role` remains server-only because it bypasses RLS. No `anon` grant is included for Projects.

No Output token columns are added in 14B.

## API Endpoints

All Project endpoints require a valid Supabase bearer token when persistence is enabled and configured.

- `GET /api/projects`
  - Lists non-archived Project summaries only.
  - Does not include full `project_json`.

- `POST /api/projects`
  - Creates an owned Project from a blank/default or provided sanitized document.
  - Ignores client-supplied owner authority and uses the authenticated user id.

- `GET /api/projects/:projectId`
  - Opens one owned, non-archived Project.
  - Updates `last_opened_at` after ownership-scoped lookup.

- `PUT /api/projects/:projectId`
  - Replaces/saves one owned Project document and optional name.

- `PATCH /api/projects/:projectId`
  - Supports rename with `{ "name": "..." }`.
  - Supports archive with `{ "archived": true }`.
  - Supports unarchive with `{ "archived": false }`.

- `POST /api/projects/import`
  - Creates a new owned imported copy from a `.gfxproject.json`-style document.

- `GET /api/projects/:projectId/export`
  - Returns a portable sanitized Project document for one owned Project.

## Environment

Required for enabled persistence:

```bash
PROJECT_PERSISTENCE_ENABLED=true
AUTH_REQUIRED=true
SUPABASE_URL=...
SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_SECRET_KEY=...
```

Do not commit real values. If persistence is disabled, `/api/projects` fails closed. If auth is required and the request has no bearer token, the route preserves the existing `401 auth_required` behavior.

## Sanitation Rules

The server strips authority and runtime fields before insert, update, import, or export.

Stripped examples:

- `owner_user_id`, `ownerUserId`, `project_id`, `projectId`
- Output token fields and Output enabled fields
- auth, session, invite, and admin fields
- Operator Preview and Program snapshots
- Output state and live snapshots
- active route/view
- selected layer/row UI state
- undo/redo stacks
- clipboard/copied layer
- drag/resize/rotation/direct text-edit transient state

Durable authoring data is preserved:

- Project/Show name
- saved graphics
- layer properties
- Brand/default styling
- Include in Show metadata
- Operator Sequence rows/order
- supported embedded image assets within limits

Sequence rows that reference missing graphics are dropped during sanitation.

## Asset Limits

14B does not implement Supabase Storage/CDN.

Persisted embedded assets are conservatively limited:

- Allowed MIME types: `image/png`, `image/jpeg`, `image/webp`
- Rejected: SVG, GIF, video, HEIC, TIFF, PDF, unknown executable/content-ish MIME values
- Total sanitized Project JSON: 5 MB
- Individual embedded data asset: 2 MB when detectable

The current client upload behavior is unchanged.

## Error Behavior

Expected safe errors:

- Missing token: `401 auth_required`
- Invalid token: `401 invalid_token`
- Disabled persistence: `503 persistence_disabled`
- Missing Supabase server config: `503 persistence_unconfigured`
- Missing/cross-user Project: `404 project_not_found`
- Invalid payload: `400 invalid_project`
- Unsupported asset: `400 unsupported_asset`
- Too large: `413 project_too_large`
- Generic DB failure: `500 project_query_failed`

Responses do not include secrets, bearer tokens, magic links, invite rows, tester lists, or full Project JSON in list responses.

## Local Smoke

1. Start the server with `.env`.
2. Confirm unauthenticated `/api/projects` returns `401 auth_required` when auth is required.
3. Sign in through the browser.
4. Use a browser token manually or a small local helper to call:
   - `GET /api/projects`
   - `POST /api/projects`
   - `GET /api/projects/:id`
   - `PUT /api/projects/:id`
   - `PATCH /api/projects/:id` rename
   - `PATCH /api/projects/:id` archive
   - `POST /api/projects/import`
   - optional `GET /api/projects/:id/export`
5. Confirm returned Project documents contain no Preview, Program, Output, token, auth, invite, admin, or owner authority fields.
6. Confirm Project list responses contain summaries only.

## Hosted Smoke Checklist

- [ ] `/api/health` still returns `{"ok":true}`.
- [ ] Auth gate still works.
- [ ] Magic link still works.
- [ ] Request Access still works.
- [ ] Admin invite funnel still sees pending requests.
- [ ] OBS-safe `?view=output` still bypasses the interactive auth gate.
- [ ] `/api/projects` without bearer token returns `401 auth_required`.
- [ ] Authenticated Project create/list/open/save/rename/archive/import works when `PROJECT_PERSISTENCE_ENABLED=true`.
- [ ] Cross-user or missing Project access returns `404 project_not_found`.
- [ ] Exported Project document is authority-free and runtime-free.
- [ ] Output remains Program-only and unchanged.

## Non-Goals

- No Home UI Project wiring.
- No Designer UX changes.
- No Operator UX changes.
- No Output UX changes.
- No per-Project Output tokens.
- No Supabase Storage/CDN.
- No persistence autosave/status UI.
- No auth gate, Request Access, Resend, invite, admin dashboard, or landing page behavior changes.
