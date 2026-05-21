# Pass 6A - Surface Separation UI Inventory

## 1. Summary

GFX Studio has reached the point where the underlying architecture is stronger than the current interface shape. Designer, Operator, and Output are technically separate, but the browser UI still carries scaffolding from the build-up phase. Before adding more live-operation power or a visual browser, the product needs a clear inventory of which controls belong to each surface and which controls are temporary bridges.

This pass is planning-only except for lightweight semantic markup labels. It does not redesign the UI, change reducer behavior, or implement the visual file browser.

## 2. Product thesis

Canva for editing. Deko for operating.

GFX Studio should feel approachable and visual when creating graphics, and fast, confident, and deliberate when taking graphics to air. The goal is not to rebuild Deko literally. The goal is to inherit the operator confidence, speed, Preview/Program discipline, and show-control nuance that made Deko compelling.

## 3. Surface principles

Designer is a creative workspace. It should be canvas-first, Canva-like, and focused on creating, editing, duplicating, styling, and organizing saved graphics. It should not require the user to understand Preview, Program, Take, Clear, or live output risk.

Operator is a live show-control workspace. It should be rundown-first, Deko-inspired, and focused on show order, selection, Load, Read Next, Take, Clear, keyboard confidence, and Preview/Program awareness. It should not expose layer editing, font controls, asset styling, or creative inspection.

Output is a renderer. It should show Program only. It should have no chrome, editing handles, helper text, Preview state, debug controls, or ambiguity. It must stay suitable for OBS, Wirecast, or a browser-source ingest.

## 4. Current Designer responsibilities

- Own saved graphics as editable source documents.
- Create, rename, duplicate, and delete saved graphics.
- Edit text, rectangle, and image layers.
- Adjust font family, size, weight, style, alignment, colors, bounds, image fit, opacity, and layer order.
- Drag and resize layers on the canvas.
- Upload image assets with supported MIME and size validation.
- Maintain the active design graphic separately from Operator selected rundown item, Preview, and Program.

## 5. Current Operator responsibilities

- Show saved graphics and rundown rows.
- Select rundown rows without loading Preview.
- Load selected or explicit rundown rows to Preview.
- Read Next to Preview by button or `N`.
- Take Preview to Program by button or Enter.
- Clear Preview and Program safely.
- Manage rundown rows: add saved graphic references, remove, duplicate, move up, and move down.
- Show Preview and Program status.
- Preserve Output as Program-only.

## 6. Current Output responsibilities

- Render `Program` only through the Output render state.
- Stay blank/empty when Program is clear.
- Avoid all Designer and Operator UI.
- Avoid Preview leakage.

## 7. Designer UI inventory

Current Designer surface:

- Topbar and surface navigation.
- Introductory Designer panel.
- Session Diagnostics panel with reset.
- Saved Graphics panel:
  - Active graphic select.
  - Name input.
  - New, Rename, Duplicate, Delete.
- Layers panel:
  - Add Text.
  - Add Rectangle.
  - Upload Image.
  - Upload status.
  - Layer list.
- Inspector panel:
  - Layer text/content controls.
  - Position and bounds controls.
  - Font and style controls.
  - Shape/image controls where applicable.
  - Layer ordering controls.
- Canvas workspace:
  - Canvas help copy.
  - Large editable stage preview with drag/resize handles.

New semantic labels added in this pass:

- `data-surface-section="designer-direction"`
- `data-surface-section="designer-library"`
- `data-surface-section="designer-layer-controls"`
- `data-surface-section="designer-inspector"`
- `data-surface-section="designer-canvas"`
- `data-surface-section="session-diagnostics"`

## 8. Operator UI inventory

Current Operator surface:

- Topbar and surface navigation.
- Graphic Bin panel:
  - Saved graphic select.
  - Load to Preview.
  - Read Next.
  - Rundown rows with selected, Preview, Program, and missing-source state.
  - Row Load controls.
  - Rundown Management controls:
    - Add Saved Graphic to rundown.
    - Duplicate selected rundown item.
    - Remove selected rundown item.
    - Move Up.
    - Move Down.
    - Helper copy for unavailable actions.
  - Legacy fast-action saved graphic rows.
  - Shortcut help.
- Live Controls panel:
  - Take.
  - Clear Preview.
  - Clear Program.
  - Reset Session.
- Session Diagnostics panel.
- Preview monitor:
  - Status.
  - Rendered Preview snapshot.
- Program monitor:
  - Status.
  - Rendered Program snapshot.

New semantic labels added in this pass:

- `data-surface-section="operator-graphic-bin"`
- `data-surface-section="operator-rundown"`
- `data-surface-section="operator-rundown-management"`
- `data-surface-section="operator-fast-actions"`
- `data-surface-section="operator-shortcuts"`
- `data-surface-section="operator-live-controls"`
- `data-surface-section="operator-preview"`
- `data-surface-section="operator-program"`

## 9. Output UI inventory

Current Output surface:

- A single output render root.
- Program graphic render when Program exists.
- Empty output when Program is clear.
- No topbar.
- No panels.
- No Preview.
- No controls.

New semantic label added in this pass:

- `data-surface-section="output-program"`

## 10. Items that currently feel misplaced or confusing

