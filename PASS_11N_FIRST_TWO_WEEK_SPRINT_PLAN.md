# Pass 11N - First Two-Week Sprint Plan

## Summary

GFX Studio now has a live trusted-preview path:

- MixUp landing page at `https://mixup.live/gfx-studio/`
- Render staging app at `https://gfx-studio.onrender.com`
- public health check at `https://gfx-studio.onrender.com/api/health`
- quick app smoke for Home / Design / Operate / Output
- first trusted tester invited

The next goal is to manage feedback and stabilize the preview instead of adding broad new features.

## Sprint 1 Name

`Sprint 1 - Trusted Preview Stabilization`

## Sprint 1 Duration

June 15, 2026 through June 29, 2026.

If the calendar start shifts, treat this as two weeks from the actual sprint start date.

## Sprint 1 Goal

Make the GFX Studio public preview reliable enough for trusted testers, capture workflow feedback, and choose the next implementation priorities without overbuilding.

## Sprint 1 Principles

- Feedback before feature sprawl.
- Protect Output and live state.
- Keep staging honest about session-local work.
- Do not build persistence/auth/billing until deliberately scoped.
- Do not implement OGraf/social/NDI/FAK yet; keep them roadmap/planning.
- Keep `.gfxproject.json` export visible as the keep-work path.
- Test the actual public path, not only localhost.

## Suggested Sprint 1 Issue Order

P0 / must-do:

1. Verify full staging smoke and record results.
2. Capture Oscar trusted-preview feedback.
3. Fix any tester-blocking public path or hosted app issue.
4. Confirm landing page CTA and Google Search Console / SEO baseline remain correct.

P1 / should-do:

5. Create trusted tester feedback template.
6. Add lightweight telemetry plan before broader beta.
7. Capture H2R / Will feedback into a roadmap doc.
8. Plan live lower-third field-update model: structural edits vs bound live fields.
9. Plan auth/access posture before public beta.

P2 / backlog:

10. OGraf/GDD export compatibility planning.
11. Multi-output routing planning.
12. On-screen comment highlight planning.
13. WebM/imported motion graphics planning.
14. Operator hardware/FAK planning.

P3 / park:

15. NDI HX feasibility.
16. Stripe/billing entitlement boundary.
17. Broad AI graphic generation.
18. Full persistence implementation.
19. Full auth/accounts/workspaces.
20. Sports widgets.

## GitHub Issue Triage

### Sprint 1 Candidates

- `#34` Add lightweight telemetry plan before outside beta testing
- `#35` Capture H2R user feedback and live graphics roadmap
- `#40` Plan auth/login entry point and beta access posture
- `#42` Create first 2-week sprint board after staging deploy
- staging smoke / public path issues that emerge from Oscar or internal trusted-preview testing

### Already Effectively Done / Needs Closure Review

- `#32` Deploy first staging preview as a single Node web service
- `#33` Add MixUp landing-page handoff for GFX Studio preview

These may be closable only after Adam confirms full smoke and landing page deployment are accepted.

### Roadmap, Not Sprint 1 Implementation

- `#17` Live Preview/Program and design/live show boundaries
- `#27` Operator hardware control: Elgato Stream Deck, Companion, and FAK assignments
- `#36` Plan on-screen comment highlight workflow
- `#37` Plan multi-output routing for live graphics
- `#38` Explore NDI HX / hardware monitor output feasibility
- `#39` Plan imported video/After Effects graphics asset pipeline
- `#41` Plan Stripe billing and entitlement boundary
- `#43` OGraf/GDD export compatibility layer

### Existing UX Backlog Candidates

Verified older issue candidates include:

- `#3` Fix Designer text-edit focus when selecting another object
- `#4` Improve wrapped text line-height / overflow behavior
- `#5` Keep Badge as perfect circle
- `#6` Add Designer skew handle for shapes
- `#7` Add No Fill / 0% Fill opacity for shapes
- `#9` Add Image Bin delete
- `#10` / `#13` Add Operator Prev button
- `#11` Reorder Design panel: Text, Shapes, Upload Image, Image Bin
- `#12` Improve inline Graphics card rename / duplicate / delete UX
- `#18` Sports widgets as Elements with Operator controls
- `#19` Cmd+Z undo
- `#20` Arrow-key nudge
- `#21` Shift-select / multi-select
- `#22` Shared row/card drag reorder helper
- `#23` Custom font picker
- `#24` Custom color picker
- `#25` Rendered thumbnails / thumbnail cache
- `#28` Explore Designer Include in Show handoff to Operator

