# Pass 10B - Project Schema Boundary Plan

## 1. Summary

Pass 10B turns the 10A project/persistence information architecture into a concrete schema boundary proposal. The goal is to define what should become durable Project data, what should remain runtime-only, and how Saved Graphics, layers, assets, Brand settings, Elements, Sequences, Preview, Program, Output, OGraf, and AI-generated graphics should fit together before any storage code is written.

The central recommendation is: introduce a versioned Project schema as the durable editing source of truth, keep Preview / Program outside the persisted Project by default, and add repair / validation helpers before adding local or production storage.

## 2. Product thesis

Canva for editing. Deko for operating.

The schema should preserve that split:

- Designer persists editable project graphics.
- Operator persists show-order intent, not accidental live state.
- Output remains Program-only and UI-free.

## 3. Current doctrine

Current doctrine:

- Designer creates and edits saved graphics.
- Operator sequences and operates graphics.
- Output renders Program only.
- Designer edits must not leak into Operator Preview, Program, or Output.
- Operator Preview and Program are snapshots / runtime instances, not live references to Designer state.
- GFX Studio's internal editable model is the source of truth.
- OGraf is a future export/import compatibility layer, not the beta editing model.
- AI-generated graphics should produce editable GFX Studio layer JSON first.

## 4. Relationship to 10A

10A defined the project/persistence information architecture. 10B narrows that into a schema boundary plan.

10A answered the product architecture questions:

- What is a Project?
- How are Saved Graphics different from Sequence items?
- Why are Preview and Program runtime snapshots?
- Why is OGraf not the internal editing model?
- Why should AI generate editable layer JSON?

10B proposes the first durable schema shape and the validation / migration boundaries needed before storage.

## 5. Schema design principles

The schema should be:

- explicit
- versioned
- repairable
- testable
- exportable later
- safe for Preview / Program isolation
- friendly to AI-generated layer insertion
- compatible with future OGraf export/import

Do not simply persist the current session object as-is. The current session contains durable design state, operator workflow state, and runtime live state together. The Project schema should separate those responsibilities before storage exists.

## 6. Project schema proposal

Proposed top-level shape:

```json
{
  "schemaVersion": 1,
  "id": "project_...",
  "name": "Untitled Project",
  "createdAt": "2026-06-08T00:00:00.000Z",
  "updatedAt": "2026-06-08T00:00:00.000Z",
  "defaultCanvas": { "width": 1920, "height": 1080, "background": "#000000" },
  "brandSettings": {},
  "savedGraphics": [],
  "assetOrder": [],
  "assets": {},
  "elements": [],
  "widgets": [],
  "operatorSequences": [],
  "projectSettings": {},
  "metadata": {}
}
```

Array versus keyed map recommendation:

- Use arrays where user-visible order matters: `savedGraphics`, `operatorSequences`, `sequence.items`, layer arrays.
- Use keyed maps for asset lookup: `assets` keyed by asset id, plus `assetOrder` if asset browser order matters.
- Use IDs for all cross-object references.

Tradeoff:

- Arrays are simple and preserve UI order naturally.
- Keyed maps make references and asset lookup safer.
- A mixed model is reasonable if it is explicit and repaired consistently.

## 7. Saved Graphic schema proposal

Saved Graphic is the editable design source.

Proposed shape:

```json
{
  "id": "graphic_...",
  "name": "Lower Third",
  "width": 1920,
  "height": 1080,
  "background": "transparent",
  "includeInShow": false,
  "layers": [],
  "visualSummary": { "kind": "mixed" },
  "createdAt": "2026-06-08T00:00:00.000Z",
  "updatedAt": "2026-06-08T00:00:00.000Z",
  "thumbnail": null,
  "templateMetadata": null,
  "ografMetadata": null,
  "metadata": {}
}
```

Important boundary:

Saved Graphics are editable sources, not live Program state. Editing a Saved Graphic must not mutate an existing Preview snapshot, Program snapshot, or Output render.

