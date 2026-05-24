# Pass 8P - Designer Checkpoint Documentation

## 1. Summary

Designer is now in a strong checkpoint state. It has a clear creative left rail, a stable canvas editing surface, a polished contextual toolbar, and a simplified Inspector that acts as an advanced fallback rather than the primary editing surface.

This checkpoint documents what is currently working, what has passed smoke, what is intentionally deferred, and what should come next before larger persistence, project management, or rendered thumbnail architecture is introduced.

## 2. Product thesis

Canva for editing. Deko for operating.

Designer is the creative surface for building and editing saved graphics. Operator is the live surface for sequencing and taking those graphics to air. Output remains a clean Program-only renderer.

## 3. Designer principle

Designer should make users feel creative before it makes them feel technical.

The current UI direction supports that principle by emphasizing visual tools, compact controls, direct canvas editing, and card-based graphic management instead of prototype-style warnings or model-centric language.

## 4. Current Designer layout

The Designer left rail now follows this creative structure:

1. Brand
2. Graphics
3. Design
4. Layers
5. Elements
6. Inspector

The canvas is the main creative surface. The contextual toolbar is the primary quick-edit surface for selected layers. The Inspector is now an advanced/fallback detail surface for position, size, source metadata, and other lower-frequency fields.

## 5. Brand card

The Brand card works as the foundation for brand-aware defaults:

- Typography defaults control new text layer font family, size, weight, and style.
- Per-element defaults control new text, rectangle, strip, pill, and badge colors.
- Brand Apply works for compatible selected layers.
- Brand settings affect newly created layers.
- Existing layers remain unchanged when Brand defaults change.
- Image layers are excluded from Brand color application.
- Paid/pro gating is intentionally deferred.

Brand is currently a useful editing aid, not a billing or entitlement surface.

## 6. Graphics card browser

The Graphics card browser is the primary saved graphic management UI.

Current capabilities:

- New graphic creation works.
- Graphic cards can open/select saved graphics.
- Graphic cards can rename, duplicate, and delete saved graphics.
- The old Details fallback has been removed or demoted so cards carry the main workflow.

Graphics cards do not yet have real thumbnails or rendered mini previews.

## 7. Elements section

The Elements section exists as the future home for reusable creative starting points and insertable modules.

Current starter graphics:

- Lower Third
- Title Card
- Sponsor Bug

Future Elements may include:

- sports scores
- clocks
- timers
- weather
- market widgets
- templates
- image/assets browser

The current Elements section is intentionally small. It does not include search, a store, a flyout library, or real thumbnails yet.

## 8. Design tools

The Design section contains the core creation tools:

- Text
- Image upload
- Rectangle
- Strip
- Pill
- Badge

These tools have visual affordances rather than plain text-only controls. Rectangle now defaults to square corners. Pill and Badge remain visually distinct through their shape-specific defaults.

All generated layers remain normal editable layers that can be selected, moved, resized, reordered, styled, and deleted.

## 9. Contextual toolbar

The contextual toolbar is the primary quick-edit surface and is stable across selection states.

Text controls include:

- font
- size
- style/weight
- color
- stroke color
- stroke width

Shape controls include:

- fill
- opacity
- stroke color
- stroke width

Image controls include:

- fit
- opacity

The toolbar height is stable, and the toolbar is visually cleaner after label cleanup. It no longer relies on unnecessary pill labels to explain control groups.

## 10. Canvas editing behavior

Canvas editing is working and smoke-tested:

- Direct canvas text editing works.
- Double-click enters text editing.
- Typing updates text.
- Delete and Backspace behavior remains safe depending on edit mode.
- Canvas deselect works.
- Drag and resize work.

Designer edits do not affect Operator Preview, Operator Program, or Output until Operator explicitly loads or takes a saved graphic.

## 11. Layer stack behavior

The Layer stack is now more visual and less technical:

- Layer row icons exist.
- Technical prefixes such as visible type labels have been removed.
- Designer layer drag reorder works.
- Per-row trash/delete works.
- Keyboard Delete works when focus is safe.

