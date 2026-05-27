# Pass 9I.3 - Drag Reorder Consistency Plan

## 1. Summary

Designer Layer rows and Operator Sequence rows both support row-based drag reorder. Operator currently has the clearer interaction feel, especially its between-row insertion indicator. Designer reorder works, but its insertion marker is not visually aligned with Operator.

This plan documents how to align the two surfaces without repeating the previous regression where a Designer indicator change broke layer drag/drop. The recommendation is conservative: preserve working reorder behavior first, standardize the shared 4-dot handle visual language now, and treat exact insertion-indicator parity as optional unless it can be proven in browser smoke.

## 2. Product thesis

Canva for editing. Deko for operating.

Designer should feel creative and approachable. Operator should feel fast, safe, and consistent under live-show pressure. Shared row affordances should help users build muscle memory across both surfaces without collapsing Designer and Operator into one UI.

## 3. Current drag reorder behavior

Current row reorder behavior exists in two places:

- Designer Layer stack rows reorder canvas layer order.
- Operator Sequence rows reorder the show-order list used by Next, Load, and live operation.

Both are important, but they have different stakes. Designer reorder affects creative layer stacking inside the active graphic. Operator reorder affects live show sequence order and must remain especially clear under pressure.

## 4. Designer drag reorder behavior

Designer layer drag reorder currently works.

Supported behavior:

- Drag a layer upward.
- Drag a layer downward.
- Drag to the top.
- Drag to the bottom.
- Preserve sensible selected-layer state.
- Update canvas/render order.
- Keep row click selection working.
- Keep row trash working.

Current limitation: the blue drop indicator does not perfectly match Operator. It can appear more like an inside-row state than a clean insertion bar between rows.

## 5. Operator drag reorder behavior

Operator Sequence drag reorder currently feels better.

Supported behavior:

- Drag a Sequence row upward or downward.
- Drag to top or bottom.
- Show a clear blue insertion bar between rows.
- Preserve sensible selected Sequence state.
- Keep Next following the reordered Sequence.
- Avoid mutating Preview, Program, Output, or saved Designer graphics.

The Operator insertion indicator is the visual benchmark for future consistency work.

## 6. Known inconsistency

The main inconsistency is not the data model. It is interaction presentation:

- Designer and Operator both reorder rows.
- Both now use the 4-dot drag handle visual paradigm.
- Operator shows the insertion target clearly between rows.
- Designer's insertion marker is less clear and does not feel as polished.

This creates a small but noticeable UI mismatch between two surfaces that should share the same basic drag affordance.

## 7. Failed previous attempt and lesson learned

A previous pass attempted to move Designer's blue insertion indicator outside the row to match Operator. Manual smoke failed because Designer layer drag/drop reorder stopped working.

Lesson learned:

- Functionality is more important than visual parity.
- Designer row hit-testing is sensitive to markup, overflow, pseudo-elements, and pointer-event changes.
- A visual-only CSS change can still break browser drag/drop interaction.
- Any future change must prove reorder works in the real browser, not only in unit-style tests.

If exact parity risks breaking Designer reorder again, defer exact parity.

## 8. Shared drag handle direction

Use the same 4-dot drag handle visual language across Designer and Operator.

Recommended direction:

- Keep Designer Layer rows on the 4-dot handle.
- Keep Operator Sequence rows on the 4-dot handle.
- Use shared or matching CSS classes where safe.
- Keep handles compact, accessible, and visually distinct from row actions.
- Keep accessible `title` / `aria-label` text for drag handles.

The handle is safe to standardize because it is mostly affordance-level UI and already passed manual smoke.

## 9. Shared insertion indicator direction

Operator's between-row insertion bar is the preferred visual pattern.

Recommended direction:

- Treat Operator insertion styling as the target.
- Do not force Designer to match if it breaks hit-testing.
- If revisiting Designer indicator parity, use a minimal change that does not alter row drop targets.
- Any pseudo-element marker must use `pointer-events: none`.
- Avoid changing row overflow, z-index, or hit areas unless browser smoke proves safety.

Exact Designer insertion-bar parity is desirable, but not required for MVP if Designer reorder remains functional and understandable.

## 10. Designer-specific risks

Designer drag reorder has extra risks:

- Layer rows also select layers on click.
- Rows include per-row trash controls.
- Layer stack order must map correctly to canvas render order.
- Direct canvas text editing, transform handles, copy/paste, and layer selection must remain stable.
- A broken reorder interaction affects a core editing workflow.

