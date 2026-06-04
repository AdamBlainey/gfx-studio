# Pass 10A - Project Management / Persistence IA

## 1. Summary

GFX Studio needs a deliberate project and persistence information architecture before implementing storage, accounts, backend APIs, or project management UI.

The core recommendation is:

- Keep GFX Studio's editable project and layer model as the internal source of truth.
- Treat OGraf as a future export/import compatibility layer, not the beta editing model.
- Treat AI-generated graphics as editable GFX Studio layer JSON, not flat images.
- Persist project data deliberately, while treating live Preview / Program state as a separate runtime concern.

This pass is planning only. It does not implement persistence.

## 2. Product thesis

Canva for editing. Deko for operating.

Designer should help users create graphics quickly and confidently. Operator should help live users run a show safely under pressure. Output should remain a clean Program-only renderer.

Persistence should reinforce that product shape instead of collapsing Designer, Operator, and Output into one tangled state object.

## 3. Current doctrine

Current doctrine:

- Designer creates and edits saved graphics.
- Operator sequences and operates graphics.
- Output renders Program only.
- Designer edits must not leak into Operator Preview, Program, or Output.
- Operator Preview and Program are snapshots / instances, not live references to Designer state.
- Sequence order is operator-built show order, not project file order.
- GFX Studio's editable model is the source of truth.
- OGraf is a future interoperability target.
- AI-generated graphics should become editable GFX Studio layer JSON.

## 4. Current app state

Designer currently supports:

- Brand card.
- Brand typography defaults.
- Brand per-element defaults.
- Graphics card browser.
- Elements section.
- Text, Image, Rectangle, Strip, Pill, Badge, and Star.
- Shape fill, opacity, and stroke.
- Text fill and stroke.
- Rotation.
- Shape Skew X.
- Image Bin / Asset Bin.
- Copy/paste layers with offset.
- Direct canvas text editing.
- Canvas deselect.
- Layer row icons.
- Layer drag reorder.
- Per-row layer trash.
- Contextual toolbar.
- Simplified Inspector.
- Shared generic thumbnails/icons.

Operator currently supports:

- Preview / Program monitors.
- Live Controls: Next, Take, Swap, Clear Preview, Clear Program, Clear Both.
- Blank Sequence by default.
- Collapsible Sequence section.
- Collapsible Add Graphics section.
- Sequence and Add Graphics as sibling sections.
- Sequence rows with thumbnails.
- Add Graphic rows with thumbnails.
- Row select.
- Row Load.
- Row delete.
- Sequence drag reorder.
- Accurate Preview / Program badges.
- Shortcuts card.

Output currently supports:

- Program-only rendering.
- UI-free rendering.
- No Designer or Operator chrome.
- Changes only when Program changes.

## 5. Why persistence must be planned deliberately

Persistence is not just saving the current session object. It will define:

- What a user thinks a project is.
- What data is safe to auto-save.
- What is live-only.
- How assets are stored and referenced.
- How Operator snapshots stay isolated.
- How Output avoids accidental live content restoration.
- How AI and future OGraf workflows connect without corrupting the editing model.

Bolting persistence onto the current session model risks making live Preview / Program state, editable graphics, asset references, and future project metadata too tightly coupled. The first persistence pass should be an IA and data-boundary pass, not a backend sprint.

## 6. Project model

A Project should be the top-level show package or graphics package. It should contain the editable material needed to design and operate a show.

Potential Project fields:

- `id`
- `name`
- `createdAt`
- `updatedAt`
- `savedGraphics`
- `assets`
- `brandSettings`
- `elements`
- `widgets`
- `operatorSequences`
- `projectSettings`
- future `history` / `versions`

Open questions:

- Is one Project equivalent to one show package, one client package, or one production?
- Can one Project contain multiple Sequences?
- Can one Project contain multiple graphics packages or folders?
- What belongs at Project level versus Saved Graphic level versus Sequence level?
- Which changes auto-save, and which actions require explicit confirmation?

Recommendation:

Start with one Project containing many saved graphics, one default Operator Sequence, image/media assets, and project-level Brand settings. Allow the model to grow toward multiple Sequences without requiring that UI in the first persistence implementation.

