# Pass 6U - Designer Contextual Top Toolbar Plan

## 1. Summary

Pass 6U is a planning-only pass for moving Designer layer editing toward a contextual top toolbar.

The current Designer is more usable than earlier passes: it has a card browser, starter presets, direct canvas text editing, layer creation, drag, resize, inspector editing, layer ordering, and safe deletion. The remaining issue is not the model. It is the interaction shape. Designer still asks users to edit creative objects through a technical left-side form stack.

The next Designer direction should follow a Canva-inspired pattern:

- Left rail: find, add, and manage things.
- Canvas: select and directly manipulate objects.
- Contextual top toolbar: edit the selected object.

This pass does not implement the toolbar, move controls, change model behavior, change Operator, or change Output.

## 2. Product thesis

Canva for editing. Deko for operating.

Designer should become a creative workspace first. Operator should remain a live show-control workspace. Output should remain a clean Program renderer.

The contextual toolbar belongs to the Designer side of the thesis. It should make editing feel immediate, visual, and friendly without weakening the broadcast surface separation already established.

## 3. Canva-inspired interaction model

The target interaction model is:

- Choose or create a graphic from the left rail.
- Select an object on the canvas.
- Edit common object properties in a contextual toolbar above or near the canvas.
- Use direct canvas manipulation for movement, resize, and text editing.
- Keep advanced or less common controls available, but visually secondary.

This pattern reduces the feeling that every edit is a form-filling task. The user should feel like they are manipulating a broadcast graphic, not configuring a data object.

## 4. Current Designer layout

Current Designer responsibilities are spread across:

- Saved graphic cards.
- Starter preset controls.
- Add Text, Add Rectangle, and Upload Image controls.
- Layer stack.
- Delete Layer control in the layer palette.
- Left-side Inspector for selected layer content, style, bounds, order, and deletion.
- Collapsed Details fallback controls.
- Collapsed diagnostics/debug controls.
- Central canvas with drag, resize, selection, and direct text editing.

This is functionally strong, but the left rail is doing too much. It acts as file browser, creation palette, layer list, inspector, fallback controls, and debug location. That makes it feel technical and crowded.

## 5. Target Designer layout

Target direction:

- Left rail becomes a creative navigation and creation rail.
- Canvas remains central and large.
- Contextual top toolbar appears when a layer is selected.
- Toolbar shows the most common controls for that selected layer type.
- Advanced details remain available but demoted.
- Direct canvas text editing remains the preferred way to edit text content.

The top toolbar should not become a dumping ground. It should contain the quick decisions a creative user expects to make while looking at the canvas.

## 6. What belongs in the left rail

The left rail should focus on finding, adding, and managing creative material.

Good left rail responsibilities:

- Saved graphic card browser.
- New graphic.
- Starter presets.
- Add Text.
- Add Shape or Add Rectangle.
- Upload Image.
- Future image/asset browser.
- Layer stack.
- Layer selection.
- Possibly Delete Layer if it remains tied to layer management.
- Collapsed Details fallback for older saved graphic controls.
- Collapsed debug/development section.

The left rail should not carry the main selected-object editing burden forever.

## 7. What belongs in the top toolbar

The top toolbar should focus on selected-layer editing.

Candidate toolbar responsibilities:

- Selected layer type/name indicator.
- Text edit affordance or editing-state indicator.
- Font family.
- Font size.
- Font weight/style.
- Text color.
- Shape fill color.
- Opacity.
- Image fit.
- Compact layer order controls.
- Delete Layer as a guarded action.
- Simplified position/size controls if space allows.

The toolbar should answer: "What can I quickly change about the object I have selected?"

## 8. What remains in a side Inspector, if anything

A side Inspector may still be useful, but it should become secondary.

Good side Inspector responsibilities:

- Advanced numeric position and size.
- Exact opacity values.
- Detailed source image metadata.
- Full layer order controls if toolbar controls are compact.
- Debug-oriented layer details if needed.
- Rare or future object-specific properties.

The Inspector should stop being the primary path for every common edit.

## 9. Text layer toolbar controls

Text layer toolbar should prioritize creative text decisions.

Recommended first toolbar controls:

- Text layer label or "Text" chip.
- Edit Text state/action, while keeping double-click direct editing.
- Font family.
- Font size.
- Bold.
- Italic.
- Alignment.
- Text color.
- Opacity if supported.
- Compact order controls.
- Delete Layer.

Text content itself should remain editable directly on the canvas. A toolbar text input is less important than a clear edit mode indicator and discoverable double-click behavior.

## 10. Rectangle/shape toolbar controls

Rectangle toolbar should treat rectangles as shapes, not just raw layer data.

Recommended first toolbar controls:

- Shape/Rectangle label.
- Fill color.
- Opacity.
- Corner radius if space allows.
- Compact order controls.
- Delete Layer.

Position and size can remain in advanced details at first. Drag and resize already cover the common creative path.

