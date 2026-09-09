# AGENTS.md

## Product Overview

GFX Studio is a browser-based broadcast graphics studio.

It is inspired by:

- Canva-style graphic design
- NewBlue Titler-style live graphics
- Pinnacle/Avid Deko-style live operation

GFX Studio is not primarily a sports timer app.

Sports timers, clocks, scorebugs, and widgets may return later as modules inside the larger graphics system. They should return as Designer Elements/modules and Operator-controlled widgets, not as the app's primary MVP center.

## Permanent Architecture

The product is organized around three surfaces:

1. Designer / Editor
2. Operator / Live Control
3. Clean Output / Renderer

## Current State

Designer is now a strong creative-surface checkpoint. It supports Brand defaults, saved graphics, Add to Sequence for the active graphic, Elements, text/image/shape tools, Star, rotation, shape Skew X, Image Bin reuse, copy/paste with offset, direct canvas text editing, layer reorder, layer trash, contextual toolbar controls, simplified Inspector, and shared generic thumbnails/icons. Add to Sequence creates a Sequence reference only; it does not load Preview, change Program, switch surfaces, or save automatically.

Operator is now a strong live-control checkpoint. It supports Preview / Program monitors, Next, Take, Swap, Clear Preview, Clear Program, Clear Both, Sequence rows with thumbnails, row Load, row delete, drag reorder, accurate Preview/Program badges, keyboard shortcuts, and Program-only Output discipline. The separate Add Graphic section is intentionally absent; Designer Add to Sequence is the population path, Save Show is required for durable Sequence changes, and Send to Show remains deferred.

Output remains Program-only for MVP. Designer edits and Operator Preview changes must not affect Output until Program changes through explicit Operator action.

Pass 15 is closed at the canonical private-beta checkpoint. The next decision sequence is a deployed beta persistence rehearsal, an evidence-based beta-readiness audit, classification of findings, and only then selection of the next bounded implementation pass.

## Important Direction

The main competitor inspiration is NewBlue Titler, not KeepTheScore.

Deko-style operation matters, especially for the Operator surface:

- Preview / Program workflow
- Take / Clear
- Graphic bins
- Keyboard shortcuts
- Sequences
- Macros
- Fast Action Keyboard concepts

## Dangerous Areas

Do not delete the archived sports timer prototype.

Do not build new MVP architecture around the old timer prototype.

Do not make large refactors without documenting why.

Do not mix Designer, Operator, and Output responsibilities into one tangled surface.

Do not start persistence, backend/server architecture, authentication, billing, or project management implementation without explicit instruction.

Do not add direct-to-Program / Read Program behavior unless explicitly scoped.

Preserve Designer-to-Operator snapshot isolation. Operator Preview and Program must be isolated snapshots, not live references to Designer state.

Preserve Program-only Output. Output must stay clean and UI-free.

## Definition of Done

A change is done only when:

- Existing behavior is not accidentally broken.
- The three-surface architecture remains clear.
- New code is documented where needed.
- Smoke tests are updated if behavior changes.
- Any product-direction implications are captured in docs.
