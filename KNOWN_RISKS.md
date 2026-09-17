# KNOWN_RISKS.md

## Product Direction Risks

### Risk: Reverting Back To Timer-First Product

The earlier timer prototype was useful, but the product direction has changed.

Dekorum should not become merely a sports timer app.

Mitigation:
- Build Designer first.
- Treat timers/widgets as later modules.
- Keep NewBlue Titler / Deko / Canva as stronger reference points than KeepTheScore.

### Resolved at `73e5c8c`: User-Facing Identity Rename Preserves Compatibility Boundaries

Dekorum Phase 2 changed the current product name users see from GFX Studio to Dekorum. The bounded implementation avoided the broad mechanical rename that could have broken hosted links, authentication redirects, stored browser state, portable Project imports, existing Shows, or operational tooling.

Mitigation:
- Phase 2 remained limited to visible application identity, app-owned human-readable email copy, default demo display content, and active documentation.
- Preserve `https://gfxstudio.mixup.live`, the Render origin, API routes, environment-variable names, database identifiers, diagnostic headers, package/repository names, `gfxStudio:` cache namespaces, Project schemas, `.gfxproject.json`, and stored Project content.
- Keep Output free of visible branding or chrome even though the browser title may identify Dekorum.
- Preserve historical GFX Studio records, quoted former UI copy, and legacy user-authored Show names and graphic text without silent rewriting.
- The implementation commit `bb0016c7f244ba2b2ca9bc892ba4b794f23eab1` was merged as `73e5c8c1c95cbfe72ef3d7e5e2a4aec565ded9a2`. Final verification passed 562/562 tests, syntax checks for every changed JavaScript file, and `git diff --check`; dependencies and lockfiles were unchanged, and the protected archive remained clean and untouched.
- Read-only authenticated production identity smoke passed on September 11, 2026 at `https://gfxstudio.mixup.live`. Existing Shows opened in Designer and Operator without Temporary mode; Account retained **Sign out**; production diagnostics remained absent; Output retained a chromeless, unauthenticated, render-only, Program-only surface under the Dekorum document title; and no write journey was repeated. Editable Program content may contain Dekorum or legacy GFX Studio text without becoming Output product chrome.
- Served assets demonstrated that the intended Dekorum identity was live, but the service exposed no trustworthy revision endpoint to report the exact deployed commit independently.
- Phase 2 deferred hostname, provider, and dashboard work; Phase 4 later completed the cutover without a redirect, and the bounded private-preview dashboard identity/access-list stabilization is now complete in production. Anonymous reopen telemetry Gates A, B, and C are complete, and its explicitly opted-in foundation is live with writes enabled for eligible canonical production authoring. Dashboard presentation and every broader telemetry category remain deferred alongside main marketing identity, activation/sign-in tracking, invite-lifecycle expansion, Operator diagnostics, dedicated visual assets, and broader infrastructure cleanup.

### Resolved in Phase 4: Canonical Hostname Cutover Preserves Compatibility

Dekorum Phase 3 made both application origins valid in code. Phase 4 completed the provider configuration and production verification on September 12, 2026 without changing application source. `https://dekorum.mixup.live` is canonical, while `https://gfxstudio.mixup.live` remains a supported compatibility hostname and `https://gfx-studio.onrender.com` remains the direct Render hostname.

Mitigation:
- Keep `APP_BASE_URL` on `https://dekorum.mixup.live` unless a separately authorized rollback is required.
- Preserve exact HTTPS production-origin checks, exact non-wildcard CORS, and the rule that request origin never grants identity, entitlement, ownership, or admin access.
- Keep the compatibility hostname and its exact Supabase redirect entry active. No redirect or retirement date exists.
- Direct new integrations to `dekorum.mixup.live`; existing OBS, Wirecast, vMix, bookmarks, and browser sources do not require immediate migration.
- Preserve origin-scoped Supabase sessions and browser storage. Never bridge tokens or copy `gfxStudio:` caches between origins; Temporary work remains export-to-keep.
- Preserve the internal `gfx-studio-staging` Supabase name, direct Render hostname, repository/package names, routes, environment-variable names, database identifiers, Project schemas, and portable formats where unchanged.
- Phase 4 production smoke passed fresh canonical-host authentication, restored Project Save/reopen, Designer-to-Operator-to-Output, dual-host Output, OBS, Wirecast, exact-once sign out, diagnostics exclusion, and the unsubmitted Request Access rendering boundary. Temporary Project writes were restored and the temporary Sequence addition was not durably saved.
- Treat Wirecast's **Transparent Background** option as a browser-shot setup requirement. OBS transparency worked by default, and both hostnames produced identical application Output.
- The service exposes no trustworthy revision identifier, so the exact deployed Git revision was not independently verified. Provider configuration and served behavior establish the successful cutover within that limit.
- At Phase 4 close, dashboard, telemetry, and marketing-link updates were deferred. The bounded private-preview dashboard stabilization has since completed its two-gate production rollout, and anonymous reopen telemetry Gates A, B, and C are complete. The opt-in telemetry foundation is live with writes enabled; dashboard presentation, main marketing links, broader analytics, invite-lifecycle expansion, and broader infrastructure cleanup remain deferred.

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