Layer rows remain selectable, draggable, reorderable, and deletable without changing Operator Preview, Program, or Output.

## 12. Inspector role

The Inspector has been simplified. It is no longer the primary styling surface.

Current role:

- advanced position fields
- size fields
- layer type details
- image source metadata where relevant
- fallback/detail controls where useful

Most primary styling controls now live in the contextual toolbar. Future reduction may still be evaluated, but the major simplification work is mostly done.

## 13. Output safety contract

Designer preserves the three-surface safety contract:

- Designer edits never directly change Output.
- Operator Preview and Program snapshots remain isolated from ongoing Designer edits.
- Output renders Program only.

This is central to the product architecture. Designer can freely edit saved graphics without surprising the live output.

## 14. Smoke-test status

Recent Designer smoke coverage has passed for:

- Brand card
- Brand typography defaults
- Brand per-element defaults
- Brand Apply
- Graphics card browser
- Elements starters
- Design tools
- text, image, rectangle, strip, pill, and badge layers
- shape fill, opacity, and stroke
- text fill and stroke
- direct canvas text editing
- canvas deselect
- contextual toolbar behavior and height stability
- layer row icons
- layer drag reorder
- per-row layer trash
- simplified Inspector
- Operator stability
- Output Program-only behavior

The current Designer surface is a credible creative editing checkpoint.

## 15. Known issues and limitations

Known limitations:

- There are no real rendered thumbnails yet.
- Generic thumbnails/icons exist in Operator and layer rows, but there is not a full shared system.
- Custom font picker is deferred.
- Custom color picker is deferred.
- Project management and persistence are not implemented.
- Image/assets browser is not implemented.
- Template/Elements flyout, search, and store concepts are not implemented.
- Brand paid/pro gating is not implemented.
- Some internal model terms may remain technical even when visible UI copy has improved.
- Full project thumbnail architecture should wait for persistence and project management planning.

These are acceptable limitations for the current checkpoint.

## 16. Deferred Designer work

Deferred Designer work includes:

- shared generic thumbnail/icon system
- consistent thumbnail/icon style for Designer Graphics cards and Elements
- graphic card thumbnails or mini previews
- project management and persistence
- custom font picker
- custom color picker
- image/assets browser
- more Elements, templates, and widgets
- template search, flyout, or store concepts
- Brand paid/pro gating
- potential further Inspector reduction if the toolbar and canvas can absorb more workflows cleanly

## 17. Shared thumbnail/icon system recommendation

Do not rush rendered thumbnails.

The next visual consistency pass should start with a shared generic thumbnail/icon system. It should be used consistently across:

- Designer Graphics cards
- Designer Elements
- Operator Sequence rows
- Operator Add Graphic rows

This system should provide recognizable visual identifiers without introducing cache, persistence, or async rendering complexity too early.

True rendered thumbnails and thumbnail caching should wait for persistence/project management planning.

## 18. Persistence/project management outlook

Persistence should be planned deliberately.

A future project model should clarify:

- saved graphics
- assets
- brand settings
- Operator sequences
- live Preview/Program state
- what is saved versus what is live-only

Do not bolt persistence onto the current session model without a plan. The saved/live boundary is important enough to deserve explicit architecture.

## 19. Relationship to Operator

Designer creates and edits saved graphics.

Operator sequences and operates those graphics through Preview, Program, live controls, and Sequence workflow.

Output renders Program only.

Designer and Operator can share visual identifiers, thumbnail language, and saved graphic references, but their UIs should remain distinct. Designer should feel creative and editable. Operator should feel fast, safe, and live-show ready.

## 20. Final checkpoint recommendation

Designer is ready to be treated as a stable creative checkpoint.

Recommended next direction:

1. Build a shared generic thumbnail/icon system.
2. Apply that system to Designer Graphics cards and Elements.
3. Then begin persistence/project management planning.

This order keeps the product moving visually without prematurely committing to a rendered thumbnail cache or project storage architecture.
