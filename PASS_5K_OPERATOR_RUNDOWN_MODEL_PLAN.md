# Pass 5K - Operator Rundown Model Plan

## 1. Summary

GFX Studio should add an Operator rundown layer before it adds more aggressive FastAction behavior. The current Operator rows are derived directly from the saved graphics library. That is useful for early operation, but it is not enough for a live show workflow.

The next model should introduce a show-control list that references saved graphics without duplicating full graphic content until an item is loaded to Preview. This keeps Designer ownership clear while giving Operator a distinct layer for ordering, labels, selection, missing-source handling, and future `Read Next` behavior.

This is a planning pass only. No reducers, UI, shortcuts, or persistence behavior should change yet.

## 2. Product Principle

GFX Studio is not trying to clone Deko. It should inherit the parts that made Deko useful to operators:

- Fast target recall.
- Clear Preview/Program separation.
- Confidence about what is selected, loaded, next, and live.
- Minimal keystrokes without accidental air changes.
- Live-show state that is separate from design-library state.

The key principle is:

```txt
Designer owns graphic documents.
Operator owns show order and live-control intent.
Preview and Program own frozen snapshots.
Output renders Program only.
```

## 3. Current Architecture

Current state:

- `graphics` is the saved graphic library and the Designer source of truth.
- `activeDesignGraphicId` selects the Designer editing target.
- Operator fast-action rows are currently derived from `graphics`.
- The Operator selected row is UI/controller state, not a persistent rundown model.
- `loadGraphicToPreview` deep-copies a saved graphic into `operatorPreviewGraphic`.
- `takePreview` deep-copies Preview into `programGraphic`.
- `operatorPreviewGraphic` and `programGraphic` are isolated snapshots.
- Output renders only `programGraphic`.

This architecture is safe and correct for the current sprint stage. It also intentionally avoids conflating Designer selection with Operator selection or Program output.

## 4. Why Saved Graphics Are Not Enough

Saved graphics are a design library, not a show rundown.

A show operator needs things the saved library should not own:

- Show-specific ordering.
- Item labels that may differ from saved graphic names.
- Repeated use of the same saved graphic in multiple places.
- Current/next pointers.
- Missing-source state if a saved graphic is deleted or unavailable.
- Notes or operator-facing instructions.
- Per-item readiness/status later.
- Rundown-specific grouping or playlist behavior later.

If GFX Studio keeps deriving Operator rows directly from `graphics`, the Operator surface will stay coupled to library order and library naming. That is fine for early demos but too limiting for a real live workflow.

## 5. Proposed Operator Rundown State Shape

Candidate state:

```js
{
  operatorRundownItems: [
    {
      id: "rundown-item-1",
      graphicId: "lower-third-demo",
      label: "Open - Lower Third",
      enabled: true,
      missing: false
    }
  ],
  selectedOperatorRundownItemId: "rundown-item-1",
  lastLoadedPreviewRundownItemId: "rundown-item-1",
  lastTakenProgramRundownItemId: null,
  commandBuffer: ""
}
```

Initial implementation does not need every field. A safer first cut could use:

```js
{
  operatorRundownItems: [],
  selectedOperatorRundownItemId: null,
  lastLoadedPreviewRundownItemId: null,
  lastTakenProgramRundownItemId: null
}
```

`commandBuffer` should wait until numeric recall is intentionally designed. It belongs to FastAction/Numeric Recall Mode, not the first rundown model.

## 6. Proposed Rundown Item Shape

Candidate item:

```js
{
  id: "rundown-item-1",
  graphicId: "saved-graphic-id",
  label: "Coach Lower Third",
  enabled: true,
  missing: false,
  notes: "",
  createdAt: "2026-05-15T00:00:00.000Z",
  updatedAt: "2026-05-15T00:00:00.000Z"
}
```

Field notes:

- `id`: stable rundown item id. It must not be the saved graphic id, because a rundown can reuse a graphic multiple times.
- `graphicId`: reference to the saved graphic source.
- `label`: Operator-facing display label. It may default to the saved graphic name but should be allowed to diverge.
- `enabled`: optional later guard for skipping items in `Read Next`.
- `missing`: derived or repaired state when `graphicId` does not resolve.
- `notes`: future operator cueing field; not needed in first implementation.
- Timestamps: optional and not necessary until persistence matters.

The item should never contain full graphic layers. Full graphic content is copied only when loading to Preview.

## 7. Proposed Actions

Candidate actions:

- `createRundownFromSavedGraphics`
  - Builds an initial rundown from the current saved graphics order.
  - Useful as a migration/default for existing projects.

- `addGraphicToRundown`
  - Adds a saved graphic reference as a new rundown item.
  - Can accept an optional label.

- `removeRundownItem`
  - Removes only the rundown item.
  - Does not delete the saved graphic.
  - Does not clear Preview or Program.

- `duplicateRundownItem`
  - Creates a new item referencing the same saved graphic.
  - Copies item label/metadata, not graphic layers.

- `reorderRundownItem`
  - Changes show order without changing saved graphic library order.

- `selectRundownItem`
  - Changes Operator selected rundown item only.
  - Does not load Preview.
  - Does not Take Program.

- `loadRundownItemToPreview`
  - Resolves the item graphic reference.
  - Deep-copies the saved graphic into Preview.
  - Sets `lastLoadedPreviewRundownItemId`.
  - No-ops safely if missing.

- `readNextToPreview`
  - Advances to the next available rundown item and loads it to Preview.
  - Does not change Program.

- `repairRundownReferences`
  - Marks or derives missing references when saved graphics are deleted.
  - Should not mutate live snapshots.

- `clearRundown`
  - Clears the show-control list only.
  - Should not clear saved graphics, Preview, or Program.

## 8. Read Next Semantics

Recommended first semantics:

```txt
readNextToPreview:
1. Find selectedOperatorRundownItemId.
2. Find the next enabled item after it.
3. Skip missing/unavailable items.
4. Select that next item.
5. Load that item to Preview as a deep snapshot.
6. Leave Program unchanged.
7. Leave Output unchanged.
```

Open questions for implementation:

- Should `Read Next` start from the selected item or from `lastLoadedPreviewRundownItemId`?
- Should it wrap at the end or stop?
- Should disabled/missing items be skipped or selected with a warning?
- Should loading the current selected item be called `Read Preview`, while `Read Next` advances first?

Conservative recommendation:

- `Read Preview`: loads the selected rundown item to Preview.
- `Read Next`: advances to the next available item and loads it to Preview.
- No direct Program change in Safe Mode.
- No wrap by default until the UI clearly communicates end-of-rundown state.

## 9. Numbered Recall Semantics

Current behavior:

```txt
1-9 selects visible Operator row only.
L loads selected row to Preview.
Enter takes Preview to Program.
```

Future numbered recall should be distinct from simple row hotkeys:

- Safe Mode: number keys select rundown rows.
- Numeric Recall Mode: number keys build a visible command buffer.
- `Read Preview` equivalent loads the buffered target to Preview.
- `Read Program` equivalent is advanced/guarded and disabled by default.
- `Clear` clears the buffer.
- `Prev` / `Next` move the buffer or selected target without changing Program.

Do not overload `1-9` with instant load until the product has visible mode state and operators can tell whether they are selecting, buffering, loading, or taking.

## 10. Preview/Program Safety Rules

Rules to preserve:

- Selecting a rundown item must not load Preview.
- Selecting a rundown item must not mutate Program.
- Selecting a rundown item must not mutate saved graphics.
- Loading a rundown item to Preview must deep-copy the referenced saved graphic.
- Preview must not be a pointer into the saved library or rundown item.
- Take must deep-copy Preview into Program.
- Program must not be a pointer into Preview, saved graphics, or rundown items.
- Deleting a saved graphic must not clear Preview.
- Deleting a saved graphic must not clear Program.
- Deleting a rundown item must not clear Preview or Program.
- Missing rundown sources should show as unavailable, not destroy live output.
- Output must remain Program-only.