## 8. Layer schema proposal

Base layer fields:

- `id`
- `type`
- `x`
- `y`
- `width`
- `height`
- `opacity`
- `rotation`
- future `locked`
- future `hidden`

Layer order should remain implicit by `layers` array order.

Text layer fields:

- `text`
- `fontFamily`
- `fontSize`
- `fontWeight`
- `fontStyle`
- `textAlign`
- `color`
- `strokeColor`
- `strokeWidth`
- future `lineHeight`
- future `fieldBinding`

Image layer fields:

- `assetId`
- `objectFit`
- `opacity`
- `rotation`
- future `strokeColor`
- future `strokeWidth`
- future `crop`

Shape layer fields:

- `type` or `variant`
- `fill`
- `strokeColor`
- `strokeWidth`
- `borderRadius`
- `skewX`
- `skewY`
- `points` for star
- future `fillOpacity`
- future `noFill`

Current shape question:

- Current rectangle variants can remain `type: rectangle` with a variant-like distinction for strip, pill, and badge if that matches the existing model.
- Star currently exists as its own type.
- A future normalized shape schema could move toward `type: shape` with `shapeKind: rectangle | strip | pill | badge | star`.

Recommendation:

Do not force a shape normalization migration before persistence. First document and repair the current layer types. Normalize later only if it removes real complexity.

## 9. Asset schema proposal

Assets represent uploaded or imported media sources.

Proposed shape:

```json
{
  "id": "asset_...",
  "fileName": "host.png",
  "mimeType": "image/png",
  "size": 123456,
  "storageKind": "dataUrl",
  "dataUrl": "data:image/png;base64,...",
  "storageKey": null,
  "url": null,
  "thumbnailUrl": null,
  "createdAt": "2026-06-08T00:00:00.000Z",
  "updatedAt": "2026-06-08T00:00:00.000Z",
  "hash": null,
  "version": 1,
  "metadata": {}
}
```

Current data URL storage is beta/local only. Future production storage should use object storage and CDN-backed URLs or signed URLs.

Rules:

- Image layers reference assets by `assetId`.
- Deleting an image layer must not delete its asset.
- Preview / Program snapshots must include enough asset data to render safely.
- Missing assets should render a safe missing-source state.

## 10. Brand settings schema proposal

Brand settings are project-level defaults.

Proposed fields:

- typography defaults
- `fontFamily`
- `fontSize`
- `fontWeight`
- `fontStyle`
- per-element defaults:
  - `text`
  - `rectangle`
  - `strip`
  - `pill`
  - `badge`
  - `star`
- future palettes
- future paid/pro gating
- future AI style context

Recommendation:

Brand settings should affect future layers. Existing layers should keep explicit values unless a future Apply action is intentionally reintroduced.

## 11. Elements / widgets schema proposal

Elements currently include starter graphics. Future Elements may include:

- templates
- sports score widgets
- clocks/timers
- weather/market widgets
- image/assets modules

Separate these concepts:

- Static design elements: reusable layer groups or starter graphics.
- Dynamic widgets: layer-like components with design props and runtime data props.
- Operator-controlled widget instances: per-Sequence or per-Program runtime values.

Recommendation:

Keep static Elements simple until persistence exists. Model dynamic widgets later with explicit design state and runtime state boundaries.

## 12. Operator Sequence schema proposal

Operator Sequence is show order.

Proposed shape:

```json
{
  "id": "sequence_...",
  "name": "Main Sequence",
  "items": [],
  "createdAt": "2026-06-08T00:00:00.000Z",
  "updatedAt": "2026-06-08T00:00:00.000Z",
  "transitionDefaults": null,
  "animationDefaults": null,
  "metadata": {}
}
```

Notes:

- Sequence item array order is show order.
- Sequence order is independent from Designer bottom tray order.
- Collapsed panel state should not be part of the persisted Sequence by default.
- Future transition / animation defaults can belong to Sequence or Project settings.

