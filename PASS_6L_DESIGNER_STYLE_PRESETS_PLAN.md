# Pass 6L - Designer Style Presets Plan

## 1. Summary

Pass 6L is a planning-only pass for lightweight Designer style presets and starter graphic concepts.

The goal is to make GFX Studio feel more creative and approachable without turning presets into a full template system yet. Presets should help users create useful broadcast graphics quickly, using the existing text, rectangle, and image layer architecture.

No app behavior changes in this pass.

## 2. Product thesis

Canva for editing. Deko for operating.

Style presets belong on the Designer side of that thesis. They should help users create attractive editable graphics, while Operator continues to handle live show control through rundown, Preview, Program, Read Next, Take, and Clear actions.

## 3. Designer principle

Designer should make users feel creative before it makes them feel technical.

Better defaults already help. Presets are the next step: they reduce blank-canvas friction and give users a visual starting point that feels closer to broadcast graphics than raw shape construction.

## 4. Why presets matter

Presets matter because users often know the result they want before they know the layer structure required to build it.

A user may want "a lower third" or "a sponsor bug," not "one rectangle at x/y with a text layer above it." Lightweight presets can translate creative intent into editable layers while preserving the simple Designer model.

Presets should:

- Make the first result look intentional.
- Teach the product's broadcast visual language.
- Reduce repetitive setup for common graphics.
- Keep all output editable after creation.
- Preserve the separation between design and live operation.

## 5. Presets vs templates

Presets are lightweight starters or style commands.

Templates are richer reusable structures that may eventually include thumbnails, placeholder fields, brand variants, data bindings, locked regions, and reusable layouts.

For the near term, presets should stay smaller:

- A preset may create a saved graphic with a few normal layers.
- A preset may add one styled layer to the active graphic.
- A preset may apply a style to the selected layer.
- A preset should not require a template engine.

Templates can come later, once saved graphics, projects, thumbnails, and persistence are stronger.

## 6. Presets vs saved graphics

Saved graphics are user-created editable source documents.

Presets are factory or styling choices that create normal editable content. After a preset is used, the result should behave like any other saved graphic or layer.

A preset is not live. It should not load Preview, change Program, or affect Output. The Operator still decides when a saved graphic enters Preview and when Preview is taken to Program.

## 7. Presets vs future projects

Projects are future persistence containers for saved graphics, assets, rundowns, and show state.

Presets should not wait for projects. The first implementation can work inside the current local session and saved graphics model. Later, projects may carry preset libraries, team presets, brand presets, or imported preset packs.

The near-term rule should be: presets create or style editable content inside the current project/session, but they are not project records themselves.

## 8. Candidate starter graphic presets

Initial starter graphic presets should be broadcast-oriented and achievable with existing layer types:

- Lower Third: a readable name/title strap near the lower safe area.
- Name Strap: a simpler single-line identifier for names, roles, or locations.
- Title Card: a large centered title with supporting accent shape.
- Sponsor Bug: a compact corner graphic for sponsor or station identity.
- Score Bug Building Block: a simple panel structure that can later evolve into data-driven score graphics.
- Fullscreen Title: a large graphic for segment titles or show breaks.
- Coming Up / Next: a promo-style graphic for upcoming segments.
- Final Score: a static final-score layout without live scoring logic.
- Simple Corner Bug: a small persistent identifier or badge.

These should be starters, not locked templates. Users should be able to edit every layer immediately.

## 9. Candidate layer style presets

Layer style presets can make the current tools feel more creative without adding new layer types:

- Headline Text: large, high-contrast title text.
- Small Label Text: compact uppercase label or descriptor text.
- Lower Third Bar: a rounded broadcast strap shape.
- Accent Pill: a small rounded accent behind a short label.
- Sponsor Box: a compact rectangular badge area.
- Dark Glass Panel: a translucent dark panel for readable overlays.
- Highlight Strip: a narrow accent bar for hierarchy or team color.

Layer style presets should apply only to the active layer or add a single new styled layer, depending on the control.

## 10. Text preset direction

Text presets should prioritize readability and broadcast usefulness.

Good initial text preset ideas:

- Headline
- Player Name
- Role / Title
- Small Label
- Score Number
- Segment Title

They should use safe web fonts or existing font choices, strong contrast, sensible sizes, and bounds that work at 1920x1080. They should avoid fragile custom font dependencies until font loading is intentionally designed.

All text preset output must remain editable through the existing text inspector.

## 11. Shape preset direction

Shape presets should use the existing rectangle layer and styling fields.

Good initial shape preset ideas:

- Lower-third bar
- Rounded name strap
- Accent pill
- Sponsor box
- Dark translucent panel
- Highlight strip

