# Pass 10K - Rehearsal Checklist and Beta Gaps

## Purpose

Pass 10K is a pre-gateway checkpoint for the current single-session prototype. Use this checklist to verify the current Designer -> Operator -> Output workflow before starting 11A Local Project/Show Gateway planning.

The rehearsal should verify:

- Designer -> Operator -> Output handoff.
- Manual `.gfxproject.json` import/export.
- Project naming.
- Designer Include in Show metadata.
- Preview/Program snapshot safety.
- Output Program-only rendering.
- Remaining UI/UX gaps that should feed 11A/11B gateway work.

This pass does not depend on login, backend storage, auth, cloud assets, dashboard routing, OGraf, AI, widgets, or animation runtime.

## Setup

Assumptions:

1. Run `npm start`.
2. Open Designer: `http://localhost:8000/?view=designer&session=rehearsal&reset=1`
3. Open Operator: `http://localhost:8000/?view=operator&session=rehearsal`
4. Open Output: `http://localhost:8000/?view=output&session=rehearsal`
5. Use separate browser windows or tabs. An OBS/browser-source check can be added later, but browser-only is enough for this checklist.
6. Start from a clean/default session or use Reset Session before the rehearsal.
7. Confirm `git status --short archive/sports-timer-prototype` is empty before and after the pass.

Do not depend on real backend/auth/storage. The current project workflow is manual file import/export only.

## Rehearsal scorecard

| Area | Pass/Fail | Notes | Follow-up issue/sprint |
| --- | --- | --- | --- |
| App launch |  |  |  |
| Designer basics |  |  |  |
| Designer graphics tray |  |  |  |
| Include in Show |  |  |  |
| Project naming |  |  |  |
| Import/export |  |  |  |
| Operator sequence |  |  |  |
| Preview/Program snapshot behavior |  |  |  |
| Output renderer |  |  |  |
| Designer -> Operator -> Output handoff |  |  |  |
| Known risks |  |  |  |
| Gateway readiness |  |  |  |

## Rehearsal script

### A. App launch and surface routing

1. Start the app with `npm start`.
2. Open Designer.
3. Open Operator.
4. Open Output.
5. Confirm Output has no topbar/chrome.

Expected:

- Designer shows the left rail, canvas, and bottom Graphics tray.
- Operator shows Preview/Program, live controls, and Sequence/Add Graphic workflow.
- Output shows only the Program render root or empty output.

### B. Project naming

1. Rename the project in Designer.
2. Confirm the name appears in Designer.
3. Open or refresh Operator and confirm the same project name appears.
4. Rename the project in Operator.
5. Confirm Designer sees the updated name after session update/render.

Expected:

- Project name updates metadata only.
- Saved graphics, assets, sequence, Preview, and Program are not changed by rename.
- Output has no project-name control.

### C. Designer creation/editing

1. Use Text, Rectangle, Strip, Pill, Badge, and Star creation buttons.
2. Select layers.
3. Use contextual toolbar fields.
4. Move, resize, and rotate a layer if supported.
5. Verify Designer edits do not alter already-loaded Preview/Program snapshots.

Expected:

- Layers appear in the active saved graphic.
- Layer list updates.
- Inspector/toolbar show relevant controls.
- Live Preview/Program snapshots remain isolated unless the Operator reloads/takes.

### D. Graphics tray

1. Create a new graphic.
2. Rename it.
3. Duplicate it.
4. Delete one non-last graphic.
5. Try to delete the last remaining graphic if possible.

Expected:

- New graphic becomes active.
- Rename, duplicate, and delete work.
- Last graphic cannot be deleted.
- Bottom tray remains usable.
- Operator/Output do not show the Designer tray.

### E. Include in Show

1. Toggle Include in Show on/off on a saved graphic.
2. Confirm card visual state updates.
3. Confirm toggle does not change Preview/Program/Output.
4. Confirm Operator Add Graphics still remains unfiltered for now.

Expected:

- Include in Show is currently saved graphic metadata only.
- It is preserved for export/import.
- It does not currently mutate Operator Sequence or filter Add Graphics.
- Operator filtering is intentionally deferred until beta feedback.
- WIP graphics should not leak later, but no Operator filter exists in this current prototype.

### F. Image upload and Image Bin

1. Upload a supported image.
2. Confirm it appears on canvas.
3. Confirm it appears in Image Bin.
4. Add the image again from Image Bin.
5. Try an unsupported image type or too-large file if practical.

Expected:

- JPG/PNG/WebP are accepted.
- Reusable image asset appears in Image Bin.
- Invalid images fail safely.
- Missing/unsupported cases do not break Designer.

### G. Operator sequence

