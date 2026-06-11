# PASS 12A - Designer Multi-Select Plan

## Summary

Designer should eventually support selecting and editing multiple layers at once, but multi-select is larger than the current rehearsal hardening pass. It touches the selection model, canvas hit testing, toolbar and Inspector state, copy/paste, delete behavior, and future alignment tools.

## Product Fit

Multi-select supports the Designer principle that users should feel creative before they feel technical. Common graphic-editing workflows expect users to move related pieces together, duplicate a set of layers, or clean up several layers without repeated one-at-a-time operations.

## Selection Model

The current Designer selection model is single-layer oriented. Multi-select should introduce an explicit selected layer id list while preserving a clear primary selection for toolbar focus, keyboard commands, and layer row affordances.

Expected selection inputs:
- Shift-click layer rows or canvas layers.
- Future marquee select on the canvas.
- Escape clears the full selection.
- Direct text editing remains single-layer and should suppress multi-select gestures while active.

## Canvas Behavior

Multi-select should render one bounding box around the selected layer group. The first implementation can keep that group bounding box axis-aligned, even when selected layers have rotation or skew. Group move should be the first direct-manipulation behavior; group resize and group rotate can be deferred if they add too much complexity.

## Commands

Initial multi-select commands should include:
- group move
- group delete
- copy/paste multiple layers with offset

Later commands can include:
- alignment
- distribution
- group rotate
- group resize
- grouping/ungrouping
- lock/hide support

## Toolbar And Inspector

The contextual toolbar and Inspector will need mixed-state handling. If selected layers have different fills, strokes, font settings, or opacity values, controls should show an intentional mixed state rather than implying one value. A conservative first implementation may show a compact "Multiple layers selected" toolbar with only safe shared actions.

## Layer Stack

Layer row selection should make selected rows visually clear without breaking drag reorder. Reorder behavior should stay deterministic when multiple selected rows exist; moving a multi-selection in the stack can be deferred until single-row drag remains fully safe.

## Output Safety

Multi-select edits must remain Designer-only until the Operator explicitly loads/takes a saved graphic. Existing Preview/Program snapshot isolation and Program-only Output rules still apply.

## Tests Needed Later

- Shift-click adds/removes layer selection.
- Canvas selection and layer-row selection stay in sync.
- Group bounding box renders.
- Group move updates all selected layers.
- Group delete removes all selected layers safely.
- Multi-layer copy/paste preserves layer properties and offsets duplicates.
- Direct text editing suppresses multi-select gestures.
- Inspector mixed-state behavior is explicit.
- Preview/Program snapshots remain isolated.
- Output remains Program-only.

## Recommendation

Do not build multi-select before the next beta rehearsal unless single-layer editing becomes a severe blocker. Plan it as a dedicated selection-model pass, not a quick toolbar patch.