### Risk: Designer Drag Browser Compatibility

Designer text-layer drag-to-move has been smoke-tested successfully in Chrome and Safari. During early testing, the same interaction did not work reliably in Comet browser.

Mitigation:
- Treat Chrome and Safari as primary MVP test browsers for now.
- Re-test pointer events in Comet later if it becomes an important target.
- Keep Designer drag behavior based on standard pointer events and avoid browser-specific APIs where possible.
- Keep the completed transform as a local render draft until the authoritative session contains its final coordinates, so click-away rerenders cannot snap it back to stale coordinates.

### Risk: Program Snapshot Follow-Up Work

Program snapshot isolation has been introduced so Take copies the current Preview graphic into Program. Designer edits after Take should no longer mutate live Output until Take is pressed again.

Remaining future work still includes animation playback state, sequence state, Read Preview, Read Program, Preview/Program copy or swap operations, and sequence-driven Preview loading.

Future mitigation:
- Add Program playback state for in/out animation.
- Add sequence/rundown state that loads graphics to Preview before Take.
- Add dedicated Read Preview / Read Program controls.

### Operator Gap: Read Preview / Read Program

Clear Preview and Clear Program are now implemented separately.

Deko-style operation should eventually add more Preview/Program utilities, including Read Preview, Read Program, Preview/Program copy or swap operations, and sequence-driven Preview loading. Clear Preview currently clears only the Operator Preview queue and leaves the Designer working graphic intact.

### Risk: Design Library Is Still Session-Local

Designer now edits saved graphics in the session `graphics` list, and Operator loads a snapshot of a saved graphic into Preview. This is the right separation for broadcast behavior, but the library is still local/in-memory plus browser cache for the current MVP.

Future mitigation:
- Move project/library/show state behind server-owned APIs.
- Treat Designer, Operator, and Output as separate clients coordinated by server state.
- Keep Operator Preview and Program as snapshots/instances rather than live Designer references.
- Use `PASS_5A_PROJECT_GRAPHICS_PLAN.md` as the near-term source of truth for saved graphic CRUD, active Designer graphic selection, Operator graphic bin behavior, and local-vs-server persistence boundaries.

### Risk: Local Data URL Asset Storage

Image upload now uses a session-level `assets` collection, image layers reference `assetId`, and Preview/Program snapshots copy used assets so live Output remains stable. The current MVP stores images as data URLs in session state, which is convenient but not final production storage.

Mitigation:
- Keep the 5 MB per-image upload cap while storage is local/session-based.
- Treat warning above 2 MB as future polish.
- Move assets to server/object storage or CDN before supporting larger production media libraries.
- Keep image layers referencing `assetId` so the schema can migrate from data URLs to URLs/storage keys.
- Continue copying used asset data or immutable asset versions into Preview/Program snapshots.
- Keep all bounding boxes, handles, and crop controls Designer-only.

### Risk: Persistence / Project Management Is Not Implemented Yet

The current app state is session/local rather than production project storage. Designer saved graphics, image assets, Operator Sequence state, Preview, and Program all need deliberate information architecture before persistence is implemented.

Mitigation:
- Run the `PASS_10K_REHEARSAL_CHECKLIST_AND_BETA_GAPS.md` Designer -> Operator -> Output rehearsal before 11A Local Project/Show Gateway planning.
- Capture rehearsal findings into issues or a project list before designing persistence.
- Decide what is saved project state versus live-only state.
- Do not bolt backend persistence onto the current session model without a plan.

### Risk: First Project Persistence Blurs Authoring State And Live State

Account-owned Projects need to save Show authoring work without accidentally restoring anything live. If Operator Preview, Program, or Output state is persisted or restored with a Project, reopening a Show could make content appear on-air without an explicit Operator action.

Mitigation:
- Treat `PASS_14A_PROJECT_PERSISTENCE_ARCHITECTURE_PLAN.md` as the source of truth for the first persistence milestone.
- Persist saved graphics, Brand state, Include in Show metadata, supported assets, and Operator Sequence rows/order.
- Strip/reset Operator Preview, Operator Program, clean Output, active route, auth data, imported owner ids, Supabase ids, and Output tokens on save/import/open.
- Keep `.gfxproject.json` export portable and authority-free.
- Add cross-user API and RLS tests before enabling `/api/projects`.
- Plan per-Project render-only Output tokens before using durable Projects for encoder links.
- Keep embedded image persistence capped or defer it until object storage/CDN is implemented.

### Risk: Image Assets Are Not Production-Backed Storage

Image assets are currently session/local/data URL style. This supports Designer reuse and Operator snapshot isolation, but it is not production media storage.

