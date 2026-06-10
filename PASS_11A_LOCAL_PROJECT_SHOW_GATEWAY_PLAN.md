# Pass 11A - Local Project/Show Gateway Plan

## Summary

Pass 11A defines the local-only Project/Show Gateway before any gateway UI or persistence implementation.

The current app is a stable single-session prototype with strong Designer, Operator, and Output surfaces. The next evolution is not backend storage yet. It is a local gateway that lets the product rehearse opening, creating, importing, exporting, duplicating, renaming, and deleting Shows/Projects while preserving the existing `.gfxproject.json` Project schema boundary.

This is a planning model, not implementation.

## Product Thesis

Canva for editing. Deko for operating.

Designer creates and edits saved graphics. Designer decides what is included in a show. Operator sequences and operates graphics. Output renders Program only.

## Current Doctrine

- Designer creates and edits saved graphics.
- Designer `Include in Show` is currently metadata only.
- Operator sequences and operates graphics.
- Output renders Program only.
- WIP graphics should not leak into live operation.
- Designer edits must not leak into Operator Preview, Program, or Output.
- Operator Preview and Program are snapshots/runtime instances, not live references to Designer state.
- GFX Studio's internal editable model is the source of truth.
- Current `.gfxproject.json` is the internal GFX Studio Project format, not OGraf.
- OGraf remains a future adapter/export-import compatibility layer.
- Sports widgets, chat widgets, leaderboards, goals, animation runtime, OGraf, AI, backend/auth, and production deployment remain deferred.

## Purpose

The current app is a single-session browser prototype. Manual `.gfxproject.json` import/export exists, project names are visible/editable, and importing a Project clears Preview and Program while restoring an operable Operator Sequence.

The next product step should be a local Project/Show Gateway. This gateway should come before auth, backend, teams, workspaces, roles, deployment architecture, or multi-user collaboration.

The gateway should let us rehearse local show-management behavior:

- Create New Show.
- Import Show / Project File.
- Open Show.
- Duplicate Show.
- Export Show.
- Delete Show.
- Rename Show.
- Move from a Show card into Designer, Operator, or Output.

It should do this without committing prematurely to browser storage, server storage, authentication, billing, deployment workflow, or production asset storage.

## Product Framing

Use **Show** as the user-facing term.

Use **Project** as the internal schema/file-format term for now.

The current export extension remains `.gfxproject.json`.

Broadcasters are more likely to understand "Show" as the thing they open and operate: Friday Night Football, Sunday Service, Awards Night, Tournament Finals. The internal schema can remain Project until a deliberate rename is safe. The UI may say Show while the file/schema still says Project.

Recommended wording:

- UI: Create New Show, Import Show, Open Show, Export Show.
- File picker/help text: accepts `.gfxproject.json` Project files.
- Developer/schema docs: Project schema wraps saved graphics, assets, brand settings, and Operator Sequence data.

## Gateway IA

Future local gateway shape:

- Local Gateway
- Recent Shows
- Create New Show
- Import Show / Project File
- Open Show
- Duplicate Show
- Export Show
- Delete Show
- Rename Show

Open Show leads to:

- Designer
- Operator
- Output

The gateway should not become a live-control surface. It is a show/project entry point and local show list. Designer, Operator, and Output remain the working surfaces.

## Proposed Local Routes

Route options to compare:

Option A, current-query-router evolution:

- `/?view=gateway`
- `/?view=designer&project=projectId`
- `/?view=operator&project=projectId`
- `/?view=output&project=projectId`

Option B, future path router:

- `/projects`
- `/projects/:projectId/designer`
- `/projects/:projectId/operator`
- `/projects/:projectId/output`

Equivalent `/shows` routes may be better later if Show becomes the visible product language.

Recommendation for the local prototype:

- Keep the existing query-param router for now.
- Add a future `gateway` view when 11B is implemented.
- Use `projectId` or `showId` carefully and document the mapping.
- Avoid route churn until the gateway UI exists.
- Do not introduce path routing, auth redirects, or workspace/team URLs in 11B.

## Local Data Model

The local gateway model should wrap the existing Project schema rather than replace it.

Conceptual local-only gateway model:

```js
{
  gatewayVersion: 1,
  shows: [
    {
      id: "show-id",
      name: "Friday Night Football",
      updatedAt: 123,
      createdAt: 123,
      source: "local",
      project: { /* existing GFX Studio Project schema */ },
      summary: {
        savedGraphicCount: 12,
        includedGraphicCount: 8,
        sequenceItemCount: 6,
        assetCount: 3
      }
    }
  ],
  activeShowId: "show-id"
}
```

