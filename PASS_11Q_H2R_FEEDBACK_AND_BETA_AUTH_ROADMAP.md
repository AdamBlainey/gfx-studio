# Pass 11Q - H2R Feedback And Beta Auth Roadmap

## Summary

Will Johnson's H2R feedback validates the GFX Studio thesis: users need both design and live operation. The feedback should shape the roadmap, not pull advanced features into Sprint 1 before auth/access and wider beta readiness.

GFX Studio should keep moving along this strategic path:

`Trusted preview -> auth/access posture -> wider beta cohort -> roadmap modules`

## Strategic Path

Trusted preview proves the public path works:

- MixUp landing page opens.
- Render app launches.
- Home / Designer / Operator / Output are understandable enough to test.
- `.gfxproject.json` export remains the keep-work path.
- public-path smoke stays green.

Auth/access posture makes a wider beta cohort manageable:

- invited testers need a clear entry boundary
- Shows/sessions need ownership or at least understandable access rules
- testers need honest data-loss expectations
- future telemetry needs consent and privacy posture

Roadmap modules should be prioritized after real beta workflow patterns emerge.

Do not let exciting H2R feature requests derail beta infrastructure.

## What Will Validated

### Live Operator Workflow

- live operation matters
- Preview/Program mental model matters
- second-person live text correction matters
- operator speed matters
- lower-third switching with operator muscle memory matters

### Production Output Workflow

- multiple outputs matter in production
- persistent lower-third output and real-time chat/effects output are separate needs
- Program and Preview monitoring matter
- Output 3 is used for recurring lower thirds
- Output 4 is used for real-time chat and special effects

### Asset Workflow

- WebM motion graphics matter for After Effects users
- imported motion graphics should be planned as browser-compatible assets later
- After Effects remains part of real broadcast graphics workflows

### Social / Comment Workflow

- real-time chat/comment highlighting matters
- H2R plus StreamNinja feels clunky for real-time social chats
- first platform priorities are YouTube, Facebook, and Rumble

### Hardware / Control Workflow

- Companion interest is real
- Elgato Stream Deck lower-third switching interest is real
- OSEE / NDI HX-style Program + Preview monitoring interest is real
- these belong after core beta readiness unless a trusted tester blocker proves otherwise

## Key Architecture Insight

### Structural Design Edits Vs Bound Live Fields

Designer structural edits must not leak into Preview, Program, or Output.

Operator Preview/Program snapshots remain the live safety boundary.

Will's instant lower-third update requirement points to a future concept of bound live fields. Bound live fields may update runtime instances intentionally when configured. This aligns with future GDD-style editable fields and template data, but it does not mean all Designer edits become live.

Possible future distinction:

- structural design edits: layer layout, styling, shapes, image placement, and template design; these remain Designer-side and require explicit Operator load/take boundaries
- bound live fields: approved text/data fields such as name, title, score, clock, comment body, or sponsor copy; these may update selected runtime instances intentionally

This model needs planning before implementation because it touches template schemas, Operator controls, runtime instances, telemetry, permissions, and Output safety.

## What Belongs Before Wider Beta

Beta/auth prerequisites:

- auth/access posture
- invite-only tester entry
- tester identity or account boundary
- Show/session ownership model
- clear session URL behavior
- keep-work path: `.gfxproject.json` until persistence exists
- decision on whether durable project storage is required before wider beta or whether export-only is acceptable for an early cohort
- tester feedback intake
- privacy/telemetry posture
- metrics destination: `dash.mixup.live`
- staging copy remains honest about preview limitations
- public-path smoke remains green

These are higher priority than H2R-inspired advanced modules for the next strategic move.

## What Can Be Validated During Trusted Preview Without Building New Modules

- Can testers reach the app?
- Can testers understand Home / Designer / Operator / Output?
- Can testers create a lower third?
- Can testers operate Load / Take / Output?
- Do testers understand export-to-keep?
- Do testers ask for auth/persistence immediately?
- Do testers hit browser/session confusion?
- Do testers want comment, multi-output, or hardware integrations enough to reorder the roadmap?

Trusted preview should answer these before GFX Studio commits to deeper feature branches.

## What Belongs After Auth / Broader Beta

Post-auth candidate modules:

- live bound fields / instant lower-third text updates
- reusable lower-third templates
- comment highlight workflow
- YouTube / Facebook / Rumble research
- WebM imported motion graphics
- multi-output routing model
- Fast Access Key assignment model
- basic telemetry event collection
- `dash.mixup.live` metrics display

## What Belongs Later / Production Integrations

Longer-term:

- NDI HX / hardware monitor output
- Companion / Stream Deck plugin or bridge
- OGraf/GDD export
- full multi-output production routing
- billing/Stripe entitlements
- production asset storage/CDN
- AI graphic generation
- marketplace/templates

## Roadmap Priority Recommendation

Recommended order:

1. Complete trusted preview stabilization.
2. Plan auth/access posture next.
3. Decide minimum beta cohort infrastructure.
4. Invite a small beta cohort.
5. Use real beta usage to rank Will-inspired roadmap modules.

## Non-Goals

This document does not implement H2R feature parity.

H2R is a useful reference, not the product spec.

Do not implement all 4 outputs yet.

Do not implement comments, WebM, NDI, hardware, or FAK before auth/access unless a tester blocker demands it.

Do not weaken Designer / Operator / Output boundaries.

Do not treat OGraf or GDD as the internal authoring model. `.gfxproject.json` remains the internal authoring source of truth; OGraf/GDD are future interoperability and template-field influences.

## Final Recommendation

Use Will/H2R feedback as roadmap evidence. It strongly validates live operation, instant field updates, social/comment workflows, multi-output interest, imported motion graphics, and hardware-control direction.

The near-term strategic goal remains:

`Trusted preview -> auth/access posture -> wider beta cohort -> roadmap modules`

Get beta access and tester identity under control before building the exciting advanced modules.
