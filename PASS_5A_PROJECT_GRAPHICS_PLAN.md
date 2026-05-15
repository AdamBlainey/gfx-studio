# Pass 5A - Saved Graphics, Graphic Bin, And Project Architecture Plan

## Purpose

This is a planning-only pass. It defines the next architecture bridge between the Canva-style Designer work already in place and the eventual NewBlue Titler / Deko-style live operation system.

Do not implement new runtime behavior from this document in the same pass. Use it to guide small follow-up implementation passes.

## Current Baseline

The app already has the core three-surface contract:

- Designer edits one saved graphic selected by `activeDesignGraphicId`.
- Saved graphic documents live in `session.graphics`.
- Operator loads a saved graphic into `operatorPreviewGraphic` as an isolated snapshot.
- Take copies Operator Preview into `programGraphic` as an isolated Program snapshot.
- Output renders Program only.

This is the right foundation. Pass 5A should not replace it.

## Terms

### Graphic Document

A graphic document is the editable design source of truth for one reusable broadcast graphic.

Recommended shape:

```js
{
  id: "graphic-lower-third-1",
  name: "Lower Third",
  width: 1920,
  height: 1080,
  background: "transparent",
  layers: [],
  createdAt: "2026-05-15T00:00:00.000Z",
  updatedAt: "2026-05-15T00:00:00.000Z"
}
```

Existing `graphics[]` entries are already graphic documents. The next pass can add `createdAt` and `updatedAt` if useful, but should not block CRUD on metadata polish.

### Saved Graphic

A saved graphic is a graphic document stored in the project library. In the current MVP, `session.graphics` is the saved graphics library.

Designer edits saved graphics directly. Operator does not edit saved graphics. Operator loads saved graphics into Preview snapshots.

### Graphic Instance / Snapshot

A snapshot is a runtime copy of a saved graphic. It is safe to show in Operator Preview or Program because later Designer edits do not mutate it.

Current snapshot fields are correct:

```js
{
  id,
  sourceGraphicId,
  loadedAt,
  graphic,
  assets,
  playback
}
```

Preview and Program should continue to snapshot both the graphic document and the used asset bundle.

## Project / Show File Model

For MVP, the session can act as the project/show file. The current `session.id` is the show identifier, and `session.meta.projectName` is the user-facing name.

Recommended conceptual model:

```js
{
  version: 3,
  id: "demo-show",
  meta: {
    projectName: "Friday Night Show",
    createdAt,
    updatedAt
  },
  graphics: [],
  assets: [],
  activeDesignGraphicId: "graphic-1",
  operatorPreviewGraphic: null,
  programGraphic: null,
  operator: {
    selectedBinGraphicId: "graphic-1"
  }
}
```

Do not split project and show into separate top-level files yet. Use naming and actions that leave room for that later:

- Project: the stored design library and assets.
- Show: the live operation state, including Preview, Program, sequences, and macros.
- Current MVP session: a combined local project/show document.

Future server-side architecture can make the server own this project/show document and coordinate Designer, Operator, and Output clients through actions and snapshots.

## Designer Active Graphic

`activeDesignGraphicId` should remain Designer-owned state.

Designer behavior:

- Opening Designer selects `activeDesignGraphicId`.
- If the selected graphic is deleted, repair to the next available graphic.
- If no graphics remain, create a new blank default graphic or prevent deleting the last graphic.
- Layer tools operate only on the active Designer graphic.
- Designer selection state for layers can remain local UI state for now.

Designer should eventually show a saved graphics list or document switcher. That switcher changes `activeDesignGraphicId`; it does not load Preview automatically.

## Saved Graphic CRUD

Add explicit actions before adding complex UI:

```js
createGraphic({ name, width, height, background })
renameGraphic(graphicId, name)
duplicateGraphic(graphicId)
deleteGraphic(graphicId)
setActiveDesignGraphic(graphicId)
```

Recommended action behavior:

- Create adds a blank graphic document to `session.graphics` and makes it the active Designer graphic.
- Rename updates only the saved graphic document name.
- Duplicate deep-copies the saved graphic document with a new `id`, new `name`, and copied layers.
- Duplicate should reuse existing asset references; assets remain session-level.
- Delete removes the saved graphic document from `session.graphics`.
- Delete should not mutate existing Operator Preview or Program snapshots.
- Delete should clear or repair `activeDesignGraphicId` if it pointed at the deleted graphic.
- Delete should leave Preview and Program snapshots on-air until the operator clears or replaces them.
- Delete should be blocked or repaired if it would leave the project with zero graphics.

Safety rule: saved graphic CRUD changes the library only. It must not silently alter live Preview or Program snapshots.

## Operator Graphic Bin

The current Operator `graphic-bin` is the beginning of the saved graphics bin. It should become a fast library browser for live use.

Recommended MVP bin behavior:

- List saved graphics from `session.graphics`.
- Show graphic name and a compact status indicator.
- Highlight the graphic whose id matches `operatorPreviewGraphic.sourceGraphicId`.
- Keep selection and loading separate when needed later.
- Primary action: Load to Preview.
- Do not edit graphic documents from Operator.

Later bin behavior can include thumbnails, categories, search, sequences, keyboard numbers, and Fast Action Keyboard mappings.

## Load To Preview Behavior

Load to Preview must keep its current snapshot semantics.

Recommended behavior:

- User chooses a saved graphic from the Operator bin.
- Action looks up the saved graphic by id.
- Action deep-copies the graphic document into `operatorPreviewGraphic.graphic`.
- Action copies only used assets into `operatorPreviewGraphic.assets`.
- Action sets `sourceGraphicId` to the saved graphic id.
- Action sets `loadedAt`.
- Program remains unchanged.
- Output remains unchanged until Take.

If the saved source graphic is later renamed, an existing Preview snapshot can continue to show the old copied graphic name until reloaded. This makes Preview predictable under live pressure.

If the saved source graphic is later deleted, existing Preview and Program snapshots should continue to render because they contain copies. The UI can display the source as missing, but should not clear live graphics automatically.

## Local Persistence Now

Current persistence is a hybrid:

- Browser `localStorage` caches sessions.
- The local Node server owns session state while running.
- SSE / polling keeps surfaces in sync.
- Actions mutate server-owned session state and return repaired snapshots.

This is acceptable for MVP because it supports separate Designer, Operator, and Output browser surfaces on one machine.

Near-term persistence guidance:

- Keep using `session.graphics` and `assets` as the local project/show document.
- Keep image asset size limits while assets are data URLs.
- Keep actions as the mutation boundary rather than letting surfaces patch state directly.
- Keep repair functions tolerant of older session shapes.
- Avoid adding auth, users, cloud projects, or billing in this phase.

## Server-Side Later

Future production storage should move toward:

- Server-owned project/show documents.
- Asset storage outside the session JSON, using URLs or storage keys.
- Immutable asset versions or copied asset bundles for Preview and Program snapshots.
- Multi-client conflict handling around action revisions.
- Explicit project save/open/export/import flows.
- Separate project library state from live show state when the product needs it.

The action names introduced now should map cleanly to server API actions later.

## Implementation Sequence After This Plan

Recommended follow-up passes:

1. Add reducer/model actions for graphic CRUD and active Designer graphic selection.
2. Add reducer tests for CRUD, delete repair, duplicate isolation, and Preview/Program snapshot preservation.
3. Add a Designer saved graphics panel for create, rename, duplicate, delete, and active selection.
4. Refine Operator graphic bin labels and loaded status without changing Preview semantics.
5. Add smoke tests for multi-graphic Designer and Operator bin workflows.

Keep each pass small. Avoid introducing sequences, macros, thumbnails, or server storage until saved graphic CRUD is stable.

## Acceptance Criteria For Pass 5A

- Planning remains documentation-only.
- Graphic documents and saved graphics are clearly defined.
- Designer active graphic ownership is clear.
- Operator graphic bin ownership is clear.
- Load to Preview snapshot behavior is preserved.
- Local persistence vs future server-side storage is documented.
- No archived sports timer prototype files are changed.
