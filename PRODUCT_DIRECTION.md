# PRODUCT_DIRECTION.md

## Dekorum Product Direction

Dekorum (formerly GFX Studio) is a modern browser-based broadcast graphics studio.

It combines ideas from:

- Canva-style visual design
- NewBlue Titler-style live graphics
- Pinnacle/Avid Deko-style live operation

## What Dekorum Is Not

Dekorum is not primarily a sports timer app.

The earlier sports timer work remains valuable, but it is not the current MVP direction.

Timers, clocks, scorebugs, and widgets should return later as modules inside the larger graphics system.

## Primary Product Surfaces

### 1. Designer / Editor

The Designer is now a credible creative surface and a strong checkpoint.

It allows users to create broadcast graphics such as:

- Lower thirds
- Bugs
- Scorebug-style layouts
- Full-screen graphics
- Sponsor graphics
- Matchup cards
- Player cards
- Promos
- Tickers
- Templates

Current Designer capabilities include:

- 16:9 canvas
- Brand typography and per-element defaults
- Graphics card browser
- Add the active graphic to Operator Sequence by reference
- Elements section
- Text layers
- Image layers and Image Bin reuse
- Rectangle, strip, pill, badge, and star shape layers
- Layer positioning
- Fill, opacity, stroke, text fill, and text stroke controls
- Rotation
- Shape Skew X
- Copy/paste with offset
- Direct canvas text editing
- Layer row icons, drag reorder, and per-row trash
- Contextual toolbar
- Simplified Inspector
- Shared generic thumbnails/icons

### 2. Operator / Live Control

The Operator surface is inspired by Deko-style live operation and is now a credible live-control surface.

Current Operator capabilities include:

- Preview / Program workflow
- Live Controls: Next, Take, Swap, Clear Preview, Clear Program, Clear Both
- Sequence rows with thumbnails
- Row select
- Row Load
- Row delete
- Sequence drag reorder
- Accurate Preview / Program badges
- Shortcuts card
- Sequence-only graphic operation; the former Add Graphic panel remains absent

Future Operator capabilities may include:

- Guarded direct-to-Program / Read Program behavior
- A deliberate Send to Show workflow
- Take
- Clear
- Sequences
- Macros
- Keyboard shortcuts
- Fast Action Keyboard-style operation
- Live text/template field replacement

This surface should feel like a live graphics instrument.

### 3. Clean Output / Renderer

The Output surface is the encoder-facing browser output.

For MVP, it should render Program state only.

It should be suitable for:

- OBS browser source
- Wirecast browser source
- vMix browser source
- Hardware/software encoder workflows

It should avoid UI chrome and preserve clean broadcast output.

## Product Inspiration

### NewBlue Titler

Useful reference for live graphics creation and operation.

### H2R Graphics

Recent H2R user feedback validates live operator needs, multi-output interest, comment workflows, hardware control, imported WebM motion graphics, and instant lower-third text corrections.

This feedback should shape the roadmap, but Dekorum should not become an H2R clone. The near-term path remains trusted preview stabilization and auth/access posture before a wider beta cohort.

The wider beta path should use controlled access before broad signup. Invite/referral loops may become useful growth mechanics later, but they belong after basic auth, billing/entitlements, and abuse-prevention planning.

Account-owned persistence may be the bridge from preview to beta. Keep `.gfxproject.json` export visible, and do not promise durable Projects/Shows until account-owned storage is implemented.

Wider beta likely needs controlled access and minimal account-owned Project persistence. Persist editable Project/Show source, keep `.gfxproject.json` as the portable source format, and keep Preview/Program runtime snapshots separate from saved source.

Supabase prep should preserve the same boundary: account-owned Project JSON is saved source, while Preview/Program remain runtime state and `.gfxproject.json` remains portable.

### Avid/Pinnacle Deko

Useful reference for broadcast character generator concepts, especially:

- Preview/Program
- Fast operation
- Dedicated keyboard workflows
- Sequences
- Macros
- Effects
- Motions
- Graphic bins

### Canva

Useful reference for approachable graphic design UX.

## MVP Direction

The MVP should establish:

1. Designer route/surface
2. Operator route/surface
3. Output route/surface
4. Basic graphic object model
5. Program rendering
6. Save/load workflow

Current doctrine:

