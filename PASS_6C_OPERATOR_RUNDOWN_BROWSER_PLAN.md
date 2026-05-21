# Pass 6C - Operator Rundown Browser Plan

## 1. Summary

This pass plans the Operator rundown/browser experience and the next Operator layout direction. It does not implement a new browser, change layout, add features, or alter reducer behavior.

The Operator browser/rundown should answer one clear question: "These are the graphics in this show order. What can I load, take, or read next?"

That is different from the Designer browser. The Operator rundown is a live show-control surface. The Designer browser is a creative asset and project management surface.

## 2. Product thesis

Canva for editing. Deko for operating.

Operator should become more Deko-like over time in speed, confidence, and live-show discipline, not visual nostalgia. The goal is not to copy Deko literally. The goal is to preserve the operator trust that comes from clear selection, Preview, Program, Take, Clear, keyboard flow, and predictable show order.

## 3. Operator job-to-be-done

Operator helps a live user prepare graphics, stage them safely, and take them to air deliberately.

The Operator should let the user:

- See the show order.
- Select a rundown row quickly.
- Know what is selected.
- Know what is loaded in Preview.
- Know what is live in Program.
- Know what will happen if Enter is pressed.
- Know what Read Next will load.
- Load selected or next rundown items to Preview.
- Take Preview to Program.
- Clear Preview or Program safely.
- Recover from missing sources without destroying Output.

Operator should not ask the user to edit layers, style typography, upload creative assets, or think like a designer during a live show.

## 4. Why the current Operator UI feels unwieldy

The current Operator UI is architecturally correct but visually dense.

Current friction:

- Graphic Bin, rundown, rundown management, legacy fast-action rows, and shortcut help are stacked into one sidebar panel.
- Saved graphic source selection still appears beside the rundown, even though the rundown is now the real live-control list.
- Rundown management controls sit close to live operation controls, which can blur show preparation and on-air operation.
- Preview and Program are present, but their relationship to row state could become more immediately glanceable.
- Legacy fast-action saved graphic rows are now compatibility scaffolding and may compete mentally with rundown rows.
- Session Diagnostics and Reset Session remain useful for development but are not production operator concepts.

The next Operator layout should reduce cognitive switching without adding new power prematurely.

## 5. Operator rundown/browser purpose

The Operator rundown/browser should be the primary show-control list.

It should provide:

- Ordered rundown rows.
- Fast row selection.
- Explicit Load to Preview.
- Clear selected, Preview-loaded, and Program-live states.
- Missing source visibility.
- Read Next confidence.
- Keyboard mapping confidence.
- Compact management for building or adjusting the show list.

It should not behave like a Designer file browser. Its job is not "open and edit." Its job is "stage and operate."

## 6. Rundown row/card concept

The Operator surface should likely favor rows over cards.

Rows support speed, scanning, ordering, and keyboard operation. Cards may be useful later if thumbnails become important, but a full card grid can weaken the show-order feeling.

A rundown row should eventually show:

- Row number or hotkey slot.
- Rundown item label.
- Source graphic name.
- Optional thumbnail or small visual preview.
- Selected state.
- Preview-loaded badge.
- Program-live badge.
- Missing/unavailable badge.
- Load control.
- Optional last action or readiness hint.

The selected row, Preview-loaded row, and Program-live row must be visually distinct. A row can be selected without being loaded. A row can be loaded in Preview without being live. A row can be live in Program while a different row is selected.

## 7. Preview/Program confidence model

The Operator must always be able to answer:

- What is selected?
- What is staged in Preview?
- What is live in Program?
- What will Enter do?
- Is Output safe?

Core safety rules:

- Row selection does not load Preview.
- Preview loading does not change Program.
- Program changes only on Take/Enter or explicit future Program action.
- Output renders Program only.
- Designer edits do not mutate existing Preview or Program snapshots.
- Missing sources do not clear Preview or Program.

Preview and Program status should stay visible even if the rundown list scrolls.

## 8. Read Next workflow

Read Next should remain a Preview-only action in the normal safe mode.

Current intended flow:

- Select or identify current rundown position.
- Press Read Next or `N`.
- The next valid rundown item is selected and loaded to Preview.
- Program and Output remain unchanged.
- Press Enter to Take Preview to Program.

Read Next should not wrap at the end unless a deliberate future mode says so. At end of rundown, it should communicate that nothing valid is next and avoid clearing Preview.

If the next item has a missing source, the safest current behavior is no-op with a visible unavailable state. Skipping missing rows may be useful later, but it should be deliberate and test-covered because skipping can surprise an operator.

## 9. Keyboard operation model

Keyboard operation should support live-show muscle memory while preserving safe staging.

Current safe mode:

- `1-9`: select rundown row.
- Arrow Up / Arrow Down: move rundown selection.
- `L`: load selected row to Preview.
- `N`: Read Next to Preview.
- Enter: Take Preview to Program.
- Escape: Clear Preview.
- Shift+Delete / Shift+Backspace: Clear Program.

Keyboard suppression must remain strict for input, textarea, select, contenteditable, rename fields, and text editing fields.

Future keyboard behavior should be added slowly. Direct Program shortcuts or accelerated load/take combinations should require a deliberate fast mode, visible state, and tests.

## 10. Rundown management direction

Rundown management is necessary, but it should feel separate from on-air triggering.

Current management actions:

- Add saved graphic to rundown.
- Remove selected rundown item.
- Duplicate selected rundown item.
- Move selected item up.
- Move selected item down.

Future layout direction:

- Keep management compact.
- Consider a collapsed "Edit rundown" mode for show preparation.
- Keep destructive or structural actions away from Take and Clear Program.
- Preserve disabled states for unavailable actions.
- Avoid drag-and-drop until row identity, keyboard selection, and tests are stable enough.

During live operation, management controls may be hidden, collapsed, or visually secondary.

## 11. Missing source / unavailable state direction

Missing sources should be visible, safe, and non-destructive.

If a rundown item references a deleted or unavailable saved graphic:

- The row should remain in the rundown.
- The row should show a Missing or Unavailable badge.
- Load should be disabled or no-op safely.
- Read Next should no-op safely if the next item is missing.
- Preview should not clear.
- Program should not clear.
- Output should not change.

Missing state should feel like a repair prompt, not a live-output failure.

## 12. Operator layout direction

Operator should move toward a rundown-first layout:

- Rundown list as the primary control surface.
- Preview and Program monitors always visible.
- Take, Load, Read Next, Clear Preview, and Clear Program grouped by live intent.
- Keyboard help visible but compact.
- Management controls visually secondary or collapsible.
- Saved graphic source picker available for rundown building, not primary operation.
- Diagnostics moved out of the main live path.

The Operator surface should make the safe path obvious: select, load/read next, inspect Preview, take.

## 13. What Operator should not show

Operator should not show:

- Layer editing controls.
- Font controls.
- Canvas editing handles.
- Image upload as a primary live operation.
- Designer inspector panels.
- Saved graphic CRUD as if it were live show order.
- Project/file management beyond what is needed to build a rundown.
- Direct-to-air actions until a guarded fast mode exists.

Operator can reference saved graphics, but it should not become the place where graphic content is authored.

## 14. Relationship to Designer browser

Designer browser and Operator rundown should share source graphics but not jobs.

Designer browser:

- Opens graphics for editing.
- Creates, duplicates, renames, and deletes source graphics.
- May eventually show thumbnails and project organization.
- Avoids Preview/Program burden.

Operator rundown:

- References saved graphics.
- Owns show order, row labels, selection, Preview-loaded state, and Program-taken state.
- Loads snapshots to Preview.
- Takes Preview to Program.
- Avoids layer editing and creative styling.

The bridge is reference-based: rundown items point to saved graphic ids. Live surfaces use snapshots.

## 15. Relationship to Output

Output must remain Program-only.

Operator actions should affect Output only through Program changes. Loading Preview, selecting rows, reordering rundown items, adding items, duplicating items, deleting rundown items, and Read Next should not change Output.

Output should never show:

- Operator chrome.
- Designer chrome.
- Preview.
- Row state.
- Keyboard help.
- Debug or diagnostics.
- Editing handles.

Any future output calibration or debug view should be opt-in and separate from the normal clean output route.

## 16. Data/model implications

The current Operator rundown model is the correct foundation:

- Rundown items reference saved graphics by id.
- Selection is separate from Designer active graphic.
- Preview is an isolated snapshot.
- Program is an isolated snapshot.
- Last loaded Preview item and last taken Program item metadata can drive row badges.

Likely later model additions:

- Rundown item display labels independent from source graphic names.
- Optional row notes or operator cues.
- Thumbnail/cache metadata.
- Read-next cursor or explicit next marker.
- Locked/live mode flag.
- Collapsed management state, if persisted locally.
- Missing source repair metadata.

Avoid direct-to-Program state or macro sequencing until the safe rundown model has been exercised in the UI.

## 17. Future UI states

The Operator rundown/browser should eventually handle:

- Empty rundown.
- One row.
- Many rows.
- Selected row.
- Preview-loaded row.
- Program-live row.
- Selected row that differs from Preview.
- Preview row that differs from Program.
- End of rundown.
- Missing source.
- No valid next item.
- Management disabled states.
- Live mode with management collapsed.
- Keyboard focus suppressed because the user is typing.

The UI should make these differences visible without turning the surface into a dashboard of warnings.

## 18. Tests needed later

When the Operator layout/browser is implemented, tests should cover:

- Rundown rows remain the primary visible show-order list.
- Selected, Preview, Program, and missing states are visually distinguishable.
- Row click selects only.
- Row Load loads Preview only.
- Read Next loads Preview only.
- End-of-rundown state does not clear Preview or Program.
- Missing source state disables or no-ops Load safely.
- Management controls do not mutate Preview, Program, saved graphics, or Output.
- Keyboard shortcuts still target rundown rows.
- Keyboard suppression still works.
- Output remains Program-only.
- Designer active graphic remains separate from Operator rundown selection.

If thumbnails are added later, tests should verify thumbnail rendering does not imply live Output state.

## 19. What not to build yet

Do not build yet:

- New Operator visual browser UI.
- Thumbnails.
- Drag-and-drop.
- Project persistence.
- Direct-to-Program / Read Program.
- New keyboard shortcuts.
- Macro execution.
- Playlist automation.
- Full Deko-style FastAction command buffer.
- Large visual redesign.
- Shared Designer/Operator browser component that hides the different jobs.

The next implementation should remain focused on layout clarity and safe operation.

## 20. Proposed Pass 6D or 6E

Recommended Pass 6D: Operator Layout Separation Plan.

Plan how to separate runtime operation, Preview/Program monitoring, rundown management, keyboard help, and diagnostics into a clearer Operator layout before adding more Deko-inspired power.

Recommended Pass 6E: Designer Visual Browser UI Foundation.

Implement the first visual saved graphics browser after both Designer and Operator layout plans are captured. That pass should keep behavior identical: opening a Designer card changes the active design graphic only, and never changes Preview, Program, Operator selection, or Output.
