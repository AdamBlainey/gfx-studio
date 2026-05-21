# Pass 6B - Designer Visual Browser Plan

## 1. Summary

This pass plans the Designer visual browser and the next Designer layout direction. It does not implement the browser, change layout, add persistence, or alter model behavior.

The Designer browser should answer one clear question: "These are my projects and graphics. Which one do I want to open, edit, create, duplicate, rename, or organize?"

That is different from the Operator rundown. The Designer browser is a creative asset and project management surface. The Operator rundown is a live show-control surface.

## 2. Product thesis

Canva for editing. Deko for operating.

Designer should become more Canva-like over time: visual, approachable, canvas-first, and organized around creative documents. Operator should remain Deko-inspired: fast, deliberate, rundown-first, and built around Preview, Program, Take, Clear, and keyboard confidence.

## 3. Designer job-to-be-done

Designer helps a creative user make and maintain source graphics.

The Designer should let the user:

- Find a project or saved graphic quickly.
- Open a graphic for editing.
- Create a new graphic.
- Duplicate an existing graphic as a starting point.
- Rename, delete, or eventually archive graphics.
- Edit layers, assets, typography, color, bounds, and composition.
- Understand which graphic is currently open on the canvas.
- Work without needing to think about Preview, Program, Read Next, Take, or live output risk.

## 4. Why the current Designer UI feels unwieldy

The current Designer UI is functionally strong, but it still feels like construction scaffolding:

- Saved graphics are exposed through a select and text field rather than a visual browser.
- Session diagnostics and Reset Session are visible inside the creative workspace.
- The left sidebar mixes direction copy, diagnostics, saved graphic management, layer creation, layer list, and inspection.
- The active graphic is not presented as a visual document with context, thumbnail, or file-like affordances.
- Creative actions and system/debug actions have similar visual weight.
- The canvas is important, but the surrounding controls make the surface feel more administrative than creative.

The model foundation is good. The UI expression has not yet caught up.

## 5. Visual browser purpose

The visual browser should make saved graphics feel like editable design documents.

It should provide:

- Visual recognition through thumbnails or canvas previews.
- Fast open/select behavior.
- Clear current-open state.
- Create, duplicate, rename, and delete actions.
- Future grouping by project, show, folder, or collection.
- A safe bridge from a simple local session toward a project/show file model.

The browser should not feel like a live trigger panel. It should feel like a creative file browser.

## 6. Project browser concept

Projects should eventually represent a creative container for related saved graphics, assets, and show metadata.

In the current MVP, the session can continue acting as a combined local project/show document. A future project browser can appear later when persistence is more mature.

Possible project browser jobs:

- Show recent projects.
- Create a new project.
- Open an existing project.
- Duplicate a project.
- Rename or archive projects.
- Show basic project metadata, such as graphic count and last modified time.

Project browsing should not be implemented until the app has a clear persistence story. For now, the Designer browser should focus on saved graphics inside the current session.

## 7. Graphic browser/card concept

A Designer graphic card should eventually represent one editable saved graphic.

Candidate card content:

- Thumbnail or generated preview.
- Graphic name.
- Current-open indicator.
- Layer count.
- Last modified time, once available.
- Optional asset count or image indicator.
- Optional "in Program" or "used in rundown" status only if it can be shown without importing Operator mental burden.

Candidate card actions:

- Open/Edit.
- Duplicate.
- Rename.
- Delete or Archive.
- More menu for lower-frequency actions.

Primary card click should open the graphic in Designer. It should not load Preview, change Program, alter the Operator selected row, or affect Output.

## 8. Saved graphics vs projects

Saved graphics are editable source assets. They contain the graphic document content: layers, canvas size, visual properties, and asset references.

Projects are future containers. They may eventually own:

- Saved graphics.
- Imported image assets.
- Rundown definitions.
- Show metadata.
- Local or server-side persistence boundaries.

The current saved graphics library is enough as a model foundation for a first Designer browser. It already supports create, rename, duplicate, delete, and active design graphic selection. Project-specific model changes should wait until the product needs multi-project save/load or server-side collaboration.

## 9. Designer layout direction

Designer should move toward a canvas-first creative layout:

- Visual browser in a left rail or collapsible side panel.
- Large central canvas as the dominant workspace.
- Layer list close to the browser or canvas, but visually subordinate to the canvas.
- Inspector on the right for selected layer properties.
- Asset/image handling near creative tools, not near live controls.
- Debug/session tools moved out of the main creative path.

The first visual browser implementation should be modest: a better Saved Graphics browser, not a full project dashboard.

## 10. Left rail / browser direction

The left rail should eventually become a creative navigation area.

Possible left rail zones:

- Project or current session identity.
- Saved graphics browser.
- New graphic action.
- Asset library entry point.
- Layer list or tabs between Graphics, Layers, Assets.

The left rail should avoid live-operation terms. It should not include Take, Read Next, Clear Program, Program status, or Output status.

## 11. Canvas-first workspace direction

The canvas should feel like the center of gravity.

Recommended direction:

- Keep the stage large and readable.
- Make the current open graphic name visible near the canvas.
- Keep direct manipulation handles and drag behavior.
- Reduce competing panel weight around the canvas.
- Keep helper copy minimal and contextual.
- Avoid putting diagnostics or live-state summaries in the main canvas area.