These are real usability and roadmap items, but they should not displace Sprint 1 stabilization unless a tester hits one as a blocker.

## Trusted Tester Feedback Template

For Oscar:

- Did the landing page open clearly?
- Did the preview launch?
- Did Home / Design / Operate / Output make sense?
- Could you create a lower third or simple live graphic?
- Could you load/take it?
- What confused you?
- What broke?
- Would this fit a real workflow?
- What would make it worth trying again?

Suggested intake fields:

- tester name
- date
- browser / OS
- link used
- Show/session id if known
- task attempted
- blocker / friction / delight
- screenshots or screen recording if available
- severity: blocker, friction, idea, praise
- follow-up issue link

## Will / H2R Feedback Path

Current findings:

- uses H2R for lower thirds, social, custom graphics
- uses H2R live
- uses all 4 outputs
- uses Companion
- imports WebM graphics from After Effects
- wants comment highlighting from live feeds
- wants OSEE / NDI HX-style Program + Preview monitoring
- wants Elgato Stream Deck lower-third switching
- has a second person editing lower-third text live
- clarified lower-third text changes should update instantly
- comment platform priority: YouTube, Facebook, Rumble

High-value workflow signal:

Instant lower-third field updates matter. The product needs a deliberate model for structural design edits versus bound live fields. Structural Designer edits should not leak into Preview/Program/Output, but specific Operator-approved live fields may eventually update runtime graphics intentionally.

Implementation remains deferred. Capture this in roadmap planning before coding.

## SEO / Landing-Page Follow-Up

Current state:

- GFX Studio landing page SEO was updated.
- GFX Studio page was submitted to Google Search Console.
- The next SEO work should be content and links, not repeated H1 churn.

Candidate future SEO pages:

- browser-based broadcast graphics studio
- lower third graphics software
- live graphics for OBS
- live graphics for Wirecast
- live graphics for vMix
- H2R alternatives / comparison, only if honest and researched later

Do not create those pages in this pass.

## OGraf / GDD Placement

OGraf and GDD belong in roadmap planning, not immediate Sprint 1 implementation.

Current doctrine:

- `.gfxproject.json` remains the internal authoring source of truth.
- OGraf is an export/interoperability layer.
- OGraf does not represent internal layer composition.
- GDD / GraphicsDataDefinition should inform future editable template fields.

The near-term question is how to learn from GDD field definitions without forcing GFX Studio's internal editable model into OGraf too early.

## Sprint Board Setup

Use `#42` to create the first sprint board or issue grouping.

Suggested columns:

- Sprint 1 Ready
- In Progress
- Needs Smoke
- Waiting On Feedback
- Done
- Roadmap Later
- Parked

Suggested labels:

- `trusted-preview`
- `staging`
- `feedback`
- `telemetry-plan`
- `auth-plan`
- `roadmap`
- `blocked`

Keep the first board small. The purpose is to stabilize the preview and learn from real users, not to pull every interesting feature into the first sprint.

## What Not To Implement In Sprint 1

Do not implement unless explicitly re-scoped:

- persistence
- auth/login/accounts/workspaces
- billing/Stripe
- telemetry instrumentation
- AI generation
- OGraf export/import
- social comment integrations
- NDI / hardware monitoring
- WebM/video asset support
- multi-output routing
- FAK assignment
- production storage
- broad feature work from older UX backlog
- sports widgets

## Sprint 1 Exit Criteria

Sprint 1 is successful if:

- full staging smoke is run and recorded
- Oscar feedback is captured
- H2R / Will feedback is summarized into roadmap decisions
- landing page CTA posture remains honest
- telemetry and auth/access posture are planned before broader beta
- any public-path blockers are fixed or explicitly tracked
- `.gfxproject.json` export remains visible as the keep-work path
- no advanced roadmap feature is rushed into implementation without scope

## Final Recommendation

Run `Sprint 1 - Trusted Preview Stabilization` from June 15, 2026 through June 29, 2026.

Prioritize real public-preview smoke, Oscar feedback, H2R roadmap capture, telemetry planning, and auth/access posture. Keep OGraf/GDD, comment highlighting, multi-output, WebM, hardware control, billing, sports widgets, and persistence as planned roadmap work until trusted-preview feedback proves the next highest-value implementation path.