## 7. Saved Graphic model

A Saved Graphic is the editable design object created in Designer.

Likely fields:

- `id`
- `name`
- `width`
- `height`
- `background`
- `layers`
- `createdAt`
- `updatedAt`
- `visualSummary`
- future `thumbnail`
- future `includeInShow`
- future `templateMetadata`
- future `ografExportMetadata`

Important boundary:

Saved Graphics are not live Program state. Editing a Saved Graphic should not mutate an existing Operator Preview snapshot, Program snapshot, or Output render. Operator must explicitly load or take graphics into live state.

## 8. Internal GFX Studio editable model

GFX Studio's internal editable model should remain optimized for the product:

- Designer editing.
- Editable layer composition.
- AI-generated layer insertion.
- Brand defaults.
- Image Bin / assets.
- Future widgets/elements.
- Future animations.
- Future persistence.

It should not be forced to mirror OGraf one-to-one. A good internal model can export to OGraf later through a compatibility layer.

Current editable layer concepts already include:

- Text layers.
- Image layers.
- Rectangle-derived shape layers.
- Star layers.
- Fill / opacity / stroke.
- Rotation.
- Shape Skew X.
- Asset references.

## 9. Graphic cards and Designer bottom tray concept

Designer currently has Graphics cards in the left rail. A future Designer layout may move project graphics into a bottom tray below the canvas.

Possible future structure:

- Left rail: tools and properties, including Brand, Design, Layers, Elements, and Inspector.
- Canvas: active editing surface.
- Bottom tray: project graphics and file management.

The bottom tray may support:

- Open/select graphic.
- Inline rename.
- Duplicate.
- Delete.
- Drag reorder.
- Include in Show.
- Generic thumbnails now, rendered thumbnails later.
- Grouping/filtering later.
- Collapsed state later.

IA questions:

- Is tray order project/library order?
- Is tray order independent from Operator Sequence order?
- Should the tray include only graphics, or also assets/templates?
- Should the tray become the project file manager?

Recommendation:

Keep tray/library order distinct from Operator Sequence order. The tray is project organization. Sequence is live show order.

## 10. Include in Show / Ready-for-Operator concept

Use the phrase: Include in Show.

Concept:

- Designer can mark a Saved Graphic as Include in Show.
- Included graphics become available or prioritized in Operator Add Graphics.
- Unfinished graphics can remain Designer-only.
- Operator still retains agency to add, re-add, reorder, and remove graphics from Sequence.

IA questions:

- Is Include in Show a boolean on Saved Graphic?
- Does it automatically add the graphic to Sequence, or only make it available?
- Should Operator show All Graphics / Included Only?
- How does this interact with collapsible Add Graphics?
- How does this persist?

Recommendation:

Make `includeInShow` a Saved Graphic boolean. Initially it should filter or prioritize Operator availability, not automatically mutate Sequence.

## 11. Operator Sequence model

Operator Sequence is show order. It is not the same as Designer graphics tray order.

Likely Sequence fields:

- `id`
- `name`
- `items`
- `createdAt`
- `updatedAt`

Likely Sequence item fields:

- `sequenceItemId`
- `graphicId`
- `displayNameSnapshot`
- optional `notes`
- future `transitionOverride`
- future `animationOverride`
- future `templateFieldValues`
- future `widgetInstanceState`

Key questions:

- Does a Sequence item reference the latest Saved Graphic?
- Does it reference a version?
- When does Operator snapshot a Sequence item into Preview?
- Should Sequence item names update when Saved Graphic names change?

Recommendation:

For beta, Sequence items should reference Saved Graphic IDs until loaded. Preview freezes a snapshot at load time. Program freezes a snapshot at Take time. Display names can track current graphic names unless a custom per-item label is added later.

## 12. Operator collapsible Sequence / Add Graphics workflow

Recent Operator direction:

- Fresh Sequence starts blank.
- Sequence section is collapsible.
- Add Graphics section is collapsible.
- Sequence and Add Graphics are sibling sections.
- Collapsed Sequence header can show item count and `Added: <graphic>`.
- Future status could include selected / Preview / Program.
- Add Graphics remains available so Operator is self-sufficient.