The previous failed attempt suggests Designer should not receive broad drag/drop rewrites before persistence planning unless the change is very small and heavily smoked.

## 11. Operator-specific risks

Operator drag reorder has live-show risks:

- Reorder changes the order used by Next.
- Operators need a clear drop target under pressure.
- Row Load, delete, selection, and keyboard shortcuts must not regress.
- Preview, Program, Output, and saved graphics must remain isolated.

Because Operator reorder currently feels good, the safest path is to preserve it and avoid shared abstractions that might disturb the working interaction.

## 12. Recommended implementation strategy

Do not rewrite both drag/drop systems now.

Recommended sequence:

1. Keep the shared 4-dot drag handle visual language.
2. Preserve Operator's current pointer-based reorder behavior.
3. Preserve Designer's current working reorder behavior.
4. Add or keep tests that protect reorder top, bottom, upward, and downward movement.
5. Only revisit Designer insertion indicator parity with a narrow browser-tested patch.
6. Consider a shared UI helper later if both surfaces converge naturally.

Model/actions should remain separate unless a shared UI helper is clearly safe.

## 13. What to standardize now

Standardize now:

- 4-dot drag handle visual style.
- Drag handle accessibility labels/titles.
- Basic cursor and active/dragging affordance.
- Test language for top, bottom, upward, and downward reorder.
- Manual smoke checklist for row click, row action buttons, and reorder behavior.

These are low-risk consistency wins.

## 14. What to defer

Defer:

- A shared drag/drop component.
- A shared reorder state machine.
- Exact Designer between-row insertion indicator parity if it affects hit-testing.
- New top/bottom drop-zone markup in Designer.
- Any persistence-aware drag/drop model changes.

The current MVP bar should prefer reliable reorder over perfect visual matching.

## 15. Tests needed later

Future implementation tests should cover:

- Designer Layer rows render the shared 4-dot drag affordance.
- Operator Sequence rows render the shared 4-dot drag affordance.
- Drag handles have accessible labels/titles.
- Designer reorder supports bottom-to-top.
- Designer reorder supports top-to-bottom.
- Designer reorder supports middle up/down movement.
- Designer reorder updates canvas/render order.
- Designer selected layer remains sensible.
- Designer row click still selects.
- Designer row trash still deletes.
- Operator Sequence reorder still supports top, bottom, upward, and downward movement.
- Operator Next follows reordered Sequence order.
- Reorder does not mutate Preview.
- Reorder does not mutate Program.
- Reorder does not change Output.
- Reorder does not mutate saved Designer graphics.

If insertion indicator parity is attempted again, tests should also assert that any visual marker does not block pointer events.

## 16. Manual smoke test checklist

Before accepting any future drag/drop change, run this browser checklist:

- Designer: drag bottom layer to top.
- Designer: drag top layer to bottom.
- Designer: drag middle layer upward.
- Designer: drag middle layer downward.
- Designer: confirm canvas/render order changes.
- Designer: click a row to select it.
- Designer: delete a row with trash.
- Designer: confirm direct canvas text editing still works.
- Operator: drag bottom Sequence row to top.
- Operator: drag top Sequence row to bottom.
- Operator: drag middle Sequence row upward/downward.
- Operator: confirm Next follows the new order.
- Operator: confirm Row Load still loads Preview only.
- Operator: confirm Take, Swap, and Clear Both still work.
- Output: confirm Program-only behavior remains clean.

This checklist should be run in a real browser or headless browser with pointer actions, not only model tests.

## 17. Relationship to MVP readiness

For MVP, both reorder interactions must be reliable. Exact visual parity is secondary.

MVP-ready drag reorder means:

- Users can reliably reorder rows.
- Top and bottom drops work.
- Row actions still work.
- The current selected item remains understandable.
- Operator Next follows Sequence order.
- Designer canvas order reflects Layer stack order.

If Designer's insertion marker remains slightly less polished but reorder is stable, that is acceptable for MVP. A broken drag/drop system is not acceptable.

## 18. Final recommendation

Keep the shared 4-dot drag handle language. Preserve Operator's current good insertion behavior. Preserve Designer's currently working reorder behavior.

Do not attempt another Designer insertion-indicator parity patch until there is a narrow implementation plan and browser smoke proves that row hit-testing, row actions, top/bottom drops, and canvas order all remain intact. If that proof is not available, defer exact indicator parity until after MVP or after project management planning.
