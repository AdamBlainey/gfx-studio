# Documentation Index

This index is the starting map for Dekorum (formerly GFX Studio) documentation. It does not move, rename, or replace any existing document paths.

## Start Here

Read these first when orienting in the repo:

- `README.md` - repo overview and current product status.
- `AGENTS.md` - agent operating rules and protected architecture boundaries.
- `PRODUCT_DIRECTION.md` - current product direction and roadmap boundaries.
- `KNOWN_RISKS.md` - active risks and safety boundaries.
- `WORKFLOW.md` - sprint and trusted-preview workflow.
- `SMOKE_TESTS.md` - current smoke checklist.
- `DEKORUM_ANONYMOUS_TELEMETRY_PRODUCTION_CLOSEOUT.md` - definitive Gates A/B/C, production consent, aggregate evidence, privacy, operation, and rollback record.
- `DEKORUM_ANONYMOUS_TELEMETRY_GATE_AB_CHECKPOINT.md` - historical isolated-infrastructure, WAF, synthetic-lifecycle, cleanup, and writes-disabled checkpoint.
- `DEKORUM_ANONYMOUS_TELEMETRY_DEPLOYMENT.md` - current explicit-consent anonymous reopen Worker/D1 contract and rollback guide.
- `DEKORUM_PRIVATE_PREVIEW_DASHBOARD_STABILIZATION_CLOSEOUT.md` - definitive two-repository implementation, staged-rollout, production-smoke, security, and compatibility evidence.
- `DEKORUM_HOSTNAME_CUTOVER.md` - completed Phase 4 provider/configuration record with compatibility and rollback guidance.
- `DEKORUM_PHASE_4_HOSTNAME_CUTOVER_CLOSEOUT.md` - definitive Phase 4 production cutover evidence and boundaries.
- `DEKORUM_PHASE_3_HOSTNAME_READINESS_CLOSEOUT.md` - Phase 3 implementation, deployment, and existing-host smoke closeout.
- `PASS_15_CANONICAL_DEPLOYMENT_CLOSEOUT.md` - historical canonical beta deployment foundation, superseded for hostname status by Phase 4.
- `PASS_14_PROJECT_PERSISTENCE_CLOSEOUT.md` - persistence foundation closeout.
- `DOC_CLEANUP_INVENTORY_AND_MOVE_PLAN.md` - cleanup inventory and future move plan.

## Current Beta / Persistence Context

Pass 15 is the historical canonical-beta foundation as of:

- `e1681e6` - Merge Pass 15A canonical domain readiness.
- `3b345f3` - Fix persisted surface initialization.
- `2591d0b` - Merge Pass 15A.1 UI initialization hotfix.
- Automated baseline: 493/493 tests passing at implementation close.

The subsequent pre-beta access-control and session-authority stabilization is closed at:

