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

### Risk: Program Currently References Graphic ID, Not A Frozen Snapshot

The current skeleton stores `programGraphicId`, which points to a graphic in the shared session graphics list. This means Designer edits to a graphic after Take may update the Program/Output if Program references the same graphic.

This is acceptable for the early skeleton, but not final broadcast behavior.

Future mitigation:
- Introduce Program snapshot state.
- On Take, copy the current Preview graphic into a Program render snapshot.
- Allow Designer/Preview edits after Take without changing live Output until Take is pressed again.

### Operator Gap: Clear Preview vs Clear Program

Deko-style operation should eventually support both Clear Preview and Clear Program.

The current skeleton only exposes Clear Program. This is acceptable for the current MVP skeleton, but the Operator surface should later add Clear Preview so operators can clear the queued/preview graphic without disturbing Program output.
