# Pass 14F-E Persisted Surface Loading And Switch Cleanup

## Summary

14F-E implements the narrow cleanup recommended by the 14F-D investigation:

- Home renders a persisted loading state while saved account Shows load.
- Persisted Project switch paths enter a pending state before replacing the session.
- Designer and Operator expose small transient cleanup helpers for Project switch/import/destroy.
- Persisted open still replaces the session before navigating to Designer/Operator, so Operator does not mount against a previous Program snapshot when opening an account Project.

## 14F-F Follow-Up Note

Hosted smoke after 14F-E showed a remaining first-render flash: signed-in surfaces could still mount from cached/default session state before the initial session restore completed. 14F-F addresses that distinct class by gating signed-in persisted Designer/Operator rendering behind initial session hydration and by ensuring Home's first mounted copy is persisted-loading copy when account Project APIs are present.

## Root Causes Addressed

- Home previously began in local Gateway mode while `GET /api/projects` was still in flight, which could flash `Temporary` and `Export to keep` card copy before saved cards appeared.
- Designer direct text-edit state, selected layer state, drag/resize/rotation state, copied layer, and undo snapshot were local controller state. Some import paths cleared them, but there was no named switch cleanup path.
- Operator selected graphic state was also local controller state and needed the same narrow switch cleanup treatment.
- Persisted Project open already performed session replacement before navigation; 14F-E keeps that ordering and adds pending state so the old active card is not presented as current during the switch.

## Behavior Before / After

Before:

- Signed-in Home could briefly show local fallback cards before persisted Projects loaded.
- Persisted Show-menu import while editing text could leave a stale text-edit overlay or old selection visible during the replacement.
- Opening an account Project into Operator could visually race with an old session if the target surface rendered before replacement completed.

After:

- Signed-in Home shows `Loading saved Shows...` until the Project list succeeds or falls back safely.
- Local fallback still renders only when Project API is unavailable or returns a disabled/unconfigured fallback.
- Project switch/import paths clear transient Designer/Operator UI state before persisted replacement.
- Persisted open/create/import/archive-active paths avoid showing the previous Project as current while the switch is pending.
- Preview/Program remain runtime-only and are still cleared through existing session replacement/project sanitation.

## Files

- `gateway-show-model.js`
- `view-controller.js`
- `tests/reducers.test.js`
- `SMOKE_TESTS.md`

## Tests

Added/updated coverage for:

- Persisted Home loading state avoids temporary local card copy.
- Successful persisted card rendering still omits duplicate saved badges and full Project JSON.
- Controller source wiring renders persisted loading state when Project API exists.
- Persisted Project open waits for session replacement before navigation.
- Persisted switches clear false active-card state while pending.
- Designer cleanup clears selection, text edit state, copied layer, drag/resize/rotation state, undo snapshot, and text-edit overlay DOM.
- Operator cleanup clears selected Operator graphic state.

## Hosted Smoke To Retry

- Sign in and navigate Home. Confirm `Temporary` / `Export to keep` cards do not flash before saved account cards.
- Open Project A in Designer, start direct text editing, then import/open Project B. Confirm no stale selected text, text-edit overlay, or previous canvas state flashes.
- From Home, open a persisted Project directly into Operator after another Project previously had Program populated. Confirm the old Program graphic does not flash and the opened Project has Preview/Program clear.
- Confirm local fallback still shows `Temporary` and `Export to keep` when persistence is disabled/unavailable.

## Non-Goals

- No schema/API changes.
- No import/export semantic changes.
- No auth, Supabase, Render, invite, admin, autosave, teams, storage, or Output token changes.
- No animation-only masking.
- No changes to `archive/sports-timer-prototype`.
