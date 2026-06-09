# Pass 10I - Project Gateway and Shows Plan

## Current state

GFX Studio is currently a single-session browser prototype with three surfaces:

- Designer / Editor
- Operator / Live Control
- Clean Output / Renderer

Designer creates and edits saved graphics. Operator sequences and operates graphics. Output renders Program only.

Manual `.gfxproject.json` export/import exists. The Project schema boundary exists and currently preserves saved graphics, image assets, brand settings, Operator Sequence data, and the Designer `Include in Show` field. Preview, Program, and Output runtime state are intentionally excluded from export and cleared on import.

The app already has durable concepts for Saved Graphics, Assets, Brand settings, Operator Sequence items, and the current editable layer model. `Include in Show` exists in Designer as a show-readiness signal, but Operator filtering by Include in Show remains deferred until beta feedback.

## Terminology

**Project** is the current internal schema term. It describes the durable data package exported as `.gfxproject.json`: saved graphics, assets, brand, sequences, and metadata.

**Show** is likely the better user-facing term for broadcasters. A show is the practical package an operator/designer opens before building graphics and operating a live event.

**Workspace** is a future account or team container for multiple Shows/Projects.

**Account/User** is a future authenticated person. It is not implemented in the current prototype.

**Team** is a future multi-user collaboration group inside a Workspace.

**Role** is a future permission or workflow position, such as Owner/Admin, Designer, Operator, or Producer/Viewer.

**Session** is the current running browser/server state for one app instance. It is not the final persistence model.

**Saved Graphic** is an editable design object in Designer. It is not live Program state.

**Operator Sequence** is the operator-built show order. It is separate from the saved graphics library order.

**Runtime Preview / Program** are live-operation snapshots. They are not live references to Designer state and should not be treated as durable project content by default.

Recommended terminology direction: use **Show** in future product UI, keep **Project** in the internal schema and `.gfxproject.json` export until storage/backend decisions make a deliberate rename safe.

## Future IA

The eventual navigation shape should be:

Landing / Login -> Workspace / Team -> Projects or Shows list -> Project/Show Detail -> Designer / Operator / Output

Possible future routes:

- `/projects`
- `/projects/:projectId/designer`
- `/projects/:projectId/operator`
- `/projects/:projectId/output`

Equivalent `/shows` routes may be better for the final product language. Do not implement this routing now. The current app should remain focused on the three working surfaces while the gateway IA is planned.

## Roles

Future roles:

- **Owner/Admin:** manages workspace, billing, permissions, project/show access, deletion, and production settings.
- **Designer:** creates saved graphics, manages Brand defaults, edits layers/assets, and decides which graphics are Include in Show.
- **Operator:** builds Sequence, loads Preview, Takes to Program, clears live state, and operates under show pressure.
- **Producer/Viewer:** may review or monitor later without full edit/operator permission.

A solo user can perform all roles. Roles should clarify responsibilities without forcing different people for beta.

Designer controls graphics and Include in Show. Operator controls Sequence, Preview, and Program. Output has no UI.

## Persistence phases

### Phase 0 - Current

- Single local/session app.
- Manual `.gfxproject.json` import/export.
- Designer / Operator / Output surfaces are functional.
- Runtime Preview/Program are not durable project state.

### Phase 1 - Project naming and local/project gateway prototype

- Project name is visible/editable.
- Manual import/export is clearer.
- A fake/local project list can be explored later without auth or backend storage.

### Phase 2 - Local project dashboard prototype

- No auth yet.
- Project/Show cards.
- Create/open/import/export flows.
- Local-only or in-memory prototype is acceptable.

### Phase 3 - Backend storage planning

- Choose stack.
- Define database schema.
- Define asset storage strategy.
- Define access control model.
- Define Preview/Program live-state restore policy.

### Phase 4 - Auth/workspaces/multi-user

- Login.
- Workspace/team.
- Project permissions.
- Role-aware Designer/Operator/Producer workflows.

### Phase 5 - Production deployment workflow

- Dev/staging/prod.
- Migrations.
- Backups.
- Monitoring.
- Operational safety for Output URLs and live state.

## Widgets and future modules

Sports timers, clocks, scores, fouls, chat widgets, leaderboards, goals, livestream widgets, and animation runtime should remain deferred until project/show boundaries are stable.

These modules need more than a layer type. They need saved config, live runtime state, role/permission rules, Output safety, and asset/data-source handling. They should return as Designer Elements/modules and Operator-controlled widgets, not as the MVP center.

## Open decisions

- Project vs Show naming in final UI.
- Backend stack.
- Local-first vs cloud-first.
- Auth provider.
- Asset storage provider and packaging model.
- Multi-user live sync model.
- Whether Output URLs are public, private, or tokenized.
- Whether Designer and Operator can be open by different users at the same time.
- Whether project import/export remains first-class after cloud storage.
- Whether Include in Show filters Operator Add Graphics, prioritizes it, or only labels it.
- Whether Program state can ever auto-restore safely.

## Recommended next sprints

- **10J - Project name UI polish:** refine project naming and import/export ergonomics after this bridge pass.
- **11A - Local Project Gateway / dashboard prototype plan:** define the first local-only gateway before real storage.
- **11B - Local Project Gateway UI prototype:** explore project/show cards, create/open/import/export without auth.
- **Backend stack and dev/staging/prod planning:** choose storage/auth/deployment only after the local gateway proves its shape.
- **Widgets after project/show boundaries are stable:** bring sports/widgets/animation back as modules once their saved/runtime boundaries are clear.

## Final recommendation

Treat 10I as a bridge from the current single-session prototype to future show management. Keep the current internal Project schema stable, introduce user-facing Show language carefully in planning, and avoid online auth/backend/dashboard work until the local gateway is designed. The minimum useful implementation now is a visible project name that export/import can preserve, while Designer, Operator, Output, Include in Show, and Program-only safety remain unchanged.
