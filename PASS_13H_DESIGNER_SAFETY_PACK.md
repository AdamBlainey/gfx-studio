# Pass 13H - Designer Safety Pack

## Issues Fixed

- Added Designer-only safe margin guides to the interactive canvas. The guides show action safe at 90% and title safe at 80%, scale with the stage, and use `pointer-events: none` so layer selection, canvas deselect, drag, resize, and rotation remain usable.
- Kept safe margins out of non-interactive rendering. Operator Preview, Operator Program, and clean Output continue to render only the graphic content.
- Added conservative one-step Designer undo with Cmd/Ctrl+Z. Undo restores the active saved Designer graphic from the previous layer-edit snapshot and keeps the text/layer selection visible when possible.
- Scoped undo to Designer layer edits: add, delete, drag/move, resize, rotate, style/property changes, direct text edit commits, typography fallback edits, layer reorder, and paste/duplicate.
- Preserved Designer-to-Operator snapshot isolation. Undo restores the saved Designer graphic only and does not mutate existing Operator Preview, Program, or Output snapshots.

## Intentional Limits

- Undo is one step only. There is no redo stack or full history browser in this pass.
- Undo is suppressed in normal inputs, selects, textareas, and contenteditable fields. During direct canvas text editing, Cmd/Ctrl+Z intentionally commits/exits the active edit first, then restores the pre-edit Designer graphic snapshot.
- Image upload undo removes the added image layer from the Designer graphic, while the uploaded asset can remain available in the Image Bin for reuse.
- Safe margin visibility is default-on for this pass; no UI toggle was added.

## Not Changed

- No Supabase Project persistence was added.
- Auth gate, Request Access, beta invite logic, Supabase config, Resend, admin endpoints, and `/api/projects` behavior were not changed.
- OBS-safe Output bypass and Program-only Output behavior were not changed.
- Operator behavior was not changed.
- `archive/sports-timer-prototype/` was not touched.

## Smoke Steps

- Open Designer and confirm action-safe and title-safe guides are visible on the canvas by default.
- Drag, resize, rotate, select, deselect, and direct-edit layers with the guides visible. Confirm the guides never block interaction and are not selectable layers.
- Open Operator and Output. Confirm safe margin guides do not appear in Preview, Program, or clean Output.
- Make one Designer layer edit, then press Cmd/Ctrl+Z. Confirm the previous active graphic state returns and the selected layer remains obvious when possible.
- Repeat undo smoke for add, delete, move, resize, rotate, style/property, text edit commit, typography fallback after direct text editing, and paste/duplicate.
- Confirm Designer undo does not change Operator Preview, Program, or Output snapshots that existed before the undo.
