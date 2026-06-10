# Pass 11D - Local Multi-Show List Plan

## Summary

Pass 11D should make the Gateway feel like a real Show entry point without implementing durable persistence. The goal is an in-memory multi-show list that lets the team evaluate create, duplicate, delete, rename, import, export, and open workflows during one browser session.

This is still not localStorage persistence, backend storage, auth, accounts, workspaces, teams, production deployment, or project management infrastructure.

## Product Thesis

Canva for editing. Deko for operating.

The Gateway should use broadcaster-facing Show language while the internal file/schema remains the GFX Studio Project format exported as `.gfxproject.json`.

## Current 11B/11C Baseline

- Gateway exists at `/?view=gateway&session=demo`.
- Gateway presents the current session as one current Show.
- Create New Show replaces the current session.
- Import Show / Project File replaces the current session.
- Export Show exports the current session as `.gfxproject.json`.
- Designer, Operator, and Output links preserve the current session id.
- Designer creates and edits saved graphics.
- Operator sequences and operates graphics.
- Output renders Program only.

## 11D Goal

Add an in-memory local Show list with 2-3 Show cards during one browser session.

This should make project/show management feel real enough to evaluate before choosing durable storage, backend APIs, auth, workspaces, or roles.

## Local Data Shape

The Gateway may hold a UI-only model similar to:

```js
{
  gatewayVersion: 1,
  shows: [
    {
      id: "show-id",
      name: "Friday Night Football",
      createdAt: 123,
      updatedAt: 123,
      project: { "...": "GFX Studio Project schema" },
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

This model should live in memory only for 11D. It should not be written to localStorage, IndexedDB, a server, or a file unless the user explicitly imports/exports a `.gfxproject.json`.

## Show Cards

Each local Show card should show:

- Show name
- saved graphics count
- included graphics count
- sequence item count
- asset count
- updated timestamp if easy
- Open Designer
- Open Operator
- Open Output
- Rename
- Duplicate
- Export
- Delete

Use the current session as the first card when the Gateway opens.

## Open Selected Show

Opening a Show should replace the current session seed with that Show's project-derived session seed, clear Preview and Program, and then navigate to Designer, Operator, or Output.

Preview, Program, and Output runtime state must never be stored in the in-memory Show list.

Output should remain empty until the Operator explicitly loads/takes after opening a Show.

## Create / Duplicate / Delete / Rename

Create New Show:

- adds a new in-memory Show card
- uses a fresh default project/session seed
- does not persist beyond the browser session
- does not auto-open unless that is clearly better in smoke

Duplicate Show:

- clones the selected/current Show's project data
- creates new ids where needed
- clears runtime state

Delete Show:

- removes only the in-memory card
- should require a small confirmation if deleting the active/only Show
- should not delete any durable file because there is no durable storage yet

Rename Show:

- updates the in-memory card and the underlying Project name
- should continue to affect export filename

## Import / Export

Import Show / Project File:

- should add a Show card to the in-memory list instead of replacing immediately
- should validate/repair through existing `.gfxproject.json` helpers
- should not import Preview or Program runtime state
- should mark the imported Show as selectable/openable

Export Show:

- exports the selected/current Show as `.gfxproject.json`
- should continue excluding Preview, Program, Output, selection, hover, drag, edit, and clipboard state

## Designer / Operator / Output Boundaries

- Designer edits saved graphics in the active Show.
- Designer Include in Show remains metadata only unless separately scoped.
- Operator Add Graphics filtering by Include in Show remains deferred.
- Operator Sequence is saved Show order, but Preview and Program are runtime snapshots.
- Output remains Program-only and UI-free.

## Future Active Design Show / Active Live Show Boundary

The 11D prototype intentionally uses one current working session. Gateway can hold multiple in-memory Shows, but opening a Show changes the active working session for Designer, Operator, and Output. Operator appears to sync instantly because it is looking at the same current session.

That is acceptable for local rehearsal, but it is not necessarily the production live-show model. In production, Designer may need to work on Show B or draft graphics while Operator keeps running Show A. Operator should eventually be bound to an Active Live Show, and Output should follow only that Operator Program. Designer changes to another Show must not disturb the live Operator rundown.

A future model may need distinct concepts:

- Active Design Show
- Active Live Show
- Approved graphics / publish-to-live boundary
- Set as Live Show
- Open in Designer
- Open Live Operator

Do not implement that split in 11D or 11E. Capture the boundary now so the current shared-session prototype does not accidentally become the assumed production architecture.

## What Not To Implement In 11D

Do not implement:

- durable persistence
- localStorage autosave
- IndexedDB
- backend/database/cloud storage
- login/auth/accounts
- workspaces/teams/roles
- dev/staging/prod deployment workflow
- Operator Include in Show filtering
- sports widgets
- chat widgets
- leaderboards/goals
- animation runtime
- OGraf import/export
- AI generation

## Tests Needed Later

- Gateway renders multiple Show cards from in-memory state.
- Create New Show adds a card without mutating existing cards.
- Duplicate Show creates a separate editable Show.
- Delete Show removes a card safely.
- Rename Show updates card, Project name, and export filename.
- Import adds a card and does not mutate active runtime state.
- Open Show replaces current session seed and clears Preview/Program.
- Output remains blank until Take.
- Designer remains immediately responsive after opening a Show.
- Operator remains immediately operable after opening a Show.

## Final Recommendation

Build 11D as an in-memory rehearsal of project/show management. Let the product team feel the Gateway workflow before committing to storage architecture. Persistence/backend decisions should come only after the local multi-show flow proves the right user model.
