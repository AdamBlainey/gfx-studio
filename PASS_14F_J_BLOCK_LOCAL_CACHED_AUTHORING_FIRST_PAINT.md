# Pass 14F-J Block Local Cached Authoring First Paint

## Summary

14F-J blocks signed-in persisted Designer and Operator from first-painting localStorage/current-session authoring state before an account Project has been explicitly opened or restored through `/api/projects` in the current app lifecycle.

14F-I fixed the remote `/api/sessions` race. This pass fixes the remaining local cached-state race.

## Root Cause

`createSessionStore()` still initializes a valid session shape from localStorage or defaults before any account Project has been opened. In signed-in persisted mode, that local state is not authoritative. Hosted smoke proved the issue:

- Saved Project text was `GFX Studio 2`.
- The local Designer canvas was edited to `GFX Studio 999` without saving.
- A hard refresh of the direct Designer URL briefly showed `GFX Studio 999`, then reverted to the saved Project.

That meant localStorage/current session state was still allowed to render before `/api/projects` restored the saved Show.

## Behavior Before / After

Before:

- Direct signed-in Designer refresh could flash unsaved local text from localStorage.
- Direct signed-in Operator refresh could show cached Program state before a Project was explicitly restored.
- Cached `meta.persistedProjectId` was enough for Designer/Operator to render authoring surfaces.

After:

- Signed-in persisted Designer/Operator require an app-lifecycle ready flag before rendering authoring/runtime state.
- The ready flag starts false and is not derived from localStorage or `meta.persistedProjectId`.
- The ready flag becomes true only after a persisted Project open/import/create path successfully writes a Project seed via `replaceSessionSeed()`.
- Direct signed-in Designer/Operator without a lifecycle Project restore show `Open a saved Show from Home.`
- Home card open/import/create still restores the Project and then starts session runtime transport.
- Output remains unchanged and Program-only.

## Files

- `app.js`
- `view-controller.js`
- `tests/reducers.test.js`
- `SMOKE_TESTS.md`
- `PASS_14F_I_PERSISTED_AUTHORING_SOURCE_OF_TRUTH_BOUNDARY.md`

## Tests

Added/updated coverage for:

- Cached persisted Project ids do not make signed-in persisted authoring ready.
- Unsaved cached Designer text and cached Operator Program state are blocked by the restore message until lifecycle restore marks ready.
- Persisted Project open marks authoring ready after `replaceSessionSeed()` and before session remote sync.
- Persisted import marks authoring ready after `replaceSessionSeed()` and before session remote sync.
- Generic Gateway to Operator runtime clear does not bless cached persisted state unless lifecycle restore already happened.
- Output remains excluded from persisted authoring local render guards.
- Home loading placeholders remain intentional and do not fall back to local temporary card state.

## Hosted Smoke To Retry

- Save Designer text as `GFX Studio 2`.
- Change the same local text to `GFX Studio 999` without saving.
- Hard refresh the direct Designer URL while signed in.
- Confirm `GFX Studio 999` never appears; the surface should show `Open a saved Show from Home.` until a saved Show is opened from Home.
- Open the saved Show from Home into Designer and confirm the saved `GFX Studio 2` appears.
- In Operator, Take a graphic to Program, hard refresh the direct Operator URL while signed in, and confirm cached Program does not appear unless the Project was opened/restored during this app lifecycle.
- Open the saved Show from Home into Operator and confirm Preview/Program are clear.
- Confirm Home still shows saved-Show loading placeholders while Project summaries load.
- Confirm Output remains chrome-free, Program-only, and unchanged.

## Accepted Limitation

Direct signed-in Designer/Operator URLs do not automatically reopen the last account Project in this pass. They intentionally ask the user to open a saved Show from Home. This is safer than flashing unsaved/stale local authoring state and can be revisited later with an explicit Project id route or account-level last-opened restore design.

## Non-Goals

- No persistence schema, API, migration, or RLS changes.
- No auth, Supabase, invite, admin, or Render config changes.
- No Preview, Program, Output, or live runtime persistence.
- No autosave.
- No UI redesign.
- No Pass 15 work.
- No changes to `archive/sports-timer-prototype`.
