# Pass 14F-D Surface Flash Investigation Plan

## Summary

Hosted 14F smoke found two transition flashes after Project persistence became active:

- Designer can briefly show a stale text/edit state from the previous Project while a newly opened or imported Project settles.
- Home can briefly render the local temporary/default card state before the persisted Project list finishes loading.

This pass is investigation-only. The recommended next implementation should fix the underlying stale render and loading sequence rather than covering it with animation.

## Reproduction Steps

Designer stale text/edit flash:

1. Sign in on hosted staging.
2. Open a persisted Show in Designer.
3. Edit or directly text-edit a text layer.
4. Import a `.gfxproject.json` from the Show menu, or go Home and open another saved Show.
5. Watch the canvas during the switch for a brief old text box, text-edit overlay, selection rectangle, or old layer state before the new Project appears.

Home card loading flash:

1. Sign in on hosted staging.
2. Navigate to Home.
3. Watch the first render before `GET /api/projects` resolves.
4. The page can briefly show temporary/local/default Home card copy, then replace it with saved account cards.

Same-name import clarity:

1. Open a persisted Show.
2. Import a `.gfxproject.json` with the same or similar Show name.
3. Confirm the old/new cards are distinguished by `Imported Show`, `Imported`, `Saved to account`, and `Current`, not by name alone.

## Code Findings

Gateway/Home:

- `createGatewayController` starts with `gatewayMode = 'local'`, configures local copy, and calls `initializePersistedGateway()` asynchronously.
- If `projectApi.listProjects` exists, the controller still waits for the async response before switching to `gatewayMode = 'persisted'`.
- The controller currently has no explicit persisted loading view, so a render can use local Gateway state before persisted account rows are available.
- This aligns with the observed half-second Home flash from temporary/local card state into persisted cards.

Project open/create/import/archive paths:

- Home persisted open uses `openPersistedProject`, which waits for `projectApi.openProject`, converts the returned Project into a session seed, then calls `store.replaceSessionSeed`.
- Home persisted create and Home persisted import both eventually call `openPersistedProject`.
- Designer/Operator Show-menu persisted import uses `applyPersistedProjectImportText`, then calls `store.replaceSessionSeed`.
- Archiving the active persisted Project replaces the session with `createGatewayNewShowSeed`.
- Local fallback open/import also uses `store.replaceSessionSeed`, but should keep its current temporary/export-to-keep behavior.

Session replacement:

- `replaceSessionSeed` repairs the new session and clears Preview/Program plus Operator runtime ids.
- It does not know about controller-local UI state such as Designer text editing, selection, drag/resize/rotation, copied layer, or undo snapshot.
- Store replacement notifies subscribers immediately after state changes, so the current route controller can render during the transition.

Designer transient state:

- Designer controller-local state includes `selectedLayerId`, `editingTextLayerId`, `editingTextDraft`, `copiedDesignerLayer`, `lastTextLayerPointerDown`, `dragState`, `resizeState`, `rotationState`, and `designerUndoSnapshot`.
- Designer Show-menu import already clears most of these in `onImported`.
- Generic persisted Project opening from Home does not use that Designer import callback because the route changes after `openPersistedProject` completes.
- Designer render defends against stale selected/editing ids if they no longer exist in the active graphic, but cleanup is reactive and may allow one visible frame before stale DOM/state is gone.
- `endTextEditing` removes orphan `[data-text-edit-layer]` nodes only when text editing ends. There is no named shared cleanup hook for Project switch/destroy that removes direct text edit overlays before a replacement render.

Routing:

- Internal view navigation destroys the current controller and creates the next route controller.
- Project replacement itself is store-driven and can happen before route navigation.
- This means stale state can appear either in the existing surface during replacement or in the next surface if session and UI state are not reset in a consistent order.

## Suspected Root Causes

1. Home persisted mode has no loading state. It begins in local mode while account Projects load, then flips to persisted mode after `GET /api/projects`.
2. Project switching is not centralized. Several paths replace the session without a shared "Project switch starting" cleanup stage.
3. Designer direct text-edit cleanup is mostly local to import/control interactions. It is not exposed as a reusable cleanup for all Project replacement and route-destroy cases.
4. Persisted open/import/create paths do not mark a pending Project switch, so stale active card/canvas content can remain visible during network and session replacement timing.
5. Same-name imports make stale/new content visually ambiguous, even though 14F-C now improves card badges.

## Recommended Narrow Fixes

### A. Persisted Home loading state

Recommended for the Home card flash.

When an authenticated `projectApi.listProjects` function exists, render a persisted loading state immediately instead of local fallback cards. Suggested copy: `Loading saved Shows...`. Only render local fallback if list returns a persistence-disabled/unconfigured/fallback result.

Expected effect:

- Home no longer flashes a temporary card before saved account cards.
- Local fallback remains unchanged when no Project API exists or persistence is disabled.

### B. Central Project switch cleanup

Recommended for stale surface state.

Add a small shared Project-switch path that runs before every persisted session replacement and before active Project archive replacement. It should notify the current surface to clear transient UI state before `replaceSessionSeed` or before rendering the pending state.

Initial scope:

- Designer clears selected layer, text edit id/draft, copied layer, text pointer state, drag/resize/rotation state, undo snapshot, and any `[data-text-edit-layer]` overlays.
- Operator clears selected Operator graphic and any transient panel/selection state that should not cross Projects.
- Gateway clears stale active Project display only by entering a pending/loading state, not by destroying saved Project rows.

### C. Designer text edit cleanup on destroy/switch

Recommended as part of B, not as a standalone broad refactor.

Add a named `clearDesignerTransientState` helper inside the Designer controller and call it from:

- Show-menu import success.
- Controller `destroy`.
- Any Project-switch callback added by B.

It should remove direct text-edit overlay DOM nodes and drag/resize/rotation body/root classes in addition to clearing local variables.

### D. Open Project pending state

Recommended after A and B if stale canvas/card flash remains.

During `openPersistedProject`, set a pending status before awaiting `projectApi.openProject` and `replaceSessionSeed`. The pending state should avoid presenting the old Project as current while the new one is loading.

### E. Same-name import clarity

Do not auto-rename duplicate imports in this pass. 14F-C badges make same-name imported cards distinguishable by source and current state. Auto suffixing imported duplicate names may be useful later, but it changes naming semantics and should be handled separately if smoke still finds ambiguity.

## Risks

- A loading state must not hide legitimate local fallback mode when persistence is disabled or unavailable.
- A central cleanup hook must not discard unsaved text edits. If a Project switch is user-initiated, either commit the active text draft before replacement or intentionally discard only after the new Project has been accepted.
- Clearing Designer undo state on Project switch is correct, but clearing it on ordinary rerenders would regress one-step undo.
- Pending Project state must not affect Output. Output should remain Program-only and chrome-free.
- Avoid coupling persistence loading to auth gate or invite logic.

## Tests To Add

- Persisted Gateway with `projectApi.listProjects` initially renders a loading state instead of local fallback.
- Persisted list load renders saved cards without showing `Temporary` or `Export to keep`.
- Persistence-disabled or unconfigured mode still renders local fallback after the API returns a safe fallback response.
- Opening a different persisted Project clears Designer transient state: selected layer, editing text id/draft, copied layer, drag/resize/rotation state, and undo snapshot.
- Importing while direct text editing creates a new persisted Project context and clears the old text draft and overlay.
- Same-name imported Project remains distinct by id/source badge.
- Local fallback import/open behavior remains unchanged.

## Manual Smoke Plan

- Sign in on hosted staging and navigate Home. Confirm the first Home render says `Loading saved Shows...` or equivalent until account cards appear.
- Confirm no temporary/local card flashes before persisted cards when Project API succeeds.
- Disable or simulate unavailable persistence locally and confirm local fallback still shows `Temporary` and `Export to keep`.
- In Designer, begin direct text editing, import a persisted Project from the Show menu, and confirm no stale text box or text-edit overlay flashes.
- From Home, open Project A in Designer, edit/select a text layer, return Home, open Project B, and confirm no Project A selection/editing state flashes.
- Archive the active persisted Project and confirm Home does not briefly show it as current.
- Confirm Output remains Program-only and unchanged.

## Explicit Non-Goals

- No persistence model changes.
- No import/export behavior changes.
- No auth, Supabase, Render config, invite, or admin changes.
- No autosave, teams, storage, or Output token work.
- No animation-only masking of stale state.
- No changes to `archive/sports-timer-prototype`.

## Recommended Next Pass

Implement A plus B/C together:

1. Add a persisted Gateway loading view while account Projects are being fetched.
2. Add a narrow Project-switch cleanup callback that surfaces can implement.
3. Implement Designer cleanup with explicit overlay removal and transient variable reset.
4. Route persisted open/create/import/archive-active through the cleanup path before session replacement or pending navigation.

Keep D as a follow-up only if smoke still shows stale canvas or stale active-card state after A and B/C.

## 14F-E Implementation Note

14F-E implements the recommended narrow cleanup:

- Home uses a persisted loading state while account Projects load.
- Persisted Project switch paths enter a pending state and suppress false current-card display while replacement is in flight.
- Designer and Operator have named transient cleanup helpers for Project switch/import/destroy.
- Persisted open continues to replace the sanitized session before navigating to Designer or Operator.

See `PASS_14F_E_PERSISTED_SURFACE_LOADING_AND_SWITCH_CLEANUP.md` for smoke details.
