# Pass 9A - Designer Transform Handles Plan

## 1. Summary

Designer already supports the core board interactions for placing graphics: users can create layers, select them, drag them, resize them, edit text directly on the canvas, reorder layers, and delete layers.

The next transform step should be rotation, followed later by skew/tilt. This plan defines the intended handle model and implementation direction before any behavior changes are made.

## 2. Product thesis

Canva for editing. Deko for operating.

Designer should keep moving toward a familiar creative editor, while Operator remains the fast, deliberate live-control surface. Transform handles belong to Designer because they help users visually compose saved graphics before those graphics are loaded or taken by Operator.

## 3. Designer principle

Designer should make users feel creative before it makes them feel technical.

Rotation and skew should feel like natural canvas gestures, not like hidden metadata fields. The handle model should be discoverable, compact, and familiar.

## 4. Current canvas transform behavior

Current behavior:

- Users can drag selected layers on the canvas.
- Users can resize selected layers with corner handles.
- Users can directly edit text by double-clicking a text layer.
- Users can delete selected layers.
- Users can reorder layers through the Layer stack.
- Rotation does not exist yet.
- Skew/tilt does not exist yet.

The current transform model is intentionally simple: position and size are the only visible canvas transforms.

## 5. Target transform behavior

Target behavior:

- Corner handles remain resize handles.
- A separate rotation handle is added for selected text, image, and shape layers.
- Rotation should be easy to discover and should not conflict with resize.
- Skew/tilt should come later and should not be overloaded onto the rotation handle.
- Existing drag, resize, direct text editing, delete, and layer reorder behavior must remain intact.

The first implementation should make rotation feel stable and predictable before adding skew.

## 6. Rotation handle direction

Recommended handle model:

- Corner handles: resize.
- Top-center circular handle: rotate.
- Future side/center diamond handle: skew/tilt.

The rotation handle should appear only for the selected layer. It should sit just above the selected layer bounds, visually connected to the selection outline but not close enough to be mistaken for a resize handle.

Rotation should work for:

- text
- image
- rectangle
- strip
- pill
- badge
- future star shape

Rotation should preserve current layer semantics. A rotated layer is still the same layer type and should remain editable, draggable, resizable, reorderable, and deletable.

## 7. Skew / tilt handle direction

Skew/tilt should be deferred until rotation is stable.

Likely future model fields:

- `skewX`
- `skewY`

Skew is useful for turning rectangles into parallelograms, angled slashes, sports-style lower-third accents, and other broadcast design motifs. It also creates harder hit testing and rendering questions than rotation, so it should not be implemented in the same pass as rotation.

Do not overload the rotation handle with skew behavior. If skew is added, it should use a separate handle or explicit tool/control.

## 8. Resize handle preservation

Corner handles must remain resize handles.

Resize behavior should remain familiar:

- dragging a corner changes width and height
- selected layer stays selected
- direct canvas rendering updates immediately
- layer object data remains intact
- Operator Preview/Program snapshots remain isolated

Rotation should not degrade resize. If rotated resize becomes complex, the first rotation pass can preserve the existing axis-aligned resize behavior and document any visual limitations before implementing rotated-bound resize math.

## 9. Direct text editing interaction

Direct text editing must remain intact.

Rules:

- Double-clicking a text layer enters text editing mode.
- Typing updates the text layer.
- Text editing mode should suppress transform dragging, resize, and rotation gestures.
- Rotation handles should either disappear or become inactive while actively editing text.
- Delete/Backspace should continue to edit text while the text editor has focus, not delete the layer.

This protects the most important creative text workflow from accidental transform interactions.

## 10. Keyboard and focus implications

Delete/Backspace behavior must remain safe.

No new keyboard shortcuts are required for the first rotation implementation. Later passes can consider:

- arrow-key nudging for rotation
- Shift modifiers for constrained rotation increments
- Escape to cancel an active transform gesture
- numeric toolbar entry for exact rotation

Keyboard focus rules should continue to distinguish canvas/layer focus from active text editing focus.

## 11. Model/data implications

Rotation should be added later as an optional layer property.

Suggested field:

- `rotation`

Alternative:

- `rotationDeg`

The field should use degrees, with a default of `0`.

Legacy session repair will need to add safe defaults for existing layers. Existing text, image, rectangle, strip, pill, and badge layers should repair to rotation `0`.

Designer rotation edits must not mutate existing Operator Preview or Program snapshots. Snapshot isolation remains part of the core safety contract.

## 12. Renderer implications

CSS transforms may be sufficient for the first rotation pass.

Renderer questions:

- Should rotation be applied to the layer wrapper or inner content?
- What transform origin should be used?
- How should selection outlines and handles align with rotated content?
- Should the stage renderer use `transform: rotate(...)` with existing positioning?
- Does Output render the same rotated layer after Operator explicitly loads/takes the saved graphic?

The likely first implementation should use center-origin rotation and render the same rotation in Designer, Operator Preview, Program, and Output.

## 13. Hit testing and pointer behavior

Hit testing should remain deterministic.

Considerations:

- Rotation handle should have its own pointer target.
- Rotation dragging should not trigger layer drag.
- Resize handles should keep their current pointer behavior.
- Canvas deselect should still work when clicking empty canvas.
- Direct text editing overlay should suppress transform gestures while active.
- Rotated layers should remain selectable, even if the first implementation uses the existing axis-aligned layer bounds for selection.

If exact rotated hit testing is risky, preserve current axis-aligned selection behavior for the first pass and document the limitation.

## 14. Toolbar/Inspector implications

The contextual toolbar should remain the primary quick-edit surface.

Potential toolbar additions after rotation exists:

- compact numeric rotation control
- reset rotation button
- optional constrained-step controls later

Inspector implications:

- Inspector may show rotation as an advanced numeric detail if needed.
- Position and Size controls should remain.
- Do not move major styling controls back into Inspector.

The first rotation implementation can start with canvas handle interaction plus a compact numeric fallback if tests and layout allow it.

## 15. Tests needed later

Future rotation tests should cover:

- rotation property defaults and repair
- rotation updates the selected text layer
- rotation updates the selected image layer
- rotation updates selected rectangle/strip/pill/badge layers
- rotated text renders with expected transform styling
- rotated shape and image render with expected transform styling
- rotated layer can still be selected
- drag still works after rotation
- resize still works after rotation
- direct canvas text editing still works
- Delete/Backspace remains safe in text editing mode
- Designer rotation edits do not mutate existing Operator Preview snapshots
- Designer rotation edits do not mutate existing Program snapshots
- Output remains Program-only
- skew remains deferred and unimplemented

Future skew tests should be planned only after rotation behavior is stable.

## 16. Implementation sequence

Recommended sequence:

1. Add rotation model defaults and legacy repair.
2. Add renderer support for rotation in the shared graphic renderer.
3. Add selected-layer rotation handle markup.
4. Add pointer gesture handling for rotation.
5. Add compact numeric toolbar or Inspector fallback if needed.
6. Verify text/image/shape rotation in Designer.
7. Verify Operator Preview/Program and Output render rotated layers only after explicit load/take.
8. Preserve drag, resize, direct text editing, delete, and layer reorder behavior.
9. Defer skew until rotation has passed manual smoke.

## 17. Risks and open questions

Risks:

- Rotated resize can become mathematically complex.
- Selection outlines may look slightly approximate if using axis-aligned bounds.
- Rotation handles could interfere with direct text editing if not suppressed correctly.
- Pointer gesture state could conflict with existing drag/resize behavior.
- Applying CSS transforms at the wrong DOM level could shift text layout or image fit unexpectedly.

Open questions:

- Should rotation values be normalized to `0` through `359`, or can they be any degree value?
- Should Shift constrain rotation to fixed increments in the first implementation or later?
- Should toolbar numeric rotation ship with the handle, or wait until the handle is stable?
- Should rotated layers use exact rotated hit testing or preserve current rectangular hit areas first?

## 18. What not to build yet

Do not build in this pass:

- rotation behavior
- skew/tilt behavior
- star shape
- icon-only Design tools
- copy/paste layers
- rendered thumbnails
- persistence
- project management
- Operator Sequence drag reorder changes
- new Operator behavior
- Output behavior changes

## 19. Relationship to Operator/Output safety

Designer transforms should follow the existing saved/live boundary:

- Designer edits saved graphics.
- Operator loads saved graphics into Preview snapshots.
- Take copies Preview to Program.
- Output renders Program only.

Rotation and future skew should behave like other layer properties. Editing rotation in Designer must not mutate already loaded Preview or Program snapshots. Operator and Output should show rotation only after Operator explicitly loads or takes a graphic containing that transform.

## 20. Final recommendation

Implement rotation before skew.

Use corner handles for resize, a top-center circular handle for rotation, and reserve a separate future handle/control for skew. Keep the first rotation implementation conservative: model default, renderer support, selected-layer handle, safe pointer behavior, and tests proving direct text editing plus Preview/Program isolation still hold.

Skew should follow only after rotation is stable in manual browser smoke.
