# Pass 8A - Operator Sequence/Rundown Layout Plan

## 1. Summary

This pass plans the next Operator layout direction after the Designer checkpoint. It does not implement a new layout, add controls, change reducer behavior, move UI blocks, or alter Designer or Output.

The Operator should move toward a Preview/Program-first live surface with a bottom Sequence/Rundown manager. This manager should merge the current Source Graphics and Rundown Management concepts into one Deko-inspired show-order workflow.

The goal is not to copy Deko literally. The goal is to inherit the operator confidence that comes from clear Preview, clear Program, deliberate Take, fast keyboard flow, and reliable sequence management.

## 2. Product thesis

Canva for editing. Deko for operating.

Designer is where graphics are created and edited. Operator is where graphics are staged, sequenced, and taken live. Output remains a clean Program-only renderer.

The Operator surface should not feel like a creative editor with live buttons attached. It should feel like a live-control desk: fast, glanceable, deliberate, and hard to operate accidentally.

## 3. Operator principle

We are not rebuilding Deko. We are inheriting the live-show operator confidence, speed, Preview/Program discipline, keyboard muscle memory, and sequence-management logic that made Deko powerful.

Operator should help a live user answer:

- What is selected in the show order?
- What is staged in Preview?
- What is live in Program?
- What will Take do?
- What will Read Next do?
- Is Output safe?

Operator should preserve the safe contract:

- Row selection does not load Preview.
- Read Next loads Preview only.
- Load loads Preview only.
- Take copies Preview into Program.
- Program changes only through explicit live actions.
- Output renders Program only.

## 4. Current Operator layout

Current Operator concepts include:

- Preview monitor.
- Program monitor.
- Live Controls.
- Rundown rows.
- Source Graphics.
- Rundown Management.
- Keyboard shortcuts.
- Read Next.
- Take.
- Clear Preview.
- Clear Program.
- Demoted diagnostics/debug.

This is functionally strong, but the mental model is still split. Source Graphics and Rundown Management appear as separate areas even though both are part of building and operating one show order.

## 5. Current pain points

The current Operator layout has several frictions:

- Preview and Program are important, but they do not yet fully dominate the surface.
- Live Controls are functional but should feel more physically tied to Preview/Program operation.
- Source Graphics reads like a separate live surface instead of a source browser for building the rundown.
- Rundown Management reads like a separate editing panel instead of part of the rundown workflow.
- Row operation and row management are visually adjacent but not yet unified.
- Future features such as transitions and animations do not have an obvious home.
- The current layout does not yet communicate "sequence manager" as the Operator center of gravity.

These are layout and hierarchy problems, not model problems.

## 6. Key new paradigm

The new Operator paradigm should be:

- Preview/Program are the core live operation.
- Live Controls sit close to Preview/Program.
- The left rail holds live action tools and compact status/help.
- The bottom card becomes the Sequence/Rundown manager.

The bottom Sequence/Rundown card should own:

- Browsing saved graphics for show use.
- Adding saved graphics to the rundown.
- Ordering and managing rundown rows.
- Selecting rows.
- Loading rows to Preview.
- Showing selected, Preview-loaded, Program-live, and missing states.

Source Graphics and Rundown Management should merge into this single bottom workflow over time.

## 7. Preview/Program target layout

Preview and Program should dominate the Operator surface.

Target direction:

- Preview and Program monitors should be large, paired, and always visible.
- Preview should clearly show what is staged.
- Program should clearly show what is live.
- Empty states should be calm and explicit.
- Program should continue to feel protected.
- Output should remain Program-only.

The user should not have to scan side panels to understand live state. The monitors should answer the most important live questions immediately.

## 8. Live Controls target layout

Live Controls should remain close to Preview/Program and should be organized by live intent.

Recommended control grouping:

- Load selected to Preview.
- Read Next to Preview.
- Take Preview to Program.
- Future Swap.
- Clear Preview.
- Clear Program.

Take remains the main Program transition and should be the most prominent live action. Clear Program should remain visually guarded. Read Next should feel connected to the rundown and Preview, not to Program.

Future Swap should sit near Take but remain visually distinct because its behavior is different.

## 9. Bottom Sequence/Rundown card concept

The bottom card should become the Operator's Deko-like sequence manager inheritance.

It should not be a literal Deko clone. It should be a modern browser-based sequence manager that supports:

- Ordered show rows.
- Row numbers or keyboard slots.
- Selected state.
- Preview-loaded state.
- Program-live state.
- Missing source state.
- Add-to-rundown source browsing.
- Row management.
- Compact live-operation controls where appropriate.

The bottom position matters because it lets Preview/Program stay visually dominant while still keeping show order visible and fast to scan.

Open question: should the bottom card appear below Preview/Program in the current layout? The recommended answer is yes for the next implementation pass, as long as it remains height-conscious and does not bury rows below the fold.

## 10. Source Graphics + Rundown Management merge strategy

Source Graphics and Rundown Management should become one workflow.

Current Source Graphics job:

- Show saved Designer graphics that can be used in the show.
- Add or load graphics from source.

Current Rundown Management job:

- Add saved graphics to the rundown.
- Remove rundown items.
- Duplicate rundown items.
- Move items up/down.

Future merged job:

- Build and operate a show sequence from Designer saved graphics.

Recommended merge strategy:

- Move saved graphic source browsing into the bottom Sequence/Rundown card.
- Treat source graphics as "Add to rundown" candidates, not live rows.
- Move structural management into row-level actions, a compact toolbar, or an edit mode.
- Keep live row actions visually distinct from structural row actions.
- Collapse or demote structural actions during live operation if needed.

This should preserve all existing behavior while making the mental model simpler.

## 11. Sequence/Rundown row behavior

Rows should remain the primary show-control unit.

Each row should eventually communicate:

- Row number or hotkey slot.
- Rundown item label.
- Source graphic name.
- Selected state.
- Preview-loaded state.
- Program-live state.
- Missing/unavailable state.
- Load-to-Preview action.
- Optional row actions for duplicate/remove/move.

Important state rules:

- Selected means the operator's focus.
- Preview-loaded means staged.
- Program-live means currently on air.
- Missing means source cannot be loaded safely.

A row can be selected without being in Preview. A row can be in Preview without being live. A row can be live while another row is selected or staged.

Management controls may be row-level controls, a toolbar, or an edit mode. The preferred near-term direction is compact row-level or toolbar actions inside the bottom card, with a later edit-mode option if the interface gets too dense.

## 12. Future pill tabs: Sequences, Transitions, Animations

The bottom card should leave room for future pill tabs:

- Sequences.
- Transitions.
- Animations.
- Future modes.

Only Sequences/Rundown matters now.

Recommended approach:

- Plan the bottom card so tabs can be added later.
- Do not add inactive fake tabs unless they help orientation without implying functionality.
- Do not implement transitions or animations in the near-term layout pass.
- Keep future tabs visually subordinate to the active sequence workflow.

The first implementation can call the active area "Sequence" or "Rundown" while preserving current product language. "Sequences" may become the broader container name later.

## 13. Swap button concept

Swap should be added later beside Take.

Behavior:

- Take copies Preview into Program.
- Swap exchanges Preview and Program.

Swap is useful for live operation, especially quick reversions and A/B live workflows. It is also riskier than Take because it changes both live states at once.

Recommended direction:

- Do not add Swap in Pass 8B unless the model/test surface is explicitly scoped.
- Place Swap near Take when added.
- Keep Swap visually distinct from Take.
- Add tests for Preview/Program exchange, Output behavior, keyboard suppression, and empty-state handling.
- Do not bind Swap to a keyboard shortcut until the button behavior is proven.

## 14. Keyboard implications

Current safe keyboard behavior should remain:

- Number keys select rundown rows.
- Arrow keys move selection.
- `L` loads selected to Preview.
- `N` reads next to Preview.
- Enter takes Preview to Program.
- Escape clears Preview.
- Shift+Delete or Shift+Backspace clears Program.

Layout changes should make these shortcuts easier to learn, not change them prematurely.

Future keyboard questions:

- Should Swap get a shortcut?
- Should sequence tabs get shortcuts?
- Should edit mode suppress live shortcuts?
- Should row management shortcuts exist?
- Should missing rows be skipped by keyboard Read Next or block safely?

Keyboard suppression must continue for input, textarea, select, contenteditable, rename fields, Designer text editing, and any future row-edit controls.

## 15. What not to build yet

Do not build these in the planning pass:

- New Operator layout implementation.
- Swap.
- Transitions.
- Animations.
- Direct-to-Program / Read Program.
- Fast Action Keyboard direct-air mode.
- Template or widget browsing.
- Thumbnails.
- Drag-and-drop rundown reordering unless separately scoped.
- Major model or reducer changes.
- Designer changes.
- Output changes.

