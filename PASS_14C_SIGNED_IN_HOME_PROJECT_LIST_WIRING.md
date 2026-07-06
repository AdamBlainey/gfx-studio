# Pass 14C - Signed-In Home Project List Wiring

## What Changed

Pass 14C wires signed-in Home to the Pass 14B Project API when account persistence is enabled and available.

Implemented:

- Browser Project API client using the current Supabase session bearer token.
- Signed-in Home account controls with email and Sign out.
- Signed-in Home can enter persisted mode from `GET /api/projects`.
- Persisted Home renders saved Show cards from Project summaries.
- Create New Show creates an owned Project row with an incremented default name such as `Untitled Show 1`.
- Open Designer, Open Operator, and Open Output load the saved Project into the current working session with Preview and Program cleared.
- Rename uses `PATCH /api/projects/:projectId`.
- Archive uses `PATCH /api/projects/:projectId` with `{ "archived": true }`.
- Import posts `.gfxproject.json` content to `/api/projects/import`.
- Export uses `/api/projects/:projectId/export` for portable authority-free Project JSON.
- Persistence-disabled or unavailable states fall back to the existing temporary local Home behavior.

## Feature Flag Behavior

Persisted Home mode is used only when:

- the user is authenticated,
- `/api/projects` returns `ok: true`,
- and the server is configured with `PROJECT_PERSISTENCE_ENABLED=true`.

If persistence is disabled, unconfigured, or unavailable, Home stays in temporary local mode and keeps the export-to-keep language.

## Persisted Mode

Persisted Home cards show:

- Show name
- Updated time when available
- Saved graphics count
- Sequence item count
- Asset count
- `Saved` / `Saved to account` badges
- Open Designer
- Open Operator
- Open Output
- Rename
- Export
- Archive

The Project list response is treated as summaries only. Home does not assume `GET /api/projects` includes full `project_json`.

Signed-in Home also shows the account email and a `Sign out` button. The same sign-out flow used by the authenticated Designer/Operator controls returns the user to the auth gate.

## Local Fallback Mode

Local fallback mode remains the existing session-only Home:

- Create New Show stays local.
- Import Show stays local.
- Duplicate and Delete remain local-only actions.
- Export `.gfxproject.json` remains the keep-work path.
- Copy continues to say drafts are temporary.

## Endpoints Used

- `GET /api/projects`
- `POST /api/projects`
- `GET /api/projects/:projectId`
- `PATCH /api/projects/:projectId`
- `POST /api/projects/import`
- `GET /api/projects/:projectId/export`

`PUT /api/projects/:projectId` remains available in the client helper for explicit save later, but 14C does not wire autosave or explicit cloud save from Designer edits.

## Not Autosaved Yet

14C makes saved Shows visible from Home, but it does not implement autosave.

After opening a saved Show, Designer edits still live in the current working session until a later explicit save/autosave pass. The UI copy remains honest:

- Saved Shows live in the account.
- Live Preview and Program state are not saved.
- Export remains available for a portable copy.
- Explicit cloud save for edits is coming next.

Portable exports strip known local/session metadata such as `metadata.sourceSessionId` while preserving normal Project metadata.

## Runtime Boundaries

Opening a saved Show converts the durable Project document into the current session seed through existing Project import helpers. Preview, Program, selected row, selected layer, and other runtime state are cleared by the session replacement path.

Opening Output from a saved Show still uses the normal current-session Output route. It does not create a Project-specific Output URL and does not expose auth or Project authority to Output.

Future team/group workflows need a stronger separation between shared Project authoring state and active live runtime/control-room state. In 14C, opening a saved Show clears the current session Preview/Program by design for solo use. A future multi-user model must prevent a designer opening Home from accidentally clearing an operator's live Program.

## Local Smoke

With local `.env`:

```bash
PROJECT_PERSISTENCE_ENABLED=true
AUTH_REQUIRED=true
```

And the 14B migration already applied:

- Sign in locally.
- Home loads persisted mode.
- Signed-in Home shows account email and Sign out.
- `/api/projects` in Network returns `200`.
- Empty state appears if no Projects exist.
- Create New Show creates a row in Supabase and a card appears.
- Repeated Create New Show clicks produce distinct names such as `Untitled Show 1`, `Untitled Show 2`, and `Untitled Show 3`.
- Open Designer from the card loads the Show.
- Add or modify a graphic.
- Export still downloads a `.gfxproject.json` file.
- Exported `.gfxproject.json` does not include `metadata.sourceSessionId`.
- Refresh Home and confirm the saved Show still appears.
- Rename Show and confirm the Supabase row/card update.
- Open Operator from the card and confirm Preview/Program are clear.
- Output remains blank until Take.
- Import `.gfxproject.json` and confirm it creates a new owned Show.
- Archive removes the Show from the active Home list.
- Sign out/in and confirm Home still lists saved Shows.
- Sign out from Home returns to the auth gate.
- Restart with `PROJECT_PERSISTENCE_ENABLED=false` and confirm Home falls back to temporary/local mode.
- Confirm `?view=output` still bypasses auth and has no chrome.

## Hosted Smoke Notes

- Keep OBS-safe Output smoke separate from Project Home smoke.
- Confirm no Project id, owner id, bearer token, Output token, Preview, Program, or Output state appears in exported files.
- Confirm disabled/unconfigured persistence does not break Home.
- Confirm `/api/projects` without a bearer token still returns `401 auth_required`.

## Non-Goals

- No autosave.
- No explicit cloud save button for Designer edits.
- No per-Project Output tokens.
- No Supabase Storage/CDN.
- No billing or templates monetization.
- No Designer layer editing changes.
- No Operator Preview/Program model changes.
- No Output behavior changes.