- Designer has a placeholder introductory panel that reads like scaffolding rather than a mature creative workspace.
- Designer diagnostics and reset are useful while building, but they are not core creative tools.
- Designer saved graphics controls are functional but list/select based; they do not yet feel like a visual project or file browser.
- Operator still shows saved graphic fast-action rows even though the rundown is now the real show-control list. These rows are useful compatibility scaffolding but may confuse the distinction between source library and show order.
- Operator Graphic Bin combines saved-graphic selection, rundown display, rundown management, and shortcut help in one panel. Functionally correct, but mentally dense.
- Operator Rundown Management is a real capability, but it sits beside runtime show controls and should eventually feel like show preparation, not on-air triggering.
- Operator Session Diagnostics is useful for development, but a live operator needs only status that supports confidence and recovery.
- Reset Session appears in both Designer and Operator. It is useful now, but it is dangerous language for an operator-facing production UI.

## 11. Visual file browser concept

The visual file browser is likely the bridge between Designer and Operator, but it should not be one undifferentiated component from the user's perspective.

In Designer, the browser answers: "What graphics and projects can I open, edit, create, duplicate, and organize?"

In Operator, the browser/rundown answers: "What graphics are in this show order, what is selected, what is loaded to Preview, and what is next?"

The same saved graphics may feed both experiences, but the jobs differ. Designer browser is asset/project management. Operator rundown is show-control sequencing.

## 12. Designer browser job-to-be-done

The Designer browser should help a creative user:

- See projects/shows and saved graphics visually.
- Open a saved graphic for editing.
- Create a new graphic.
- Duplicate or rename a graphic.
- Delete or archive a graphic safely.
- Understand which graphic is currently open in the canvas.
- Manage graphic assets without thinking about live Preview or Program.

It should avoid live-control terms such as Take, Program, Read Next, and Clear Program.

## 13. Operator browser/rundown job-to-be-done

The Operator rundown should help a live user:

- See show order at a glance.
- Know the selected row.
- Know what is loaded in Preview.
- Know what is live in Program.
- Know whether the next source is missing.
- Select rows quickly.
- Load selected or next row to Preview.
- Take Preview to Program deliberately.
- Clear Preview/Program safely.
- Maintain keyboard confidence.

It should avoid layer editing, font styling, canvas handles, and asset-upload workflows.

## 14. Recommended Designer layout direction

Designer should move toward a canvas-first creative layout:

- Left or top visual browser for projects and graphics.
- Central large canvas.
- Compact layer list near the canvas.
- Right-side inspector for properties.
- Asset upload and library near creative tools.
- Saved graphic CRUD presented as file/project actions, not live graphic-bin actions.

The next Designer pass should make the current Saved Graphics panel feel more like a visual browser, but only after the model for project/show organization is clear.

## 15. Recommended Operator layout direction

Operator should move toward a rundown-first live layout:

- Rundown list as the primary left/center control surface.
- Preview and Program monitors always visible.
- Live controls near the monitors, not buried below diagnostics.
- Shortcut help compact and glanceable.
- Rundown management visually separated from on-air actions.
- Saved graphics source picker available, but secondary to show order.

The legacy fast-action saved graphic rows should eventually be removed or folded into the rundown once the Operator browser/rundown fully owns show order.

## 16. Recommended Output constraints

Output must remain strict:

- Program-only render state.
- No Preview.
- No surface nav.
- No controls.
- No diagnostic panels.
- No editing handles.
- No helper copy visible to production output.
- Transparent/clean background behavior must remain intentional.

Any future output overlay, debug, or calibration tooling should be opt-in and never part of the normal clean output URL.

## 17. What not to build yet

- Do not implement project persistence in this pass.
- Do not implement the visual file browser yet.
- Do not implement drag-and-drop rundown editing.
- Do not implement direct-to-Program or Read Program.
- Do not add new keyboard shortcuts.
- Do not add animation/effect sequencing.
- Do not redesign the full UI before the surface ownership is settled.
- Do not remove working Operator features until replacement flows are tested.
- Do not build around the archived sports timer prototype.

## 18. Proposed Pass 6B

Pass 6B should be a Designer layout planning and browser model pass.

Recommended scope:

- Define a Designer visual browser model for saved graphics and future projects/shows.
- Decide what metadata a graphic card needs.
- Decide what remains in the current Saved Graphics panel temporarily.
- Plan how create, duplicate, rename, delete, and open should feel in a visual browser.
- Keep this planning/model-oriented unless explicitly promoted to implementation.

Candidate title:

`Pass 6B - Designer Visual Browser Plan`

## 19. Proposed Pass 6C

Pass 6C should be an Operator rundown layout planning pass.

Recommended scope:

- Define how the Operator rundown should visually dominate the surface.
- Decide whether legacy fast-action saved graphic rows are removed, hidden, or folded into the rundown.
- Separate show preparation controls from live controls.
- Clarify monitor placement and status hierarchy.
- Preserve current keyboard and Preview/Program behavior.

Candidate title:

`Pass 6C - Operator Rundown Layout Plan`

## 20. Risks and open questions

- The visual browser could become too generic if shared too aggressively between Designer and Operator. Shared data and helper logic are sensible; shared user experience may not be.
- Removing legacy fast-action saved graphic rows too early could reduce manual testing coverage and operator confidence.
- Keeping diagnostics visible too long may make the product feel more like a prototype than a studio tool.
- Designer needs to become more visual without hiding precise layer controls that broadcast graphics require.
- Operator needs to become faster without introducing unsafe direct-to-air behaviors too soon.
- Project/show persistence must eventually clarify whether saved graphics, rundown items, and output state live in one local document or a server-owned show model.
- The file browser needs thumbnails eventually, which may require render caching or snapshot generation.
- Missing-source handling is currently safe, but the future browser should make missing references obvious before showtime.