- `ce24e7d49027aca8ba49805d184398ddaed6aada` - Stabilize pre-beta access and session authority.
- `e1d839d8869a65a5625c5a6701a8d5a8c4ca357a` - Merge pre-beta access-control stabilization.
- Last pre-merge verification: 546/546 tests, clean diff check, and syntax checks for all 21 changed JavaScript files.
- Authenticated production smoke passed on September 11, 2026. The exact Render revision was not independently verifiable from public metadata.
- `a2493632f2e787bd67fa10947c8a1d11fa4fa74d` - Gate authenticated routes and production debug UI.
- `ebca6ca1bb6cfca3684db6a371c26400174b17b3` - Merge pre-Dekorum production UI hygiene; this pass is closed.
- Last hygiene implementation verification: 555/555 tests, JavaScript syntax checks, and `git diff --check` passed; dependencies and lockfiles were unchanged, and the protected archive remained clean and untouched.
- Authenticated production smoke passed on September 11, 2026. Projectless Designer and Operator deep links normalized to Home without Temporary or authoring surfaces; opening `Adam's Show` through Home loaded the same saved account Project in Designer and Operator; Development Debug, reset controls, and Local Authority Diagnostics were absent; and Output remained accessible, chromeless, and isolated. No edits, saves, resets, sign-out, or durable Project writes were performed because those write and live-control paths had passed in the immediately preceding stabilization smoke.
- The intended hygiene behavior was directly observed in production, but the public service still does not expose a trustworthy Git revision endpoint, so the exact deployed revision was not independently reported.
- `bb0016c7f244ba2b2ca9bc892ba4b794f23eab1` - Rename user-facing application identity to Dekorum.
- `73e5c8c1c95cbfe72ef3d7e5e2a4aec565ded9a2` - Merge Dekorum user-facing identity rename; Phase 2 is closed.
- Final Phase 2 verification passed 562/562 tests, syntax checks for every changed JavaScript file, and `git diff --check`; dependencies and lockfiles were unchanged, and the protected archive remained clean and untouched.
- Read-only authenticated production identity smoke passed on September 11, 2026 at `https://gfxstudio.mixup.live`. Home, Designer, Operator, authentication assets, and Request Access assets identified Dekorum; saved Shows remained available; the same saved Show opened in both authoring surfaces without Temporary mode; Account retained **Sign out**; production diagnostics were absent; Output remained chromeless and Program-only under the Dekorum document title; and the console remained clear. No edits, Save requests, Sequence changes, sign-out, access request, email send, or durable Project writes occurred.
- Served HTML and application assets demonstrated that the intended identity implementation was live, but no trustworthy revision endpoint independently reported the exact deployed commit.
- Phase 2 preserved technical identifiers, hostnames, Project/portable formats, storage namespaces, API paths, legacy user content, and historical records. Phase 4 later completed the hostname cutover without a redirect. The bounded private-preview dashboard identity and read-only access list are now complete in production. Anonymous reopen telemetry Gates A, B, and C are complete and the opt-in foundation is live with writes enabled for eligible canonical production authoring; dashboard presentation remains separately deferred alongside main marketing identity, activation/sign-in tracking, broader telemetry, invite-lifecycle expansion, Operator diagnostics, dedicated visual assets, and broader infrastructure cleanup.
- Dekorum Phase 3 prepared exact dual-host application support without external changes. Authentication and browser storage remain origin-scoped; account Projects remain server-owned, Temporary caches do not transfer, and compatibility-host Output URLs remain supported.
- `74de09e3100ed8abf9c668230cf60d23f1d9d967` — Prepare Dekorum hostname readiness.
- `1b13b11d2719be3a1b8323ad689ca8ce1c369529` — Merge Dekorum hostname readiness; Phase 3 application readiness is closed.
- Final Phase 3 verification passed 574/574 tests. Existing-host production smoke passed on September 11, 2026 after automatic deployment: health and auth config were correct, the then-canonical base remained unchanged, served assets contained the strict dual-host and exact CORS policy, saved account authoring opened read-only, Output remained chromeless, no redirects appeared, production diagnostics remained unavailable, and the console was clear. No production write or external cutover action occurred.
- Dekorum Phase 4 completed the user-performed provider cutover and production smoke on September 12, 2026 using application baseline `5e15f462f73ad2814570628ea2c3bde06c3f10fb`; no source change was required.
- `https://dekorum.mixup.live` is canonical, `https://gfxstudio.mixup.live` remains a supported compatibility hostname, and `https://gfx-studio.onrender.com` remains the direct Render hostname. No redirect or retirement date exists.
- Fresh canonical-host authentication, restored Project Save/reopen, Designer-to-Operator-to-Output, dual-host Output, OBS, Wirecast, sign-out isolation, diagnostics exclusion, and the unsubmitted Request Access rendering boundary passed. Temporary production Project changes were restored, and no durable Sequence pollution remained.
- The exact Phase 4 deployed Git revision was not independently verified because production exposes no trustworthy revision identifier. At Phase 4 close, dashboard and marketing-link updates were still deferred; the bounded dashboard stabilization described below now supersedes that dashboard status.
- The Dekorum Private Preview dashboard stabilization is closed at GFX merge `08826df488ef2da0095aa301b84acd6ed081347c` (`bb3ded91df2abf07f3e75ddcc92257b8f2f99e74` on the retained feature branch) and dashboard merge `0e7bb1c43a34f7b318253d25364fa8645169bde2` (`e3e6c6f44b5523c8f484ca3a0ff8d7cc5f3c418d` on the retained feature branch). It replaces the newest-50 stored-status cards with deterministic complete pagination, truthful Pending Requests / Current Access / Revoked / Expired or Needs Review predicates, and a protected read-only identified list. Revocation takes precedence over expiry; legacy accepted is entitlement state rather than activation or sign-in evidence.
- Gate A passed 582/582 GFX tests, deployed GFX v2 first, kept the legacy dashboard and A-B Roll working, and confirmed public health. Gate B passed 11/11 dashboard tests, deployed exact dashboard revision `0e7bb1c`, and passed the new four-card, identified-list, filter, **All records**, complete-refresh, canonical-link, and A-B Roll smoke without changing access records or disclosing identities. The exact Render Git revision remained independently unverifiable because GFX exposes no trustworthy production revision marker.
- GFX v2 retains legacy response fields for the proven GFX-first rollout. Dashboard-first deployment or temporary rollback rejects partial v1 data without invented totals and recovers on the next complete v2 response. The canonical application link is `https://dekorum.mixup.live`; `/api/gfx-invite-funnel` and `/api/admin/invite-funnel` remain stable internal routes. Authentication accounts, sign-in, activation, administrative mutations, and retirement of the legacy rollout fields remain deferred.
- Private-preview access administration and anonymous product telemetry are separate systems and must never be joined through a common identifier.
- The Dekorum anonymous reopen telemetry foundation completed Gates A, B, and C at feature commit `dae4a4c0ee9f3580d70fb478c68ae47864dc7376` and merge commit `86fc0cc2281f587a6a3e89d8472d56e665532054`. It is live for explicitly opted-in eligible canonical production authoring with writes enabled, fixed release metadata `0.1.0` / build `1` / free, and aggregate-only verification. The first legitimate anonymous summary and returning-installation behavior passed production smoke. Dashboard presentation and broader analytics remain separate and deferred. See `DEKORUM_ANONYMOUS_TELEMETRY_PRODUCTION_CLOSEOUT.md` and `DEKORUM_ANONYMOUS_TELEMETRY_DEPLOYMENT.md`; the Gate A/B checkpoint remains the historical writes-disabled record.

