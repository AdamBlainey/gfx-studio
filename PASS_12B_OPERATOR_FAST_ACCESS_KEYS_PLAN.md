# PASS 12B - Operator Fast Access Keys Plan

## Summary

Operator currently supports simple row-index keyboard shortcuts such as 1-9. That is useful for early rehearsal, but it does not scale to real show operation. The long-term direction should be a Deko-style Fast Access Key model where operators assign specific keys or numbers to graphics or Sequence items.

## Current Shortcut Limit

The current 1-9 shortcuts are row-index shortcuts. They depend on visible Sequence order and become fragile when a show has more than nine graphics, filtered lists, collapsed sections, or multiple operator workflows.

## FAK Direction

Fast Access Keys should be explicit assignments, not implicit row positions. A key could be assigned to a saved graphic, a Sequence item, or a future macro. The default behavior should load the assigned target to Preview, not directly Program, preserving Preview/Program discipline.

Potential assignment surfaces:
- Sequence row key badge.
- Saved graphic key badge.
- Operator Add Graphics row key badge.
- Future keyboard assignment dialog or command palette.

## Safety Doctrine

FAK must preserve live-show safety:
- Assigned keys load to Preview by default.
- Direct-to-Program behavior must remain explicitly scoped, if ever added.
- Output changes only when Program changes through Take, Swap, Clear Program, or Clear Both.
- Preview/Program snapshots stay isolated from Designer edits.

## Coexistence With Sequence

FAK should coexist with searchable and scrollable Sequences. It should not replace Sequence order, Next, Load, Take, or row drag reorder. It should give operators faster access to common graphics while keeping the show order visible and reliable.

## Future Tests

- Assigned key badge renders for Sequence rows or saved graphics.
- Pressing assigned key loads the target to Preview.
- Assigned keys continue to work after Sequence reorder.
- Assigned keys scale beyond nine items.
- Duplicate assignments are rejected or clearly resolved.
- Output does not change on FAK Preview load.
- Keyboard shortcuts still work with input/editing suppression.

## Recommendation

Do not replace the current keyboard shortcuts in 11F. Document the limitation, keep current shortcuts stable for rehearsal, and design FAK as a future Operator pass when Sequence and Show management boundaries are clearer.