Mitigation:
- Keep Image Bin behavior scoped to current session assets.
- Preserve `assetId` references so future production storage can replace data URLs.
- Plan asset storage, upload limits, object storage/CDN, and immutable live snapshots during project management IA.

### Risk: Designer Edits Leak Into Live Surfaces

Designer edits must not mutate Operator Preview, Program, or Output. Operator Preview and Program are snapshots. Output renders Program only.

Mitigation:
- Keep load-to-Preview and Take as explicit boundaries.
- Test that Designer edits do not change Preview/Program/Output until Operator actions occur.
- Test that Preview changes do not change Output.
- Keep Output UI-free and Program-only.

### Risk: Sports Widgets Become The MVP Center Again

Sports scores, clocks, timers, weather, market widgets, and related live modules are still valuable, but they should return as Elements/modules inside the broader graphics system.

Mitigation:
- Build widgets as Designer Elements with Operator controls when explicitly scoped.
- Do not re-center the MVP around the archived sports timer prototype.
- Keep current Designer/Operator/Output doctrine as the product spine.

### Risk: Drag Reorder Visual Parity Breaks Functionality

Designer and Operator both support row drag reorder. Operator has the clearer between-row insertion indicator. Designer reorder works, but exact insertion-marker parity was deferred after a prior attempt broke Designer drag/drop.

Mitigation:
- Functionality beats visual parity.
- Keep shared drag handle visual language where safe.
- Keep Designer and Operator model actions separate.
- Only share reorder interaction mechanics after browser smoke proves both surfaces remain reliable.
- Validate Operator Sequence drag reorder again during full rehearsal.

### Risk: Rehearsal UI And Runtime Recovery Gaps

Recent rehearsal passes surfaced small but important hardening gaps around project status layout, imported-project Operator runtime recovery, native Include in Show checkbox polish, badge/circle constraints, graphics tray layout, and layer rename/duplicate polish.

Mitigation:
- Keep the topbar project status bounded so it cannot crowd Designer/Operator/Output navigation.
- Re-test imported projects by selecting, loading, taking, swapping, and clearing Sequence items immediately after import.
- Keep Include in Show as Designer metadata only until Operator filtering is explicitly scoped.
- Treat badge/circle constraints, graphics tray wrap/bin behavior, and layer rename/duplicate as follow-up UI polish unless they block rehearsal.

### Risk: Shared Working Show Becomes The Production Live Model By Accident

The current Home/Gateway can hold multiple in-memory Shows, but Designer, Operator, and Output still share one active working session. Opening a Show changes that active working session for all surfaces. This is acceptable for local UX rehearsal, but production may need Designer to work on one Show while Operator keeps another approved Show live.

Mitigation:
- Treat the current Home as a session-only prototype.
- Keep Output bound only to Operator Program.
- Plan an explicit Active Design Show / Active Live Show boundary before durable persistence or production live operation.
- Future concepts may include Set as Live Show, Open in Designer, Open Live Operator, and an approved/publish-to-live boundary.
- Do not implement the split until it is explicitly scoped.

### Risk: Home Looks Like A Production Dashboard Before Persistence Exists

The user-facing entry surface is becoming Home, with recent Shows and template placeholders. It should feel human and product-like, but it is still an in-memory rehearsal surface rather than a durable project dashboard.

Mitigation:
- Keep the Home copy honest with Temporary and Export-to-keep language.
- Do not add autosave, localStorage, backend storage, auth, accounts, or workspaces without explicit scope.
- Keep template cards as placeholders until real Elements/widgets/templates are deliberately planned.
- Preserve `.gfxproject.json` export as the current way to keep a Show.

### Risk: Staging Looks Like A Real Hosted Product Before Persistence/Auth Exists

An online staging or public-preview URL can make Dekorum feel more durable than it is. The current app has no production persistence, auth, accounts, workspaces, billing, or production asset storage. Server session state can disappear, browser cache can be cleared, and `.gfxproject.json` export remains the only explicit keep-your-work path.

Mitigation:
- Keep staging copy honest about temporary/session-local work.
- Use staging for workflow demos and preview feedback, not production shows.
- Tell testers to export `.gfxproject.json` before relying on any work.
- Do not upload sensitive customer assets to staging.
- Avoid inviting beta testers until staging limitations, session isolation, and data-loss expectations are understood.
- Do not add persistence, auth, accounts, or storage as side effects of deployment readiness.

### Risk: Free Staging Host Sleep/Restart Loses In-Memory Sessions

The first Render staging target may run on a free or low-cost instance that sleeps, restarts, redeploys, or is replaced. Because the current server stores sessions in process memory, those events can clear server-side session state. Browser cache may recover some local state for a user, but it is not a production persistence guarantee.

