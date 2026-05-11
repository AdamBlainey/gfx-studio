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
