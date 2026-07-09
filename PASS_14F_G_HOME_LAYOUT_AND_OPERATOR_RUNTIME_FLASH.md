# Pass 14F-G Home Layout And Operator Runtime Flash

## Summary

14F-G fixes the two remaining hosted persistence smoke flashes after 14F-F:

- Home now reserves saved-Show card space while `GET /api/projects` is in flight.
- Generic signed-in persisted Home/Gateway to Operator navigation clears runtime Preview/Program before Operator first render.

## Root Cause

Home:

- The persisted loading state no longer showed local `Temporary` copy, but it still rendered as a small empty/loading note.
- When saved Project cards arrived, the Show list area expanded and pushed the rest of Home down.

Operator:

- Persisted Home card `Open Operator` used the Project open path and cleared Preview/Program.
- Generic surface navigation from Home/Gateway to Operator could reuse the current session, including runtime Program, before Operator mounted.

## Behavior Before / After

Before:

- Home could briefly paint a small/default loading area and then shift when saved cards arrived.
- Home/Gateway to Operator could show a previous Program graphic before runtime state cleared.

After:

- Home persisted loading renders three non-interactive saved-Show placeholder cards with `Saved to account` context.
- Loading placeholders reserve similar vertical space to real saved Show cards.
- Signed-in persisted Gateway to Operator navigation calls the existing session replacement boundary before first Operator render when runtime Preview/Program or Operator runtime ids are present.
- Local fallback behavior is unchanged.
- Output remains unchanged and Program-only.

## Files

- `app.js`
- `gateway-show-model.js`
- `view-controller.js`
- `surfaces.css`
- `tests/reducers.test.js`
- `SMOKE_TESTS.md`

## Tests

Added/updated coverage for:

- Persisted loading Home renders three saved-Show placeholders.
- Persisted loading Home avoids local `Temporary` and `Export to keep` copy.
- Persisted loading Home reserves card-like space before Projects arrive.
- Generic signed-in persisted Gateway to Operator navigation clears runtime through `replaceSessionSeed` before route render.
- Runtime clear is scoped to persisted Gateway to Operator navigation.

## Hosted Smoke To Retry

- Click Home from Designer/Operator while signed in. Confirm Home shows stable saved-Show loading placeholders and does not jump from a tiny/default state when saved cards arrive.
- Open a persisted Show in Operator, load/take a graphic to Program, go Home, then navigate to Operator without selecting a saved card. Confirm the previous Program graphic does not flash.
- Confirm Home card `Open Operator` still opens the selected persisted Show with Preview/Program clear.
- Confirm local fallback still shows `Temporary` and `Export to keep` when persistence is disabled/unavailable.
- Confirm Output remains Program-only and unchanged.

## Non-Goals

- No persistence schema/API changes.
- No import/export semantic changes.
- No Preview/Program persistence.
- No auth, Supabase, Render, invite/admin, autosave, teams, storage, Output, or Output token changes.
- No changes to `archive/sports-timer-prototype`.

## 14F-I Follow-Up Note

14F-G stabilized visible Home loading and scoped a runtime clear for generic Home/Gateway to Operator navigation. Hosted smoke still showed deeper flashes, and 14F-H diagnosed the root cause as competing persisted authoring sources. 14F-I addresses that boundary directly by deferring `/api/sessions` remote sync on signed-in persisted authoring routes until an account Project from `/api/projects` has been opened/restored.