The Designer should communicate: "You are editing this graphic document."

## 12. Layer controls direction

Layer controls should remain Designer-only.

Recommended direction:

- Keep Add Text, Add Rectangle, and Upload Image close to the creative workspace.
- Make the layer list more scannable over time.
- Keep layer ordering controls visible when relevant.
- Consider grouping creation controls separately from selected-layer inspection.
- Avoid making layer controls look like Operator trigger rows.

Layer controls should never appear in Output and should not be part of the Operator live-control surface.

## 13. Style controls direction

Style controls should stay in a Designer inspector.

Expected style areas:

- Text content.
- Font family, size, weight, style, and alignment.
- Fill/text color.
- Position and dimensions.
- Rectangle color and opacity.
- Image fit and asset reference.
- Layer order.

Style controls should be scoped to the active selected layer. They should not be mixed with saved graphic CRUD or Operator load/take controls.

## 14. Asset/image handling direction

Image handling is currently upload-oriented. That is enough for now, but the visual browser raises future asset library questions.

Future asset direction:

- Image assets should appear as reusable project assets.
- Browser cards may show whether a graphic uses image assets.
- Missing images should be represented safely in Designer before they become an Operator problem.
- Upload validation should remain explicit: JPG, PNG, WebP, 5 MB cap unless product requirements change.
- Asset management should not mutate Preview or Program snapshots.

Image upload should remain a creative action, not an Operator action.

## 15. What Designer should not show

Designer should not show:

- Take.
- Read Next.
- Clear Program.
- Clear Preview, unless future design-preview clearing has a separate meaning.
- Program controls.
- Operator shortcut help.
- Rundown management.
- Direct-to-air actions.
- Output rendering controls.
- Live operation warnings unless a future collaboration mode makes them necessary.

Designer should also avoid making the user think a saved graphic edit is automatically changing air. The model already protects Preview and Program snapshots; the UI should reinforce that separation.

## 16. Relationship to Operator rundown

The Designer browser and Operator rundown may reference the same saved graphics, but they serve different jobs.

Designer browser:

- Opens source graphics for editing.
- Manages graphic documents.
- Uses visual cards and creative metadata.
- Does not care about show order.

Operator rundown:

- References saved graphics as show-control items.
- Has independent ordering, labels, selection, Preview-loaded state, Program-taken state, and missing-source state.
- Loads snapshots to Preview.
- Takes Preview to Program.

Designer should not become a rundown editor. Operator should not become a layer editor.

## 17. Data/model implications

The current saved graphics model can support an initial visual browser:

- Saved graphic id.
- Saved graphic name.
- Active design graphic id.
- Layers and assets for preview rendering.
- CRUD actions already exist.

Likely later model additions:

- Graphic created/updated timestamps.
- Thumbnail cache or render-preview metadata.
- Project id or project document wrapper.
- Archive/delete distinction.
- Tags, folders, or collections if simple project lists become insufficient.
- Asset library metadata.
- Dirty/saved state once persistence exists.

Avoid adding project model complexity until the persistence boundary is clearer.

## 18. Future UI states

The Designer browser should eventually handle these states:

- Empty project with no user-created graphics.
- One graphic only.
- Many graphics.
- Current open graphic.
- Graphic being renamed.
- Delete confirmation.
- Duplicate success and immediate open.
- Missing asset warning.
- Thumbnail loading.
- Thumbnail unavailable.
- Graphic used in rundown.
- Graphic currently loaded in Preview or live in Program, if surfaced later.

The "currently live in Program" question should be deferred. Showing it could help avoid surprise during edits, but it risks importing Operator anxiety into Designer. If implemented, it should be quiet metadata, not a live-control affordance.

## 19. Tests needed later

When the visual browser is implemented, tests should cover:

- Browser renders all saved graphics.
- Active/open graphic card is marked.
- Card click opens the graphic in Designer only.
- Card click does not mutate Operator selected item, Preview, Program, or Output.
- New creates a saved graphic and opens it.
- Duplicate creates a new saved graphic and opens it.
- Rename updates saved graphic metadata only.
- Delete removes a saved graphic without clearing Preview or Program.
- Delete cannot create a zero-graphic broken state.
- Thumbnail/preview rendering does not expose editing handles.
- Missing image/asset state renders safely.
- Designer browser remains separate from Operator rundown.
- Output remains Program-only.

If thumbnails are added later, tests should distinguish thumbnail rendering from live Output rendering.

## 20. Proposed Pass 6C or 6D

Recommended Pass 6C: Operator Rundown Layout Plan.

Plan how the Operator surface should separate show preparation, rundown operation, Preview/Program confidence, keyboard help, and diagnostics before additional Deko-inspired power is added.

Recommended Pass 6D: Designer Visual Browser UI Foundation.

Implement the first visual saved graphics browser only after the Operator layout plan is captured. The first implementation should:

- Replace or augment the current select-based Saved Graphics panel with graphic cards.
- Keep current saved graphic actions.
- Show the active/open graphic clearly.
- Avoid thumbnails if they add too much risk; use simple visual cards first if needed.
- Preserve all current Designer, Operator, Preview/Program, and Output isolation behavior.
