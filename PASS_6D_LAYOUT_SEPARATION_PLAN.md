# Pass 6D - Layout Separation Plan

## 1. Summary

This pass consolidates the surface inventory and browser planning from Passes 6A, 6B, and 6C into a layout direction plan.

The next implementation work should not start with a broad redesign. It should separate the mental jobs of Designer and Operator first:

- Designer should become simple, visual, beautiful, and canvas-first.
- Operator should become rundown-first, fast, deliberate, and confidence-first.
- Output should remain strict Program-only.

This pass does not implement a visual browser, change layout, move UI blocks, or alter model behavior.

## 2. Product thesis

Canva for editing. Deko for operating.

GFX Studio should inherit the useful strengths of both inspirations without copying either one literally. Designer should feel approachable and creative. Operator should feel fast, precise, and safe under live-show pressure.

## 3. Key decisions from 6A-6C

Recent planning established several important decisions:

- Designer and Operator have different jobs even when they use the same saved graphics.
- A visual browser is likely the bridge between creative source assets and live show control.
- The browser should not be over-shared too early.
- Shared model and render helpers are good.
- Shared UI is risky because it can flatten two different mental models into one compromised component.
- Designer answers: "What graphic do I want to edit?"
- Operator answers: "What graphic is next in the show?"
- Diagnostics and Reset Session are development scaffolding, not central human workflow.
- Rundown Management is useful but currently too close to live operation controls.
- Live Controls should become more prominent and easier to find.

## 4. Shared model, divergent UI

Saved graphics, assets, render helpers, and snapshot rules can remain shared model concepts.

The UI should diverge:

- Designer browser is creative document navigation.
- Operator rundown is show-control sequencing.
- Designer cards should feel like editable graphic files.
- Operator rows should feel like ordered live cues.

The same saved graphic can appear in both places, but the user's intent differs. In Designer, opening a card means edit the source graphic. In Operator, selecting a row means prepare for live operation. These should not be represented by one premature shared visual component.

Good sharing:

- Data normalization.
- Saved graphic CRUD helpers.
- Render helpers.
- Snapshot isolation helpers.
- Small formatting/view-model utilities.

Risky sharing:

- A single card/list component used for both Designer graphics and Operator rundown rows.
- Shared labels that blur "open/edit" and "load/take."
- Shared action menus that expose Operator controls in Designer or Designer controls in Operator.

## 5. Designer layout target

Designer should move toward a simple, visual, canvas-first creative workspace.

Target direction:

- A prominent visual graphic/file browser.
- Current saved graphic select and CRUD controls replaced by graphic cards over time.
- Central canvas with the open graphic clearly identified.
- Layer controls and inspector supporting the canvas, not dominating it.
- Asset/image handling presented as creative tooling.
- Diagnostics moved out of the main creative path.
- Reset Session demoted or hidden behind development/debug affordances.

Designer should not include Preview/Program burden. It should not show Take, Read Next, Clear Program, Clear Preview, Program status, or Operator keyboard help.

## 6. Operator layout target

Operator should move toward a Deko-inspired rundown-first live surface.

Target direction:

- Rundown list as the primary show-control surface.
- Preview and Program always obvious.
- Selected row, Preview-loaded row, and Program-live row clearly distinguishable.
- Live Controls promoted and visually connected to Preview/Program confidence.
- Read Next, Load, Take, Clear Preview, and Clear Program grouped by live intent.
- Keyboard help visible but compact.
- Rundown Management retained but visually secondary.
- Diagnostics demoted or moved behind an advanced/debug affordance.
- Legacy fast-action saved graphic rows treated as temporary scaffolding.

Operator should not expose layer editing, font controls, creative asset upload, or Designer inspector controls as primary live workflow.

## 7. Output constraints

Output remains the strict renderer.

Output should show:

- Program only.
- Empty/blank output when Program is clear.
- No chrome.
- No Preview.
- No helper UI.
- No editing handles.
- No diagnostics.
- No keyboard help.
- No Designer or Operator controls.

Output must stay suitable for OBS, Wirecast, or other browser-source use.

## 8. Designer browser implementation strategy

The first Designer browser implementation should be modest and safe.

Recommended approach:

- Start from saved graphics, not projects.
- Replace or augment the current Saved Graphics select with graphic cards.
- Card click opens the graphic in Designer only.
- Cards should support New, Duplicate, Rename, and Delete using existing actions.
- Cards should show the open/current graphic state.
- Cards should not mutate Operator selection, Preview, Program, or Output.
- Mini previews are important, but can be deferred if they create rendering risk.

The first pass can use simple visual cards with names and metadata. Thumbnails can come later once the render path is well-contained and tested.

## 9. Operator rundown implementation strategy

The Operator already has a real rundown model and rows. The next Operator work should clarify layout rather than add more power.

Recommended approach:

- Make the rundown the dominant Operator list.
- Keep row selection separate from Preview loading.
- Keep Row Load and Read Next as explicit Preview-only actions.
- Preserve Enter as the only normal Program transition.
- Keep management controls available but visually secondary.
- Eventually remove or fold away legacy fast-action saved graphic rows once the rundown fully owns show control.

Do not implement direct-to-Program behavior until safe mode has a stronger layout and the risks are explicit.

## 10. Diagnostics and Reset Session strategy

Diagnostics are helpful for development, but they are not central to the human workflow.

Recommended direction:

- Move diagnostics toward a dev/debug-only presentation.
- Consider a collapsed details/advanced/debug section.
- Prefer terminal/debug command paths for deeper diagnostics.
- Keep visible production UI focused on user decisions and confidence.
- Demote Reset Session heavily.