Mitigation:
- Treat staging as demo/preview only.
- Tell testers to export `.gfxproject.json`.
- Do not operate production shows from staging.
- Do not promise persistence before storage exists.
- Use a single instance until persistence/session storage is designed.
- Keep multi-instance scaling deferred until shared session storage or sticky routing exists.
- Treat Render cold-start or compile pages before app load as expected staging-host behavior.

### Risk: Landing Page Overpromises Before Beta Infrastructure Exists

The MixUp landing page can make the Render staging app feel like a finished hosted product. Dekorum does not yet have auth, accounts, workspaces, billing, durable persistence, production storage, or production asset guarantees.

Mitigation:
- Use preview/staging CTA language such as `Open Studio Preview`.
- Avoid login, signup, account, billing, or production-use wording until those systems exist.
- Do not invite broad beta traffic until access posture is decided.
- Tell testers to export `.gfxproject.json` files to keep Shows.
- Do not promise persistence, accounts, workspaces, billing, or production-safe storage.

### Risk: Hosted Invite Gate Implies Hosted Persistence

Enabling auth and invite gating on Render may make testers assume the hosted app now saves their Shows to an account. The current staged invite gate can protect app entry while Project persistence remains disabled.

Mitigation:
- Keep `.gfxproject.json` export-to-keep language visible.
- Keep `/api/projects` disabled until account-owned Project persistence is explicitly implemented and smoked.
- Treat `SUPABASE_SECRET_KEY` as server-only Service Role configuration in Render.
- Keep `beta_invites` readable only through service-role server checks; do not grant read access to `anon` or `authenticated`.
- Update landing CTA copy separately to invite-only language before sending broader tester traffic.

### Risk: Public Release Notes Overpromise Preview Readiness

Release notes can accidentally turn local auth groundwork or planned persistence into claims that account-owned Shows, production storage, or wider beta access are already live.

Mitigation:
- Keep release copy grounded in public-preview behavior that has actually been smoke-tested.
- State that current work is session-local and `.gfxproject.json` export is the keep-work path.
- Describe auth and invite-gating work as local groundwork until deployed and verified.
- Do not claim production readiness, cloud Project saving, billing, teams, workspaces, or production asset storage before those capabilities exist.
- Review `docs/public/GFX_STUDIO_RELEASE_NOTES.md` whenever public access or persistence boundaries change.

### Risk: Trusted Preview Feedback Causes Roadmap Whiplash

Trusted preview feedback can surface many valuable directions at once: lower-third field updates, comment highlighting, multi-output, hardware control, OGraf/GDD, WebM imports, auth, telemetry, and persistence. Implementing all of them immediately would risk destabilizing the public preview before the core workflow is reliable.

Mitigation:
- Capture feedback into issues or sprint notes.
- Sort each item into sprint now, roadmap later, or parked.
- Prioritize staging reliability and tester blockers first.
- Keep advanced features planned until explicitly scoped.
- Protect Output safety, Preview/Program snapshot isolation, and session-local data honesty.

### Risk: Designer Layout Assumes Too Much Viewport Space

Trusted-preview feedback from Oscar suggests the Designer can compress or hide key controls at common desktop viewport heights and zoom levels. The context toolbar, canvas, left rail, graphics tray, and diagnostics compete for space more than Operator or Output.

Mitigation:
- Test common desktop heights and zoom levels.
- Use viewport-constrained flex/grid layout.
- Allow independent panel scrolling.
- Scale canvas to available width and height.
- Keep Output rendering independent from Designer canvas scaling.
- Do not rely on browser zoom to make the Designer usable.

### Risk: H2R Feedback Pulls Advanced Features Ahead Of Beta Readiness

Will/H2R feedback validates important roadmap directions, but building comment highlights, multi-output, WebM imports, hardware control, NDI, or FAK assignment before auth/access posture could delay a manageable wider beta.

Mitigation:
- Capture Will/H2R feedback as roadmap evidence.
- Separate auth/beta prerequisites from feature modules.
- Keep Sprint 1 focused on stabilization and beta access.
- Avoid building comments, multi-output, WebM, hardware, NDI, or FAK until scoped.
- Use broader beta feedback to prioritize roadmap modules.

### Risk: Invite/Referral Growth Loop Arrives Before Auth/Billing Foundations

A Gmail-style invite/referral loop could help beta growth later, but referral rewards or free-month credits require auth, billing, entitlements, attribution, privacy, and abuse-prevention foundations.

Mitigation:
- Build basic auth/access first.
- Defer free-month/referral rewards until billing/entitlements exist.
- Prevent invite sharing/abuse before public growth loops.
- Keep initial beta invite-only and controlled.
- Do not use referral language on the landing page until ready.

### Risk: Auth Implies Persistence Before Persistence Exists

Adding login can make testers assume their Shows are durably saved. Current staging work remains temporary/session-local unless explicit persistence is implemented.

