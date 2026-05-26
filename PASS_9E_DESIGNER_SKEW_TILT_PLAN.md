# Pass 9E - Designer Skew / Tilt Plan

## 1. Summary

Skew / tilt should become a focused Designer transform capability after rotation has stabilized. The first implementation should prioritize predictable model and renderer behavior, then expose a compact creative control without disturbing existing drag, resize, rotation, direct text editing, Operator, or Output behavior.

Recommended first pass: add `skewX` and `skewY` data defaults, render them through the shared layer renderer, and expose a compact `Skew X` toolbar control for shape layers first. Defer canvas skew handles until model, renderer, toolbar, and smoke behavior are proven.

## 2. Product thesis

Canva for editing. Deko for operating.

Skew belongs to the Canva-style editing side. It helps users make broadcast graphics feel more dynamic while preserving the Deko-style Preview / Program discipline on the Operator side.

## 3. Designer principle

Designer should make users feel creative before it makes them feel technical.

Skew should feel like a simple visual transform, not a geometry lesson. The UI should avoid exposing too many axes, handles, or terms before users have a clear first useful action.

## 4. Current transform behavior

Current Designer transform behavior:

- Users can drag layers on the canvas.
- Users can resize layers with corner handles.
- Users can rotate selected layers with a top-center circular rotation handle.
- Users can directly edit text on the canvas.
- Users can delete layers with keyboard Delete / Backspace when focus is safe.
- Users can delete layers with per-row trash controls.
- Users can reorder layers in the Layer stack.
- Text, image, rectangle, strip, pill, badge, and star layers render through shared canvas / Preview / Program / Output paths.
- Skew / tilt does not exist yet.

## 5. Why skew/tilt matters

Skew enables broadcast-style visual energy without requiring animation. It can create angled lower thirds, slashes, sports-style accents, dynamic panels, and motion-like compositions while keeping the graphic static and editable.

The highest-value initial uses are:

- Turning rectangles into parallelograms.
- Tilting strips into slash accents.
- Creating angled lower-third panels.
- Giving badges, pills, and stars a more energetic treatment when needed.

## 6. Skew vs rotate

Rotation turns the entire object around its center. Skew tilts the object geometry along an axis.

These should remain separate concepts:

- Rotation is an orientation transform.
- Skew is a shape/projection transform.
- The rotation handle should not be overloaded with skew behavior.
- Skew controls should have distinct UI affordances and clear naming.

## 7. Target user experience

The target UX should preserve the existing transform model:

- Corner handles remain resize handles.
- The top-center circular handle remains rotation.
- Skew gets a distinct affordance.
- Skew should not accidentally trigger during resize or rotation.
- Skew should be discoverable but not visually noisy.
- Shape layers should be the first and safest target.
- Text and image skew can be considered later after the shape path is stable.

The first user-facing implementation should be simple: select a shape, adjust a compact `Skew X` control, see the shape tilt.

## 8. Handle model options

Option A: side-center and top/bottom diamond handles.

- Side-center diamond handles set `skewX`.
- Top/bottom-center diamond handles set `skewY`.
- Pros: direct manipulation and visually discoverable.
- Cons: more handle clutter, more hit-testing complexity, higher risk of conflicts with resize and rotation.

Option B: one small tilt handle.

- A single diamond or slanted handle drags horizontally to set `skewX`.
- Pros: simpler than four handles, lower visual noise.
- Cons: less obvious for `skewY`, still adds canvas interaction risk.

Option C: toolbar-only first implementation.

- Add compact numeric/select control for `Skew X`.
- Pros: safest model/render rollout, easy to test, avoids handle conflicts.
- Cons: less tactile and less immediately creative than direct manipulation.

## 9. Recommended handle model

Plan skew in two stages.

Stage 1 should not add a canvas skew handle. It should add model fields, renderer support, tests, and a compact toolbar control for shape `Skew X`.

Stage 2 can add a distinct diamond canvas handle once the transform behavior is proven. If a handle is added later, use a diamond shape and keep it visually separate from the circular rotation handle and square resize handles.

This avoids making the selected-layer overlay too noisy while Star and rotation are still fresh changes.

## 10. Toolbar/Inspector fallback options

Toolbar first:

- Add one compact `Skew X` numeric/select control for shape layers.
- Include values such as `-20`, `-10`, `0`, `10`, `20`, or a numeric input if existing toolbar numeric input patterns are safer.
- Keep `0` as the obvious reset value.
- Avoid adding a full transform panel.

Inspector fallback:

- Inspector can later expose `Skew X` and `Skew Y` as advanced fields.
- This should remain secondary because primary creative styling has moved to the contextual toolbar.

Recommended first implementation: toolbar `Skew X` for shapes only; no Inspector fields unless toolbar-only testing reveals a need for a fallback.

## 11. Model/data implications

Add optional layer fields later:

- `skewX`
- `skewY`

Use degrees as the unit because CSS transform supports degree-based skew directly.

Defaults:

- `skewX: 0`
- `skewY: 0`

Legacy repair must add safe defaults to supported layers. Existing Preview and Program snapshots must remain isolated: Designer skew edits should not mutate existing Operator Preview or Program snapshots.

First implementation can support shape layers only:

- rectangle
- strip
- pill
- badge
- star

Text and image model support may be deferred if direct editing and image fit interactions are risky.

## 12. Renderer implications

The shared renderer should compose skew with the existing rotation transform. Designer, Operator Preview, Program, and Output must use the same renderer behavior so a loaded/taken graphic appears consistent.

CSS transform is sufficient for the first implementation:

```css
transform: rotate(...deg) skewX(...deg) skewY(...deg);
```

Rendering must preserve:

- Existing fill / opacity / stroke behavior.
- Existing Star SVG rendering.
- Existing image fit behavior if images are later supported.
- Existing text wrapping behavior if text is later supported.

## 13. Transform order

Recommended first transform order:

1. Position through `left` / `top`.
2. Size through `width` / `height`.
3. CSS transform with `rotate(...) skewX(...) skewY(...)`.

This keeps the current rotation behavior first in the transform string and adds skew after it. It is simple, predictable, and easy to test against rendered style output.

Manual smoke should verify:

- skew alone
- rotate alone
- rotate + skew together
- resize after skew
- drag after skew

If the visual result feels unintuitive, revisit transform order before adding canvas skew handles.

## 14. Hit testing and selection implications

Exact skewed hit testing is too complex for the first pass.

Acceptable first-pass behavior:

- Keep current axis-aligned selection bounds.
- Keep axis-aligned resize handles.
- Keep selection outline approximate.
- Allow selection using the existing layer bounding box.

This is consistent with the current acceptable rotation limitation where selection bounds can remain axis-aligned.

## 15. Resize and drag interactions

Drag should continue moving the layer by `x` and `y`.

Resize should continue adjusting axis-aligned `width` and `height`.

Resize after skew may look approximate, but it should remain deterministic and reversible. Skew should not break:

- Layer drag.
- Layer resize.
- Layer row selection.
- Layer row drag reorder.
- Per-row layer trash.
- Keyboard Delete / Backspace.

## 16. Direct text editing implications

Text skew should be deferred unless it is clearly safe.

If text skew is later supported:

- Direct text editing must remain usable.
- The editing overlay should either inherit skew cleanly or suppress skew while editing.
- Keyboard Delete / Backspace safety must remain unchanged.
- Double-click-to-edit should not conflict with skew handles.

Recommended first implementation: exclude text skew and document that skew is shape-only.

## 17. Shape-specific implications

Shape layers are the strongest first target:

- Rectangle and Strip are the highest-value skew candidates.
- Pill and Badge can support skew, though the result may be more stylized.
- Star can support skew because it is now a normal editable shape layer.

Shape controls should continue to support:

- fill
- opacity
- stroke color
- stroke width
- rotation
- drag
- resize
- delete
- reorder

## 18. Tests needed later

Future implementation should add or update tests for:

- `skewX` / `skewY` defaults on supported new layers.
- Legacy repair adds safe skew defaults.
- Skew updates selected shape layers.
- Invalid skew values are rejected or repaired safely.
- Renderer emits expected transform composition.
- Rotation + skew composition remains stable.
- Shape drag still works after skew.
- Shape resize still works after skew.
- Direct canvas text editing still works when text skew is unsupported.
- Layer delete still works after skew.
- Layer drag reorder still works after skew.
- Preview snapshots are not mutated by later Designer skew edits.
- Program snapshots are not mutated by later Designer skew edits.
- `loadGraphicToPreview` reflects skew.
- `takePreview` reflects skew in Program.
- Output remains Program-only.
- Operator render path handles skew after explicit load/take.

## 19. Implementation sequence

Recommended implementation sequence:

1. Add `skewX` and `skewY` defaults and repair for shape layers.
2. Add renderer transform composition for skew fields.
3. Add a compact toolbar `Skew X` control for shape layers only.
4. Add tests for shape skew updates and snapshot isolation.
5. Smoke test skew alone and rotate + skew together.
6. Verify drag, resize, delete, layer reorder, and direct text editing.
7. Consider a canvas skew handle only after toolbar/model/render behavior is stable.

## 20. Risks and open questions

Risks:

- Toolbar bloat if skew controls are added without restraint.
- Confusing users if skew handle affordances look too much like resize handles.
- Transform order may feel unintuitive when rotation and skew are combined.
- Axis-aligned selection bounds may feel approximate on heavily skewed layers.
- Text editing could become fragile if text skew is included too soon.

Open questions:

- Should the first UI be numeric input or a small preset select?
- What skew range is useful without causing unusable handles?
- Should `skewY` be hidden until `skewX` proves valuable?
- Should skew apply to all shapes or only Rectangle and Strip in the first pass?

## 21. What not to build yet

Do not build yet:

- Canvas skew handles.
- A full transform panel.
- Skew presets library.
- Skew animation or transitions.
- Text skew.
- Image skew.
- Perspective transforms.
- Shape-specific custom geometry editors.
- Copy/paste.
- Image Bin / Asset Bin.
- Operator behavior changes.
- Output behavior changes beyond shared rendering after explicit load/take.

## 22. Relationship to Operator/Output safety

Designer skew edits must remain isolated from live surfaces.

Safety contract:

- Designer edits update saved graphics only.
- Existing Operator Preview snapshots do not mutate.
- Existing Program snapshots do not mutate.
- Output remains Program-only.
- Skew appears in Preview only after Operator explicitly loads the graphic.
- Skew appears in Program and Output only after Take.

This matches the current rotation and Star safety model.

## 23. Final recommendation

Implement skew as a conservative shape-first transform.

The safest next implementation is:

- Add `skewX` / `skewY` model defaults and repair for shape layers.
- Render skew through the shared renderer after rotation in the CSS transform string.
- Add one compact `Skew X` toolbar control for shapes.
- Keep text and image skew deferred.
- Keep canvas skew handles deferred.

This path gives users the most useful broadcast design effect quickly while protecting direct text editing, transform handles, Preview / Program isolation, and Output safety.