Questions:

- Should Add Graphics filter by Include in Show?
- Should Add Graphics remember scroll position?
- Should Sequence stay collapsed during build mode?
- Should Operator have a build mode / live mode later?

Recommendation:

Keep Add Graphics in Operator for beta. Later, add Included Only / All filtering rather than removing operator agency.

## 13. Preview / Program / Output live-state model

Preview:

- Operator staging snapshot.
- Loaded from a Sequence item or Saved Graphic.
- Does not affect Output.

Program:

- Live snapshot.
- Take copies Preview into Program.
- Swap exchanges Preview and Program.
- Clear Program blanks Output.

Output:

- Renders Program only.
- Has no UI chrome.
- Should not auto-restore dangerous live content unless explicitly designed.

Questions:

- Should Preview/Program persist across reload?
- Should Program auto-restore in production?
- Should there be a `restore live state?` prompt?
- What is safe for beta?

Recommendation:

Project data should persist. Live Preview / Program state should be live-only at first, or restored cautiously behind an explicit user decision. Avoid surprising output restoration.

## 14. Asset model

Current image assets are local/session/data URL style. Production assets need deliberate storage.

Future Asset fields:

- `id`
- `fileName`
- `mimeType`
- `size`
- `storageKey`
- `url`
- `thumbnailUrl`
- `createdAt`
- `updatedAt`
- `usageReferences`
- future `version`

Questions:

- Where are assets stored?
- How do image layers reference assets?
- How are assets bundled into Preview / Program snapshots?
- How are missing assets handled?
- How does OGraf export package assets?
- What happens if an asset is deleted while layers use it?

Recommendation:

Image layers should reference immutable asset IDs. Preview / Program snapshots should include the asset bundle needed to render safely. Asset deletion should be blocked or handled as a missing-source state while references exist.

## 15. Brand settings model

Brand settings should be project-level defaults.

Current Brand concepts:

- Typography defaults.
- Per-element color defaults.
- Star color slot.

Future Brand concepts:

- Brand palettes.
- Default shape/text/image styling.
- Font sets.
- Paid/pro gating.
- AI generation style context.

Questions:

- Are Brand settings project-level only?
- Can graphics override them?
- How do Brand settings map into templates?
- How do Brand settings map to OGraf?

Recommendation:

Keep Brand as project-level defaults. Saved Graphics store explicit layer values after creation. Changing Brand defaults should affect future layers, not existing layers unless an explicit Apply action is reintroduced later.

## 16. Elements / widgets model

Elements are reusable modules users can add to graphics.

Current Elements are starter graphics:

- Lower Third.
- Title Card.
- Sponsor Bug.

Future Elements may include:

- Templates.
- Sports score widgets.
- Clocks/timers.
- Weather widgets.
- Market widgets.
- Image/assets browser entries.
- Operator-controlled widgets.

Questions:

- Are widgets layers?
- Are widgets embedded data-bound components?
- How does Operator control live widget values?
- How are widget states saved?
- How do widgets export to OGraf?

Recommendation:

Treat simple Elements as template graphics or layer presets. Treat dynamic widgets as specialized layer types with editable design state and runtime data state.

## 17. Sports widgets return strategy

Sports widgets should return as Elements/modules, not as the app's MVP center.

Possible sports modules:

- Scorebug.
- Lower-third stat card.
- Clock.
- Timer.
- Team matchup.
- Sponsor bug with sports data.

Operator controls should eventually adjust live widget values without requiring a trip back to Designer. The old sports timer prototype should remain archived and should not define the new MVP architecture.

Recommendation:

Bring sports back after project/persistence IA is settled, as Designer Elements with Operator-controlled runtime fields.

## 18. Template fields and editable data schema

Template fields allow graphics to expose editable data without requiring users to edit layer internals.

Example fields:

- `lowerThird.name`
- `lowerThird.title`
- `score.homeTeam`
- `score.awayTeam`
- `score.homeScore`
- `clock.time`

Questions:

- Which layer properties become fields?
- How does Designer mark a field editable?
- How does Operator edit field values?
- How does AI generate fields?
- How does OGraf schema represent fields?

Possible field metadata:

- `fieldId`
- `label`
- `type`
- `defaultValue`
- `targetLayerId`
- `targetProperty`
- `validation`
- `operatorEditable`

Recommendation:

Add template fields only after persistence planning. They are central to widgets, AI, and OGraf, so they should not be improvised inside current layer actions.

## 19. Animation metadata model

Animation should be metadata on editable graphics/layers, not a separate flat render artifact.

Basic animation needs:

- Graphic in/out.
- Layer in/out.
- Dissolve.
- Wipe.
- Slide.
- Scale/pop.
- Duration.
- Delay.
- Easing.
- Direction.

Questions:

- Are animations per-layer or per-graphic?
- How are animation actions triggered?
- How does Operator Take/Clear trigger animation?
- How does this map to OGraf `playAction`, `updateAction`, and `stopAction`?
- How does AI author animation metadata?

Recommendation:

Plan for both graphic-level and layer-level animation metadata, but do not implement animation runtime before project persistence and rehearsal findings are resolved.

## 20. OGraf export/import compatibility layer

Doctrine:

GFX Studio's internal editable model remains the source of truth. OGraf is a future export/import compatibility layer.

Future mappings:

- GFX Saved Graphic -> OGraf package.
- GFX layer graph -> OGraf Web Component generation.
- GFX template fields -> OGraf schema/data arguments.
- GFX animations -> OGraf actions/action durations.
- GFX assets -> OGraf resources.
- GFX thumbnails -> OGraf thumbnails.
- GFX render requirements -> OGraf render requirements.

Import considerations:

- OGraf package -> GFX import may be possible for constrained packages.
- Full-fidelity import from arbitrary OGraf packages may be hard.
- Imported packages may become locked components or editable approximations.

Recommendation:

Design toward OGraf compatibility, but do not require OGraf compliance for beta and do not make OGraf the internal editing model.

## 21. OGraf / DaVinci / After Effects workflow considerations

Roland / OGraf call insights:

- OGraf Graphics API/spec exists.
- Server-side Control API is coming / draft.
- DaVinci Resolve support may matter.
- StreamShapers-style After Effects to DaVinci workflows may be relevant.
- Designers may still use After Effects.

GFX Studio opportunity:

Make good-enough animated graphics easier than After Effects / NLE workflows for many users, while keeping the door open to OGraf and DaVinci interoperability.

Questions:

- Could GFX Studio export something usable in an OGraf / DaVinci workflow later?
- Could GFX Studio import OGraf templates from AE / DaVinci workflows?
- What is minimum viable interoperability?
- Is this a beta requirement?

Recommendation:

Not a beta requirement. Track the compatibility layer in IA so future choices do not block it.

## 22. AI-generated editable graphics schema

Future AI assistant behavior should generate editable GFX Studio layer JSON, not flat images.

AI output should include:

- Saved Graphic metadata.
- Valid layer objects.
- Optional asset placeholders.
- Optional template field metadata.
- Optional animation metadata later.
- Brand-aware color and typography choices.

Safety needs:

- Strict JSON schema.
- Validation before insertion.
- Supported layer-type whitelist.
- Bounds and value repair.
- Token/cost controls.
- User limits.
- Backend-only API keys.
- Audit/generation logs.

Questions:

- Should AI generate Saved Graphics, Templates, or Elements?
- How are AI outputs validated?
- How does the user edit after generation?
- How does AI modify selected layers later?

Recommendation:

First AI graphics should create Saved Graphics using the internal editable model. OGraf export can happen later from that model.

## 23. Asset packaging and references

Assets need durable references and export packaging rules.

Internal references:

- Image layers reference `assetId`.
- Project owns assets.
- Preview / Program snapshots carry asset bundles or immutable asset references sufficient to render.

Export packaging:

- GFX project export should include project JSON and assets.
- OGraf export should map assets to OGraf resources.
- Missing assets should have explicit missing-state behavior.

Questions:

- Do exports inline assets or reference URLs?
- Are assets versioned?
- Can multiple projects share assets?
- How are large videos handled later?