Mitigation:
- Keep export-to-keep language visible.
- Do not promise saved accounts/projects unless implemented.
- Decide whether wider beta requires account-owned persistence.
- Treat session URLs as convenience routing, not security boundaries.
- Keep `.gfxproject.json` export as the honest keep-work path until persistence exists.

### Risk: Choosing Auth Without A Persistence Decision

Choosing an auth provider without deciding the Project/Show ownership boundary could create login without useful account-owned work, or persistence without a clear security model.

Mitigation:
- Evaluate auth and project ownership together.
- Decide whether export-only is acceptable for beta.
- Keep session ids out of any security role.
- Choose a path that can support account-owned Shows soon.
- Prefer minimal account-owned Project JSON persistence over full schema normalization if it unlocks wider beta safely.

### Risk: Saving Runtime State As Project Source

Account-owned persistence could accidentally save Operator Preview or Program runtime state as if it were editable Project source. That would weaken the Designer/Operator/Output doctrine and could make Output restoration unsafe.

Mitigation:
- Keep Preview/Program runtime snapshots separate.
- Persist editable Project/Show source only.
- Clear runtime on import/open where appropriate.
- Test Output isolation after persistence.
- Do not auto-restore Program without an explicit future live-state design.

### Risk: Durable Save Races An Active Designer Edit

Designer field blur, inline-text exit, and pointer completion can start asynchronous session mutations immediately before `Save Show`. Serializing the older session can confirm a save while restoring the previous value.

Mitigation:
- Track pending Designer mutations at the controller boundary and flush them before building the Project save payload.
- Keep inline text as a controlled draft and commit it once on exit or durable save.
- Do not send the Project save when the pending Designer mutation fails.
- Start a new transform interaction from any still-pending authoritative candidate, and do not emit a second transform when reselecting without movement.
- Require the row returned by Project storage to match the exact sanitized name and document accepted for the update. If it does not, return `project_write_unconfirmed`, keep the Show dirty, and never display a saved confirmation.
- Preserve Preview, Program, and Output snapshot isolation while committing Designer source changes.

The integrated action-to-reopen regression sends one text action and one transform action through the real session HTTP server, session store, Project API client, persistence handler, and Project import path. It also models a storage boundary that acknowledges an update query but returns the previous row; before the write-confirmation repair that path returned success while reopen restored the old values. Production browser verification passed on September 11, 2026: focused text and drag/reselect changes survived Save, Home navigation, and reopen, and the final status was **Saved**.

### Risk: Session Transport Rejects A Valid Persisted Project

Project persistence accepts documents up to 5 MiB. The session state route previously inherited the generic 1 MiB JSON limit, so opening or saving a valid larger Project could fail during session seeding. The oversized request also escaped the asynchronous session handler and was a proven Node process crash path.

Mitigation:
- Keep the 5 MiB Project-document limit centralized with a finite 256 KiB session-envelope allowance for session seed writes.
- Keep unrelated action, auth, invite, and admin request limits unchanged.
- Return safe `413` and malformed-request responses, catch asynchronous route failures, and verify `/api/health` still responds after rejection.
- Treat transport completion as insufficient: session replacement and Designer actions succeed only after the response is adopted into the current authoritative Project state.
- Retain the September 11, 2026 production smoke as acceptance evidence for focused edit, transform, Save/reopen, Account, Sign out, and signed-out Output behavior.

The proven oversized-request crash could plausibly explain the historical Render status-1 event, but that event cannot be attributed without the missing deployment logs.

### Risk: Authority Diagnostics Capture Or Obstruct Authoring

Runtime authority traces are useful when a transport succeeds but the browser rejects the returned state. An unbounded or remotely enabled trace could expose account or creative data, and a permanently expanded overlay could cover Designer controls.

Mitigation:
- Enable the developer panel only with the exact `?diagnostics=authority` query on a loopback host and peer.
- Keep the panel compact until explicitly expanded, cap retention at 200 events, and provide Copy and Clear controls.
- Record structural booleans and enums, text lengths, numeric transforms, and sanitized error locations only. Never record identity, credentials, Project/session identifiers, creative content, environment values, or request/response bodies.
- Keep diagnostics local and non-telemetric, without changing authority, state, timing, retries, adoption, or Save behavior.
- Keep the maintenance entry point explicit: `http://localhost:8000/?diagnostics=authority`. Diagnostics remain disabled during normal localhost use and absent in production.
- When Operator is next changed for functional reasons, consider extending the same bounded localhost-only diagnostic approach to Operator session, Sequence, Preview, and Program authority boundaries.

This facility was instrumental in proving the stale Project/session authority mismatch. It remains a maintenance tool rather than temporary incident instrumentation.

### Resolved at `ebca6ca`: Authenticated Designer Deep Link Lacked Project Selection

After the successful stabilization smoke, an authenticated visit to `https://gfxstudio.mixup.live/?view=designer` without first opening an account-owned Show from Home skipped Project selection and displayed an empty, incomplete Designer in Temporary mode. The surface said **Temporary — export to keep**, had no selected saved graphic or canvas content, and offered no account Project **Save Show** action for the intended edit.