Most important current docs:

- `PASS_15_CANONICAL_DEPLOYMENT_CLOSEOUT.md`
- `PASS_15A_CANONICAL_BETA_DOMAIN_READINESS.md`
- `PASS_14_PROJECT_PERSISTENCE_CLOSEOUT.md`
- `PASS_14A_PROJECT_PERSISTENCE_ARCHITECTURE_PLAN.md`
- `PASS_14B_PROJECT_SCHEMA_API_RLS_FOUNDATION.md`
- `PASS_14F_I_PERSISTED_AUTHORING_SOURCE_OF_TRUTH_BOUNDARY.md`
- `PASS_14F_J_BLOCK_LOCAL_CACHED_AUTHORING_FIRST_PAINT.md`
- `PASS_14G_REQUEST_ACCESS_RESEND_NOTIFICATION.md`
- `PASS_14H_INVITE_SIGN_IN_COPY_CLARITY.md`

Current source-of-truth rules:

- `/api/projects` is the account-owned authoring source of truth.
- `/api/sessions` is runtime/live transport only.
- Persisted Project documents are limited to 5 MiB. Session seed writes use a separate 5 MiB plus 256 KiB bounded request allowance so a valid Project and its session envelope fit; other JSON routes keep their narrower limits.
- Session writes and Designer actions count as successful only when their response is adopted into the current authoritative Project state.
- Project saves count as successful only when the storage row returned by the update confirms the exact sanitized name and document accepted by the server.
- Gateway, Designer, and Operator fail closed until `/api/auth/config` returns a valid explicit access posture.
- Project APIs require validated Supabase identity, a current server-side private-preview entitlement check, and owner scoping on every request.
- Session startup explicitly separates authenticated Project authority, public temporary cache authority, and remote-runtime Output authority.
- Authenticated Designer and Operator mount only after Home explicitly opens and hydrates an account Project; projectless entry normalizes to Home without temporary-cache fallback.
- Public Temporary mode remains available when authentication is not required, uses its own cache namespace, and relies on export rather than account Project writes.
- Permanent localhost authority diagnostics require the exact `?diagnostics=authority` query, remain loopback-only and privacy-bounded, and defer Operator transition tracing.
- The separate older Development Debug surface and reset path are loopback-only and absent from non-loopback DOM.
- Production smoke confirmed Local Authority Diagnostics remain absent on the production hostname, including with `?diagnostics=authority`.
- Preview, Program, and Output state must not be saved in Projects.
- Designer Add to Sequence creates a reference to the active saved graphic; Save Show is required to persist that reference.
- Operator remains Sequence-only: its former Add Graphic panel is absent, and Send to Show remains deferred.
- Output remains the intentional unauthenticated, Program-only, chrome-free render exception.
- The canonical private-beta app is `https://dekorum.mixup.live`; new integrations should use it.
- `https://gfxstudio.mixup.live` remains a supported compatibility hostname with no redirect or retirement date, and existing Output sources do not require immediate migration.
- Render deploys from `main`; `PUBLIC_APP_ENV=staging` and Cloudflare DNS-only are intentional.
- Request Access notifies `beta@mixup.live` via Resend when configured.