Direct-to-Program remains deferred and guarded. It may become a future fast mode, but safe Preview/Program discipline should come first.

## 16. Proposed Pass 8B

Proposed Pass 8B: Operator layout foundation.

Recommended scope:

- Reshape Operator markup/CSS so Preview and Program dominate.
- Place Live Controls close to Preview/Program.
- Introduce a bottom Sequence/Rundown card.
- Move current rundown rows into that bottom card.
- Keep Source Graphics and Rundown Management behavior available, but visually merge or place them inside the bottom workflow if low risk.
- Preserve all existing reducer/model behavior.
- Preserve all keyboard behavior.
- Preserve Program-only Output.

Tests for Pass 8B should focus on render order, live controls availability, row behavior, keyboard behavior, and Preview/Program isolation.

## 17. Proposed Pass 8C

Proposed Pass 8C: Source/Rundown merge hardening.

Recommended scope:

- Make saved Designer graphics appear as add-to-rundown sources inside the bottom card.
- Move or simplify add/remove/duplicate/move controls into the Sequence/Rundown workflow.
- Clarify row states for selected, Preview-loaded, Program-live, and missing.
- Consider a compact edit mode if structural controls feel too busy.
- Keep Read Next Preview-only.
- Keep Take as the only Program transition.
- Keep Swap deferred unless Pass 8B reveals an obvious safe slot.

Tests for Pass 8C should focus on source-to-rundown add flow, row management, missing states, and continued Operator safety.

## 18. Risks and open questions

Open questions:

- Should the bottom card appear below Preview/Program in the current layout?
- What stays in the Operator left rail after the bottom card exists?
- Should Live Controls live between monitors, under monitors, or in the left rail?
- Where should Load, Read Next, Take, Swap, Clear Preview, and Clear Program live?
- Should Source Graphics become an Add-to-Rundown browser inside the bottom card?
- Should Rundown Management be row-level controls, a toolbar, or an edit mode?
- Should management controls be hidden or collapsed during live operation?
- How should selected, Preview-loaded, Program-live, and missing states appear?
- How should keyboard shortcuts map after layout changes?
- How should future Sequences, Transitions, and Animations tabs be introduced without overbuilding now?

Risks:

- A bottom card can become too short if Preview/Program consumes all vertical space.
- Too many row actions can make the rundown feel like a spreadsheet instead of a live show list.
- Hiding management controls can make show setup harder.
- Showing management controls during live operation can increase risk.
- Adding future tab affordances too early can imply features that do not exist.
- Swap can be dangerous if it is introduced before Preview/Program state rules are visually obvious.

## 19. Tests needed later

Future implementation passes should test:

- Preview and Program render as the dominant Operator monitors.
- Live Controls remain available and functional.
- Bottom Sequence/Rundown card renders.
- Rundown rows render inside the bottom card.
- Source graphics/add-to-rundown controls remain available if moved.
- Rundown management controls remain available if moved.
- Row selection does not load Preview.
- Row Load loads Preview only.
- Read Next loads Preview only.
- Enter/Take changes Program.
- Clear Preview and Clear Program still work.
- Keyboard shortcuts still work.
- Missing rundown sources remain safe and visible.
- Selected, Preview-loaded, and Program-live states render distinctly.
- Output remains Program-only.
- Designer behavior remains unchanged.
- Archive remains untouched.

If Swap is later implemented, tests should cover:

- Preview and Program exchange.
- Empty Preview or Program cases.
- Output follows the new Program after Swap.
- Swap does not mutate saved Designer graphics.
- Swap keyboard behavior only if a shortcut is added.

## 20. Final recommendation

Proceed with Operator layout work in two implementation passes.

Pass 8B should create the visual foundation: Preview/Program dominance, Live Controls adjacency, and a bottom Sequence/Rundown card. It should preserve existing behavior and avoid adding Swap.

Pass 8C should merge Source Graphics and Rundown Management into the bottom Sequence/Rundown workflow more fully, with row states and management affordances clarified.

Swap should be planned as a later focused behavior pass after the new layout makes Preview and Program state unmistakable.

This direction keeps the three-surface architecture intact: Designer remains creative, Operator becomes more live-show confident, and Output remains Program-only.