Reset Session is useful during development, but it is strange and potentially dangerous as a production concept. If it remains visible, it should not sit beside core creative or live-show actions.

## 11. Rundown vs Rundown Management strategy

Rundown and Rundown Management are related but not identical.

Rundown:

- Live show order.
- Selection.
- Preview-loaded state.
- Program-live state.
- Missing/unavailable state.
- Load and Read Next flow.

Rundown Management:

- Add saved graphics.
- Remove items.
- Duplicate items.
- Move items up/down.
- Repair or organize show order.

The two are currently too close visually. Do not remove management yet, but demote it. A collapsed "Edit Rundown" area is likely the best near-term direction. Long-term, some management may move into row-level menus or an edit mode.

## 12. Live Controls promotion strategy

Live Controls should be promoted because they represent the central on-air contract.

Core live actions:

- Load selected row to Preview.
- Read Next to Preview.
- Take Preview to Program.
- Clear Preview.
- Clear Program.

Recommended direction:

- Place Live Controls closer to Preview/Program monitors.
- Make Take easy to find without making accidental clicks likely.
- Keep Clear Program visually more guarded than routine actions.
- Keep Read Next visually tied to the rundown and Preview.
- Avoid placing destructive controls too close to routine actions without hierarchy.

Live Controls should help the operator answer: "What will happen if I press Enter or click Take?"

## 13. Mini preview / thumbnail strategy

Mini previews are important, especially for the Designer browser.

Recommended direction:

- Do not let thumbnail work block the first browser foundation.
- Begin with simple cards if thumbnail rendering is risky.
- Add thumbnails only when they can reuse render helpers safely.
- Ensure thumbnails do not show editing handles.
- Ensure thumbnails do not imply live Output.
- Consider thumbnail cache or preview metadata later.

Operator thumbnails may be useful eventually, but rows and show-order clarity matter more than large visual cards for live operation.

## 14. What to demote

Demote:

- Session Diagnostics in Designer.
- Session Diagnostics in Operator.
- Reset Session in all normal user workflows.
- Legacy fast-action saved graphic rows in Operator.
- Rundown Management visual weight.
- Placeholder direction copy.
- Any debug/status information that does not support a user's immediate creative or live decision.

Demotion does not require deletion. It means less visual weight, collapsed placement, debug-only access, or movement away from the core path.

## 15. What to promote

Promote:

- Designer canvas.
- Designer saved graphic browser/cards.
- Open/current graphic identity.
- Designer layer and style tools only when they support the active canvas task.
- Operator rundown.
- Operator Preview/Program monitors.
- Operator Live Controls.
- Read Next as Preview-only.
- Selected, Preview-loaded, Program-live, and missing states.
- Keyboard confidence cues.

Promotion should make the product easier to understand without adding new features.

## 16. What not to build yet

Do not build yet:

- Full visual browser implementation.
- Thumbnails if they complicate the first browser pass.
- Drag-and-drop.
- Project persistence.
- Direct-to-Program / Read Program.
- New keyboard shortcuts.
- Macro execution.
- Playlist automation.
- Full shared Designer/Operator browser component.
- Large visual redesign.
- Output debug overlays.

The next implementation should be a controlled layout/browser foundation, not a leap into more live power.

## 17. Proposed Pass 6E

Recommended Pass 6E: Diagnostics and Reset Demotion.

Scope:

- Move visible diagnostics out of the main Designer and Operator workflow.
- Hide diagnostics behind a compact details/advanced/debug section, or demote them visually.
- Demote Reset Session so it no longer competes with creative or live controls.
- Preserve all behavior.
- Keep tests focused on render safety and command availability.

Why this first:

Diagnostics and Reset Session are visible scaffolding. Removing their visual dominance will immediately clarify both surfaces without introducing browser-card complexity.

## 18. Proposed Pass 6F

Recommended Pass 6F: Designer Saved Graphics Card Browser Foundation.

Scope:

- Add the first Designer visual graphic browser using saved graphics.
- Use simple cards first.
- Show current/open graphic state.
- Support existing New, Rename, Duplicate, and Delete behavior.
- Keep card click Designer-only.
- Do not add thumbnails unless simple and safe.
- Do not affect Operator, Preview, Program, or Output.

This pass should make Designer feel more like a creative file workspace while preserving the existing model.

## 19. Risks and open questions

Risks:

- Moving too much UI at once could break a working architecture.
- Shared browser UI could blur Designer and Operator responsibilities.
- Thumbnail rendering could create performance or semantic confusion.
- Hiding diagnostics too aggressively could slow development.
- Keeping legacy Operator fast-action rows too long may confuse the rundown-first model.
- Promoting Live Controls without hierarchy could make destructive controls feel too easy.

Open questions:

- Should diagnostics be hidden globally or only in production-ish surfaces?
- Should Reset Session remain visible anywhere outside debug mode?
- Should Rundown Management become collapsed immediately?
- Should Live Controls move above, beside, or between Preview and Program monitors?
- Should the first Designer cards include mini previews or defer them?
- When should legacy fast-action saved graphic rows be removed?
- Should Program-live indicators appear in Designer at all, or stay Operator-only?

## 20. Final recommendation

Proceed in small layout-clarity passes before adding new power.

Recommended sequence:

1. Demote diagnostics and Reset Session.
2. Add a simple Designer saved graphics card browser.
3. Clarify Operator layout around rundown, Preview/Program, and Live Controls.
4. Revisit thumbnails once browser behavior is stable.
5. Remove or fold away legacy Operator fast-action saved graphic rows.

This sequence preserves the strong architecture already built while making the app feel less like scaffolding and more like a real creative/live graphics product.