1. In Operator, add graphics to Sequence.
2. Collapse/expand Sequence.
3. Collapse/expand Add Graphic.
4. Reorder sequence rows.
5. Select a row.
6. Load row to Preview.
7. Use Next.
8. Use Take.
9. Use Swap.
10. Clear Preview.
11. Clear Program.
12. Clear Both.

Expected:

- Sequence rows are saved references to graphics.
- Preview and Program are snapshots.
- Take moves the Preview snapshot to Program.
- Output follows Program only.
- Clear actions affect runtime state only.
- Sequence remains durable project data.

### H. Designer -> Operator -> Output handoff

1. Design or edit a graphic.
2. Optionally mark it Include in Show. This is metadata only in the current prototype.
3. Switch to Operator.
4. Use Operator Add Graphic to add it to Sequence.
5. Load it to Preview.
6. Take it to Program.
7. Confirm Output renders Program.
8. Return to Designer and edit the saved graphic.
9. Confirm Output does not change until Operator reloads/takes a new snapshot.

Expected:

- Designer edits do not live-mutate Program.
- Include in Show does not automatically add graphics to Sequence or filter Add Graphics yet.
- Operator explicitly controls what reaches Output.
- Output is Program-only.

### I. Project export

1. Rename project.
2. Create/rename/duplicate graphics.
3. Toggle Include in Show on at least one graphic.
4. Add an image asset if practical.
5. Build a Sequence.
6. Load Preview and Take Program.
7. Export Project.

Expected:

- Filename follows project name.
- JSON includes saved graphics, assets, brand, sequence, `includeInShow`, and project name.
- JSON excludes Preview/Program/Output runtime state.
- Export does not mutate the current session.

### J. Project import

1. Import the exported project.
2. Confirm project name restored.
3. Confirm graphics restored.
4. Confirm Include in Show restored.
5. Confirm image asset restored if included.
6. Confirm Sequence restored.
7. Confirm Preview and Program are cleared.
8. Confirm Output is empty until Operator Takes again.
9. Try malformed JSON import.

Expected:

- Import safely replaces durable project/session seed.
- Preview/Program clear on import.
- Invalid import fails safely and does not mutate session.

### K. Output renderer

1. Confirm Output is empty with no Program.
2. Take a Program graphic.
3. Confirm Output renders Program.
4. Clear Program.
5. Confirm Output clears.
6. Confirm Output has no topbar, controls, diagnostics, Designer tray, or project file controls.

Expected:

- Output remains a clean encoder-facing Program surface.

### L. Known risks and UX gaps

Record observed gaps here. Seed list:

- Direct canvas text edit focus edge case.
- Text wrapping, line-height, and overflow may need polish.
- Badge/circle constraints and pill distinction.
- Topbar project status must stay bounded so it never crowds Designer/Operator/Output navigation.
- Imported projects must restore an immediately operable Operator Sequence while clearing Preview/Program.
- Include in Show checkbox visual polish remains native/minimal for now.
- Drag/drop reorder consistency.
- No undo/redo yet.
- No arrow-key nudge yet.
- No shift-select/multi-select yet.
- No graphics tray drag reorder yet.
- Graphics tray should eventually become a wrapping bin/grid or project file manager.
- Layer rename/duplicate remains future polish.
- No rendered thumbnails yet.
- Image Bin delete not implemented.
- No real persistence/autosave/backend/auth yet.
- No project/show dashboard yet.
- No sports widgets, chat widgets, leaderboards, goals, livestream widgets, or animations yet.
- No OGraf adapter yet.
- No AI-generated editable graphics yet.

These are not failures unless they block the rehearsal.

### M. Gateway readiness decision

Ready for 11A Local Project/Show Gateway Plan if:

- Designer -> Operator -> Output rehearsal passes.
- Import/export passes.
- Project naming passes.
- Runtime safety holds.
- Known gaps are documented and non-blocking.

Not ready if:

- Output leaks UI.
- Import/export corrupts project data.
- Designer edits mutate Program unexpectedly.
- Operator cannot reliably Take/Clear.
- Runtime Preview/Program is accidentally persisted/restored.

## Recommended follow-up

If 10K rehearsal passes:

- 11A Local Project/Show Gateway Plan.
- 11B Local Project/Show Gateway UI prototype.

If 10K rehearsal finds UX blockers:

- Create focused 10L/10M hardening passes before gateway.

Backend stack and dev/staging/prod planning should come after the local gateway shape is clear. Widgets should come after project/show boundaries are stable.

## Final note

Use this checklist as a repeatable manual QA script. Capture pass/fail notes and convert only blocking findings into focused hardening passes. Do not use this rehearsal as permission to start auth, backend, dashboard, OGraf, AI, widgets, or animation work.
