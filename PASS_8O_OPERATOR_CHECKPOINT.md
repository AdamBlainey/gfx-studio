# Pass 8O Operator Checkpoint

## 1. Summary

The Operator surface is now in a strong checkpoint state. Preview and Program are the visual core, Live Controls are consolidated into one row, and the Sequence workflow supports adding saved Designer graphics, selecting rows, loading Preview, taking Program, swapping Preview/Program, clearing live surfaces, reordering rows, and removing Sequence rows without deleting saved graphics.

This checkpoint documents the current behavior, smoke-test status, known issues, and recommended roadmap before moving into shared thumbnail/icon work and persistence planning.

## 2. Product thesis

Canva for editing. Deko for operating.

Designer should keep building toward approachable creative editing. Operator should inherit live-show confidence: Preview/Program discipline, fast actions, keyboard muscle memory, and sequence-management logic.

## 3. Current Operator layout

The Operator layout now centers on Preview and Program as the dominant monitors. Live Controls sit directly below those monitors. The Sequence workflow sits below the live area and contains the show-order rows plus saved Designer graphics that can be added to the Sequence.

Output remains a clean Program-only renderer. Designer remains separate from Operator.

## 4. Live Controls

The Live Controls row is:

- Next
- Take
- Swap
- Clear Preview
- Clear Program
- Clear Both

Next loads the next Sequence item to Preview only. Take copies Preview into Program. Swap exchanges Preview and Program. Clear Preview clears Preview only. Clear Program clears Program and blanks Output. Clear Both clears Preview and Program and blanks Output.

Clear Both remains visually guarded. Take remains the main Program transition.

## 5. Sequence workflow

The Sequence workflow is the Operator's current show-order manager. It includes:

- Sequence rows with lightweight thumbnails.
- Row selection that does not load Preview.
- Row Load, which loads Preview only.
- Row drag reorder.
- Row delete, which removes only the Sequence row.
- Add Graphic rows with lightweight thumbnails and compact plus buttons.

Removed Sequence rows do not delete saved Designer graphics. The source graphic remains available under Add Graphic and can be re-added later.

## 6. Preview/Program behavior

Preview and Program remain isolated snapshots.

- Row Load loads a Sequence row into Preview only.
- Next loads the next Sequence item into Preview only.
- Take copies Preview into Program.
- Swap exchanges Preview and Program.
- Clear Preview clears Preview only.
- Clear Program clears Program only and blanks Output.
- Clear Both clears both Preview and Program and blanks Output.

Sequence row badges now correctly reflect Preview and Program state across Row Load, Next, Take, Swap, Clear Preview, Clear Program, and Clear Both.

## 7. Keyboard shortcuts

Current Operator shortcuts:

- `1-9` = select sequence row
- `Arrow Up / Down` = move selection
- `L` = Load to Preview
- `N` = Next to Preview
- `Enter` = Take to Program
- `S` = Swap
- `Esc` = Clear Preview
- `Shift+Delete / Shift+Backspace` = Clear Program
- `Shift+Esc` = Clear Both

Plain Delete and Backspace are not used for dangerous live actions.

## 8. Smoke-test results

Current manual smoke status:

- Add graphic to Sequence with plus: pass
- Select sequence row: pass
- Load row to Preview: pass
- Next loads next to Preview: pass
- Take sends Preview to Program: pass
- Swap exchanges Preview and Program: pass
- Clear Preview clears Preview badge only: pass
- Clear Program clears Program badge only and blanks Output: pass
- Clear Both clears all Preview/Program badges and blanks Output: pass
- Read Next follows reordered order: pass
- Row trash removes from Sequence only: pass
- Removed graphic remains available under Add Graphic: pass
- Keyboard shortcuts match the Shortcuts card: pass
- Designer still renders: pass
- Output remains Program-only: pass

Automated tests are passing at this checkpoint.

## 9. Known issue: drag reorder flakiness

Sequence drag reorder works in tests, but manual browser use still feels flaky.

Observed manual issues:

- Drag must be started and released precisely.
- The drag can disappear if the pointer path is not clean.
- Dropping at the top of the Sequence is difficult or unreliable.

Future work should improve the drag handle affordance, drop target feedback, and top-of-list drop reliability. This should be treated as interaction polish rather than a model rewrite unless investigation proves otherwise.

## 10. Deferred Operator work

Deferred Operator work includes:

- Improve Sequence drag reorder reliability.
- Add future tabs: Sequences, Transitions, Animations.
- Add future controls for Designer Elements such as scores, clocks, timers, weather, and market widgets.
- Decide missing-source behavior and recovery UX.
- Add guarded direct-to-Program / Read Program later.
- Explore more Deko-like fast modes later.

## 11. Designer deferred work

Deferred Designer work includes:

- Consistent generic thumbnails/icons across Designer and Operator.
- Graphic card thumbnails and future project browser architecture.
- Custom font picker.
- Custom color picker.
- Image/assets browser.
- Persistence and project management.

## 12. Next recommended passes

Recommended sequence:

1. Do a shared generic thumbnail/icon system pass so Designer and Operator use consistent visual identifiers.
2. Apply that thumbnail/icon language to Designer Graphics cards and Elements.
3. Begin persistence/project management planning.
4. Return to Operator Sequence drag reorder polish.

## 13. Persistence/project management outlook

Persistence should be planned deliberately rather than patched onto the current session model. The likely future direction is a project/library model where saved graphics, assets, sequences, brand defaults, and live state can be clearly separated.

Important persistence questions:

- What is project-level data versus session/live state?
- How are saved graphics versioned or snapshotted for shows?
- How are image assets stored and referenced?
- How are Operator sequences saved separately from Designer graphics?
- What should restore automatically after reload, and what should remain explicitly live-only?

## 14. Final checkpoint recommendation

The Operator surface is ready to pause as a strong checkpoint. The next best product move is not more live-control behavior. It is to unify visual identification across Designer and Operator with shared thumbnails/icons, then use that language in Designer Graphics cards and Elements before planning persistence.

The only notable Operator caveat is Sequence drag reorder flakiness in manual browser use, which should receive a focused interaction polish pass after the shared visual language work.
