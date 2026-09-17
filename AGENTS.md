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

Dekorum Phase 2 is closed at merge commit `73e5c8c1c95cbfe72ef3d7e5e2a4aec565ded9a2` (`bb0016c7f244ba2b2ca9bc892ba4b794f23eab1` on the retained implementation branch). Its final automated verification passed 562/562 tests, syntax checks for every changed JavaScript file, and `git diff --check`; dependencies and lockfiles were unchanged, and the protected archive remained clean and untouched. Dekorum is now the current user-facing application identity across Home, Designer, Operator, authentication, Request Access, browser metadata, default content, export fallback naming, local server messaging, and application-owned access-request email copy. Read-only authenticated production identity smoke passed on September 11, 2026 at the then-canonical `https://gfxstudio.mixup.live`: saved Shows remained available, the same saved Show opened in Designer and Operator without Temporary mode, Account retained **Sign out**, production diagnostics were absent, Output remained chromeless and Program-only under the Dekorum document title, and the browser console remained clear. The served assets demonstrated the intended implementation, but no revision endpoint independently reported the exact deployed commit. Phase 2 preserved hostnames, Render and repository identifiers, API and database names, environment variables, storage/cache namespaces, diagnostic headers, Project schemas, `.gfxproject.json`, stored and legacy user content, and historical records for compatibility. Phase 4 later completed the hostname cutover without mechanically renaming those stable identifiers.

Dekorum Phase 3 application readiness is closed at merge commit `1b13b11d2719be3a1b8323ad689ca8ce1c369529` (`74de09e3100ed8abf9c668230cf60d23f1d9d967` on the retained implementation branch). It established exact dual-host application policy, strict production-origin validation, exact SSE CORS, safe Request Access origin handling, and origin-scoped authentication and storage boundaries. Final verification passed 574/574 tests.

Dekorum Phase 4 production hostname cutover was completed through user-performed provider configuration and production smoke on September 12, 2026, using application baseline `5e15f462f73ad2814570628ea2c3bde06c3f10fb`; no application source change was required. `https://dekorum.mixup.live` is canonical, `https://gfxstudio.mixup.live` remains an active compatibility hostname, and `https://gfx-studio.onrender.com` remains the direct Render hostname. No redirect or retirement date exists. New integrations should use the canonical hostname, while existing Output browser sources may continue using the compatibility hostname. Preserve exact approved-origin checks, origin-scoped Supabase sessions and browser storage, the `gfxStudio:` cache namespace, internal Render/Supabase/repository/API/database identifiers, Project formats, and Program-only Output. Development Debug and Local Authority Diagnostics remain unavailable in production. At Phase 4 close, dashboard, telemetry, and marketing-link updates were deferred. The bounded dashboard stabilization and completed telemetry Gates A/B/C rollout below supersede those portions of that historical status. Telemetry dashboard presentation, broader analytics, invite-lifecycle expansion, marketing links, and infrastructure cleanup remain deferred. See `DEKORUM_PHASE_4_HOSTNAME_CUTOVER_CLOSEOUT.md` and `DEKORUM_HOSTNAME_CUTOVER.md`.

The bounded Dekorum Private Preview dashboard stabilization is closed at GFX merge `08826df488ef2da0095aa301b84acd6ed081347c` and dashboard merge `0e7bb1c43a34f7b318253d25364fa8645169bde2`. Final automated verification passed 582/582 GFX tests and 11/11 dashboard tests. The existing `/api/admin/invite-funnel` and `/api/gfx-invite-funnel` routes provide a protected read-only identified list and complete status summaries. Pending means structurally valid stored pending with valid unelapsed or absent expiry; Current Access means structurally valid stored invited or legacy accepted with valid unelapsed or absent expiry; Revoked means structurally valid stored revoked even when expiry is elapsed or malformed; Expired / Needs Review contains other elapsed or malformed expiry, stored expired, unknown status, or malformed records. Legacy accepted is not evidence of activation or sign-in. Deterministic pagination covers the complete dataset and fails generically rather than return partial results. The staged production rollout proved that GFX v2 legacy fields keep the old dashboard operational and that the new dashboard rejects partial v1 data without invented totals, then recovers on complete v2. Production smoke passed all four cards, the protected list, filters, restored **All records**, complete-refresh status, the canonical Dekorum link, and A-B Roll continuity without modifying access records. Expose only the allowlisted request identity/context and status timestamps, return `Cache-Control: no-store`, retain both dashboard and admin authentication boundaries, and provide no mutation controls. See `DEKORUM_PRIVATE_PREVIEW_DASHBOARD_STABILIZATION_CLOSEOUT.md`.

Private-preview access administration and anonymous product telemetry are separate systems and must never be joined through a common identifier.

The bounded Dekorum anonymous reopen telemetry foundation completed Gates A, B, and C on September 17, 2026 and is live in production. The isolated Cloudflare Worker, summary-only D1, custom domain, cron, authenticated metrics route, exact host/method/path WAF boundary, duplicate suppression, aggregation, cleanup, application deployment, and consent journey are proven. Production intentionally runs with `TELEMETRY_WRITES_ENABLED="true"`; valid reports may update anonymous summaries only after explicit opt-in by eligible, authenticated and entitled authoring on exact HTTPS `dekorum.mixup.live`. Consent remains off by default and reversible in Privacy settings. The client sends exactly an origin-scoped random UUID plus application version `0.1.0`, build `1`, and tier `free`. Disabling deletes the browser's local UUID but cannot retroactively delete aggregated server data. The production smoke created the first legitimate anonymous summary and proved returning-installation behavior without inspecting a UUID, hash, raw row, or identity. Output, compatibility/Render/localhost/preview hosts, frames, auth gates, Request Access, signed-out state, diagnostics, and Debug remain excluded. Dashboard presentation and broader analytics remain deferred. Never join or reuse any Private Preview, Supabase, Project, session, A-B Roll, account, invite, content, or telemetry identifier across these systems. See `DEKORUM_ANONYMOUS_TELEMETRY_PRODUCTION_CLOSEOUT.md` and `DEKORUM_ANONYMOUS_TELEMETRY_DEPLOYMENT.md`; the Gate A/B checkpoint remains historical.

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