## Historical Pass Docs

Root `PASS_*.md` files are institutional memory. They explain why decisions were made and what was true at the time of each pass.

Older pass docs may contain stale claims that were correct when written. Do not treat an old pass doc as current behavior unless it is confirmed by `README.md`, `SMOKE_TESTS.md`, or `PASS_15_CANONICAL_DEPLOYMENT_CLOSEOUT.md`.

Do not delete historical pass docs casually. Some are directly referenced by tests, root docs, or other pass docs.

Historical docs should eventually move under `docs/pass-history/`, but Phase A intentionally leaves paths stable.

## Roadmap / Future Planning Docs

These are planning references, not necessarily implemented behavior:

- `DEKO_ROADMAP.md`
- `TRANSFORM_IMAGE_ROADMAP.md`
- `PASS_12A_DESIGNER_MULTI_SELECT_PLAN.md`
- `PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN.md`
- `PASS_11P_LIGHTWEIGHT_TELEMETRY_PLAN.md`
- `PASS_11Q_H2R_FEEDBACK_AND_BETA_AUTH_ROADMAP.md`

Use them for product direction and future scope, then verify current behavior in code, tests, `SMOKE_TESTS.md`, and the current Pass 15 closeout.

## Public Docs

Public-facing docs currently live under:

- `docs/public/GFX_STUDIO_RELEASE_NOTES.md`

Public docs should be reviewed separately before publishing. They should not overclaim production readiness, billing, teams, workspaces, or durable storage beyond what is actually deployed.

## Cleanup Plan

`DOC_CLEANUP_INVENTORY_AND_MOVE_PLAN.md` recommends a phased cleanup:

- Phase A: add this index and leave files in place.
- Phase B: move 18 unreferenced historical docs.
- Phase C: move referenced docs only with test/reference updates.
- Phase D: summarize or prune after beta feedback.

The goal is to improve discoverability before changing file paths.

## Rules For Future Cleanup

- Keep root operational docs stable unless they are deliberately re-scoped.
- Do not move test-referenced docs without updating tests.
- Do not move current Pass 14 persistence or Pass 15 beta docs until beta feedback starts or the team deliberately re-scopes docs.
- Do not touch `archive/sports-timer-prototype`.
- Run `npm test`, `git diff --check`, and `git status --short archive/sports-timer-prototype` after docs changes.
