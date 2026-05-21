# Pass 6Q - Direct Canvas Text Editing Plan

## 1. Summary

Pass 6Q is a planning-only pass for direct text editing on the Designer canvas.

The goal is to define a safe implementation path before adding `contenteditable`, overlay inputs, or new text-editing state. Direct canvas editing should make Designer feel more creative and immediate, while preserving the current separation between Designer, Operator, Preview, Program, and Output.

No behavior changes in this pass.

## 2. Product principle

Designer should make users feel creative before it makes them feel technical.

Editing text directly on the canvas supports that principle. Users expect to click visible text and change it in place, not always hunt for an inspector field. The implementation still needs to respect the broadcast workflow: Designer edits saved graphics; Operator explicitly loads Preview; Take changes Program; Output renders Program only.

## 3. Why direct canvas text editing matters

Text is one of the most common broadcast graphics edits.

For lower thirds, title cards, sponsor bugs, score labels, and segment slates, users often need to adjust copy quickly while seeing the exact visual context. Inspector editing works, but it feels indirect. Direct canvas editing would make text feel like an object on the design surface rather than a property hidden in a form.

Direct editing should improve:

- Creative confidence.
- Speed for copy changes.
- Alignment between visual result and editing action.
- Perceived polish of the Designer surface.

## 4. Current text editing behavior

Current behavior:

- Single click selects a layer on the canvas.
- Drag moves selected layers.
- Resize handles adjust bounds.
- Text content is edited in the Inspector text field.
- Text wraps and clips inside its bounding box.
- Delete/Backspace deletes the selected layer only when focus is not in an editable field.
- Delete/Backspace is suppressed while typing in input, textarea, select, or contenteditable targets.

This is safe and test-covered, but it is still more technical than a creative text tool should feel.

## 5. Target user experience

Recommended target UX:

- Single click selects a text layer.
- Double-click enters text editing mode.
- An explicit Edit Text affordance may also enter editing mode.
- While editing, a caret appears in the text layer area.
- Typed characters update the selected text layer safely.
- Backspace/Delete edit text while text editing mode is active.
- Backspace/Delete delete the selected layer only when text editing mode is inactive.
- Escape exits text editing.
- Blur exits text editing.
- Inspector text editing remains available and synchronized.
- Text continues to wrap and clip inside the existing layer bounds.

This keeps selection, movement, and editing distinct enough to avoid accidental destructive actions.

## 6. Editing gesture options

Candidate gestures:

- Single click: select only.
- Double-click: enter text editing mode.
- Enter key: possible future edit shortcut, but risky because Enter already has Operator meaning and may eventually mean commit or line break in Designer.
- Edit Text button: explicit and accessible, but less fluid than double-click.

Recommended first implementation:

- Use single click for selection.
- Use double-click on a selected or unselected text layer to enter editing mode.
- Add an Inspector or layer-context Edit Text button only if it is simple and helps discoverability.

Do not make single click edit text. It would conflict with selection, drag, and resize.

## 7. Focus and keyboard suppression

Direct editing must integrate with keyboard suppression.

While editing text:

- Designer Delete/Backspace layer deletion must be suppressed.
- Operator shortcuts must not fire.
- Browser focus should be inside the text-editing target or an explicit editing overlay.
- Escape should exit text editing.
- Blur should exit text editing.

The existing `isKeyboardShortcutSuppressed(event)` rule already recognizes input, textarea, select, and contenteditable targets. Direct editing should use that suppression path instead of creating a parallel exception list.

Tests should verify that typing, Backspace, Delete, Escape, and blur behave correctly during editing.

## 8. Interaction with drag/resize handles

Direct editing must not break canvas manipulation.

Rules:

- Single click selects the layer.
- Dragging a layer should move it only when not in text editing mode.
- Resize handles should remain available outside text editing mode.
- While text editing mode is active, pointer events should favor text caret/selection behavior over layer dragging.
- Exiting text editing should restore normal drag and resize behavior.

Implementation should avoid starting a drag from inside the editable text target.

## 9. Interaction with Delete Layer and keyboard Delete

Current Delete Layer behavior should remain:

- Delete Layer button removes the selected layer.
- Delete/Backspace removes the selected layer only when focus is safe and not editing text.
- Delete/Backspace no-ops safely when no layer is selected.

Direct text editing should add:

- Backspace/Delete edit text while in text editing mode.
- Backspace/Delete do not delete the layer while editing text.
- Escape exits text editing rather than deleting the layer.