Recommendation:

Use project-owned assets first. Consider global/team asset libraries later.

## 24. Operator runtime instances vs saved templates

These concepts must stay separate:

- Saved Graphic / template: editable design source.
- Sequence item: operator show-order entry referencing a graphic.
- Preview snapshot: staged runtime instance.
- Program snapshot: live runtime instance.
- Output render: Program-only presentation.

Questions:

- Does a Sequence item reference the latest Saved Graphic?
- Does Preview freeze a version?
- Does Program freeze a version?
- How are template field values stored per Sequence item?
- How do animations/playback states live separately from template design?

Recommendation:

Saved Graphics can remain editable sources. Sequence items reference those sources plus future per-item data. Preview and Program freeze renderable snapshots.

## 25. Local dev / staging / production implications

Local dev:

- Can use in-memory/session or local file fixtures.
- Should preserve fast reset and smoke workflows.

Staging:

- Should have realistic storage, uploads, and project URLs.
- Should protect beta tester data.
- Should allow rehearsal of Output URLs.

Production:

- Needs user/project isolation.
- Needs asset storage.
- Needs safe Output sharing.
- Needs operational safeguards around live state.

Questions:

- What data is local-only?
- What data persists in staging/prod?
- How do beta testers create projects?
- Are projects private?
- Are sessions shareable?
- How are Output URLs protected?

## 26. Security / beta constraints

Security constraints:

- No exposed AI API keys in browser.
- No unsafe public project editing.
- No unexpected Program auto-restore.
- Upload size limits.
- Asset MIME/type validation.
- User/session isolation.
- Clear beta tester data expectations.
- Private-by-default projects.
- Output URL access rules.

Beta should favor safe, bounded storage over broad collaboration or public sharing.

## 27. What not to implement yet

Do not implement in this pass:

- Persistence.
- Database.
- Backend APIs.
- Authentication.
- Billing.
- OGraf import/export.
- AI graphics generation.
- Sports widgets.
- Animation runtime.
- Project UI changes.
- Designer bottom tray.
- Include in Show.
- Production asset storage.

This is documentation only.

## 28. Proposed implementation sequence after 10A

Recommended sequence:

1. Finalize rehearsal findings and MVP blockers.
2. Define concrete Project JSON schema.
3. Define Saved Graphic, Asset, Sequence, Brand, and live-state boundaries.
4. Add schema validation and repair tests before storage.
5. Prototype local project save/load without backend complexity.
6. Add Designer project/file management UI only after schema is stable.
7. Add Include in Show as a Saved Graphic property.
8. Add Operator Add Graphics filtering/prioritization.
9. Plan production storage and asset hosting.
10. Only then evaluate backend/auth/billing requirements.

OGraf, AI, widgets, animation, and production collaboration should follow after the core project model is solid.

## 29. Risks and open questions

Risks:

- Persisting live state too early could accidentally restore Program content.
- Asset storage can become expensive or insecure if rushed.
- OGraf compatibility could overcomplicate beta if treated as the editing model.
- AI output could create invalid or uneditable graphics without a strict schema.
- Template fields and widgets can blur Designer and Operator responsibilities if not modeled carefully.
- Project management UI can sprawl if it is built before IA is settled.

Open questions:

- Should beta projects auto-save continuously?
- Should users explicitly save versions?
- Should Preview / Program restore after reload?
- Should Output URLs require auth, tokens, or project-level sharing?
- Should multiple Sequences exist in beta?
- What is the smallest useful asset storage implementation?
- How much OGraf metadata should be stored before export exists?

## 30. Final recommendation

Proceed with GFX Studio's internal editable project/layer model as the source of truth.

For the next implementation phase, define a Project schema around saved graphics, assets, Brand settings, and Operator Sequences while keeping Preview / Program live-state separate. Do not implement persistence until the schema and live-state boundaries are explicit and tested.

Treat OGraf as a future export/import target. Design toward compatibility, but keep beta simple.

Treat AI as a future editable-layer generator. AI should create valid GFX Studio layer JSON first, with OGraf export as a later compatibility path.