This model is conceptual only. It should not be implemented in 11A.

Gateway list data should contain durable Project/Show data and summaries. Runtime Preview, Program, Output render state, pointer gestures, selected layers, active text edit mode, and temporary clipboards should not live in gateway list data.

## Create New Show Behavior

Future behavior:

- Create a default Project/Show using the existing default session/project schema.
- Name can be edited.
- First saved graphic may be the default demo graphic or an empty lower third.
- Preview should start empty.
- Program should start empty.
- Output should be blank until Program is taken.
- Operator Sequence should start empty unless explicitly created from a template later.

Create New Show should produce durable saved graphics, assets, brand settings, and an empty Operator Sequence. It should not start live output.

## Open Show Behavior

Opening a Show should:

- Create or replace the current session seed from the stored Project.
- Repair and validate the Project before converting it to session state.
- Clear Preview and Program.
- Leave Output empty until Program is taken.
- Default Designer active graphic to the first saved graphic.
- Restore Operator Sequence as durable data.
- Keep Operator runtime state separate from saved Project data.

Opening a Show must not dangerously restore a live Program without an explicit future operator-centered design decision.

## Import Show Behavior

Import should:

- Accept `.gfxproject.json`.
- Use existing project import helpers to parse, repair, and validate.
- Add a new local Show to the gateway list in the future.
- Avoid silently overwriting another Show unless explicitly confirmed.
- Clear runtime Preview and Program when opened/imported.
- Fail safely for invalid JSON or invalid Project shape.
- Preserve the internal Project schema/file boundary.

Import should remain a first-class workflow even after backend storage exists. It is useful for portability, backup, support, and handoff.

## Export Show Behavior

Export should:

- Use the current Project serializer.
- Save `.gfxproject.json`.
- Follow the Show/Project name in the filename.
- Exclude Preview, Program, Output render state, selected layer state, gesture state, and other runtime-only fields.
- Remain first-class after backend storage exists.

Export is not autosave. Export is an explicit user action.

## Delete / Duplicate / Rename Behavior

Future gateway actions:

- Rename changes Show/Project name metadata.
- Duplicate copies durable Project data but not runtime Preview/Program.
- Duplicate creates a unique id and a safe unique name.
- Delete requires confirmation.
- Delete should not affect previously exported files.
- Last-show behavior is TBD.

Open question: if no Shows remain, should the gateway show an empty state, auto-create a default Show, or require Create New Show?

## Gateway Summary / Card Data

Each Show card should display compact durable summary data:

- Show name.
- Updated time.
- Saved graphics count.
- Included in Show count.
- Sequence item count.
- Asset count.
- Maybe last opened.
- Maybe warning if assets are missing.
- Maybe "Local file only" now or "Cloud synced" later.

Avoid true rendered thumbnails for 11B unless trivial. Generic summary thumbnails/icons are acceptable. Rendered thumbnail/cache architecture should wait for persistence and project storage decisions.

## Safety Boundaries

Gateway stores durable Project/Show data only.

Preview and Program are runtime-only.

Output is always Program-only.

Opening/importing a Show clears live state.

Gateway should not auto-start Output with a Program. A future "restore live state" feature would require explicit operator action and careful safety design.

Designer saved graphics are editable sources. Operator Preview and Program are runtime snapshots/instances. Output is a renderer of Program only.

## Relationship To Designer / Operator / Output

Gateway is an entry surface, not a replacement for the three-surface doctrine.

- Designer remains the creative editing surface.
- Operator remains the live show-control surface.
- Output remains the UI-free Program renderer.

Gateway can provide links or open actions into Designer, Operator, and Output for the active Show. It should not merge their responsibilities.

## Include In Show Relationship

`Include in Show` currently exists as Designer metadata only.

For the local gateway:

- Include in Show can contribute to card summaries.
- Included graphics count can appear on Show cards.
- Include in Show should not automatically mutate Operator Sequence.
- Operator Add Graphics filtering remains deferred until beta feedback.
- WIP graphics should eventually be protected from live operation, but exact behavior should be scoped separately.

Recommendation: keep Operator Add Graphic unfiltered in 11B unless the user explicitly scopes filtering.

## Runtime State Boundary

Do not persist in gateway list data by default:

- Operator Preview snapshot.
- Program snapshot.
- Output render instance.
- active Designer layer selection.
- active text editing mode.
- drag/resize/rotate/skew gesture state.
- temporary copy/paste clipboard.
- transient hover state.
- panel collapsed state unless explicitly treated as a UI preference.

Possible future exceptions:

- last opened Show.
- last active surface.
- optional UI layout preferences.

