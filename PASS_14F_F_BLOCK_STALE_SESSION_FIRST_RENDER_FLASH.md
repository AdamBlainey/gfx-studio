# Pass 14F-F Block Stale Session First-Render Flash

## Summary

14F-F blocks signed-in persisted surfaces from rendering cached/default local session state before the initial session restore finishes.

It keeps the 14F-E Project-switch cleanup and adds an app/session readiness gate:

- The session store exposes initial hydration readiness.
- The authenticated app context exposes `isSessionRestorePending`.
- Designer and Operator render a neutral restore/open-from-Home state until the signed-in persisted session is ready.
- Home mounts with persisted-loading copy when account Project APIs are present, so it does not first paint local temporary copy.

## Root Cause

The session store loaded immediately from local cache or a default session, then hydrated from `/api/sessions/:sessionId` asynchronously. Designer and Operator mounted from that immediate local state before the persisted account session restore completed.

That caused:

- Designer to briefly show default/stale text before saved persisted edits appeared.
- Operator to briefly show an old Program snapshot before persisted Project open cleared Preview/Program.
- Home to briefly show local/default/first-login copy before persisted Project cards loaded.

## Behavior Before / After

Before:

- Signed-in Designer/Operator could render cached/default session state for about half a second.
- Home initial markup could start as local `Temporary` copy before Project list loading took over.

After:

- Signed-in Designer/Operator show `Restoring saved Show...` while initial session hydration is pending.
- Signed-in Designer/Operator with no persisted Show open show `Open a saved Show from Home.` rather than rendering the demo/local canvas.
- Home initial markup uses persisted-loading copy when account Project APIs are present.
- Output remains unchanged, chrome-free, and Program-only.

## Files

- `app.js`
- `session-store.js`
- `views.js`
- `view-controller.js`
- `tests/reducers.test.js`
- `SMOKE_TESTS.md`
- `PASS_14F_E_PERSISTED_SURFACE_LOADING_AND_SWITCH_CLEANUP.md`

## Tests

Added coverage for:

- Session store initial hydration readiness.
- Authenticated app context restore-pending signal.
- Designer/Operator neutral restore rendering before canvas/Program rendering.
- Home initial persisted-loading copy when account Project APIs are available.
- Existing persisted Home loading, Project-switch cleanup, and local fallback model tests remain in place.

## Hosted Smoke To Retry

- Sign in and click Home from Designer/Operator. Confirm Home does not show first-login/default/local card content before account Shows appear.
- Open a saved persisted Show, edit default text by adding `2`, save, go Home, then return to Designer. Confirm Designer does not show the stale/default text before the saved `2` appears.
- In Operator, load a graphic to Program, go Home, then open a persisted Project in Operator. Confirm the previous Program graphic does not flash and the opened persisted Project has Preview/Program clear.
- Directly load Designer or Operator while signed in with no persisted Show open. Confirm the surface asks to open a saved Show from Home rather than showing the demo/default session.
- Confirm Output remains Program-only and unchanged.

## Non-Goals

- No persistence schema or API behavior changes.
- No import/export semantic changes.
- No Preview/Program persistence.
- No auth, Supabase, Render, invite/admin, autosave, teams, storage, or Output token changes.
- No animation-only masking.
- No changes to `archive/sports-timer-prototype`.

## 14F-G Follow-Up Note

14F-F blocked broad stale first-render state. Hosted smoke then isolated two remaining issues: Home's persisted loading state still caused a layout shift, and generic Home/Gateway to Operator navigation could reuse runtime Program before first Operator render. 14F-G addresses those with saved-Show loading placeholders and a scoped persisted Gateway-to-Operator runtime clear.

## 14F-I Follow-Up Note

14F-H later confirmed that the remaining hosted flashes came from a source-of-truth race: signed-in persisted authoring still allowed `/api/sessions` to hydrate before `/api/projects` established the account Project. 14F-I replaces the session-hydration-first assumption with a persisted authoring boundary: `/api/projects` owns authoring restore, while `/api/sessions` starts only after a persisted Project seed is written for runtime/output transport.