This did not corrupt or lose the saved account Project. Opening the Show through Home produced the correct authenticated Project and durable Save behavior.

Resolution:
- The pre-Dekorum production UI hygiene merge `ebca6ca1bb6cfca3684db6a371c26400174b17b3` routes authenticated projectless Designer and Operator links to the canonical Gateway/Home route before authoring mounts.
- Authenticated account authoring restores or seeds no temporary cache. Authentication, current private-preview entitlement, explicit Project opening, and authoritative Project API hydration are required before Designer or Operator becomes interactive.
- Public Temporary mode remains supported when authentication is not required. It uses its own temporary cache namespace, relies on export for retention, and does not write an account Project.
- Authenticated production smoke passed on September 11, 2026: both projectless deep links normalized to Home without Temporary, Designer, or Operator content; opening `Adam's Show` through Home then loaded Designer and Operator for the same saved Project.

Production-smoke observation, not a confirmed defect: the first account-owned Show opening took approximately three seconds, as did one Home transition; a later Home transition was noticeably faster. Monitor before classifying this as a performance problem.

### Resolved at `ebca6ca`: Development Debug Was Visible In Production Designer

The production Designer showed a collapsed **Development Debug** control. Source review confirmed that Designer and Operator always emitted it and bound **Reset Session** to the normal server-backed session reset route.

Resolution:
- The pre-Dekorum production UI hygiene merge omits Development Debug markup, empty wrappers, controls, focus targets, and handlers on non-loopback hosts. Its dedicated reset endpoint rejects non-loopback invocation while ordinary production authoring actions remain unchanged.
- Loopback Development Debug remains available. The separate Local Authority Diagnostics facility remains bounded, sanitized, loopback-only, absent during normal localhost use, and enabled only by `?diagnostics=authority`.
- Authenticated production smoke passed on September 11, 2026: Designer and Operator exposed no Development Debug or reset control, and Local Authority Diagnostics remained absent even with its explicit query. No browser warnings or errors appeared.

### Risk: RLS Mistake Exposes Private Projects

Supabase Project persistence will store creative Project JSON as user data. A mistaken Row Level Security policy or leaked server key could expose private Projects across testers.

Mitigation:
- Enable RLS before storing real tester Projects.
- Test cross-user access.
- Never expose service-role/secret keys client-side.
- Keep public URLs from acting as security boundaries.
- Use staging/test data first.

### Risk: Auth/Persistence Spike Leaks Secrets Or Fakes Security

The Supabase spike introduces environment variables, a server-side dependency, and early API routes. Accidentally committing real keys or adding routes that trust client-supplied identity would create a dangerous false sense of beta readiness.

Mitigation:
- Commit only placeholder values in `.env.example`; keep real `.env` files ignored.
- Never expose `SUPABASE_SECRET_KEY` in browser JavaScript, docs, tests, logs, screenshots, or `/api/auth/config`.
- Treat public Supabase URL and publishable key as client-visible config by design, but keep actual values out of repo docs and final reports.
- Keep project persistence routes disabled until server-side Supabase identity validation is implemented.
- Do not accept `owner_user_id` from clients as authority.
- Keep `AUTH_REQUIRED=false` as the public-preview default until local auth smoke passes.

### Risk: Fake Auth Validation Enables Private Data Exposure

Auth-required routes must not become a cosmetic gate that lets client-provided ownership decide access. A route that trusts `owner_user_id`, raw email input, or an unverified token could expose private Project data once persistence is enabled.

Mitigation:
- Validate Supabase access tokens server-side before any account-owned Project route is enabled.
- Resolve user id and email from the validated Supabase user, not from client payloads.
- Recheck current private-preview entitlement for every Project request; authentication alone is insufficient and revocation must take effect without an entitlement cache.
- Fail protected authoring closed when public auth configuration is unresolved, invalid, unavailable, or timed out.
- Keep Project persistence disabled until missing, malformed, and invalid bearer tokens fail safely in tests and live smoke.
- Use Supabase RLS as a second guard after server validation.
- Keep invite checks non-enumerating and based on authenticated identity.
- Preserve unauthenticated Output as a separate render-only route that never exposes authoring or account content.

### Risk: Magic-Link UX Implies Durable Saved Projects Too Early

Signing in can make testers assume their Shows are now durably stored in an account. In the current spike, the auth shell may prove identity locally, but Project persistence is still disabled.

Mitigation:
- Keep auth copy explicit that `.gfxproject.json` export remains the keep-work path.
- Do not claim saved account Projects until persistence routes are implemented and smoked.
- Keep `/api/projects` returning authenticated-but-disabled persistence status after auth succeeds.
- Send authenticated users to Home/Gateway after sign-in so Show import/export messaging remains visible.
- Do not add account library language to the public preview before durable storage exists.

