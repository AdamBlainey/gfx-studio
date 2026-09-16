# Dekorum

Dekorum (formerly GFX Studio) is a browser-based broadcast graphics studio for broadcasters and streamers.

See `DOCS_INDEX.md` for the current documentation map and historical pass-doc cleanup plan.

The new product direction is inspired by:
- Canva-style graphic design
- NewBlue Titler-style live graphics
- Pinnacle/Avid Deko-style live operation

The current direction is not a sports timer app. Sports timers, clocks, scores, fouls, and sports widgets may return later as modules or layers inside the broader graphics system.

## Product Surfaces

Dekorum should preserve three permanent surfaces:

- **Designer / Editor**: Canva-style graphic creation.
- **Operator / Live Control**: Deko-inspired Preview/Program operation, Sequence rows, Take / Clear, and fast live control.
- **Clean Output / Renderer**: transparent encoder-facing browser output compatible with OBS, Wirecast, vMix, and similar tools.

Designer and Operator are both now strong checkpoint surfaces. Output remains Program-only for MVP.

Designer uses a bottom Graphics tray for saved project graphics and file-management actions, keeping the left rail focused on tools and properties. **Add to Sequence** adds one reference to the active graphic without loading Preview, changing Program, or switching surfaces; each deliberate activation may add another occurrence.

## Current Beta Status

