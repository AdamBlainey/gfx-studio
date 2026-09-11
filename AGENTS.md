# AGENTS.md

## Product Overview

Dekorum (formerly GFX Studio) is a browser-based broadcast graphics studio.

It is inspired by:

- Canva-style graphic design
- NewBlue Titler-style live graphics
- Pinnacle/Avid Deko-style live operation

Dekorum is not primarily a sports timer app.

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

The pre-Dekorum production UI hygiene pass is closed at merge commit `ebca6ca1bb6cfca3684db6a371c26400174b17b3` (`a2493632f2e787bd67fa10947c8a1d11fa4fa74d` on the retained implementation branch). Its final automated verification passed 555/555 tests, JavaScript syntax checks, and `git diff --check`; dependencies and lockfiles were unchanged, and the protected archive remained clean and untouched. Authenticated production smoke passed on September 11, 2026: projectless Designer and Operator links normalized to Home without mounting Temporary or authoring surfaces, opening an account Show through Home enabled the same Project in Designer and Operator, production exposed neither Development Debug nor Local Authority Diagnostics, and Output remained chromeless and isolated. The intended rule is that Designer and Operator in an auth-required application require an explicitly opened and successfully hydrated account-owned Project; authenticated projectless deep links resolve to Home rather than Temporary authoring. Public temporary authoring remains available when authentication is not required. Development Debug and its dedicated reset entry points are loopback-only; the separate Local Authority Diagnostics facility remains loopback-only and requires `?diagnostics=authority`. The intended behavior was directly observed in production, but the exact deployed Git revision was not independently reported by a revision endpoint.

Dekorum Phase 2 is closed at merge commit `73e5c8c1c95cbfe72ef3d7e5e2a4aec565ded9a2` (`bb0016c7f244ba2b2ca9bc892ba4b794f23eab1` on the retained implementation branch). Its final automated verification passed 562/562 tests, syntax checks for every changed JavaScript file, and `git diff --check`; dependencies and lockfiles were unchanged, and the protected archive remained clean and untouched. Dekorum is now the current user-facing application identity across Home, Designer, Operator, authentication, Request Access, browser metadata, default content, export fallback naming, local server messaging, and application-owned access-request email copy. Read-only authenticated production identity smoke passed on September 11, 2026 at `https://gfxstudio.mixup.live`: saved Shows remained available, the same saved Show opened in Designer and Operator without Temporary mode, Account retained **Sign out**, production diagnostics were absent, Output remained chromeless and Program-only under the Dekorum document title, and the browser console remained clear. The served assets demonstrated the intended implementation, but no revision endpoint independently reported the exact deployed commit. Existing hostnames, Render and repository identifiers, API and database names, environment variables, storage/cache namespaces, diagnostic headers, Project schemas, `.gfxproject.json`, stored and legacy user content, and historical records remain unchanged for compatibility. Hostname and redirect work, infrastructure configuration, dashboard and marketing identity, telemetry, activation tracking, invite-lifecycle expansion, Operator diagnostics, and any dedicated visual-asset pass remain separate and deferred.

Dekorum Phase 3 prepares `https://dekorum.mixup.live` as an exact supported future application origin without activating it. `https://gfxstudio.mixup.live` remains the authoritative canonical origin and hosted default. Preserve `APP_BASE_URL` as the single canonical-base control, require exact HTTPS production origins, reject arbitrary or deceptive Origin values, and do not trust forwarded host/protocol headers as an origin override. Do not redirect either authoring or Output during readiness. Supabase browser sessions and browser storage remain origin-scoped; never transfer tokens or copy `gfxStudio:` caches across hosts. Account Projects remain server-owned after authentication, Temporary work remains export-to-keep, and existing current-host Output browser sources must remain operational. External hostname, DNS, certificate, Supabase redirect, email, environment, dashboard, new-host production smoke, and deployment work requires a separately authorized cutover using `DEKORUM_HOSTNAME_CUTOVER.md`.

Phase 3 application readiness is closed at merge commit `1b13b11d2719be3a1b8323ad689ca8ce1c369529` (`74de09e3100ed8abf9c668230cf60d23f1d9d967` on the retained implementation branch). Final verification passed 574/574 tests. Focused existing-host production smoke passed on September 11, 2026 after automatic deployment: the current canonical base remained `https://gfxstudio.mixup.live`, existing account authoring opened read-only, current-host navigation and no-redirect behavior held, production diagnostics stayed unavailable, Output remained chromeless, and the console was clear. No production write or external hostname configuration occurred. `https://dekorum.mixup.live` remains unconfigured and untested; its later cutover must follow `DEKORUM_HOSTNAME_CUTOVER.md`.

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