### Risk: Invite Gate Leaks Tester Emails Or Enables Enumeration

An invite allowlist route could become an email-enumeration endpoint if it accepts arbitrary email checks or returns detailed invite row information.

Mitigation:
- Require authenticated Supabase identity before invite decisions.
- Check only the authenticated user's normalized email.
- Return generic blocked responses without echoing email values.
- Never expose the invite list or invite row data to the browser.
- Keep `beta_invites` readable only through server-side service-role access; do not grant table read access to `anon` or `authenticated`.
- Do not add unauthenticated public invite precheck behavior without a separate abuse-prevention plan.

### Risk: Invite Request Flow Becomes An Approval Or Enumeration Endpoint

A first-party `Request access` form can make the beta funnel feel real, but an unauthenticated endpoint could accidentally reveal whether an email is invited, pending, revoked, or unknown. It could also become dangerous if it accepts client-supplied approval status.

Mitigation:
- Return the same generic success response for new, duplicate, invited, accepted, revoked, and pending emails.
- Normalize email server-side.
- Never accept client-supplied `status`, `accepted_at`, `expires_at`, or privileged invite fields.
- Allow the endpoint to create or update pending request metadata only.
- Ensure service-role insert access exists before smoke; otherwise the endpoint can return generic success while safe server diagnostics report an insert failure.
- Keep manual approval in Supabase by changing status to `invited`.
- Keep `pending` and `revoked` from granting access.
- Keep Project persistence disabled.

### Risk: OBS-Compatible Output Links Are Public Render-Only URLs

OBS Browser Source cannot share the signed-in browser session used by the private-preview app shell. If Output remains behind the same interactive auth gate, the core livestream/browser-source workflow is blocked. If Output is made public without care, it could be mistaken for full app access or a long-term security model.

Mitigation:
- Treat `?view=output` as a render-only surface, not an app/control/admin route.
- Keep Home, Designer, Operator, request access, invite checks, and Project persistence protected.
- Keep Output free of auth controls, gateway copy, app chrome, invite status, project lists, and private tester data.
- Keep `/api/beta-invites/check` bearer-token protected.
- Keep `/api/projects` disabled/protected.
- Consider signed Output links, per-show output tokens, expiring renderer URLs, or scoped output access before wider release.

### Risk: Private-Preview Dashboard Exposes Identified Access Records

The protected dashboard helps Adam review pending requests and current entitlement, so its browser receives tester email plus optional name and context. Losing either the dashboard Basic Auth boundary or the server-to-server admin token boundary could expose personal information. Partial pagination, stale refreshes, or loose status labels could also misstate access.

Mitigation:
- Protect both the dashboard page and `/api/gfx-invite-funnel` with the same effective Basic Auth middleware; require `Authorization: Bearer <ADMIN_DASHBOARD_TOKEN>` only on the server-to-server GFX request.
- Fail closed for missing/invalid credentials or service-role configuration, and keep `ADMIN_DASHBOARD_TOKEN` and `SUPABASE_SECRET_KEY` server-only.
- Return a versioned, allowlisted, `Cache-Control: no-store` contract containing only name, email, context, requested timestamp, computed access state/reason, stored status, expiry, and Accepted status set.
- Page deterministically across the complete dataset with exact-count consistency checks. Fail the complete refresh generically on any page, schema, timeout, or defensive-limit failure; never publish partial results as current.
- Treat only valid unexpired `invited` and legacy `accepted` as Current Access. Keep structurally valid stored `revoked` rows in Revoked even when expiry is elapsed or malformed; treat other expired/malformed expiry, stored expired, unknown status, and malformed records as denied needs-review data.
- Preserve legacy `counts` and capped `recent` fields in GFX v2 so the old dashboard survives a GFX-first rollout. If the dashboard deploys first, reject legacy partial data without resetting to zero and recover on the next complete v2 refresh.
- The completed staged rollout proved both paths: Gate A kept the old dashboard and A-B Roll working after GFX v2 deployed; Gate B then passed all four cards, the protected list, filters, restored **All records**, complete-refresh status, the canonical link, and A-B Roll continuity. Keep the legacy fields until a separate compatibility decision authorizes retirement.
- Preserve the last complete successful display on refresh failure and never invent zero counts on initial failure.
- Keep the dashboard read-only: no approve, decline, revoke, restore, resend, delete, status mutation, invite email, or Supabase Auth mutation.
- Do not claim that legacy `accepted` proves activation or sign-in; this path does not query `auth.users`.
- Do not invent request origin/environment or revocation time; the committed invite schema does not store them. Do not add approval, first-sign-in, last-sign-in, Project, session, content, installation, or telemetry identifiers to the contract.
- Private-preview access administration and anonymous product telemetry are separate systems and must never be joined through a common identifier.
- Keep `/api/beta-invites/check`, `/api/projects`, auth, Project ownership, session, Output, and Request Access boundaries unchanged.