- Designer edits saved design graphics.
- Designer Add to Sequence creates a Sequence reference to the active saved graphic. It does not load Preview, change Program, or save automatically.
- Protected authoring fails closed until public auth configuration is valid; Project access requires both validated Supabase identity and a fresh server-side private-preview entitlement check.
- Session startup selects authenticated Project, public temporary, or Output authority explicitly; only compatible temporary state may seed a fresh public runtime, while Output remains remote-runtime driven.
- Authenticated Designer and Operator require an explicitly opened, hydrated account Project. Projectless direct entry normalizes to Home before authoring mounts; public temporary authoring remains available where authentication is not required.
- Operator loads saved graphics into Preview as snapshots/instances.
- Take freezes Operator Preview into Program.
- Output renders Program only.
- Output remains the intentional unauthenticated, render-only exception to the authoring access gate.
- Save Show is the durable boundary for saved graphics and Sequence references; Send to Show remains deferred.
- Save Show serializes confirmed authoritative Designer state. Focused text/property and completed transform drafts remain recoverable until the session response is adopted, and a rejected mutation blocks durable save.
- Save Show remains dirty and reports failure when the storage response does not confirm the exact sanitized Project document accepted for the update.
- Development Debug and its reset entry point are loopback-only. Separately, loopback-only `?diagnostics=authority` is a permanent, privacy-bounded developer tool rather than telemetry. Operator transition tracing remains a deferred extension.
- Timers, clocks, scorebugs, and sports modules should return later as Elements/widgets, not as the MVP center.
- Account-owned Project persistence is implemented for invited beta authoring; autosave, teams/workspaces, storage/CDN, and production hardening remain deferred.

The pre-beta access-control and session-authority stabilization pass is closed at `e1d839d8869a65a5625c5a6701a8d5a8c4ca357a`. Authenticated production smoke passed on September 11, 2026 across sign-in, account-owned Show open, authoritative text and transform Save/reopen, Account and Sign out, Designer Add to Sequence, Operator Preview/Program, chromeless Output, and signed-out Output availability. The public service does not expose trustworthy revision metadata, so the exact Render deployment revision was not independently verified.

The bounded pre-Dekorum production UI hygiene pass is closed at `ebca6ca1bb6cfca3684db6a371c26400174b17b3`. Its implementation verification passed 555/555 tests, JavaScript syntax checks, and `git diff --check`; dependencies and lockfiles were unchanged, and the protected archive remained clean and untouched. Authenticated production smoke passed on September 11, 2026: projectless Designer and Operator deep links normalized to Home without Temporary or authoring surfaces, opening an account Show through Home loaded the same Project in Designer and Operator, production exposed neither Development Debug nor Local Authority Diagnostics, and Output remained accessible, chromeless, and isolated. The smoke deliberately avoided edits, Save requests, resets, sign-out, and durable Project writes because those write and live-control paths had passed in the immediately preceding stabilization production smoke. The intended behavior was directly observed in production, but the exact deployed Git revision was not independently reported by a revision endpoint.

Dekorum Phase 2 is closed at merge commit `73e5c8c1c95cbfe72ef3d7e5e2a4aec565ded9a2` (`bb0016c7f244ba2b2ca9bc892ba4b794f23eab1` on the retained implementation branch). Final verification passed 562/562 tests, syntax checks for every changed JavaScript file, and `git diff --check`; dependencies and lockfiles were unchanged, and the protected archive remained clean and untouched. Dekorum is now the current user-facing application identity across Home, Designer, Operator, authentication, Request Access, browser metadata, default content, export fallback naming, local server messaging, and application-owned access-request email copy.

Read-only authenticated production identity smoke passed on September 11, 2026 at the then-canonical `https://gfxstudio.mixup.live`. Existing saved Shows remained available, the same saved Show opened in Designer and Operator without Temporary mode, Account retained **Sign out**, production diagnostics were absent, Output retained its chromeless unauthenticated Program-only render boundary under the Dekorum document title, and the browser console remained clear. Deployed HTML and application assets contained the intended Dekorum identity; the exact deployed Git commit was not independently reported because the service has no trustworthy revision endpoint. Legacy user-authored `GFX Studio` content continues to import and round-trip unchanged.

Dekorum Phase 3 was the bounded canonical-hostname readiness pass. It closed at merge commit `1b13b11d2719be3a1b8323ad689ca8ce1c369529` after 574/574 tests and prepared exact HTTPS dual-host origin validation, current Render and loopback compatibility, exact SSE CORS, Request Access origin handling, and unchanged identity, entitlement, ownership, Project, and Output boundaries.