This is the highest-risk area because text editing and layer deletion share keys.

## 10. Interaction with Inspector

Inspector editing should remain supported.

Recommended behavior:

- Inspector text field and canvas text editing both update the same saved text layer.
- If the user edits in the Inspector while canvas editing is inactive, canvas updates normally.
- If the user is actively editing on canvas, Inspector can either remain unchanged until commit or update after each input event.
- The selected layer remains selected when text editing begins or ends.

Avoid two competing focused inputs for the same text at the same time.

## 11. Text wrapping/clipping behavior

Direct canvas editing should preserve the existing text layout contract:

- Text wraps inside the layer width.
- Text clips inside the layer height.
- Editing text should not resize the bounding box automatically in the first pass.
- Users can still resize the text layer bounds with handles.
- Overflow behavior should match Program/Output rendering.

This avoids a mismatch where text looks editable in Designer but renders differently after loading to Preview or taking to Program.

## 12. Save/update timing

Candidate update timing:

- Live update on each input event.
- Commit on blur.
- Commit on Enter.
- Commit on explicit done action.

Recommended first implementation:

- Update the saved graphic on input or debounced input using the existing `updateLayerProperties` action.
- Blur exits editing.
- Escape exits editing and keeps the latest committed text.
- Enter should initially insert a line break only if multiline text is supported deliberately; otherwise it should exit editing or be ignored based on implementation choice.

Avoid complex undo/cancel semantics until the editing model is more mature.

## 13. Safety rules

Direct canvas text editing must:

- Affect only the active Designer saved graphic.
- Use existing saved layer update actions.
- Not mutate Operator rundown selection.
- Not load Preview.
- Not mutate existing Operator Preview snapshots.
- Not mutate Program snapshots.
- Not change Output.
- Not trigger Operator keyboard shortcuts.
- Not break drag, resize, layer ordering, or Delete Layer.
- Not create a special live text object.

Any text edited directly on canvas must remain a normal editable text layer.

## 14. Tests needed for implementation

Implementation should add tests for:

- Single click selects a text layer.
- Double-click enters text editing mode.
- Text editing mode renders the expected editable target or overlay.
- Typing updates the text layer.
- Backspace/Delete edit text while editing.
- Backspace/Delete delete the selected layer only outside text editing.
- Escape exits text editing.
- Blur exits text editing.
- Inspector text editing still works.
- Drag does not start while editing text.
- Resize still works after exiting text editing.
- Text wrapping/clipping markup remains consistent.
- Direct canvas edits do not mutate Operator Preview.
- Direct canvas edits do not mutate Program.
- Direct canvas edits do not change Output.
- Operator shortcuts remain unaffected.

Browser-level smoke tests should cover at least one real text edit interaction, because contenteditable and focus behavior can pass helper tests but fail in the browser.

## 15. Risks and open questions

Risks:

- `contenteditable` can introduce browser-specific selection, paste, and formatting behavior.
- Overlay inputs can drift from the rendered text if font, wrapping, or scaling differs.
- Delete/Backspace could accidentally delete layers while users intend to edit text.
- Double-click could conflict with drag selection or layer movement.
- Enter behavior may be ambiguous between line break and commit.
- Live updates could produce too many session writes if not handled carefully.

Open questions:

- Should editing use `contenteditable` directly on the text element or a positioned textarea overlay?
- Should Escape cancel changes or keep the latest edit?
- Should Enter insert a line break, commit, or do nothing?
- Should multiline text be formally supported now or later?
- What happens when the user clicks another layer while editing?
- Should an Edit Text button ship with double-click for discoverability?
- How much browser automation should be added to avoid brittle focus bugs?

## 16. Recommended implementation pass

Recommended Pass 6R: Direct Canvas Text Editing Foundation.

Scope:

- Add explicit text editing mode state in the Designer controller.
- Enter editing on text-layer double-click.
- Use a focused editable target or overlay that preserves current text bounds.
- Update the text layer through `updateLayerProperties`.
- Suppress Delete/Backspace layer deletion and Operator shortcuts while editing.
- Exit editing on Escape and blur.
- Keep Inspector editing intact.
- Do not implement rich text, multiline complexity, top toolbar, thumbnails, or persistence.

This should be implemented with both unit tests and a headless browser smoke test because focus and editable text behavior are inherently browser-sensitive.
