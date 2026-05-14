# KNOWN_RISKS.md

## Product Direction Risks

### Risk: Reverting Back To Timer-First Product

The earlier timer prototype was useful, but the product direction has changed.

GFX Studio should not become merely a sports timer app.

Mitigation:
- Build Designer first.
- Treat timers/widgets as later modules.
- Keep NewBlue Titler / Deko / Canva as stronger reference points than KeepTheScore.

### Risk: Confusing Surface Names With Broadcast State

Designer may have an editing preview, but Deko-style Preview/Program belongs mainly to the Operator surface.

Clean Output should render Program state for MVP.

Mitigation:
- Use clear naming:
  - Designer / Editor
  - Operator / Live Control
  - Clean Output / Renderer

### Risk: Output Surface Becomes Too Complex Too Early

Clean Output may eventually support Program, Preview, multiview, or multiple channels.

For MVP, Program-only output is safest.

Mitigation:
- Keep renderer state-aware but UI-free.
- Do not add unnecessary controls to Output.

### Risk: Old Prototype Gets Deleted

The sports timer prototype contains useful lessons and possible future widget logic.

Mitigation:
- Archive it.
- Document it.
- Do not delete unless Adam explicitly approves.

### Risk: Designer Drag Browser Compatibility

Designer text-layer drag-to-move has been smoke-tested successfully in Chrome and Safari. During early testing, the same interaction did not work reliably in Comet browser.

Mitigation:
- Treat Chrome and Safari as primary MVP test browsers for now.
- Re-test pointer events in Comet later if it becomes an important target.
- Keep Designer drag behavior based on standard pointer events and avoid browser-specific APIs where possible.

### Risk: Program Snapshot Follow-Up Work

Program snapshot isolation has been introduced so Take copies the current Preview graphic into Program. Designer edits after Take should no longer mutate live Output until Take is pressed again.

Remaining future work still includes animation playback state, sequence state, Read Preview, Read Program, Preview/Program copy or swap operations, and sequence-driven Preview loading.

Future mitigation:
- Add Program playback state for in/out animation.
- Add sequence/rundown state that loads graphics to Preview before Take.
- Add dedicated Read Preview / Read Program controls.

### Operator Gap: Read Preview / Read Program

Clear Preview and Clear Program are now implemented separately.

Deko-style operation should eventually add more Preview/Program utilities, including Read Preview, Read Program, Preview/Program copy or swap operations, and sequence-driven Preview loading. Clear Preview currently clears only the Operator Preview queue and leaves the Designer working graphic intact.

### Risk: Design Library Is Still Session-Local

Designer now edits saved graphics in the session `graphics` list, and Operator loads a snapshot of a saved graphic into Preview. This is the right separation for broadcast behavior, but the library is still local/in-memory plus browser cache for the current MVP.

Future mitigation:
- Move project/library/show state behind server-owned APIs.
- Treat Designer, Operator, and Output as separate clients coordinated by server state.
- Keep Operator Preview and Program as snapshots/instances rather than live Designer references.

### Risk: Bounds And Asset Handling Before Image Upload

Text and rectangle layers share `x`, `y`, `width`, and `height`, but resize handles, explicit text overflow behavior, and image asset storage are not implemented yet. Adding image upload before those decisions could create one-off behavior for image sizing, cropping, and aspect ratio.

Mitigation:
- Use `TRANSFORM_IMAGE_ROADMAP.md` as the plan before image upload.
- Establish text bounding box and overflow behavior first.
- Add shared resize handles before or alongside image upload.
- Store uploaded images in an `assets` collection and reference them from image layers by `assetId`.
- Warn above 2 MB and block local MVP image uploads above 5 MB.
- Copy used asset data into Program snapshots so live Output survives later Designer asset edits.
- Keep all bounding boxes, handles, and crop controls Designer-only.