Dekorum Phase 4 completed the production hostname cutover on September 12, 2026 using application baseline `5e15f462f73ad2814570628ea2c3bde06c3f10fb`; no source change was required. `https://dekorum.mixup.live` is canonical, `https://gfxstudio.mixup.live` is a retained compatibility hostname, and `https://gfx-studio.onrender.com` remains the direct Render hostname. Both application hostnames remain directly reachable without redirects. No retirement date is established. New integrations should use the canonical hostname, while existing OBS, Wirecast, vMix, and browser-source URLs do not require immediate migration.

User-performed provider configuration established the new Render custom domain and certificate, DNS-only Cloudflare CNAME, canonical `APP_BASE_URL`, exact Supabase Site URL and redirect entry, and Dekorum SMTP sender display name while retaining the compatibility redirect entries and stable internal identifiers. Fresh canonical-host authentication, account Project Save/reopen with restoration, Designer-to-Operator-to-Output, dual-host Output, OBS, Wirecast, sign-out isolation, diagnostics exclusion, and the unsubmitted Request Access rendering boundary passed production smoke. Supabase sessions and browser storage remain origin-scoped; no session transfer is claimed. Temporary production content writes were restored, and the temporary unsaved Sequence addition left no durable pollution. The exact deployed Git revision remains independently unverifiable because production exposes no trustworthy revision identifier.

The bounded Dekorum Private Preview dashboard stabilization is complete in production. GFX merge `08826df488ef2da0095aa301b84acd6ed081347c` and dashboard merge `0e7bb1c43a34f7b318253d25364fa8645169bde2` provide a protected read-only identified access list and complete operational summaries through the stable `/api/gfx-invite-funnel` and `/api/admin/invite-funnel` routes. Pending Requests are structurally valid pending rows with valid unelapsed or absent expiry; Current Access is structurally valid invited or legacy accepted entitlement with valid unelapsed or absent expiry; Revoked is structurally valid revoked data even when its expiry is elapsed or malformed; Expired / Needs Review is other elapsed or malformed expiry, stored expired, unknown status, or structurally invalid data. The list exposes only allowlisted stored request identity/context and status timestamps needed for manual administration. It does not track authentication accounts, activation, or sign-in, and it provides no mutation controls. Deterministic complete pagination replaces the former newest-50 view and fails a refresh rather than publishing partial data.

The staged rollout proved both compatibility directions. GFX v2 first retained legacy fields so the old dashboard stayed operational; the new dashboard rejects legacy v1 partial data without invented totals and recovers when complete v2 returns. Production smoke passed all four status cards, the identified list, every filter, **All records** restoration, complete-refresh status, the canonical Dekorum link, and the unrelated A-B Roll widget. Private-preview access administration and anonymous product telemetry are separate systems and must never be joined through a common identifier.

The bounded anonymous reopen telemetry foundation is explicit opt-in and default-off. Gates A, B, and C are complete, and the foundation is live in production for eligible, authenticated and entitled authoring on exact HTTPS `dekorum.mixup.live`. Its only signal is one reopen attempt per eligible document, using an origin-scoped random UUID plus fixed version `0.1.0`, build `1`, and free tier. The isolated Worker, summary-only D1, custom domain, cron, authenticated metrics, exact WAF boundary, duplicate suppression, aggregation, cleanup, application deployment, and consent journey are proven. Writes are intentionally enabled. Production smoke created the first legitimate anonymous summary and established returning-installation behavior while preserving aggregate-only verification. Consent can be disabled, which deletes the browser UUID without retroactively deleting aggregated server data. Dashboard presentation remains separate and deferred. Feature/action, route, error, duration, account, invite, Project, session, content, device, and Output telemetry remain prohibited. Marketing-link work, activation/sign-in tracking, `auth.users` correlation, invite-lifecycle expansion, administrative mutation controls, Operator diagnostics, dedicated visual assets, broader infrastructure cleanup, and removal of legacy rollout fields remain deferred. See `DEKORUM_ANONYMOUS_TELEMETRY_PRODUCTION_CLOSEOUT.md`, `DEKORUM_ANONYMOUS_TELEMETRY_DEPLOYMENT.md`, `DEKORUM_PRIVATE_PREVIEW_DASHBOARD_STABILIZATION_CLOSEOUT.md`, and `DEKORUM_HOSTNAME_CUTOVER.md`; the Gate A/B checkpoint remains historical.

The saved graphics and project/show planning bridge is captured in `PASS_5A_PROJECT_GRAPHICS_PLAN.md`.

Future architecture should allow Designer, Operator, and Output to become separate clients coordinated by server-owned project/show state.

Do not make timers the MVP center.