Pass 15 remains the private-beta foundation at implementation checkpoint `2591d0b`. The subsequent pre-beta access-control and session-authority stabilization pass is closed at merge commit `e1d839d8869a65a5625c5a6701a8d5a8c4ca357a` (`ce24e7d49027aca8ba49805d184398ddaed6aada` on the retained feature branch). Its last pre-merge verification passed 546/546 tests, `git diff --check`, and syntax checks for all 21 changed JavaScript files. The canonical private-beta application is [https://dekorum.mixup.live](https://dekorum.mixup.live), served by Render from `main`; [https://gfxstudio.mixup.live](https://gfxstudio.mixup.live) remains a supported compatibility hostname.

The already merged stabilization implementation restored and verified fail-closed protected-authoring bootstrap, fresh Project entitlement enforcement, owner isolation, Account-menu hydration, exact-once Sign out, explicit Save Show, Designer mutation adoption, session/Project identity authority, text and transform persistence, request-size and malformed-request containment, Designer-to-Operator Sequence flow, Preview/Program/Output isolation, and unauthenticated chromeless Program-only Output. This documentation closeout records that completed behavior; it does not implement it.

Invited users authenticate through Supabase magic links and open account-owned saved Shows from Home. Protected authoring starts blocked and opens only after a valid `/api/auth/config` response authorizes the flow; unavailable, invalid, or timed-out configuration stays closed behind a safe retry state. `/api/projects` is the durable authoring source of truth. Each Project API request validates Supabase identity, rechecks current private-preview entitlement from the trusted user email, and then preserves owner scoping. Preview, Program, Output, and transient UI state remain outside saved Projects. Save Show is explicit rather than automatic. Portable `.gfxproject.json` import/export remains available.

Persisted Project documents have a 5,242,880-byte maximum. Project request envelopes add 65,536 bytes for a 5,308,416-byte request maximum. Session seed writes add a bounded 262,144-byte session envelope for a 5,505,024-byte maximum, while generic JSON and session-action requests remain limited to 1,048,576 bytes. Oversized and malformed session requests return safe errors without terminating the server. A fulfilled request counts as a Designer mutation only after the returned snapshot is adopted into the current Project and contains the intended result; otherwise the visible draft remains recoverable and Save Show is blocked. A Project save reports success only when the row returned by the storage boundary contains the same sanitized name and document that the server accepted, so an unconfirmed write cannot reset the dirty baseline or be described as saved.

Session startup has three explicit authority modes. Authenticated Project authoring ignores browser authoring caches, opens from `/api/projects`, seeds the runtime session, and synchronizes only after that seed is adopted. Public temporary authoring uses a separate cache namespace, withholds account-owned cache content, and can seed a fresh revision-zero server once from compatible temporary state; it remains export-to-keep rather than account persistence. Output ignores authoring caches and remains remote-runtime driven.

Local authority diagnostics are an intentional retained maintenance tool enabled only at `http://localhost:8000/?diagnostics=authority`. They are disabled during ordinary localhost use, rejected on non-loopback hosts and peers, and do not appear in production. The bounded 200-event panel provides Copy and Clear controls and records only sanitized structural facts, text lengths, and numeric transforms. It does not send telemetry or intentionally record identity, Project/session identifiers, creative text, credentials, environment values, or request/response bodies. The trace was instrumental in proving the stale Project/session authority mismatch. When Operator is next changed for functional reasons, consider extending this bounded localhost-only approach to Operator session, Sequence, Preview, and Program authority boundaries.

Authenticated production smoke completed successfully on September 11, 2026. Normal sign-in and account-owned Show opening worked; inline text and dragged position survived Save Show, Home navigation, and reopen; the final save state was **Saved**; Account displayed identity and **Sign out**; and sign-out completed. Add to Sequence created exactly one Operator row, which loaded to Preview, moved to Program through Take, and appeared in chromeless Output. Output remained available after sign-out, and `?diagnostics=authority` did not expose Local Authority Diagnostics on the production hostname. Public reachability was confirmed, but the exact Render deployment revision was not independently verifiable because the service exposes no trustworthy revision metadata.

The pre-Dekorum production UI hygiene pass is closed at merge commit `ebca6ca1bb6cfca3684db6a371c26400174b17b3` (`a2493632f2e787bd67fa10947c8a1d11fa4fa74d` on the retained implementation branch). Its final automated verification passed 555/555 tests, JavaScript syntax checks, and `git diff --check`; dependencies and lockfiles were unchanged, and the protected archive remained clean and untouched. In an auth-required application, Designer and Operator require an explicitly opened and successfully hydrated account-owned Project. Authenticated projectless deep links resolve to Home rather than Temporary authoring. Public local Temporary mode remains available when authentication is not required, uses its own cache namespace, and relies on export instead of account Project writes. **Development Debug** and its dedicated reset entry points are loopback-only. The separate Local Authority Diagnostics facility remains loopback-only and requires `http://localhost:8000/?diagnostics=authority`.

Authenticated production smoke for the hygiene pass passed on September 11, 2026. Direct Designer and Operator links without an opened Project normalized to canonical Home and mounted neither Temporary nor authenticated authoring. Opening `Adam's Show` through Home loaded Designer with **Save Show** reporting **Saved**; Operator retained the same Show and its existing Sequence. Development Debug and reset controls were absent from both surfaces, Local Authority Diagnostics remained absent even with `?diagnostics=authority`, Output remained accessible, chromeless, and isolated, and the browser logged no warnings or errors. This focused smoke made no Designer edits, Save requests, session resets, sign-out, or durable Project writes because Save/reopen, Designer mutations, Add to Sequence, Sign out, Preview, Program, and Output had already passed during the immediately preceding stabilization production smoke. The intended hygiene behavior was directly observed in production, but the public service still does not expose trustworthy Git revision metadata, so the exact deployed revision was not independently reported.

Operator uses Sequence without the removed Add Graphic section. Designer's Add to Sequence is the explicit population path, and Save Show is required to keep those Sequence changes durably. Send to Show remains deferred. Program Output remains unauthenticated, chromeless, and Program-only for browser sources.

Dekorum Phase 2 is closed at merge commit `73e5c8c1c95cbfe72ef3d7e5e2a4aec565ded9a2` (`bb0016c7f244ba2b2ca9bc892ba4b794f23eab1` on the retained implementation branch). Its final verification passed 562/562 tests, `node --check` for every changed JavaScript file, and `git diff --check`; dependencies and lockfiles were unchanged, and the protected archive remained clean and untouched. Dekorum is now the current user-facing application identity across Home, Designer, Operator, authentication, Request Access, browser metadata, default content, export fallback naming, local server messaging, and application-owned access-request email copy.

Authenticated production identity smoke passed on September 11, 2026 at [https://gfxstudio.mixup.live](https://gfxstudio.mixup.live). Home, Designer, and Operator identified Dekorum; existing saved Shows remained available and the same saved Show opened accurately in both authoring surfaces without Temporary mode; Account remained populated with **Sign out**; production exposed neither Development Debug nor Local Authority Diagnostics; and the browser console remained clear. Output used the Dekorum document title while its rendered broadcast surface remained unauthenticated, render-only, Program-only, chromeless, and free of navigation, account controls, diagnostics, product branding overlays, and watermarks. Editable Program content may itself contain the word Dekorum without becoming Output application chrome. Deployed authentication and Request Access assets used Dekorum and contained no current exact `GFX Studio` product name. The smoke was read-only: it performed no edits, Save requests, Sequence changes, sign-out, access request, email send, or durable Project write. Functional write journeys were already covered by the preceding stabilization and UI-hygiene production passes. Served HTML and application assets demonstrated that the identity implementation was live, although the service exposes no trustworthy revision endpoint and did not independently report the exact deployed Git commit.

Existing technical identifiers, Project formats, storage namespaces, API paths, and the `gfxstudio.mixup.live` compatibility hostname remain unchanged where required. Phase 2 did not rename the repository directory, package identity, Git repository, `https://gfxstudio.mixup.live`, `https://gfx-studio.onrender.com`, API or administrative routes, environment-variable names, database tables or columns, Supabase identifiers, invite status values, storage keys, cache namespaces, diagnostic headers, internal error codes, session or Project identifiers, Project schemas, format markers, schema versions, `.gfxproject.json`, or existing saved Show content. Phase 4 later changed the canonical hostname and SMTP sender display name through production provider configuration without renaming those stable internal identifiers. Legacy Projects containing `GFX Studio` in user-authored Show names or graphic text still import and round-trip without silent rewriting. Remaining GFX occurrences in historical records, quoted former UI copy, legacy content, compatibility tests, and infrastructure identifiers are intentional. The bounded private-preview dashboard identity and access-list stabilization is complete in production. Anonymous reopen telemetry infrastructure Gates A and B are complete and safely parked writes-disabled and empty; Gate C application rollout, real-user ingestion, dashboard presentation, main MixUp marketing links, activation/sign-in tracking, broader telemetry, invite-lifecycle expansion, Operator diagnostics, dedicated visual assets, and broader infrastructure cleanup remain deferred.

Dekorum Phase 3 closed at merge commit `1b13b11d2719be3a1b8323ad689ca8ce1c369529` (`74de09e3100ed8abf9c668230cf60d23f1d9d967` on the retained implementation branch) after 574/574 tests. It prepared exact dual-host origin policy, non-wildcard SSE CORS, Request Access origin handling, and origin-scoped authentication/storage boundaries without changing production configuration.

Dekorum Phase 4 completed the production hostname cutover on September 12, 2026 using application baseline `5e15f462f73ad2814570628ea2c3bde06c3f10fb`; no application source change was required. [https://dekorum.mixup.live](https://dekorum.mixup.live) is canonical, [https://gfxstudio.mixup.live](https://gfxstudio.mixup.live) remains an active compatibility hostname, and [https://gfx-studio.onrender.com](https://gfx-studio.onrender.com) remains the direct Render hostname. `APP_BASE_URL`, the Render custom domain and certificate, Cloudflare DNS, Supabase Site URL and exact redirect allowlist, and the SMTP sender display name were configured by the user. No wildcard redirect origin was added. No redirect or hostname-retirement date exists.

Production verification passed fresh canonical-host Magic Link authentication, existing account Show access, bounded Project Save/reopen and restoration, Designer Add to Sequence, Operator Preview/Program, dual-host chromeless Output, OBS, Wirecast, exact-once sign-out isolation, and the unsubmitted Request Access rendering boundary. Temporary Project edits were restored, and the unsaved extra Sequence row did not persist. Development Debug and Local Authority Diagnostics remained unavailable in production. Existing OBS, Wirecast, and browser-source URLs do not require immediate migration; new integrations should use `dekorum.mixup.live`. Authentication and browser storage remain origin-scoped, and no session transfer is claimed. The exact deployed Git revision was not independently verified because production exposes no trustworthy revision identifier. See `DEKORUM_PHASE_4_HOSTNAME_CUTOVER_CLOSEOUT.md` and `DEKORUM_HOSTNAME_CUTOVER.md`.

The pre-beta stabilization and pre-Dekorum production UI hygiene passes are closed. See `PASS_15_CANONICAL_DEPLOYMENT_CLOSEOUT.md` for the earlier canonical deployment foundation and `KNOWN_RISKS.md` for current boundaries.

## Historical Planning Record

The pass documents referenced below preserve earlier planning and implementation checkpoints. Statements about what was not yet implemented describe those historical stages; use the Current Beta Status above, `DOCS_INDEX.md`, and the Pass 15 closeout for current behavior.

Manual Show import/export exists as explicit file-based portability through `.gfxproject.json` files. The Show name can be edited in the Designer and Operator topbar, export filenames follow that Show name, and importing a Show restores the internal Project name while clearing Preview and Program runtime state. The file remains the GFX Studio Project format. At that checkpoint, this was not autosave, localStorage persistence, backend storage, authentication, billing, or a project management dashboard.

The first local-only Home/Gateway plan is captured in `PASS_11A_LOCAL_PROJECT_SHOW_GATEWAY_PLAN.md`: user-facing Show language should wrap the existing internal Project schema before any backend/auth/dashboard implementation.

A local Home prototype is available at `/?view=gateway&session=demo` and `/?view=home&session=demo`. It presents an in-memory multi-Show list for the current browser session, links each Show to Design / Operate / Output, and reuses the explicit `.gfxproject.json` import/export path. Create New Show, Duplicate, Rename, Delete, Import Show, Export Show, and per-card Export are local Home rehearsals only; the list is lost on refresh, and opening a Show replaces the current working session and clears Preview and Program runtime state. Template cards are visible as future direction, but only Blank Show is active; future templates are disabled placeholders. Designer and Operator currently share that active working Show; a future split between Active Design Show and Active Live Show may be needed. At that checkpoint, this was not autosave, durable persistence, localStorage persistence, backend storage, authentication, billing, workspaces, accounts, or a full project dashboard.

Recent rehearsal UX notes are captured in `PASS_12A_DESIGNER_MULTI_SELECT_PLAN.md` and `PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN.md`. Multi-select and Deko-style Fast Access Keys are planned future passes, not current behavior.

The current operating phase is trusted preview stabilization. The first two-week sprint should prioritize public-path smoke, trusted tester feedback, H2R/Will roadmap capture, telemetry planning, and auth/access posture before broad feature work. See `PASS_11N_FIRST_TWO_WEEK_SPRINT_PLAN.md`.

Keyboard shortcuts are intentionally simple for trusted preview: Designer copy/paste supports macOS Command and Windows/Linux Control, while Operator `1-9` shortcuts are row-index shortcuts. Assigned Fast Access Keys remain future roadmap work. See `PASS_11O_CROSS_PLATFORM_SHORTCUT_AUDIT.md`.

The broad telemetry ideas in `PASS_11P_LIGHTWEIGHT_TELEMETRY_PLAN.md` are historical and superseded by the much narrower local anonymous reopen foundation described in Current Beta Status. That local foundation defined the isolated infrastructure contract now proven through Gates A and B; Gate C application rollout, real-user ingestion, and dashboard presentation remain pending; feature/action, route, error, duration, account, invite, Project, session, content, device, and Output telemetry remain out of scope.

Will/H2R feedback has been captured as roadmap evidence for live operation, instant lower-third text updates, comments, multi-output, WebM, and hardware control. It does not change the near-term path: auth/access posture comes before a wider beta cohort and advanced roadmap modules. See `PASS_11Q_H2R_FEEDBACK_AND_BETA_AUTH_ROADMAP.md`.

Auth/access posture is planned before a wider beta cohort. Invite/referral rewards such as free-month credits are future growth and billing mechanics, not current beta scope. See `PASS_11R_AUTH_ACCESS_POSTURE_PLAN.md`.

The auth provider and persistence decision matrix is captured in `PASS_11S_AUTH_PROVIDER_AND_PERSISTENCE_DECISION_MATRIX.md`. Wider beta likely requires account identity and may require minimal account-owned Project/Show persistence; do not promise durable projects until that storage exists.

The minimal auth plus Project persistence implementation plan is captured in `PASS_11T_MINIMAL_AUTH_AND_PROJECT_PERSISTENCE_IMPLEMENTATION_PLAN.md`. The recommended path is Supabase Auth, invite allowlist, account-owned Project JSON persistence, and continued `.gfxproject.json` export; no auth or persistence is implemented yet.

Supabase environment and schema prep is captured in `PASS_11U_SUPABASE_ENVIRONMENT_AND_SCHEMA_PREP.md`. It documents setup, environment variables, draft tables, RLS posture, smoke tests, and rollback planning.

The first Supabase auth and Project persistence spike is intentionally feature-gated. It adds placeholder-only `.env.example`, a manual SQL schema draft, safe server config helpers, `/api/auth/config`, disabled project/invite persistence stubs, and an auth-required shell that only appears when `AUTH_REQUIRED=true`. No real secrets are committed, browser code must never receive `SUPABASE_SECRET_KEY`, and public preview remains export-only unless auth is explicitly enabled.

The Supabase JWT validation and invite-gate boundary is captured in `PASS_11Y_SUPABASE_JWT_VALIDATION_AND_INVITE_GATE.md`. The branch now documents and scaffolds server-side bearer-token validation and invite allowlist behavior, but Project persistence remains disabled until real Supabase token validation, invite checks, and RLS smoke pass.

Local Supabase auth smoke results are recorded in `PASS_11Z_LOCAL_SUPABASE_AUTH_SMOKE.md`. Adam confirmed that private `.env` values can load the auth-required shell and safe `/api/auth/config` response locally; magic-link handling and Project persistence are still deferred.

Supabase magic-link request and callback/session handling is captured in `PASS_12A_SUPABASE_MAGIC_LINK_AND_CALLBACK.md`. The auth shell can request a magic link and show a signed-in state for local smoke, but Project persistence remains disabled and no Render env/deploy changes have been made.

Supabase auth UX smoke polish is captured in `PASS_12B_SUPABASE_AUTH_UX_SMOKE_POLISH.md`. Adam's live local magic-link smoke passed with private `.env` values, post-auth Continue now defaults to Home, and authenticated Designer/Operator shells expose Sign out; Project persistence remains disabled.

Supabase invite allowlist DB checking is captured in `PASS_12C_SUPABASE_INVITE_ALLOWLIST_DB_CHECK.md`. The server-side invite route uses the authenticated Supabase user email, ignores client-supplied email for allowlist decisions, and keeps Project persistence disabled. Live invite DB smoke requires applying the Supabase schema and adding a private test invite row.

Live local Supabase invite allowlist smoke is recorded in `PASS_12D_SUPABASE_INVITE_LIVE_SMOKE.md`. Adam confirmed the invite-gated auth flow, Designer/Operator signed-in controls, clean Output routing, Home-to-Output state preservation, Designer text-edit commit behavior, and Operator Sequence -> Preview -> Program -> Output loop with private env values. Project persistence remains disabled.

Render invite-gate deployment prep is captured in `PASS_12E_RENDER_INVITE_GATE_DEPLOYMENT_PREP.md`. It documents the required Render env vars, service-role-only invite table access, hosted smoke checklist, and the boundary that Project persistence remains disabled after auth gating.

Hosted Render invite-gate smoke is recorded in `PASS_12F_RENDER_INVITE_GATE_LIVE_SMOKE.md`. The hosted auth config, invite shell, invited magic-link entry, Home/Gateway access, clean Output routing, Program rendering, and `.gfxproject.json` export passed with private Render env values. Project persistence remains disabled and not publicly exposed.

The invite request flow is planned in `PASS_12G_INVITE_REQUEST_FLOW_PLAN.md`. The recommended funnel is to send landing CTA traffic to the hosted auth gate, let invited users sign in, and let unapproved visitors submit a non-enumerating `Request access` form that creates a pending request for manual approval. Project persistence remains disabled.

Auth gate branding and Request Access implementation are captured in `PASS_12H_AUTH_GATE_REQUEST_ACCESS.md`. The gate now uses Dekorum private-preview styling, preserves invited-user magic-link sign-in, and adds a narrow non-enumerating access-request endpoint that can create pending requests only. The request path needs service-role insert access on `beta_invites`; Project persistence remains disabled.

Private-preview tester feedback showed that OBS Browser Source cannot share the authenticated app session. `PASS_13B_OBS_SAFE_OUTPUT_ACCESS.md` documents the render-only Output exception: Home, Designer, and Operator remain invite-gated, while `?view=output` can render clean Output without auth chrome so OBS can use the browser-source URL. Project persistence remains disabled.

Auth gate product framing polish is captured in `PASS_13D_AUTH_GATE_PRODUCT_FRAMING_POLISH.md`. The hosted gate now explains the Designer -> Operator -> Output workflow while preserving magic-link sign-in, Request Access, render-only Output, and disabled Project persistence boundaries.

Invite funnel admin visibility began in `PASS_13E_INVITE_FUNNEL_ADMIN_DASHBOARD.md` and is now stabilized for the protected **Dekorum Private Preview** dashboard. The existing internal routes remain `GET /api/admin/invite-funnel` and `/api/gfx-invite-funnel`. The GFX endpoint uses deterministic 100-row server-side pagination with exact-count consistency checks, fails the entire refresh if any page is missing or inconsistent, and returns a versioned, complete, `no-store` contract. It never presents the former newest-50 subset as a complete total.

The operational summaries are exact: **Pending Requests** means a structurally valid stored `pending` row whose optional expiry is valid and has not passed; **Current Access** means stored `invited` or legacy `accepted` with a valid, unelapsed optional expiry; **Revoked** means a structurally valid stored `revoked` row regardless of elapsed or malformed expiry; and **Expired / Needs Review** contains other elapsed or malformed expiry, stored `expired`, unknown status, or structurally invalid records. Revocation takes precedence so revoked people remain visibly revoked. Legacy `accepted` remains an entitlement status and is not evidence of activation or sign-in. Authentication accounts, successful sign-ins, and activation are not queried or tracked by this dashboard.

The Basic-Auth-protected dashboard contract allowlists `name`, `email`, `context`, `requested_at`, `access_state`, `access_reason`, `stored_status`, `expires_at`, and `accepted_status_at`. The visible columns are **Name**, **Email**, **Context / use case**, **Requested**, **Computed access state**, **Stored status**, **Expiry**, and **Accepted status set**. `requested_at` derives from stored `created_at`; `accepted_status_at` reflects the literal stored `accepted_at` status timestamp and is not first sign-in or activation evidence. Missing optional fields render safely. Request origin/environment and revocation time are absent because the committed schema does not store them, and no approval, sign-in, Project, session, content, installation, or telemetry identifier is invented. The list is read-only and adds no approve, decline, revoke, restore, resend, export, or lifecycle controls. Its active application link is `https://dekorum.mixup.live`; the GFX-named routes and environment identifiers remain stable.

The staged production rollout completed successfully. Gate A merged GFX feature `bb3ded91df2abf07f3e75ddcc92257b8f2f99e74` as `08826df488ef2da0095aa301b84acd6ed081347c` after 582/582 tests and deployed GFX v2 first. Health returned HTTP 200 with `{"ok":true}`; the legacy dashboard remained connected through retained aggregate `counts` and capped `recent`, and the unrelated A-B Roll widget remained functional. Gate B merged dashboard feature `e3e6c6f44b5523c8f484ca3a0ff8d7cc5f3c418d` as `0e7bb1c43a34f7b318253d25364fa8645169bde2` after 11/11 tests. Cloudflare Pages reported that exact dashboard revision deployed, and production smoke passed the four cards, protected list, every filter, restored **All records**, complete refresh timestamp, canonical Dekorum link, and A-B Roll continuity without modifying access records or exposing tester identity in the record. The GFX service has no trustworthy production revision marker, so served schema-v2 behavior proves the new contract was available without independently proving the exact Render Git revision.

The two-service contract remains fail-safe in either order. GFX v2 retains legacy fields for the proven GFX-first path. A dashboard-first deployment or temporary rollback rejects legacy v1 partial data without partial totals or invented zeros, preserves the last complete result when one exists, keeps unrelated widgets operational, and recovers on the next complete schema-v2 refresh. Removal of the compatibility fields requires a later separately authorized decision. See `DEKORUM_PRIVATE_PREVIEW_DASHBOARD_STABILIZATION_CLOSEOUT.md` for the definitive evidence record.

Private-preview access administration and anonymous product telemetry are separate systems and must never be joined through a common identifier.

The bounded anonymous reopen telemetry foundation has completed infrastructure Gates A and B. The isolated Cloudflare Worker, D1 database, custom domain, cron, authenticated metrics route, corrected host/method/path WAF boundary, duplicate suppression, aggregation, and exact synthetic cleanup are proven. Production is parked with writes disabled and D1 empty. The Dekorum application telemetry UI has not been merged or deployed, production users cannot opt in through the deployed application, and anonymous ingestion is not live for real users. Consent remains explicit opt-in and off by default. Only eligible top-level authenticated authoring at exact `https://dekorum.mixup.live` may attempt one report per document, containing exactly an origin-scoped random installation UUID, application version `0.1.0`, build `1`, and tier `free`. Persistent Privacy settings can disable sharing and delete the browser's local UUID, but cannot retroactively delete already aggregated server data. Output, compatibility and Render hosts, localhost, previews, frames, auth gates, Request Access, signed-out state, diagnostics, and Debug neither show telemetry UI nor report. Gate C application rollout and real-user ingestion require separate explicit authorization; dashboard integration remains later separate work. See `DEKORUM_ANONYMOUS_TELEMETRY_GATE_AB_CHECKPOINT.md` and `DEKORUM_ANONYMOUS_TELEMETRY_DEPLOYMENT.md`.

Mounted local fixture smoke passed on September 16, 2026. Clean initialization showed no consent decision or installation UUID, zero report attempts, the visible exact consent message and disclosure, both actions, and Privacy settings. **Not now** left sharing disabled with no UUID or attempt. Enabling created one fictional UUID and one injected attempt; disabling removed it; re-enabling created a second fictional UUID without a second document attempt. The fixture used in-memory state, an injected transport, and an independently enforced loopback-only target, so it could not emit production telemetry. Gates A and B later proved the isolated provider infrastructure with one authorized fictional lifecycle and restored writes-disabled, empty state. Production consent behavior, real-user ingestion, and dashboard presentation remain pending.

Historical Pass 11 deployment wording is retained here for documentation-contract and timeline reference only; it is superseded by Current Beta Status and Deployment Status below.

Online staging is live as a Render public-preview service. At that checkpoint, the app was treated as a Node-served preview shell: `npm start` served both the frontend and the shared session API/Server-Sent Events transport.

There is no production persistence, backend storage, authentication, accounts, workspaces, or billing enabled on the public preview yet. Export a `.gfxproject.json` file to keep work. See `PASS_11I_DEPLOYMENT_READINESS_PLAN.md` for the historical deployment-readiness plan.

Render's free instance may sleep after inactivity. The deployment was recorded in `PASS_11K_RENDER_STAGING_DEPLOYMENT.md`.

The landing handoff used preview/staging CTA language, not login/signup language yet. Recommended CTA copy is `Open Studio Preview`. See `PASS_11L_MIXUP_LANDING_HANDOFF_PLAN.md`.

The first target was a single Render Node Web Service. Use `npm start` as the start command and `/api/health` as the health check path. No required environment variables or secrets are needed for that historical public shell; Render supplies `PORT`. See `PASS_11J_RENDER_STAGING_PREP.md`.

## Local Run

```bash
npm start
```

The app and shared session transport run together on [http://localhost:8000](http://localhost:8000).

## Deployment Status

The canonical private beta is a Node-served Render application. `npm start` serves the frontend and shared server/API transport. Render deploys from `main`; `PUBLIC_APP_ENV=staging` remains intentional and Cloudflare remains DNS-only.

Hosted authoring requires authentication and beta invite authorization. Account-owned Show persistence is enabled through Supabase Projects, while Program Output remains unauthenticated for browser-source use. There is no autosave, billing, team/workspace collaboration, or production-readiness claim.

### Current Staging URL

Use [https://dekorum.mixup.live](https://dekorum.mixup.live) as the canonical beta URL for new integrations. [https://gfxstudio.mixup.live](https://gfxstudio.mixup.live) remains a supported compatibility hostname with no redirect or retirement date, and [https://gfx-studio.onrender.com](https://gfx-studio.onrender.com) remains the direct Render infrastructure/rollback origin.

This remains a private staging beta, not production infrastructure. See `PASS_15_CANONICAL_DEPLOYMENT_CLOSEOUT.md` for the verified deployment boundary.

### Landing Page Handoff

The existing marketing and entry page is [https://mixup.live/gfx-studio/](https://mixup.live/gfx-studio/). Updating its branding and links is deferred; any new application link should target the canonical beta hostname and continue to direct non-invited users to Request Access without implying general availability.

### Release Notes

Public-preview release copy is maintained in [`docs/public/GFX_STUDIO_RELEASE_NOTES.md`](docs/public/GFX_STUDIO_RELEASE_NOTES.md) for the MixUp release notes page. It keeps the current session-local, export-to-keep, and production-readiness boundaries explicit.

### Render Staging Prep

The hosted beta remains a single Render Node Web Service using `npm start` and `/api/health`. Auth, invite gating, Project persistence, canonical origin, and Request Access notification configuration remain private Render environment settings. Do not commit or screenshot real values.

## Archive

The previous sports timer/widget prototype has been preserved under:

```txt
archive/sports-timer-prototype/
```

This archive is reference material only. It should not drive new product direction unless sports modules are explicitly reintroduced.