These should use sensible positions, bounds, fill colors, opacity, and corner radius where supported. They should feel like building blocks for lower thirds, bugs, and title cards rather than generic rectangles.

All shape preset output must remain editable through the existing rectangle inspector.

## 12. Color preset direction

Color presets should be broadcast-safe, high-contrast, and restrained.

Near-term color presets can be simple named combinations:

- Dark panel with bright text
- Teal accent with white text
- Blue accent with light text
- Gold highlight on dark base
- Neutral slate with color accent

Avoid one-note palettes and avoid locking the product into a single house style. These presets should provide useful starting points, not a brand system.

Brand kits, theme palettes, and team colors can come later.

## 13. Broadcast-safe defaults

Preset output should assume 1920x1080 graphics and respect broadcast readability.

Guidelines:

- Use large enough text for video output.
- Avoid tiny labels as the primary content.
- Keep important content away from extreme edges.
- Use strong foreground/background contrast.
- Avoid shapes that cover the entire canvas unless intentionally fullscreen.
- Prefer editable layer structures over baked artwork.
- Never affect Preview, Program, or Output until Operator explicitly loads and takes.

## 14. Designer UI placement

Presets should appear near creative tools or the Designer card browser.

Possible first placement:

- A compact "Starters" area near Add Text, Add Rectangle, and Upload Image.
- A "New from starter" option in or near the saved graphics card browser.
- A small style preset row inside the selected layer inspector.

The copy should use creative language:

- "Lower Third"
- "Title Card"
- "Accent Pill"
- "Headline"

Avoid technical language such as "factory," "schema," "action payload," or "instantiate."

Presets should not crowd the canvas and should not resemble Operator controls.

## 15. Data/model implications

The first preset implementation should prefer no model change.

Recommended near-term approach:

- Add static preset definitions or factory helpers.
- Use existing saved graphic and layer structures.
- Use existing text, rectangle, and image layer types.
- Reuse existing actions where possible.
- Keep preset ids separate from saved graphic ids if ids are introduced.
- Treat preset-created content as normal editable content after creation.

If preset helpers become substantial, they should live in a focused module that can be unit tested without coupling Designer UI to Operator state.

## 16. Tests needed later

Future preset implementation should include tests for:

- Preset controls render in Designer.
- Starter preset creates a saved graphic with expected layers.
- Layer preset adds or styles the expected layer.
- Preset-created text remains editable.
- Preset-created rectangles remain editable.
- Preset-created graphics can be duplicated, renamed, and deleted.
- Presets do not mutate Operator rundown selection.
- Presets do not load Preview.
- Presets do not mutate Program.
- Presets do not change Output.
- Loading a preset-created graphic to Preview creates an isolated snapshot.
- Taking a preset-created Preview freezes Program as expected.
- Output remains Program-only.

## 17. What not to build yet

Do not build these yet:

- Full template system
- Project persistence
- Thumbnail generation
- Preset marketplace or preset packs
- Brand kit or team color management
- New layer types
- Data-driven score widgets
- Shared Designer/Operator browser UI
- Drag-and-drop browser behavior
- Direct-to-Program preset actions
- Operator preset controls

Presets should remain a Designer creation aid, not a live operation shortcut.

## 18. Proposed Pass 6M

Recommended Pass 6M: Designer Starter Preset Model Helpers.

This should be a small model/helper pass before UI:

- Define a tiny set of static starter presets.
- Implement factory helpers that produce ordinary saved graphic/layer data.
- Cover Lower Third, Title Card, and Sponsor Bug first.
- Use only existing layer types.
- Add tests for generated layer structure and isolation from Preview/Program.
- Do not add visible preset buttons yet unless explicitly scoped.

That keeps the preset foundation testable before adding new Designer controls.

## 19. Risks and open questions

Risks:

- Presets could quietly become a template system too early.
- Too many presets could clutter the Designer surface.
- Presets could confuse users if they look like live Operator actions.
- Poor visual presets would hurt trust more than no presets.
- Preset ids could become tangled with saved graphic ids if not separated.

Open questions:

- Should the first visible preset action create a new saved graphic or add layers to the current graphic?
- Should style presets appear only when a layer is selected?
- Should starter graphic presets live near the card browser or creative tools?
- Should presets eventually show mini previews before full thumbnail infrastructure exists?
- Should users be able to save their own presets before project persistence exists?

## 20. Final recommendation

Start with lightweight static preset helpers, not UI-heavy templates.

Use the existing layer model, make every result editable, and preserve the three-surface contract:

- Designer presets create editable saved graphics or layers.
- Operator decides what loads to Preview.
- Take decides what reaches Program.
- Output renders Program only.

This gives Designer a more creative path forward without weakening the live-operation safety model that is already working.
