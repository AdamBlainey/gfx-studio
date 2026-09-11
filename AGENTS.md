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

Protected authoring must fail closed while auth configuration is unresolved or unavailable. Supabase authentication and current private-preview entitlement are separate Project API requirements; entitlement must be checked from trusted server-side identity on every request before owner-scoped Project access.

Persisted authoring is authoritative only after the session transport adopts the server response. A completed request is not a completed Designer mutation when the response is stale, belongs to another Project, conflicts with pending local state, is invalid, or omits the intended result. Keep recoverable Designer drafts visible and block Save Show until the authoritative session contains them.

A successful Project save response must be backed by the storage row returned from the update and must confirm the exact sanitized Project accepted by the server. Treat an unchanged or mismatched returned row as an unconfirmed write and keep the Show dirty.

The pre-beta access-control and session-authority stabilization pass is closed at `e1d839d8869a65a5625c5a6701a8d5a8c4ca357a`. Authenticated production smoke passed on September 11, 2026 for durable Designer text and transform Save/reopen, Account and exact-once Sign out, Add to Sequence, Operator Preview/Program, chromeless Output, and signed-out Output availability. The exact Render deployment revision was not independently verifiable from the public service.

The uncommitted pre-Dekorum production UI hygiene pass routes authenticated Designer and Operator entry without an explicitly opened, hydrated account Project to Home before authoring mounts. Public temporary authoring remains available only where authentication is not required. The older Development Debug DOM and reset entry point are loopback-only; Local Authority Diagnostics remains separately loopback- and query-gated. Production smoke for this pass is pending. The Dekorum rename, dashboard work, telemetry, invite-lifecycle expansion, and Operator diagnostic extension have not started.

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

Preserve Output as the deliberate unauthenticated render-only exception. Auth configuration failures must not block or add chrome to Output.

Preserve the permanent localhost authority diagnostics behind the exact `?diagnostics=authority` query and loopback host/peer checks. Keep the trace bounded and free of identity, content, credentials, identifiers, environment values, and request/response bodies. It is not telemetry. Operator transition tracing remains deferred.

## Definition of Done

A change is done only when:

- Existing behavior is not accidentally broken.
- The three-surface architecture remains clear.
- New code is documented where needed.
- Smoke tests are updated if behavior changes.
- Any product-direction implications are captured in docs.