Never auto-restore Program without an explicit operator safety decision.

## Local / Staging / Production Phases

Phase 1:

- Local gateway.
- No auth.
- Single user.
- In-memory or file-based prototype.

Phase 2:

- Local persistence or browser storage, only if explicitly scoped.
- Still no auth.
- Better local Show list recovery.

Phase 3:

- Backend stack decision.
- Auth provider decision.
- Database and object storage model.
- Dev/staging/prod deployment plan.

Phase 4:

- Workspace/team/project roles.
- Designer and Operator can be different users.
- Output URL permissions/tokenization.

Phase 5:

- Collaborative/sync behavior.
- Conflict rules.
- Audit/log/history.

## Role Model Preview

Future roles:

- Owner/Admin.
- Designer.
- Operator.
- Producer/Viewer.

These roles are not implemented in 11A or 11B.

Gateway should not hard-code role assumptions too early. The solo-user path remains first-class because many early users will design and operate alone.

## Backend Stack And Dev/Staging/Prod Fork

Do not choose the backend stack in 11A.

Backend, dev/staging/prod workflow, and production deployment should be planned after the local gateway shape is validated. This avoids committing infrastructure before the product IA is clear.

Future planning should answer:

- Backend runtime and hosting.
- Database choice.
- Object storage and CDN.
- Auth provider.
- Workspace/team permission model.
- Migration workflow.
- Dev/staging/prod deployment.
- Output URL protection.
- Beta tester data expectations.

## Widgets And Modules Deferral

Sports widgets, clocks, scores, chat, leaderboards, goals, animations, OGraf, and AI generation remain deferred.

They should plug into the Project/Show model later. Widgets need saved config, runtime state, role permissions, and output safety. They should return as Designer Elements/modules and Operator-controlled widgets, not as the MVP center.

## 11B Implementation Proposal

Recommended next implementation pass:

**11B - Local Project/Show Gateway UI Prototype**

Scope for 11B:

- Add `gateway` view to router.
- Render local-only gateway screen.
- Use an in-memory list or a single imported/current Project model.
- Show cards.
- Create New Show button.
- Open Designer / Operator / Output for active Show.
- Import Project file from gateway.
- Export current Show from gateway if low risk.
- Keep existing Designer/Operator topbar import/export behavior unless explicitly changed.

Explicitly exclude for 11B:

- real persistence.
- accounts.
- backend.
- auth.
- localStorage/autosave unless separately scoped.
- multi-user.
- production deployment.
- widgets.
- OGraf.
- AI.
- Operator Include in Show filtering.

## What Not To Implement Yet

Do not implement:

- gateway/dashboard UI in 11A.
- routes in 11A.
- project cards in 11A.
- login/auth/accounts.
- workspaces/teams.
- backend/database/cloud storage.
- autosave/localStorage persistence changes.
- dev/staging/prod workflow.
- Operator Include in Show filtering.
- sports widgets.
- chat widgets.
- leaderboards.
- goals.
- animations.
- OGraf.
- AI generation.
- archive changes.

## Open Questions

- Should the first gateway use Show or Project in visible UI?
- Should current Designer/Operator topbar still say Project or switch to Show?
- Should gateway become the default route?
- How many Shows can the local prototype hold without persistence?
- Should imported Shows become separate local cards or replace the current session?
- How should unsaved changes be represented before autosave exists?
- Should export/import remain the primary workflow during beta?
- What is the first backend candidate stack?
- How will Output URLs be protected later?
- Should Create New Show start with a demo lower third or a blank starter graphic?
- Should the gateway store a last-opened timestamp before real persistence?
- Should Delete be disabled for the last local Show?

## Recommended Next Steps

- Keep the 10K rehearsal checklist as the checkpoint script.
- Implement 11B only after this 11A plan is committed.
- Do not start backend stack work until after the 11B UI prototype validates the local gateway shape.
- Keep `.gfxproject.json` export/import first-class.
- Revisit sports/widgets only after gateway boundaries exist.
- Revisit Operator Include in Show filtering after beta feedback.

## Final Recommendation

Build a local Project/Show Gateway as the next bridge from single-session prototype to real show management. Use Show in user-facing language, keep Project as the internal schema/file term, and wrap the existing Project schema rather than replacing it.

11B should prove the gateway UX with local/in-memory behavior only. It should not introduce auth, backend, persistence, roles, widgets, OGraf, AI, or deployment architecture. The priority is to clarify how a user creates, opens, imports, exports, renames, duplicates, and deletes Shows while preserving Designer/Operator/Output doctrine and Program-only Output safety.