## 13. Sequence item schema proposal

Proposed shape:

```json
{
  "id": "sequenceItem_...",
  "graphicId": "graphic_...",
  "displayNameSnapshot": "Lower Third",
  "notes": "",
  "templateFieldValues": {},
  "transitionOverride": null,
  "animationOverride": null,
  "widgetRuntimeOverrides": {},
  "metadata": {}
}
```

Rules:

- Sequence item references a Saved Graphic until loaded.
- Preview freezes a snapshot at load.
- Program freezes a snapshot at Take.
- Sequence item data can later hold per-show template field values without mutating the Saved Graphic.

## 14. Runtime state boundary

Do not persist as Project state by default:

- active Designer layer selection
- active text edit mode
- drag/resize/rotate/skew gesture state
- temporary copy/paste clipboard
- transient hover state
- expanded/collapsed UI state
- Preview snapshot
- Program snapshot
- Output render instance

Cautious possible exceptions:

- last active graphic
- UI layout preference
- maybe collapsed panels as user preference

Never restore Program automatically without an explicit product decision and safety design.

## 15. Preview / Program snapshot boundary

Preview:

- staging runtime snapshot
- created from a Saved Graphic or Sequence item
- includes copied layer data and necessary asset bundle
- does not affect Output

Program:

- live runtime snapshot
- created by Take or Swap
- drives Output

Important:

- Designer edits after load/take must not mutate Preview or Program.
- Persisted Project is not equal to live runtime state.
- Snapshot payloads should be renderable without following live references back into editable Project data.

## 16. Output state boundary

Output renders Program only.

Output should not persist its own independent design state. It may receive or read a Program snapshot, but should remain:

- UI-free
- chrome-free
- Designer-independent
- Preview-independent
- safe to blank when Program is cleared

Output should not auto-restore stale Program content unless the product explicitly adds a restoration workflow.

## 17. Include in Show field

Add `includeInShow` as a Saved Graphic field in the schema plan.

Recommendation:

- Type: boolean.
- Default: likely `false` for new unfinished graphics.
- Starter/demo graphics can default to `true` or be explicitly set during project creation, but this should be a product choice.
- Operator Add Graphics can filter or prioritize included graphics.
- Include in Show should not automatically mutate Sequence.
- Operator retains agency to add and re-add graphics.

Open question:

Should the first beta show all graphics by default with Included graphics prioritized, or switch to Included Only once users understand the flag?

## 18. Designer bottom tray implications

The future Designer bottom tray should be a project graphics browser / file manager.

It may need:

- graphic order
- inline rename
- duplicate
- delete
- Include in Show
- thumbnails
- drag reorder
- folder/tag later

Schema implication:

- Saved Graphics array order can drive bottom tray order.
- Operator Sequence item order remains separate.
- Tray reorder must not reorder Operator Sequence.

Recommendation:

Treat the bottom tray as project organization. Treat Sequence as live operation order.

## 19. OGraf compatibility notes

Future mapping:

- Saved Graphic -> OGraf package/export candidate.
- Layer graph -> generated Web Component.
- Template fields -> OGraf schema/data.
- Animation metadata -> OGraf actions/action durations.
- Assets -> OGraf resources.
- Thumbnails -> OGraf thumbnails.
- Render requirements -> OGraf render requirements.

Doctrine:

Do not make OGraf the internal source of truth. Store OGraf metadata as optional export/import metadata on Saved Graphics or Project metadata when needed.

## 20. AI-generated editable graphics schema notes

AI should output:

- a valid Saved Graphic object, or
- a valid partial graphic patch, or
- valid layer objects to insert into the active graphic.

AI output should support:

- Brand-aware styling.
- Valid layer properties.
- Asset placeholders.
- Optional template fields.
- Optional animation metadata later.

Required safeguards:

- schema validation
- repair or reject invalid output
- backend-only API keys
- token/cost controls
- audit logs later

Recommendation:

AI generation should target the Project/Saved Graphic/Layer schema first. OGraf export can happen later from validated GFX Studio data.

## 21. Validation and repair strategy

Define repair helpers before storage:

- `repairProject`
- `repairSavedGraphic`
- `repairLayer`
- `repairAsset`
- `repairBrandSettings`
- `repairSequence`
- `repairSequenceItem`

Every load should:

1. Check `schemaVersion`.
2. Migrate if needed.
3. Repair missing fields.
4. Reject or quarantine invalid dangerous data.
5. Preserve safe unknown metadata fields.

Tests should cover:

- missing Project fields
- missing layer fields
- legacy shape types
- missing asset references
- invalid Sequence items
- invalid Include in Show values
- future unknown metadata preservation

## 22. Versioning / migration strategy

Start with:

- `schemaVersion: 1`

Future migrations:

- should be explicit per version
- should be tested
- should not silently discard unknown future fields unless documented
- should preserve vendor/export metadata where safe
- should repair before render

Recommendation:

Keep migration functions small and boring. Avoid implicit behavior hidden inside UI actions.

## 23. Local storage / staging / production implications

Local:

- Can use in-memory/session plus optional local JSON save/load spike.
- Good for schema and repair tests.

Staging:

- Should use realistic upload and asset URL behavior.
- Should test Output URL safety.
- Should test beta project privacy.

Production:

- Needs user/project isolation.
- Needs durable asset storage.
- Needs safe Output sharing.
- Needs clear live-state restoration policy.

Recommendation:

Do a local schema/repair layer before choosing production storage. Do not let storage mechanics define the model.

## 24. What not to implement yet

Do not implement in this pass:

- persistence
- database
- backend APIs
- authentication
- billing
- storage
- project UI changes
- Designer bottom tray
- Include in Show UI/action
- Operator Add Graphics filtering
- OGraf import/export
- AI graphics generation
- sports widgets
- animation runtime

This pass recommends schema boundaries only.

## 25. Proposed implementation sequence after 10B

Recommended sequence:

1. Add schema constants/types comments or docs near model code.
2. Add Project repair/validation helpers without storage.
3. Wrap or translate existing session state into a Project-shaped structure if safe.
4. Add tests for Project, Saved Graphic, Layer, Asset, Brand, Sequence, and Sequence Item repair.
5. Add local project save/load spike.
6. Add Designer bottom tray.
7. Add Include in Show field and UI.
8. Add Operator Add Graphics filtering/prioritization.
9. Plan backend/staging/prod storage.
10. Later add OGraf export/import and AI generation.

## 26. Risks and open questions

Risks:

- Persisting the current session as-is could blur runtime and saved data.
- Restoring Program automatically could surprise users or put stale content live.
- Asset URLs can break without immutable references or bundles.
- Shape schema normalization could cause unnecessary churn if done too early.
- Include in Show could be misunderstood as auto-add-to-Sequence.
- AI output could produce invalid data without strict validation.
- OGraf compatibility could overcomplicate beta if treated as a requirement.

Open questions:

- Should new graphics default `includeInShow` to false or true?
- Should beta persist only one Sequence or support many?
- Should Preview / Program ever persist between reloads?
- Should local save/load use one JSON file plus asset data URLs, or a project folder?
- Should assets be arrays or keyed maps in the first implementation?
- Should shapes be normalized before storage or after beta?

## 27. Final recommendation

Define a versioned Project schema before writing storage code. Keep durable Project data focused on saved graphics, assets, Brand settings, Elements/widgets, and Operator Sequences. Keep Preview, Program, and Output as runtime state outside the persisted Project by default.

Use the existing GFX Studio editable model as the source of truth. Design the schema so AI can generate editable layer JSON and OGraf can become a future compatibility layer, but do not make either concern drive the beta data model.