## 11. Image layer toolbar controls

Image toolbar should focus on image presentation.

Recommended first toolbar controls:

- Image label.
- Source name, truncated safely.
- Image fit: contain, cover, fill.
- Opacity.
- Replace image later, once an asset browser exists.
- Compact order controls.
- Delete Layer.

Detailed image metadata should remain in advanced details, not the main toolbar.

## 12. Color picker direction

Start simple.

Recommended direction:

- Use native color inputs first.
- Show a small color swatch beside the control.
- Keep color labels human-readable: Text Color, Fill Color, Accent Color.
- Avoid building a custom color palette too early.
- Add brand swatches or project palettes later.

Future color work can include saved palettes, recent colors, broadcast-safe contrast checks, and preset colors from starter graphics.

## 13. Shape tools direction

The current Add Rectangle control is useful but should evolve into a Shapes area.

Near-term direction:

- Rename or group Add Rectangle as a shape tool when toolbar work begins.
- Keep rectangle as the only implemented shape if adding more types is not scoped.
- Use creative language: Shape, Bar, Panel, Accent.
- Do not add new layer types as part of the toolbar move unless explicitly scoped.

Future shape tools may include pills, lines, circles, and bug panels, but this pass should only plan that direction.

## 14. Font tools direction

Font tools should become easier to scan and less form-like.

Recommended direction:

- Font family select.
- Font size numeric field or stepper.
- Bold and Italic as compact toggles.
- Alignment as segmented controls or icon buttons later.
- Color as swatch plus native color input.

Avoid custom font loading until the font model and persistence story are stronger. Safe system fonts remain appropriate for now.

## 15. Layer stack direction

Layer stack belongs in the left rail because it is about object selection and document structure.

Near-term direction:

- Keep layer list in the left rail.
- Keep Delete Layer near the layer stack for now.
- Layer order buttons can move to toolbar or become compact icons later.
- Drag-and-drop layer reorder is a good future improvement, but not part of the toolbar plan.

The layer stack should help users answer: "What objects are in this graphic?"

## 16. Direct canvas editing relationship

Direct canvas editing and toolbar editing should complement each other.

Rules:

- Single click selects a layer.
- Double-click text enters direct text editing.
- Toolbar updates the selected layer.
- Text editing mode suppresses destructive keyboard behavior.
- Toolbar should reflect selected layer state after direct canvas edits.
- Direct text editing remains the preferred text content workflow.

The toolbar should not replace direct canvas editing. It should support it.

## 17. Responsive/layout risks

Main risks:

- Toolbar becomes crowded.
- Long font names or image names overflow.
- Small screens cannot fit object controls.
- Toolbar competes with canvas height.
- Duplicate controls remain in toolbar and Inspector for too long.
- Keyboard focus becomes confusing between canvas editing, toolbar inputs, and layer deletion.

Mitigations:

- Start with a compact first toolbar.
- Use overflow-safe labels and truncation.
- Keep advanced controls collapsed or secondary.
- Use responsive wrapping before hiding controls.
- Preserve existing keyboard suppression rules.
- Test no-selection, text, rectangle, and image states.

## 18. Tests needed later

Implementation should add tests for:

- Toolbar renders empty/no-selection state.
- Text toolbar renders for selected text layers.
- Rectangle toolbar renders for selected rectangle layers.
- Image toolbar renders for selected image layers.
- Toolbar controls update selected layer through existing actions.
- Toolbar input focus suppresses Delete/Backspace layer deletion.
- Direct canvas text editing still works with toolbar present.
- Inspector fallback still renders if kept.
- Designer edits remain isolated from Operator Preview, Program, and Output.
- Operator tests continue to pass.
- Output remains Program-only.

Headless smoke should verify toolbar rendering and at least one edit for each layer type.

## 19. What not to build yet

Do not build yet:

- Full toolbar implementation in this planning pass.
- Custom color picker.
- Custom font picker.
- Brand palette system.
- New shape layer types.
- Drag-and-drop layer reorder.
- Thumbnail browser.
- Project persistence.
- Shared Designer/Operator browser UI.
- Operator direct-to-Program behavior.
- Output changes.

Keep this planning pass focused on where controls should live and why.

## 20. Proposed implementation pass

Proposed Pass 6V: Designer Contextual Toolbar Foundation.

Recommended first implementation:

- Add a toolbar shell above the canvas.
- Render a no-selection state.
- Render selected layer type and compact primary controls.
- Start with text controls that already exist in the Inspector: font family, font size, bold, italic, alignment, and color.
- Keep the existing Inspector as fallback.
- Do not remove left rail controls yet.
- Preserve direct canvas text editing.
- Preserve Delete Layer behavior.
- Do not change Operator or Output.

This should be a small foundation pass, not a full toolbar migration. The first win is to make the selected object feel editable from the canvas context instead of buried in the left rail.
