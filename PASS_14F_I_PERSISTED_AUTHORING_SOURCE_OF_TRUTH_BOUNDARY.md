# Pass 14F-I Persisted Authoring Source Of Truth Boundary

## Summary

14F-I creates a narrow source-of-truth boundary for signed-in persisted authoring.

- `/api/projects` is the durable authoring source of truth.
- `/api/sessions` remains runtime/output transport.
- Signed-in persisted Home, Designer, and Operator no longer start remote session hydration or SSE before an account Project has been opened/restored.
- Remote session snapshots cannot replace a restored persisted Project with a default session or a different Project.
- Output remains unchanged, chrome-free, and Program-only.

## Root Cause

14F-H confirmed that the prior flash fixes were treating symptoms. The app had two competing data sources:

- Supabase-backed `/api/projects`, which contains durable account-owned Show data.
- Older `/api/sessions/:sessionId`, backed by an in-memory server `Map`, which can return default state after Render sleep, restart, or deploy.

Before this pass, `createSessionStore()` immediately loaded local/default state, hydrated `/api/sessions/:sessionId`, opened SSE, and notified render subscribers. In hosted persisted mode, that allowed Designer, Operator, and Home to render or be updated by default/stale session state before `/api/projects` established the opened account Project.

## Behavior Before / After

Before:

- Signed-in persisted authoring routes started `/api/sessions` remote sync immediately.
- Render cold starts could return a default server session even when Supabase had the saved Show.
- Remote default or mismatched session snapshots had no persisted Project guard.
- Designer/Operator restore UI waited on session hydration, not account Project truth.

After:

- Signed-in persisted Home, Designer, and Operator create the session store with deferred remote hydration.
- Deferred mode does not fetch `/api/sessions/:sessionId` or open SSE on construction.
- Persisted Project open/import/create writes the account Project into the session first, then starts session remote sync.
- Remote snapshots only apply over a current persisted Project if they carry the same `meta.persistedProjectId`, unless an explicit force/reset path is used.
- Direct signed-in Designer/Operator with no persisted Project still shows `Open a saved Show from Home.`
- Local fallback and public/runtime Output keep the existing session transport behavior.

## Files

- `session-store.js`
- `app.js`
- `view-controller.js`
- `tests/reducers.test.js`
- `SMOKE_TESTS.md`
- `PASS_14F_F_BLOCK_STALE_SESSION_FIRST_RENDER_FLASH.md`
- `PASS_14F_G_HOME_LAYOUT_AND_OPERATOR_RUNTIME_FLASH.md`

## Tests

Added/updated coverage for:

- Deferred persisted session store does not fetch `/api/sessions/:sessionId` on construction.
- Deferred persisted session store does not open EventSource/SSE on construction.
- `startRemoteSync()` starts remote sync only once.
- Default/non-persisted remote snapshots cannot overwrite a current persisted Project.
- Different persisted Project remote snapshots cannot overwrite the current persisted Project.
- Matching persisted Project remote snapshots may apply.
- Signed-in persisted Home/Designer/Operator pass deferred remote hydration to the session store.
- Output is not included in deferred authoring routes.
- Persisted Project replacement starts remote sync only after `replaceSessionSeed()`.
- Existing Home loading placeholders, Project switch cleanup, direct-route neutral state, and local fallback expectations remain covered.

## Hosted Smoke To Retry

- Sign in on hosted Render after a cold start or deploy.
- Load Home and confirm it shows persisted saved-Show loading placeholders, then account Shows from `/api/projects`, without local/default card flash.
- Open a saved Show in Designer and confirm no default/stale canvas appears before the saved Project is visible.
- Edit and save a Designer text layer, go Home, reopen Designer, and confirm the saved text appears without stale/default flash.
- Open the same Show in Operator, Take a graphic to Program, go Home, then reopen Operator. Confirm the old Program does not flash and Preview/Program are clear after Project open.
- Import a `.gfxproject.json` while a persisted Show is open and confirm the imported copy opens as a new persisted Project, starts Saved, and does not overwrite the previous Project.
- Direct-load signed-in Designer/Operator with no opened persisted Project and confirm the surface asks to open a saved Show from Home.
- Confirm clean Output remains Program-only and unchanged.

## Non-Goals

- No persistence schema, API, migration, or RLS changes.
- No auth, Supabase, invite, admin, or Render config changes.
- No Preview, Program, Output, or live runtime persistence.
- No UI redesign.
- No autosave, teams, storage, or Output tokens.
- No changes to `archive/sports-timer-prototype`.

## 14F-J Follow-Up Note

14F-I deferred remote `/api/sessions` transport, but localStorage/current-session state could still first-paint on direct signed-in Designer/Operator refresh. 14F-J adds an app-lifecycle persisted authoring readiness guard so cached `meta.persistedProjectId`, unsaved Designer edits, and cached Operator Program state do not render until a Project has been explicitly opened/restored from `/api/projects` in the current app lifecycle.