Direct-to-Program behavior should be treated as a separate advanced mode, not a normal shortcut. It bypasses Preview review and therefore carries a higher air-risk than `load to Preview` plus `Take`.

## 11. UI Implications For Later

Future UI should distinguish three lists/states:

- Designer Saved Graphics Library
  - Source/design documents.
  - CRUD/editing.

- Operator Rundown
  - Show-control order.
  - Item labels.
  - Current/next selection.
  - Missing-source warnings.
  - Read Preview / Read Next controls.

- Preview/Program monitors
  - Snapshot state.
  - Last loaded/taken source labels.
  - Clear controls.

Possible UI additions later:

- Rundown table with columns for hotkey, label, source graphic, status, Preview, Program.
- Current selected item marker.
- Last loaded Preview item marker.
- Last taken Program item marker.
- Missing-source badge.
- End-of-rundown state.
- `Read Preview` and `Read Next` buttons.
- Optional mode toggle for Safe Mode vs FastAction Mode, only after the model is proven.

## 12. Tests Needed In Later Implementation

Model tests:

- Creating a rundown from saved graphics preserves references and order.
- Adding a graphic to rundown references saved graphic id only.
- Duplicating a rundown item creates a new item id but keeps source reference.
- Reordering rundown items does not reorder saved graphics.
- Selecting a rundown item does not mutate Preview, Program, or saved graphics.
- Loading a rundown item to Preview deep-copies the saved graphic.
- Loading a missing rundown item no-ops safely.
- `Read Next` advances selection and loads Preview.
- `Read Next` does not mutate Program.
- `Read Next` skips or stops on missing items according to chosen semantics.
- Deleting saved graphics marks/derives missing rundown references without clearing Preview/Program.
- Deleting rundown items does not clear Preview/Program.

UI tests:

- Rundown renders in its own order.
- Item label can differ from saved graphic name.
- Missing source renders unavailable state.
- Current selected, Preview-loaded, and Program-taken markers render correctly.
- Safe Mode number keys select rundown rows only.
- `L`/Read Preview loads selected rundown item to Preview.
- `Enter` still Takes Preview to Program.
- Output remains Program-only.

Migration tests:

- Existing sessions without rundown state repair safely.
- Initial rundown can be created from saved graphics without changing live snapshots.
- Legacy Operator selected graphic behavior maps to initial selected rundown item if needed.

## 13. Risks And Anti-Goals

Risks:

- Confusing saved library order with show rundown order.
- Making row numbers mean different things in different modes without visible state.
- Letting missing saved graphic references break live Preview or Program.
- Accidentally making Preview or Program pointers into rundown/saved graphic state.
- Adding direct-to-air operations before operators have enough confidence and feedback.
- Overbuilding Deko compatibility instead of building a web-native GFX Studio workflow.

Anti-goals:

- Do not implement the model in this pass.
- Do not change reducers in this pass.
- Do not change UI in this pass.
- Do not add keyboard shortcuts in this pass.
- Do not add direct-to-Program behavior yet.
- Do not implement server persistence yet.
- Do not copy Deko directly.
- Do not touch the archived sports timer prototype.

## 14. Recommended Next Implementation Pass

Recommended next pass:

```txt
Pass 5L - Operator Rundown Model Actions
```

Keep it model-only and test-heavy:

- Add `operatorRundownItems`.
- Add `selectedOperatorRundownItemId`.
- Add `createRundownFromSavedGraphics`.
- Add `addGraphicToRundown`.
- Add `removeRundownItem`.
- Add `reorderRundownItem`.
- Add `selectRundownItem`.
- Add `loadRundownItemToPreview`.
- Add missing-reference handling.

Hold `readNextToPreview` until the base rundown model and missing-reference semantics are solid, or add it at the end of the pass only if the first model slice stays small and fully tested.

The implementation should preserve the current Safe Mode behavior while creating the internal structure needed for future Deko-inspired `Read Next`, numeric recall, and optional guarded FastAction modes.