### Risk: Local Magic-Link Smoke Looks Flaky Because Of Provider Rate Limits

Supabase `/otp` may rate-limit repeated local magic-link attempts during smoke testing. This can look like an app regression even when the app route and invite logic are working.

Mitigation:
- Record rate-limit responses as tester/setup caveats, not product failures.
- Space out repeated magic-link smoke attempts or use a fresh allowed tester account when appropriate.
- Do not weaken auth, invite, or token validation logic to work around provider rate limits.
- Do not log magic-link URLs, tester emails, or tokens while debugging.

### Risk: Telemetry Captures Creative Or Personal Content Too Early

The anonymous reopen foundation is intentionally much narrower than conventional analytics. Gates A, B, and C are complete, and its isolated production ingestion is live with writes enabled for explicitly opted-in eligible canonical authoring. Even with this bounded contract, future expansion or deployment mistakes could still capture private creative work, link anonymous and identified systems, or enable reporting outside that exact boundary.

Mitigation:
- Keep telemetry explicit opt-in and off by default. Show the one-time consent toast only on authenticated canonical Home, retain equally usable **Share anonymous usage** and **Not now**, and keep persistent Privacy settings available for later enable/disable.
- Permit only one attempt per eligible top-level document at exact `https://dekorum.mixup.live`; exclude compatibility, Render, localhost, previews, Output, frames, auth gates, Request Access, signed-out state, diagnostics, and Debug.
- Transmit exactly installation UUID, app version `0.1.0`, build `1`, and tier `free`; collect no feature, action, route, error, duration, identity, invite, Project, session, creative content, Output, IP, user-agent, referrer, screen, or fingerprint data.
- Generate the UUID only after opt-in, keep it in the dedicated origin-scoped namespace, delete it on disable, and never put it in URLs, logs, diagnostics, DOM attributes, Projects, sessions, or errors. Deleting the browser UUID cannot retroactively delete already aggregated server data.
- Keep the Worker, D1 database, hash prefix, token, endpoint, and future dashboard record isolated from A-B Roll and Private Preview administration. Private-preview access administration and anonymous product telemetry must never share an identifier.
- Store only a SHA-256 hash and mutable summary row. Keep the 60-second suppression, 24-month inactive cleanup, write-disable control, exact CORS/schema validation, no-store metrics, and no-payload logging boundaries.
- Preserve the proven WAF match on exact telemetry hostname, POST method, and `/v1/reopen` path. Cloudflare may use source IP transiently as its edge rate-counter characteristic, but the Worker application, D1, and metrics must not receive, store, or expose an IP identifier. Do not invent a provider-wide log-retention guarantee.
- Follow the active-deployment inspection rule in `DEKORUM_ANONYMOUS_TELEMETRY_GATE_AB_CHECKPOINT.md`: resolve the current deployment record, require one 100% allocation, and inspect that exact version.
- Keep the reviewed writes-enabled state limited to this opt-in reopen summary contract. Use the documented exact-false kill switch if ingestion must stop, verify the active deployment record and D1 binding, and do not routinely delete legitimate production summaries during rollback.
- Dashboard presentation remains separate and deferred. Do not broaden this foundation into event analytics or identity-linked analysis without a new privacy and architecture decision. See `DEKORUM_ANONYMOUS_TELEMETRY_PRODUCTION_CLOSEOUT.md`.

### Risk: Thumbnail / Cache Overbuild Before Project Model

Generic thumbnails/icons help visual recognition, but true rendered thumbnails and caching intersect with persistence, assets, and project storage.

Mitigation:
- Keep current generic thumbnail/icon approach.
- Do not add canvas snapshot caching or rendered thumbnail architecture before project management IA.
- Let persistence planning define where thumbnails live, when they regenerate, and what data they represent.

### Risk: Designer Multi-Select Becomes A Quick Patch

Designer should eventually support selecting and moving multiple layers, but this affects the selection model, group bounding boxes, shift-click, marquee selection, group delete, multi-layer copy/paste, future alignment/distribution, and Inspector mixed states.

Mitigation:
- Treat `PASS_12A_DESIGNER_MULTI_SELECT_PLAN.md` as the planning boundary.
- Do not bolt multi-select onto the current single-layer state model as a small UI tweak.
- Keep direct text editing, layer reorder, Preview/Program isolation, and Program-only Output safe.
- Multi-select is not required before the next beta rehearsal unless single-layer editing becomes a severe blocker.

### Risk: Operator Row-Index Shortcuts Do Not Scale

Current 1-9 shortcuts are row-index shortcuts. They help early rehearsal but do not scale to longer shows, filtered Sequence views, or real Deko-style operator muscle memory.

Mitigation:
- Treat `PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN.md` as the future direction.
- Plan assigned Fast Access Keys for specific graphics or Sequence items.
- FAK should load to Preview by default, not directly Program.
- Keep Output safety and Preview/Program discipline ahead of speed.
