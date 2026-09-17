# SMOKE_TESTS.md

## Current Smoke Tests

Dekorum (formerly GFX Studio) is now a three-surface broadcast graphics studio:

1. Designer / Editor
2. Operator / Live Control
3. Clean Output / Renderer

Use these smoke tests to validate the current app before larger milestones. The repeatable pre-gateway rehearsal script now lives in `PASS_10K_REHEARSAL_CHECKLIST_AND_BETA_GAPS.md`.

## Dekorum Phase 4 Production Hostname Cutover Smoke — September 12, 2026

Phase 4 is complete. `https://dekorum.mixup.live` is canonical, `https://gfxstudio.mixup.live` remains a supported compatibility hostname, and `https://gfx-studio.onrender.com` remains the direct Render hostname. No redirect or retirement date exists.

- [x] Cloudflare added a DNS-only `dekorum` CNAME targeting the direct Render hostname, with Auto TTL, no `dekorum` AAAA record, Full zone encryption, and no broader change.
- [x] Render verified the canonical custom domain, issued an active certificate, changed only `APP_BASE_URL` to `https://dekorum.mixup.live`, and reported the manually deployed service live with retained domains.
- [x] Supabase Site URL and the exact canonical redirect entry use `dekorum.mixup.live`; compatibility, loopback, and direct Render entries remain, and no wildcard `*.mixup.live` redirect exists.
- [x] The Magic Link template remains host-independent through `{{ .ConfirmationURL }}`; the SMTP sender display name is Dekorum, with sender address, credentials, authentication mechanics, invite rules, and template structure unchanged.
- [x] Both application hostnames returned `{"ok":true}` from `/api/health`; `/api/auth/config` on both reported `publicAppBaseUrl: https://dekorum.mixup.live`.
- [x] The canonical hostname did not redirect to the compatibility hostname, and the compatibility hostname remained independently reachable.
- [x] Fresh canonical-host Magic Link authentication succeeded, **Continue to Studio** opened Home, existing saved Shows appeared, account controls remained available, and the tested flow contained no stale GFX Studio application identity.
- [x] A saved account Show opened outside Temporary mode, persisted a bounded inline-text edit through Home/reopen, and then persisted restoration of the original text. All temporary production Project writes were restored to the intended state.
- [x] Designer positioning and persistence checks passed without errors or unexpected redirects.
- [x] The Show began with one Sequence row; Add to Sequence created exactly one second row, which loaded to Preview, moved to Program through Take, and appeared in Output with Designer/Preview/Program/Output isolation intact.
- [x] Reopening without saving the temporary Sequence addition restored the original single row, leaving no durable Sequence pollution.
- [x] Canonical and compatibility Output URLs rendered directly, refreshed successfully, did not redirect, and remained chromeless and Program-only with no navigation, account controls, diagnostics, or authoring UI.
- [x] OBS loaded canonical Output, rendered Program updates, passed refresh and host switching, and composited transparently over a webcam by default.
- [x] Wirecast loaded canonical and compatibility Output, rendered Program updates, and passed refresh and host switching with identical application behavior.
- [x] Wirecast setup note: a new Web Page shot required **Transparent Background** to be enabled before compositing over the webcam. This is not classified as an application defect.
- [x] Sign out completed once; protected authoring returned to the private-preview boundary with no account-owned content exposed, while Output remained available, chromeless, and Program-only.
- [x] The signed-out Request Access flow rendered correct product identity, hostname, and required fields without visible errors. It was intentionally not submitted; no live Request Access POST, invite update, or administrative notification occurred.
- [x] Development Debug and Local Authority Diagnostics remained unavailable in production.
- [x] No application source change was required during Phase 4. Production exposes no trustworthy revision identifier, so the exact deployed Git revision was not independently verified.

Compatibility after cutover:

- [x] New integrations use `dekorum.mixup.live`.
- [x] Existing OBS, Wirecast, browser-source, and bookmark URLs may remain on `gfxstudio.mixup.live`; immediate migration is unnecessary.
- [x] Supabase sessions and browser storage remain origin-scoped. No cookie, token, or browser cache transfer between hosts is claimed.
- [x] The `gfxStudio:` cache namespace and internal Render, Supabase, repository, route, environment, database, schema, and portable-format identifiers remain stable where unchanged.
- [x] No authoring redirect, Output redirect, hostname retirement, or compatibility deadline was established.

### Historical Phase 3 readiness closeout — September 11, 2026

- [x] Implementation commit `74de09e3100ed8abf9c668230cf60d23f1d9d967` was merged as `1b13b11d2719be3a1b8323ad689ca8ce1c369529`.
- [x] Final Phase 3 verification passed 574/574 tests and clean diff checks.
- [x] The readiness deployment preserved then-canonical `gfxstudio.mixup.live`, strict dual-host origin policy, exact non-wildcard SSE CORS, production diagnostics exclusion, and chromeless Output without external cutover changes.
- [x] Phase 4 superseded the pending-cutover status while preserving Phase 3's security and compatibility boundaries.

## Dekorum Phase 2 User-Facing Identity Smoke

- [x] Browser title identifies Dekorum.
- [x] Home, Designer, and Operator wordmarks identify Dekorum while surface navigation remains Home / Design / Operate / Output.
- [x] Authentication, Request Access, invite checking, invite denial, loading, and unavailable states use Dekorum for current product identity.
- [x] App-owned access-request email subject and body identify Dekorum without changing sender, recipient, transport, or request-origin metadata.
- [x] Default local Show and starter content use Dekorum; existing saved or portable GFX Studio content opens unchanged.
- [x] Output has no visible product branding, navigation, account UI, or diagnostics and remains Program-only; rendered Show content is unaffected.
- [x] Public Temporary mode, authenticated Project opening, Add to Sequence, Preview, Program, Save/reopen, and authority boundaries remain unchanged.
- [x] `https://gfxstudio.mixup.live`, `gfx-studio.onrender.com`, API routes, environment variables, database identifiers, `gfxStudio:` cache keys, Project schemas, and `.gfxproject.json` remain unchanged.
- [x] Local Authority Diagnostics still requires loopback plus `?diagnostics=authority`; Development Debug remains loopback-only.
- [x] Read-only authenticated production identity smoke passed on September 11, 2026 at `https://gfxstudio.mixup.live`; Phase 2 is closed at merge commit `73e5c8c1c95cbfe72ef3d7e5e2a4aec565ded9a2` (`bb0016c7f244ba2b2ca9bc892ba4b794f23eab1` on the retained implementation branch).

### Authenticated Production Identity Closeout — September 11, 2026

- [x] Final implementation verification passed 562/562 tests, `node --check` for every changed JavaScript file, and `git diff --check`; dependencies and lockfiles were unchanged, and the protected archive remained clean and untouched.
- [x] Home browser title and wordmark identified Dekorum; existing saved Shows remained available under the authenticated account.
- [x] The same existing saved Show opened accurately in Designer and Operator; both identified Dekorum and neither entered Temporary mode.
- [x] Account remained populated with **Sign out**; Development Debug and Local Authority Diagnostics were absent.
- [x] Output used the Dekorum document title while remaining unauthenticated, render-only, Program-only, chromeless, and free of navigation, account controls, diagnostics, product branding overlays, watermarks, and buttons. Editable Program content may contain Dekorum without becoming Output application chrome.
- [x] Deployed authentication and Request Access assets identified Dekorum, and no current exact `GFX Studio` product name remained in those application-generated assets.
- [x] The browser console contained no warnings or errors, and the production browser returned to authenticated Home.
- [x] The smoke was read-only: it made no Show edit, Save request, Sequence change, sign-out, access-request submission, email send, or durable Project write. Functional write journeys remained accepted from the preceding stabilization and UI-hygiene production passes and were not independently repeated.
- [x] Served HTML and application assets demonstrated that the intended identity implementation was live. The service exposes no trustworthy revision endpoint, so the exact deployed Git commit was not independently reported.
- [x] Legacy Projects containing `GFX Studio` in user-authored Show names or graphic text still import and round-trip without rewriting; schemas, format markers, `.gfxproject.json`, hostnames, API paths, storage/cache namespaces, and other technical identifiers remain unchanged.
- [x] At Phase 2 close, hostname cutover, dashboard work, and telemetry were still pending. Phase 4 completed the cutover; the bounded private-preview dashboard stabilization is complete in production; and anonymous reopen telemetry Gates A, B, and C are complete with the opt-in foundation live and writes enabled. Main marketing-link work, activation/sign-in tracking, telemetry dashboard presentation, broader analytics, invite-lifecycle expansion, Operator diagnostics, dedicated visual assets, and broader infrastructure cleanup remain deferred.

## Repo / Archive Smoke

- [ ] `git status -sb` is understood before starting.
- [ ] Root docs are present: `AGENTS.md`, `PRODUCT_DIRECTION.md`, `KNOWN_RISKS.md`, `WORKFLOW.md`, `SMOKE_TESTS.md`.
- [ ] `archive/sports-timer-prototype/` exists.
- [ ] `git status --short archive/sports-timer-prototype` returns no unintended changes.
- [ ] No active app work is based on the archived sports timer prototype unless explicitly scoped.
- [ ] `npm test` passes.
- [ ] `git diff --check` passes.

## Pass 15 Canonical Beta Closeout Smoke

Historical checkpoint: `gfxstudio.mixup.live` was canonical during Pass 15. Phase 4 later made `dekorum.mixup.live` canonical while retaining the old hostname for compatibility.

- [x] `/api/auth/config` returns `publicAppBaseUrl: "https://gfxstudio.mixup.live"` on hosted beta with the configured canonical app base URL.
- [x] `/api/auth/config` does not expose server-only keys, notification addresses, bearer tokens, cookies, or magic-link URLs.
- [x] Magic-link requests and callbacks use `https://gfxstudio.mixup.live`, preserve the relative app route, and clean the callback URL after session handling.
- [x] Local development keeps the active local origin.
- [x] Home, Designer, Operator, and newly opened Output links use the canonical domain in hosted beta while preserving view/session identity.
- [x] Direct Render infrastructure routes remain available for deployment verification and rollback, including clean Output without forced canonical redirect.
- [x] Gateway persisted loading is account-neutral and renders no fake Project cards or authored content.
- [x] Saved Shows open into complete Designer and Operator surfaces after hydration without fragmented intermediate paint.
- [x] Operator Sequence is present and functional; Add Graphic is absent.
- [x] Canonical Output remains chromeless and unauthenticated in browsers.
- [x] OBS Browser Source and Wirecast browser/web source verification passed on canonical Output.

## Route / Session Smoke

- [ ] In public local mode, `/?view=designer&session=smoke001&reset=1` loads temporary Designer.
- [ ] In public local mode, `/?view=operator&session=smoke001` loads temporary Operator.
- [ ] `/?view=output&session=smoke001` loads Output.
- [ ] Resetting a session restores default saved graphics and clears Program.
- [ ] Designer, Operator, and Output remain visually distinct surfaces.
- [ ] Output has no UI chrome.

## Pre-Beta Access-Control Stabilization Smoke

- [x] Gateway/Home, Designer, and Operator show an account-neutral checking state while `/api/auth/config` is unresolved.
- [x] Rejected, timed-out, non-2xx, malformed JSON, and incomplete auth-config responses show a safe unavailable state instead of authoring UI or cached Project content.
- [x] The unavailable state exposes one user-triggered retry control and does not start an automatic retry loop.
- [x] A successful valid config response with explicit `authRequired: false` permits intended local authoring.
- [x] A successful valid auth-required response preserves sign-in and private-preview invite gating.
- [x] Direct Output remains unauthenticated, chromeless, render-only, and Program-only even when auth configuration is unavailable.
- [x] Every Project list, create, import, open, save, rename/archive, and export request validates the bearer token and freshly rechecks current private-preview entitlement before Project access.
- [x] Project entitlement uses the normalized email from the authenticated Supabase user and ignores client-supplied email, owner id, invite id, and status.
- [x] Missing, pending, revoked, expired, malformed, and failed entitlement lookups return the same minimized denial without personal data or upstream details.
- [x] `invited` and `accepted` entitlement remain authorized, followed by existing owner scoping and safe cross-user `project_not_found` behavior.
- [x] Health, public auth configuration, Request Access, and the separately token-protected admin endpoint keep their existing authorization boundaries.
- [x] The bounded private-preview dashboard status/read-only-list stabilization is covered by its dedicated smoke section below; activation/sign-in tracking, anonymous telemetry dashboard presentation, broader analytics, mutation controls, and broader dashboard enhancements remain deferred.

## Session Authority And Request Boundary Smoke

- [x] Authenticated Project, public temporary, and Output startup select distinct authority modes.
- [x] Account-owned browser cache content is withheld from public temporary authoring; compatible temporary cache can seed a fresh revision-zero server once before authoring becomes interactive.
- [x] Output ignores browser authoring caches and remains remote-runtime driven.
- [x] Invalid, wrong-session, wrong-Project, stale, and pending-local snapshots remain rejected.
- [x] A real session state request above the former 1 MiB limit succeeds within the bounded persisted-Project allowance.
- [x] A session seed request at the 5 MiB Project maximum plus the permitted 256 KiB envelope succeeds.
- [x] A request one byte beyond the session limit returns a safe `413`, and `/api/health` still succeeds afterward.
- [x] Malformed session JSON returns a safe `400`, and `/api/health` still succeeds afterward.
- [x] The session action route retains its existing 1 MiB request limit.
- [x] The integrated synthetic action-to-reopen test carries one text mutation and one transform mutation through the real session HTTP server, Project API contract, persistence handler, and reopen/import path without changing Preview, Program, or Output.
- [x] A storage update that returns an unchanged or mismatched Project row fails with `project_write_unconfirmed` instead of reporting a durable save.
- [x] Authenticated production browser smoke passed on September 11, 2026 for authoritative focused edits, transforms, Save/reopen, account menu, Sign out, signed-out Output, and Designer-to-Operator live flow.

## Permanent Local Authority Diagnostics Smoke

- [x] `?diagnostics=authority` enables the panel only on loopback `localhost` or `127.0.0.1`; ordinary use, production hosts, and non-loopback peers cannot enable it.
- [x] The panel starts compact so it does not cover Designer controls and exposes an accessible expand/collapse action plus **Copy diagnostics** and **Clear diagnostics**.
- [x] Retention remains bounded to 200 events and copied output contains no names, emails, tokens, authorization headers, cookies, Supabase/Project/session identifiers, Project documents, graphic text, environment values, or request/response bodies.
- [x] Text diagnostics contain lengths only; numeric transforms may be recorded; errors contain only sanitized category, code, filename, and line.
- [x] Diagnostics do not change request count, timing, retries, snapshot adoption, session state, or Save behavior and send nothing externally.
- [ ] A later Operator extension remains deferred for Sequence selection, Load to Preview, Preview snapshot, Take, Program adoption, Output receipt, revision/identity equality, and rejected or superseded transitions.

## Pre-Dekorum Production UI Hygiene Smoke

- [x] Authenticated direct Designer and Operator route decisions without an opened Project resolve to Home before either authoring surface mounts.
- [x] The normalized Home URL preserves session identity and removes a stale reset request.
- [x] Project readiness without a persisted Project identity remains insufficient to enter Designer or Operator.
- [x] Project-list hydration pending or failed remains on the account Home boundary without a public temporary fallback.
- [x] Public local temporary Designer and Operator retain **Temporary — export to keep** and separate temporary-cache authority.
- [x] Designer and Operator omit the complete **Development Debug** DOM outside `localhost` and `127.0.0.1` and bind no reset control there.
- [x] Direct non-loopback session-reset invocation returns a safe not-found response; the shared production session actions used by normal authoring remain unchanged.
- [x] Local Authority Diagnostics remains separately loopback-only, explicit-query gated, bounded, and sanitized.
- [x] Production: signed-in direct `?view=designer` with no opened Show normalized to canonical Home without rendering Designer or Temporary content.
- [x] Production: signed-in direct `?view=operator` with no opened Show normalized to canonical Home without rendering Operator or Temporary content.
- [x] Production: opening `Adam's Show` through Home enabled Designer and Operator for the same account Project; **Save Show** reported **Saved**, and Operator retained the existing Sequence.
- [x] Production: **Development Debug**, its reset controls, and **Local Authority Diagnostics** were absent, including with `?diagnostics=authority`.
- [x] Production: Output remained accessible, chromeless, and isolated from Designer and Operator UI; no browser console warnings or errors appeared.
- [x] This focused hygiene smoke deliberately made no Designer edits, Save requests, session resets, sign-out, or durable Project writes. Save/reopen, Designer mutations, Add to Sequence, Sign out, Preview, Program, and Output had already passed in the immediately preceding stabilization production smoke and were not independently repeated here.
- [x] The intended hygiene behavior was directly observed in production; the exact deployed Git revision was not independently reported because the service exposes no trustworthy revision endpoint.
- [x] The pre-Dekorum production UI hygiene pass is closed at `ebca6ca1bb6cfca3684db6a371c26400174b17b3`; the Dekorum rename remains separate and unstarted.

### Authenticated Production Closeout — September 11, 2026

- [x] Normal sign-in succeeded and an account-owned saved Show opened accurately.
- [x] Inline text survived **Save Show**, Home navigation, and reopen; final save status was **Saved**.
- [x] A dragged text layer retained position after click-away and reselection, then survived Save, Home, and reopen.
- [x] Account displayed the signed-in identity and **Sign out**; sign-out completed.
- [x] **Add to Sequence** added exactly one selected graphic, which appeared as one Operator Sequence row.
- [x] The row loaded to Preview; Take moved Preview to Program; Output displayed Program and remained chromeless.
- [x] Output remained available after sign-out and continued to render Program only.
- [x] Production did not display **Local Authority Diagnostics**, including with `?diagnostics=authority`.
- [x] Public reachability was healthy. The exact Render revision was not independently verified because the service exposes no trustworthy revision metadata.

## Home Smoke

- [ ] `/?view=gateway&session=shows002&reset=1` loads the local Home surface.
- [ ] `/?view=home&session=shows002&reset=1` normalizes to the same Home surface.
- [ ] At a constrained height such as 1280x650, Home scrolls vertically and the Templates section is reachable.
- [ ] Home does not introduce horizontal page scroll at constrained desktop widths/heights.
- [ ] Multiple Show cards can exist in the in-memory list.
- [ ] Create New Show adds a session-only Show card.
- [ ] Rename updates the Show card name and export filename.
- [ ] Duplicate creates a visually distinct Show card with separate project data.
- [ ] Delete removes a Show card.
- [ ] Deleting the last Show is blocked, or a fallback Show is created by an explicitly scoped future behavior.
- [ ] Active/current badge is obvious.
- [ ] Temporary / Export-to-keep session limitation is obvious without overwhelming the card.
- [ ] Home copy does not lead with test-bed Gateway language.
- [ ] Home copy feels acceptable for a public/staging shell while still saying local drafts require export to keep.
- [ ] Template cards render: Blank Show, Lower Thirds, Sports, Live Chat, Scoreboard, and QR / Callout.
- [ ] Blank Show creates a Show through the existing Create New Show path.
- [ ] Future template cards are visibly disabled/inert.
- [ ] Future template cards read as Coming later placeholders, not broken buttons.
- [ ] Opening a Show makes clear that the current working session is replaced and Preview/Program are cleared.
- [ ] Open Designer from a Show card works.
- [ ] Open Operator from a Show card works.
- [ ] Open Output from a Show card works.
- [ ] Designer and Operator topbars use user-facing Show terminology: Show, Show name, Export Show, Import Show.
- [ ] Topbar navigation remains readable and import/export controls remain usable at 1440, 1280, 1100, and 1024 desktop widths.
- [ ] Active card name and saved-graphics count sync after Designer edits.
- [ ] Active card Included count syncs after Include in Show toggles.
- [ ] Active card Sequence count syncs after Designer Add to Sequence and Operator delete/reorder actions.
- [ ] Non-active Show cards do not mutate when the active Show is edited.
- [ ] Export from a non-active Show exports that Show's Project data.
- [ ] Output remains chrome-free and Program-only.
- [ ] Refresh loss of the in-memory list is expected only in temporary/local fallback mode.
- [ ] Designer multi-select remains documented in `PASS_12A_DESIGNER_MULTI_SELECT_PLAN.md` and is not implemented as a quick patch.
- [ ] Operator Fast Access Keys remain documented in `PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN.md`; current 1-9 shortcuts are known row-index shortcuts only.

## Signed-In Home Project Persistence Smoke

- [ ] With `PROJECT_PERSISTENCE_ENABLED=true` and a signed-in trusted-preview user, Home calls `GET /api/projects`.
- [ ] Signed-in Home shows account email and a Sign out button.
- [ ] Sign out from Home returns to the auth gate.
- [ ] Persisted Home shows `Saved to account`.
- [ ] Empty persisted Home says `No saved Shows yet. Create your first Show.`
- [ ] Saved Show cards render Show name, updated time if available, saved graphics count, sequence item count, and asset count.
- [ ] Saved Show cards show Open Designer, Open Operator, Open Output, Rename, Export, and Archive.
- [ ] `GET /api/projects` list responses are treated as summaries and do not require full `project_json`.
- [ ] Create New Show calls `POST /api/projects` and creates an owned Project row.
- [ ] Repeated persisted Create New Show clicks create distinct names such as `Untitled Show 1`, `Untitled Show 2`, and `Untitled Show 3`.
- [ ] Open Designer from a saved Show calls `GET /api/projects/:id`, loads the durable Project into the current session, and clears Preview/Program.
- [ ] Designer topbar shows editable Show name, Save Show/status, cog Show menu icon, and user account icon without inline email/sign-out crowding.
- [ ] Designer/Operator topbar does not show a separate Rename button.
- [ ] Saved Show status starts as `Saved`.
- [ ] Edit a text layer; status changes to `Unsaved changes`.
- [ ] If a session mutation is rejected or its response cannot be adopted into the current Project, its visible Designer draft remains recoverable, Save Show is blocked, and no automatic action replay occurs.
- [ ] While a Designer text or property field still has focus, change its value and click `Save Show`; the visible value is committed before `Saving...`, survives reopen, and creates one edit/undo step.
- [ ] Drag a Designer text block, release, and click empty canvas; the final position remains visible, becomes dirty, and persists after `Save Show` and reopen.
- [ ] Double-click a Designer text block and type replacement text; only the active editor is visible, and blur commits the final text once.
- [ ] Designer Add to Sequence adds one reference to the active graphic and changes status to `Unsaved changes` without changing Preview, Program, or Output.
- [ ] A second deliberate Add to Sequence activation adds a second occurrence; one activation never adds multiple rows.
- [ ] Rename the persisted Show in the Designer or Operator topbar; status changes to `Unsaved changes`.
- [ ] Click `Save Show`; status changes to `Saving...` and then `Saved`.
- [ ] Refresh, sign out, sign back in, and reopen the same Show; the saved text edit and renamed Show name persist.
- [ ] Confirm the renamed Show name appears in the Home card, topbar, exported filename, and exported JSON.
- [ ] Open Operator from a saved Show loads Sequence/source state with Preview/Program clear.
- [ ] Operator topbar shows editable Show name, Save Show/status, cog Show menu icon, and user account icon.
- [ ] Add a row from Designer or reorder Operator Sequence rows; status changes to `Unsaved changes`.
- [ ] Click `Save Show`; refresh and reopen the same Show; Sequence changes persist.
- [ ] Load Preview, Take, Swap, Clear Preview, Clear Program, and Clear Both do not mark durable save state dirty by themselves.
- [ ] Reopen the same saved Show and confirm Preview/Program are clear.
- [ ] Open Output from a saved Show keeps Output chrome-free and blank until Take.
- [ ] Account menu shows signed-in email and a keyboard-accessible Sign out action after initial render and subsequent session rerenders.
- [ ] Activate Sign out once; protected content disappears and the fail-closed signed-out bootstrap runs once while Output remains independently available.
- [ ] Show menu contains Export Show and Import Show.
- [ ] Import from the Show menu replaces the working session locally and shows `Imported. Save Show to update account copy.` for persisted Shows.
- [ ] Rename calls `PATCH /api/projects/:id` with a name and updates the card.
- [ ] Archive calls `PATCH /api/projects/:id` with `{ "archived": true }` and removes the card from the active list.
- [ ] Import `.gfxproject.json` calls `POST /api/projects/import` and creates a new owned Show.
- [ ] Export from a saved Show downloads portable `.gfxproject.json` without owner ids, Project ids, Output tokens, Preview, Program, or Output state.
- [ ] Exported Project JSON does not include `metadata.sourceSessionId`.
- [ ] Sign out and sign back in; Home still lists saved Shows.
- [ ] With `PROJECT_PERSISTENCE_ENABLED=false`, signed-in Home/Designer/Operator fall back to temporary/local mode with `Temporary — export to keep`.
- [ ] No UI error message includes bearer tokens or full Project JSON.

## Hosted Persistence Enablement Smoke

Run only after Render staging is intentionally configured with `PROJECT_PERSISTENCE_ENABLED=true`.

- [x] Historical Pass 14/15 canonical staging URL was [https://gfxstudio.mixup.live](https://gfxstudio.mixup.live); Phase 4 later retained it as a compatibility hostname, and the Render hostname remains direct infrastructure/rollback access.
- [x] Pass 14F unauthenticated hosted preflight was run.
- [x] `/api/health` returns `{"ok":true}` after any Render cold start.
- [x] `/api/projects` without bearer token returns `401 auth_required`.
- [x] Home route renders the private-preview auth gate.
- [x] Output route remains chrome-free and has no auth gate.
- [x] Hosted persistence is enabled and visible in the Render deployment.
- [x] `PUBLIC_APP_ENV=staging` is reflected by `/api/auth/config` and remains intentional.
- Historical finding: Pass 14F found this pending because hosted Home still showed Project saving is not enabled.
- Historical finding: Pass 14F found a non-staging public app environment.
- [ ] Required Render env vars are configured privately: `AUTH_REQUIRED=true`, `BETA_INVITE_REQUIRED=true`, `PROJECT_PERSISTENCE_ENABLED=true`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, and `PUBLIC_APP_ENV=staging`.
- [ ] `SUPABASE_SECRET_KEY` remains server-only and is not returned from `/api/auth/config`.
- [ ] Supabase migration `0003_project_persistence_foundation.sql` is applied.
- [ ] `public.projects` grants include `service_role` and `authenticated`.
- [ ] `public.projects` has no `anon` grant.
- [ ] RLS is enabled on `public.projects`.
- [ ] Project RLS policies restrict select, insert, update, and delete to `owner_user_id = auth.uid()`.
- [ ] PostgREST schema is reloaded after migration/grants if hosted smoke previously saw missing table/grant behavior.
- [ ] Invited tester signs in through the hosted magic-link flow.
- [ ] Magic-link callback handles `#access_token` and `##access_token` fragments.
- [ ] Magic-link callback URL is cleaned after successful login so access and refresh tokens are not visible.
- [ ] Home calls `GET /api/projects` and shows `Saved to account`.
- [ ] Create New Show creates an owned Supabase `projects` row.
- [ ] Open saved Show loads durable authoring state.
- [ ] Designer edits plus `Save Show` survive refresh, sign out, and sign in.
- [ ] Operator Sequence edits plus `Save Show` survive refresh, sign out, and sign in.
- [ ] Rename plus `Save Show` survives refresh, sign out, and sign in.
- [ ] Import creates an account-owned copy.
- [ ] Import from Designer/Operator Show menu while a persisted Show is open creates a separate owned Show card, not a local replacement of the current Project.
- [ ] After Show-menu import, the imported Show opens with the new persisted Project id and starts as `Saved`.
- [ ] Saving after Show-menu import updates the imported Project, not the previously open Project.
- [ ] Persisted created Show card uses kicker `Saved Show`, shows `Saved to account`, and does not show duplicate standalone `Saved` badges.
- [ ] Persisted imported Show card uses kicker `Imported Show` and shows `Imported` plus `Saved to account`.
- [ ] Active persisted Show card remains identifiable with `Current`.
- [ ] Signed-in persisted Home, Designer, and Operator treat `/api/projects` as the authoring source of truth and do not hydrate `/api/sessions` before a Project is opened/restored.
- [ ] Direct signed-in Designer refresh does not show unsaved localStorage text before a saved Project is opened from Home.
- [ ] Direct signed-in Operator refresh does not show cached Program state before a saved Project is opened from Home.
- [ ] Cached `meta.persistedProjectId` alone does not make Designer/Operator render authoring state in a new app lifecycle.
- [ ] Home does not flash temporary/local card state before persisted account cards load.
- [ ] Home does not show first-login/default local content before saved account Shows appear.
- [ ] Home persisted loading uses one stable, account-neutral busy state with no fake Show cards or authored content.
- [ ] A genuine empty-account state appears only after Project hydration completes.
- [ ] Opening a persisted Show waits for hydration before mounting Designer or Operator; no stage-only or monitor-only intermediate surface appears.
- [ ] Render cold-start/default `/api/sessions` state does not overwrite a restored persisted Project.
- [ ] Remote session snapshots for a different persisted Project do not replace the currently opened Project.
- [ ] Project switch/import/open does not flash stale Designer selected text, text-edit overlay, or previous Project canvas state.
- [ ] Designer does not show default/stale text before saved persisted edits appear.
- [ ] Home to Operator persisted open does not flash a previous Program graphic before the selected Project opens with Preview/Program clear.
- [ ] Generic Home/Gateway to Operator navigation in persisted mode clears runtime Preview/Program before Operator first render.
- [ ] Direct signed-in Designer/Operator route with no persisted Show open normalizes to Home before authoring mounts and asks the user to open or create a saved Show.
- [ ] Export remains authority-free and runtime-free.
- [ ] Archive removes the Show from the active Home list.
- [ ] Render sleep, restart, or deploy does not lose saved Shows.
- [ ] Cross-user Project access is blocked: User B cannot list, open, save, rename, export, or archive User A's Project.
- [ ] Cross-user direct Project id requests return `404 project_not_found` or an equivalent safe not-found response.
- [ ] Project list responses remain summaries and do not include full `project_json`.
- [ ] Exported Project JSON has no owner id, Project id, Output token, Preview, Program, Output, auth, invite, or admin data.
- [ ] Reopening a saved Show clears Preview and Program.
- [ ] Output remains chrome-free and Program-only.
- [ ] Fast rollback is known: set `PROJECT_PERSISTENCE_ENABLED=false`, restart Render, and confirm temporary/export-to-keep fallback.
- [ ] Pass 14F signed-in, import/export, and cross-user hosted smoke are rerun after hosted persistence is enabled.

## Staging / Online Preview Smoke

- [ ] Direct Render infrastructure URL [https://gfx-studio.onrender.com](https://gfx-studio.onrender.com) remains available alongside the canonical beta URL.
- [ ] Direct Render health URL [https://gfx-studio.onrender.com/api/health](https://gfx-studio.onrender.com/api/health) returns `{"ok":true}`.
- [ ] Public/staging URL loads without local-only assumptions.
- [ ] Render `/api/health` returns `{"ok":true}`.
- [ ] Render free-tier cold start wakes successfully if the service slept.
- [ ] `https://gfx-studio.onrender.com/?view=home&session=staging-smoke&reset=1` loads Home for direct infrastructure verification.
- [ ] `?view=home&session=staging-smoke&reset=1` loads Home.
- [ ] `?view=gateway&session=staging-smoke` loads the same Home surface.
- [ ] In public-authoring staging only, `?view=designer&session=staging-smoke` loads temporary Designer; in auth-required staging it normalizes to Home until a saved Show is opened.
- [ ] In public-authoring staging only, `?view=operator&session=staging-smoke` loads temporary Operator; in auth-required staging it normalizes to Home until a saved Show is opened.
- [ ] `?view=output&session=staging-smoke` loads Output.
- [ ] Create New Show works.
- [ ] Blank Show template creates a local Show.
- [ ] Import Show accepts a `.gfxproject.json` file.
- [ ] Export Show downloads a `.gfxproject.json` file.
- [ ] Designer can create Text, Rectangle, and Image layers.
- [ ] Designer can add a graphic to Sequence; Operator can Load it to Preview and Take it to Program.
- [ ] Output is chrome-free and Program-only.
- [ ] Preview changes do not change Output.
- [ ] Take changes Output because Program changes.
- [ ] Clear Program and Clear Both blank Output.
- [ ] Refresh loss is expected until persistence exists.
- [ ] Session state loss after service sleep/restart/deploy is expected until persistence exists.
- [ ] Different session ids should not collide under the current session architecture.
- [ ] Two browser windows with the same session id share updates if Server-Sent Events are supported by the host.
- [ ] Archive untouched remains part of repo smoke, not runtime smoke.

## Render Invite-Gate Smoke

Run only after Render is intentionally configured with invite-gated auth env vars.

- [x] Required Render env vars are configured privately: `AUTH_REQUIRED=true`, `BETA_INVITE_REQUIRED=true`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`.
- [x] `SUPABASE_SECRET_KEY` is the server-only Service Role key and is not exposed, logged, committed, or screenshotted.
- [ ] Supabase `beta_invites` has service-role-only read access:
  - `grant usage on schema public to service_role;`
  - `grant select, insert on table public.beta_invites to service_role;`
- [ ] `beta_invites` read access is not granted to `anon` or `authenticated`.
- [ ] `/api/health` returns ok.
- [x] `/api/auth/config` returns `authConfigured: true`, `authRequired: true`, and `betaInviteRequired: true`.
- [x] `/api/auth/config` does not include `SUPABASE_SECRET_KEY`.
- [x] Unauthenticated app route shows invite/auth shell.
- [x] Invited tester can request a magic link.
- [x] Callback returns to Render URL.
- [x] Invited tester reaches Home/Gateway.
- [ ] Non-invited tester is blocked if available.
- [x] `/api/beta-invites/check` without bearer token returns `401`.
- [x] `/api/projects` without bearer token returns `401 auth_required`.
- [x] `/api/projects` remains disabled and not publicly exposed.
- [x] Designer and Operator show sign-out controls.
- [x] Output remains chrome-free.
- [x] Home / Designer / Operator -> Output works.
- [x] Program graphic appears in Output.
- [x] `.gfxproject.json` export still works.
- [x] Project persistence remains disabled and export-to-keep language remains true.
- [ ] Landing CTA is updated separately to Request Invite / invite-only language before broader tester traffic is sent to gated Render.
- [x] Render cold-start/compile page may appear before app load; treat as expected staging-host behavior.
- [ ] Signed-in persistence-disabled UI is visually checked.

## Future Invite Request Smoke

Run only after a first-party Request Access flow is explicitly implemented.

- [ ] Landing CTA opens Render auth gate.
- [ ] Invited user can still sign in.
- [ ] Non-invited user can request access.
- [ ] Request creates or updates a pending row without granting access.
- [ ] Duplicate request returns generic success.
- [ ] Revoked email does not receive access.
- [ ] Pending email does not receive access.
- [ ] Approving pending -> invited allows sign-in.
- [ ] Request endpoint does not reveal invite status.
- [ ] Request endpoint does not accept client-supplied status.
- [ ] Request endpoint normalizes email server-side.
- [ ] Request endpoint applies payload size validation.
- [ ] `/api/beta-invites/check` without bearer token remains `401`.
- [ ] `/api/projects` remains disabled.
- [ ] Output remains chrome-free.
- [ ] No secrets, tester emails, project refs, invite rows, tokens, cookies, or magic-link URLs appear in docs, tests, logs, or screenshots.

## Auth Gate Request Access Smoke

- [ ] Auth gate renders black/private-preview branded UI.
- [ ] Auth gate title says `Dekorum Private Preview`.
- [ ] Auth gate hero says `Live graphics for modern streams.`
- [ ] Auth gate describes Designer, Operator, and Output workflow points.
- [ ] Auth card title says `Enter Dekorum`.
- [ ] Sign-in helper says `Already invited? Enter your invited email to receive a magic link.`
- [ ] Existing magic-link sign-in flow still works for invited users.
- [ ] Magic-link success state says `Magic link sent. If this email is invited, the link will open Dekorum. If not, request access below.`
- [ ] Request Access form renders below sign-in form.
- [ ] Request Access helper says uninvited users can request access for manual review.
- [ ] Request Access requires email.
- [ ] Request Access accepts optional name.
- [ ] Request Access accepts optional lightweight company/show/use-case context.
- [ ] Request Access success state says `Request received. If approved, you’ll be able to sign in with this email.`
- [ ] With Resend notification env vars absent, Request Access still returns the generic success response.
- [ ] With `ACCESS_REQUEST_NOTIFY_ENABLED=true`, `ACCESS_REQUEST_NOTIFY_TO`, `ACCESS_REQUEST_NOTIFY_FROM`, and `RESEND_API_KEY` configured, a Request Access submission sends Adam a notification email.
- [ ] Request Access notification email includes requester email, optional name/context, submitted timestamp, environment label, and request origin when available.
- [ ] Request Access notification email does not include bearer tokens, cookies, magic-link URLs, Supabase keys, Resend keys, Project JSON, invite table internals, or approval status.
- [ ] Resend send failure logs only a safe warning and does not fail the Request Access response.
- [ ] `/api/auth/config` does not expose `RESEND_API_KEY`, notify recipient, or notify sender.
- [ ] `ACCESS_REQUEST_NOTIFY_FROM` uses a verified Resend sender or verified domain address.
- [ ] Export-to-keep note says Project saving is not enabled and `.gfxproject.json` export keeps preview work.
- [ ] `supabase/migrations/0002_beta_invite_requests.sql` is applied.
- [ ] Service role has `insert` on `public.beta_invites`.
- [ ] New request creates `pending` without granting access.
- [ ] Duplicate pending request returns generic success.
- [ ] Already invited email returns generic success without revealing state.
- [ ] Already accepted email returns generic success without revealing state.
- [ ] Revoked email returns generic success without revealing state.
- [ ] Client-supplied status is ignored and cannot approve access.
- [ ] Pending status does not pass invite gate.
- [ ] Revoked status does not pass invite gate.
- [ ] Signed-in but non-invited user sees `This email is signed in but is not on the Dekorum private-preview invite list. Sign out and request access, or use an invited email.`
- [ ] Invite-required blocked state does not mention Project persistence.
- [ ] Invited and accepted still pass invite gate.
- [ ] `/api/beta-invites/check` without bearer token remains `401`.
- [ ] `/api/projects` remains disabled.
- [ ] Output remains chrome-free.
- [ ] AUTH_REQUIRED=false public/local preview behavior still works.
- [ ] Server warnings for skipped client or insert failure are safe and do not include request email, keys, project refs, tokens, cookies, or magic-link URLs.

## Future Project Persistence Smoke

Run only after account-owned Project persistence is explicitly implemented.

- [ ] Signed-in user can create an owned Project/Show.
- [ ] Signed-in Home lists only the current user's Projects.
- [ ] Signed-in user can open their own Project.
- [ ] Signed-in user can rename their own Project.
- [ ] Designer saved graphics, layers, Brand state, Include in Show metadata, and supported image assets survive refresh.
- [ ] Operator Sequence rows and order survive refresh.
- [ ] Work survives sign out and sign back in.
- [ ] Opening or reopening a Project resets Operator Preview.
- [ ] Opening or reopening a Project resets Operator Program.
- [ ] Opening or reopening a Project leaves clean Output blank until an explicit Take.
- [ ] Importing `.gfxproject.json` creates a new owned Project copy for the signed-in user.
- [ ] Imported files do not carry owner ids, Project ids, Supabase ids, Output tokens, Preview, Program, or Output state.
- [ ] Export remains portable and authority-free.
- [ ] User A cannot list, open, rename, save, archive, or delete User B's Project.
- [ ] Client-provided `owner_user_id` is ignored or rejected server-side.
- [ ] Oversized Project JSON and unsupported image assets are rejected with a clear user-facing error.
- [ ] `/api/projects` without a valid bearer token returns `401`.
- [ ] `/api/projects` responses do not expose secrets, tokens, invite rows, tester emails, or other users' Project data.
- [ ] Output remains Program-only and unchanged by persistence work.

## Auth Gate Product Framing Smoke

- [ ] Hosted/private-preview auth gate uses black MixUp-style background treatment.
- [ ] Product framing is visible on unauthenticated Home.
- [ ] Product framing is visible on unauthenticated Designer.
- [ ] Product framing does not appear on Output.
- [ ] Magic-link form remains visible and usable.
- [ ] Request Access control and form remain visible and usable.
- [ ] No copy implies signup, account dashboard, billing, workspaces, team accounts, production readiness, or durable cloud Project saving.
- [ ] `.gfxproject.json` export-to-keep limitation remains visible.
- [ ] `?view=output&session=...` still renders clean Output without auth gate or product-framing hero.
- [ ] `/api/beta-invites/check` without bearer token remains `401`.
- [ ] `/api/projects` remains disabled/protected.

## Invite Funnel Admin Endpoint Smoke

This bounded stabilization completed its staged production smoke. Gate A deployed GFX v2 first and proved the legacy dashboard remained compatible; Gate B deployed the dashboard second and proved the complete protected experience. The checks below are the retained regression contract. See `DEKORUM_PRIVATE_PREVIEW_DASHBOARD_STABILIZATION_CLOSEOUT.md`.

- [x] `ADMIN_DASHBOARD_TOKEN` remains server-side and is never sent to the dashboard browser.
- [x] Missing or wrong bearer credentials fail closed; the valid server-to-server request returns `schema_version: 2`, `complete: true`, and `Cache-Control: no-store`.
- [x] The complete response is based on every deterministic page, not the newest 50 rows; any required-page, count-consistency, or defensive-limit failure returns a generic unavailable response without partial totals or rows.
- [x] **Pending Requests** counts only structurally valid stored `pending` rows with valid unelapsed or absent expiry.
- [x] **Current Access** counts only structurally valid stored `invited` or legacy `accepted` rows with valid unelapsed or absent expiry.
- [x] **Revoked** counts structurally valid stored `revoked` rows even when their expiry is elapsed or malformed.
- [x] **Expired / Needs Review** counts other expired or malformed expiry, stored `expired`, unknown status, and structurally invalid rows.
- [x] Legacy `accepted` is labelled as stored entitlement state, never Activated or Signed in.
- [x] Records are ordered pending, current access, needs review, then revoked; within each group they are deterministic, recent-first, then email.
- [x] The allowlisted response fields are `name`, `email`, `context`, `requested_at`, `access_state`, `access_reason`, `stored_status`, `expires_at`, and `accepted_status_at`; the table renders eight corresponding administrative columns.
- [x] Request origin/environment, revocation time, approval time, first/last sign-in, and Project, session, content, installation, and telemetry identifiers are not invented or exposed.
- [x] **All records** is the default view, every accessible status filter works, and returning to **All records** restores the complete list.
- [x] Initial failure retains em dashes, later failure preserves the last complete successful display and timestamp, stale responses cannot overwrite newer data, and only one refresh is active.
- [x] Neither administrative API returns secrets, credentials, cookies, magic-link URLs, environment values, upstream bodies, SQL details, or unrelated invite fields.
- [x] The endpoint and dashboard are read-only: no approve, decline, revoke, restore, resend, delete, status mutation, invite email, or Supabase Auth user mutation is available.
- [x] The protected dashboard page and `/api/gfx-invite-funnel` retain the Basic Auth middleware; the GFX admin endpoint retains bearer-token protection; both API layers return `Cache-Control: no-store`.
- [x] Dashboard identity reads **Dekorum Private Preview** and its active link is `https://dekorum.mixup.live`; the internal GFX route names remain unchanged.
- [x] The dashboard visibly explains its predicates and has no Activated or Signed in card.
- [x] Gate A proved GFX v2 could deploy first while legacy `counts` and capped `recent` kept the old dashboard working; A-B Roll remained functional.
- [x] Gate B deployed dashboard revision `0e7bb1c`, loaded all four cards and the protected list, reported a current complete-refresh timestamp, passed every filter, and kept A-B Roll connected.
- [x] Dashboard-first deployment or temporary rollback rejects legacy partial GFX data without partial totals or invented zeros, preserves unrelated widgets, and recovers after a complete v2 refresh.
- [x] Authentication accounts, successful sign-ins, and activation are explicitly described as untracked; no `auth.users` correlation occurs.
- [x] No access record was modified and no tester identity was copied into the production-smoke record.
- [x] Private-preview access administration and anonymous product telemetry remain separate and are not joined through a common identifier.
- [ ] `/api/beta-invites/check` without bearer token remains `401`.
- [ ] `/api/projects` remains disabled/protected.
- [ ] User-facing Request Access behavior remains non-enumerating.

## Anonymous Reopen Telemetry Foundation Smoke

For current and future application smoke, use fictional identities or aggregate-only inspection under a separately authorized gate. Do not contact `telemetry.dekorum.mixup.live` outside an explicit deployment or verification authorization.

### Completed mounted fixture smoke — September 16, 2026

- [x] Clean initialization reported **Consent decision: none**, **Installation UUID: absent**, **Report attempts: 0**, and **Consent toast visible: yes**.
- [x] The exact early-preview message and four-field disclosure were visible with **Share anonymous usage**, equally accessible **Not now**, and Privacy settings.
- [x] **Not now** changed the decision to disabled, kept the UUID absent and attempts at zero, hid the toast, and left Privacy settings available.
- [x] First enable changed the decision to enabled, created one fictional UUID, made exactly one injected report attempt, validated the transport target, and kept the production endpoint disabled.
- [x] Disable changed the decision to disabled, deleted the fictional UUID, and left the attempt and generated-UUID counts at one.
- [x] Re-enable changed the decision to enabled, created a second fictional UUID, retained exactly one document attempt, and kept the transport target validated and production endpoint disabled.
- [x] The mounted fixture used fictional in-memory state, an injected transport, and a loopback-only endpoint guard. It could not emit production telemetry.
- [x] The fixture did not establish provider infrastructure or production behavior; those boundaries were handled separately by Gates A and B below.

### Completed infrastructure Gates A and B — September 16, 2026

- [x] The isolated Worker, D1 database and `DB` binding, metrics secret, write-control variable, custom domain, and `17 4 * * *` cron exist; `workers.dev` and observability remain disabled.
- [x] Only `migrations/0001_installation_summaries.sql` was applied. The expected STRICT summary table and cleanup index remain intact, no event-history table exists, and D1 is empty.
- [x] The active WAF match is exact telemetry hostname plus POST plus `/v1/reopen`, using IP only as Cloudflare's transient edge rate-counter characteristic, 10 requests per 10 seconds, and a 10-second active block first in execution order.
- [x] Fifteen OPTIONS preflights returned 15 × 204 without 429. Twenty invalid matching POSTs returned 10 × Worker 400 followed by 10 × Cloudflare 429; after 15 seconds another invalid POST returned Worker 400.
- [x] Active versions were resolved through the current deployment record, never version-list ordering. The initial false, synthetic-test true, and final false versions each had one 100% allocation and the expected D1 binding.
- [x] One authorized fictional lifecycle produced one hashed row at count 1, suppressed an immediate duplicate, and advanced the same row to count 2 after at least 65 seconds. No raw UUID, second row, or event history appeared.
- [x] Missing and invalid metrics credentials returned 401. The Keychain-held credential returned no-store, no-CORS aggregate metrics with one unique, one returning, one free, zero professional, and one `0.1.0` / build `1` group.
- [x] Exactly one synthetic row was deleted. D1 and metrics returned to empty, the table and index remained intact, and the final write-control value was exact `"false"` at one 100% allocation.
- [x] A final valid request returned 204 and stored nothing. No real-user telemetry, application deployment, dashboard work, WAF identity inspection, or IP-metadata inspection occurred.
- [x] Gates A and B completed at this historical checkpoint. Gate C later completed; dashboard presentation remains later separate work.

### Completed production Gate C — September 17, 2026

- [x] Feature `dae4a4c0ee9f3580d70fb478c68ae47864dc7376` merged as `86fc0cc2281f587a6a3e89d8472d56e665532054`; the normal `main` push and automatic Render deployment completed.
- [x] Application 596/596 and Worker 14/14 passed before and after merge; seven relevant JavaScript syntax checks, SQL/TOML safety checks, credential scan, and diff checks passed.
- [x] Canonical health returned 200 with `{"ok":true}`, auth configuration retained `https://dekorum.mixup.live`, compatibility health remained available, and served assets exposed release `0.1.0` / build `1` / free.
- [x] The active Worker deployment had one 100% allocation, exact `TELEMETRY_WRITES_ENABLED="true"`, expected D1 binding, configured metrics secret, disabled observability, disabled `workers.dev`, and the scheduled cron.
- [x] Before consent and after **Not now**, aggregates remained 0 unique / 0 returning / 0 free / 0 professional.
- [x] Explicit opt-in changed aggregates to 1 / 0 / 1 / 0. Same-document Home → Designer → Operator → Home navigation did not change them.
- [x] A new document after more than 65 seconds changed aggregates to 1 / 1 / 1 / 0; excluded-surface checks caused no further change. The single observed version group was `0.1.0` / build `1`.
- [x] Canonical Output showed no telemetry UI or traffic, and compatibility-host authentication showed no telemetry controls or traffic. Output remained chromeless and Program-only.
- [x] No raw HAR, payload, UUID, hash, raw D1 row, or per-installation timestamp was inspected. Audited served client/Worker code and aggregate transitions established the request contract.
- [x] A separate post-opt-in canonical signed-out check was intentionally skipped to preserve the authenticated production session; the exclusion had passed in an isolated context and remains automated-test covered.
- [x] The consenting production browser was left with sharing enabled. These aggregate values are smoke-time evidence rather than fixed live totals.
- [x] The exact deployed Git hash remained independently unverifiable because production exposes no trustworthy revision identifier; served markers and behavior proved the telemetry build was active.
- [x] Private Preview administration remained separate, no identity linkage was created, and dashboard presentation remained deferred.

- [x] Consent defaults off and no installation UUID exists before explicit opt-in.
- [x] Eligible authenticated canonical Home renders the exact early-preview message, concise four-field disclosure, **Share anonymous usage**, and equally accessible **Not now** actions.
- [x] Ignoring the non-modal toast does not consent; **Not now** dismisses it without reporting or repeated prompting.
- [x] Persistent Privacy settings reflect consent and can enable after **Not now**, disable at any time, delete the local UUID, and create a new UUID after re-enable without a new toast. Deleting the browser UUID cannot retroactively delete already aggregated server data.
- [x] Native buttons, switch semantics, labels, keyboard activation, and focus targets remain accessible.
- [x] Output, compatibility and Render hosts, localhost/loopback, previews, frames, auth gates, Magic Link confirmation, Request Access, signed-out state, Local Authority Diagnostics, and Development Debug show no telemetry UI and emit no report.
- [x] Eligible reporting requires exact canonical HTTPS, top-level context, authenticated authoring availability, explicit opt-in, Home/Designer/Operator, and no earlier attempt in the document.
- [x] The document attempts at most once across route changes, rerenders, focus, visibility, and BFCache restoration; a new controller models reload, duplicate, reopen, and browser-restored new documents.
- [x] Enabling during an eligible document triggers its immediate one attempt; disabling and re-enabling after an attempt creates no second attempt.
- [x] The payload contains exactly string `installation_id`, `app_version: "0.1.0"`, `build: "1"`, and `tier: "free"` from the application-owned release source.
- [x] The browser uses POST JSON, omitted credentials, no-store cache, no-referrer policy, redirect rejection, a three-second abort, no query, no authorization, no retry, no unload resend, and no beacon.
- [x] Only an empty non-redirected 204 is transport success; every other result is silently contained without changing app UI or claiming confirmed ingestion.
- [x] The Worker allows only exact canonical-origin POST/preflight, rejects every forbidden/missing origin, validates exact schema/types/release/UUID/content type/body size, and gives generic errors.
- [x] Write-disable defaults closed and returns the same empty 204 for valid reports without persistence.
- [x] Enabled writes SHA-256 hash only `dekorum-reopen-v1:<uuid>` and atomically maintain one summary row without raw UUID, event history, identity, access, Project, session, content, device, IP, or user-agent data.
- [x] Same-install requests before 60 seconds do not increment; at 60 seconds they increment once; deterministic concurrent doubles preserve the atomic rule.
- [x] Daily cleanup uses a UTC calendar cutoff: immediately under and exactly 24 months inactive are retained, while older rows are deleted idempotently without hash logging or an archive.
- [x] Metrics require the dedicated bearer secret, provide no browser CORS, return no-store bounded aggregates, define Returning as `reopen_count >= 2`, and expose no raw hashes, rows, UUIDs, or installation timestamps.
- [x] Unique, Returning, Free, Professional-zero, and last-seen version/build aggregate definitions are covered.
- [x] The Worker, D1 schema, manifest template, token, hash namespace, and future dashboard record remain isolated from Render, A-B Roll, Private Preview administration, Supabase, Projects, sessions, and existing databases.
- [x] At the Gate A/B checkpoint, no real-user telemetry, production application telemetry UI, dashboard integration, or Private Preview linkage existed.
- [x] `DEKORUM_ANONYMOUS_TELEMETRY_GATE_AB_CHECKPOINT.md` preserves that historical provider state; `DEKORUM_ANONYMOUS_TELEMETRY_DEPLOYMENT.md` records the current contract and rollback sequence.

## OBS-Safe Output Smoke

- [ ] With `AUTH_REQUIRED=true`, normal unauthenticated app route shows the private-preview auth gate.
- [ ] `/?view=output&session=preview` renders the clean Output surface without requiring interactive auth.
- [ ] Output route shows no auth gate.
- [ ] Output route shows no `Dekorum Private Preview` copy.
- [ ] Output route shows no `Send magic link` form.
- [ ] Output route shows no `Request access` form.
- [ ] Output route shows no sign-out/auth controls.
- [ ] Output route shows no Home/Gateway, Designer, or Operator chrome.
- [ ] OBS Browser Source can load the Output URL as a clean renderer if OBS is available.
- [ ] Home, Designer, and Operator remain invite-gated when auth is required.
- [ ] Request Access still creates pending requests without revealing invite status.
- [ ] Pending and revoked users still cannot enter protected app surfaces.
- [ ] Invited users can still enter protected app surfaces.
- [ ] `/api/beta-invites/check` without bearer token remains `401`.
- [ ] `/api/projects` remains disabled/protected.
- [ ] Project persistence remains disabled.
- [ ] Future signed/scoped Output links are captured as a security follow-up before wider release.

## Public Release Notes Smoke

- [ ] `docs/public/GFX_STUDIO_RELEASE_NOTES.md` exists and is suitable for the MixUp release notes page.
- [ ] Release notes describe Designer, Operator, and Program-only Output accurately.
- [ ] Release notes tell preview users to export `.gfxproject.json` files to keep work.
- [ ] Release notes state that current work is session-local and production cloud Project saving is not live.
- [ ] Release notes describe auth and invite gating as local groundwork, not deployed public access.
- [ ] Release notes do not claim production readiness, billing, teams, workspaces, or durable account-owned Projects.
- [ ] Release notes contain no private tester identities, environment values, keys, or other internal-only material.

## Future Auth / Persistence Smoke

- [ ] `/api/auth/config` returns only public auth configuration and never returns `SUPABASE_SECRET_KEY`.
- [ ] Public preview still loads without auth when `AUTH_REQUIRED=false`.
- [ ] Missing Supabase env vars do not break public preview when auth is disabled.
- [ ] `AUTH_REQUIRED=true` with missing config shows a safe auth-not-configured state.
- [ ] Auth-required mode blocks unauthenticated users before Gateway/Home, Designer, or Operator are shown; Output remains the render-only exception.
- [ ] Auth-required Project routes reject missing or malformed bearer tokens.
- [ ] Server-side auth validation uses Supabase user id/email and does not trust client `owner_user_id`.
- [ ] Invite allowlist checks use the authenticated email and do not expose the invite list.
- [ ] Project persistence remains disabled until explicitly enabled after JWT, invite, and RLS smoke.
- [ ] Invited tester can request a magic link once the auth flow is explicitly implemented.
- [ ] Non-invited tester is blocked when invite allowlist is enabled.
- [ ] Authenticated tester can create, save, open, rename, export, and import a Project/Show once persistence is explicitly implemented.
- [ ] Cross-user Project access is blocked by server validation and Supabase RLS.
- [ ] Export still downloads a portable `.gfxproject.json` file.
- [ ] Opening/importing a persisted Project clears Preview and Program runtime state.
- [ ] Output remains chrome-free and Program-only.
- [ ] No real Supabase keys appear in source, docs, tests, logs, screenshots, or final reports.

### Local Supabase Auth Smoke Status

Passed locally with private `.env` values:

- [x] `node --env-file=.env server.js` loads local Supabase auth config.
- [x] `/api/auth/config` can return `authConfigured: true`, `authRequired: true`, and `status: auth-required`.
- [x] Public Supabase URL and publishable key are present in auth config when configured, with values redacted in docs.
- [x] `SUPABASE_SECRET_KEY` is not present in `/api/auth/config`.
- [x] Designer URL shows the auth-required invite-only shell.
- [x] The auth shell states magic-link handling is intentionally deferred.
- [x] Project persistence remains disabled.

Pending:

- [x] Magic-link delivery and callback/session handling live smoke.
- [x] Real bearer-token validation against Supabase for gated route checks.
- [x] Invite allowlist database check route implemented with authenticated email.
- [x] Live invite allowlist database smoke.
- [ ] RLS live smoke.
- [ ] Account-owned Project save/open persistence.

### Local Supabase Magic-Link Smoke

Live local email-link verification has passed with private `.env` values:

- [x] `node --env-file=.env server.js` starts with private local config.
- [x] Auth shell appears at the Designer URL when `AUTH_REQUIRED=true`.
- [x] Send magic link accepts a valid tester email.
- [x] Success state says `Magic link sent. If this email is invited, the link will open GFX Studio. If not, request access below.`
- [x] Email callback returns to localhost.
- [x] Signed-in state appears without rendering raw tokens.
- [x] Continue to Studio works.
- [x] Designer loads.
- [x] No secret key exposure was reported.

12B UX checks:

- [x] Continue to Studio opens Home/Gateway after auth.
- [x] Designer and Operator show a compact signed-in / sign-out control.
- [x] Output remains chrome-free with no auth topbar.
- [ ] Sign out returns to the auth shell.
- [x] Server auth boundary status says Project persistence remains disabled.
- [x] `/api/projects` without token returns `401 auth_required`.
- [x] Browser bearer-token call returns authenticated-but-disabled persistence state.
- [x] No response includes `SUPABASE_SECRET_KEY`.

### Local Supabase Invite Allowlist Smoke

Code and mocked tests cover the invite route. Live local DB smoke has passed with private `.env` values and redacted tester details.

- [x] Apply `supabase/migrations/0001_auth_projects.sql` in Supabase.
- [x] Confirm public tables exist: `beta_invites` and `projects`.
- [x] Add private tester email to `beta_invites` with `status = 'invited'` and `expires_at = null`.
- [x] Set `AUTH_REQUIRED=true`.
- [x] Set `BETA_INVITE_REQUIRED=true`.
- [x] `/api/auth/config` reports `authConfigured: true` and `betaInviteRequired: true`.
- [x] Invited signed-in tester can continue to Home/Gateway.
- [ ] Non-invited signed-in tester is blocked if a second account is available.
- [ ] Blocked response does not expose the invite list or tester email.
- [x] `/api/beta-invites/check` without token returns `401`.
- [x] `/api/projects` still returns persistence disabled after valid auth.
- [x] Designer and Operator show sign-out controls for authenticated users.
- [x] Fresh auth / Continue to Studio opens Home.
- [x] Explicit Designer routing passes.
- [x] Explicit Operator routing passes.
- [x] Explicit Output routing passes.
- [x] Home / Designer / Operator -> Output routing passes with no gateway flash.
- [x] Output remains chrome-free and excludes auth, gateway, and sign-out UI.
- [x] Program graphic appears in Output.
- [x] Home -> Open Output preserves Preview and Program state.
- [x] Designer text edit persists on click-away and Tab.
- [x] Operator plus/add -> Sequence -> Preview -> Program -> Output loop passes.
- [x] No response includes `SUPABASE_SECRET_KEY`.

Setup notes:

- [x] `SUPABASE_SECRET_KEY` is server-only and must be a Service Role key locally/server-side.
- [x] `beta_invites` has narrow service-role read access only:
  - `grant usage on schema public to service_role;`
  - `grant select on table public.beta_invites to service_role;`
- [x] Do not grant `beta_invites` read access to `anon` or `authenticated`.
- [x] Supabase `/otp` may rate-limit repeated local magic-link smoke attempts; treat this as a tester caveat, not an app failure.

## Landing Page Handoff Smoke

- [ ] Landing page exists at [https://mixup.live/gfx-studio/](https://mixup.live/gfx-studio/).
- [ ] Landing page CTA points to the intended Render staging URL or documented target.
- [ ] CTA copy says preview/staging, such as `Open Studio Preview`.
- [ ] CTA copy does not imply login, signup, accounts, billing, or production use before those features exist.
- [ ] Landing page says preview/staging if it points to Render.
- [ ] Landing page does not promise persistence, accounts, workspaces, billing, or production-safe storage.
- [ ] Safety note mentions exporting `.gfxproject.json` files or equivalent tester keep-work guidance.
- [ ] Render app health still passes after the landing link is added.

## Cross-Platform Shortcut Smoke

- [ ] macOS `Cmd+C` copies the selected Designer layer.
- [ ] macOS `Cmd+V` pastes the copied Designer layer with a visible offset.
- [ ] macOS `Cmd+Z` undoes the last Designer layer edit only one step.
- [ ] Windows/Linux `Ctrl+C` copy behavior is logic-audited and should copy the selected Designer layer.
- [ ] Windows/Linux `Ctrl+V` paste behavior is logic-audited and should paste with a visible offset.
- [ ] Windows/Linux `Ctrl+Z` undo behavior is logic-audited and should undo the last Designer layer edit only one step.
- [ ] `Delete` / `Backspace` delete the selected Designer layer only when not editing text.
- [ ] Designer shortcuts are suppressed in inputs, selects, textareas, contenteditable elements, and direct canvas text editing.
- [ ] Operator `1-9` selects visible Sequence rows by row index.
- [ ] Operator `Arrow Up / Down` moves Sequence selection.
- [ ] Operator `L` loads the selected row to Preview.
- [ ] Operator `N` loads Next to Preview.
- [ ] Operator `Enter` Takes Preview to Program.
- [ ] Operator `S` swaps Preview and Program.
- [ ] Operator `Esc` clears Preview.
- [ ] Operator `Shift+Delete / Shift+Backspace` clears Program.
- [ ] Operator `Shift+Esc` clears Both.
- [ ] Operator shortcuts are suppressed while typing or editing.
- [ ] Windows manual smoke is pending until a Windows test machine is available.
- [ ] Assigned Fast Access Keys remain future roadmap, not current behavior.

## Designer Smoke

Brand:

- [ ] Brand card renders.
- [ ] Brand typography defaults work for future text layers.
- [ ] Brand per-element defaults work for future shape layers.
- [ ] Existing layers do not change when Brand defaults change.
- [ ] Brand color grid remains compact and usable.
- [ ] Brand card Rectangle, Strip, Pill, Badge, and Star marks are visually distinct at a glance.

Graphics and Elements:

- [ ] Graphics card browser renders saved graphics.
- [ ] Graphics cards wrap into a usable grid instead of one long horizontal row.
- [ ] Graphics tray expands naturally to show wrapped card rows, with Designer main/workspace scroll handling reachability.
- [ ] Graphics tray uses inner vertical scrolling only after many graphics exceed its larger max height.
- [ ] Graphics cards can open/select saved graphics.
- [ ] Graphics cards can rename, duplicate, and delete safely.
- [ ] Add to Sequence is visible for the active graphic and supports mouse and keyboard activation.
- [ ] Add to Sequence is disabled when no valid graphic is selected.
- [ ] Each Add to Sequence activation adds exactly one reference and stays in Designer.
- [ ] Add to Sequence feedback says the item was added and that Save Show is required to keep Sequence changes.
- [ ] Include in Show is clearly labeled as metadata and does not populate Sequence.
- [ ] New Graphic works.
- [ ] Elements section renders starter graphics.
- [ ] Starter Elements create normal editable graphics.
- [ ] Shared generic thumbnails/icons render where expected.

Design tools:

- [ ] Add Text creates a selected text layer.
- [ ] Upload Image creates an image asset and image layer.
- [ ] Add Rectangle creates a selected rectangle layer.
- [ ] Add Strip creates a selected strip layer.
- [ ] Add Pill creates a selected pill layer.
- [ ] Add Badge creates a selected badge layer.
- [ ] Add Star creates a selected star layer.
- [ ] New layers start at 100% opacity unless intentionally edited.
- [ ] Design buttons show distinct marks for Rectangle, Strip, Pill, Badge, and Star.
- [ ] Strip marks read as thin bars, Pill marks read as wide rounded pills, Badge marks read as compact badges, and Rectangle marks do not read as pills or badges.
- [ ] Designer safe margin guides are visible on the Designer canvas by default.
- [ ] Safe margin guides show action safe at 90% and title safe at 80%, scale with the stage, and never select or block layer/canvas interaction.
- [ ] Safe margin guides do not appear in Operator Preview, Operator Program, or clean Output.

Styling and transforms:

- [ ] Shape fill works.
- [ ] Shape opacity works.
- [ ] Shape stroke color works.
- [ ] Shape stroke width works.
- [ ] Text fill works.
- [ ] Text fill works while the text layer is selected but not actively being edited.
- [ ] Text fill picker exits direct canvas text editing, remains usable, and applies to the whole selected text layer.
- [ ] Text font family select exits direct canvas text editing, remains open/usable, and applies to the whole selected text layer.
- [ ] Text font size control exits direct canvas text editing, remains usable, and applies to the whole selected text layer.
- [ ] Text stroke color works.
- [ ] Text stroke width works.
- [ ] Rotation handle renders for supported selected layers.
- [ ] Rotation updates live while dragging and remains after release.
- [ ] Shape Skew X works for rectangle, strip, pill, badge, and star.
- [ ] Rotate + skew compose correctly for supported shapes.

Image Bin / Asset Bin:

- [ ] Uploaded image appears in Image Bin.
- [ ] Deleting an image layer does not delete the image asset.
- [ ] Deleted image layer's asset remains available in Image Bin.
- [ ] Image Bin plus/add creates a new image layer from the existing asset.
- [ ] Reused image layer references the existing asset rather than duplicating it unnecessarily.
- [ ] Reused image layer appears visibly sized and centered enough to notice.

Canvas editing:

- [ ] Direct canvas text editing works.
- [ ] Double-click enters text editing.
- [ ] Typing updates text.
- [ ] Delete/Backspace remains safe while editing text.
- [ ] Canvas deselect works.
- [ ] Layer drag works.
- [ ] Layer resize works.
- [ ] Layer delete works.
- [ ] Copy selected layer with Cmd/Ctrl+C works.
- [ ] Paste with Cmd/Ctrl+V creates an offset duplicate.
- [ ] Pasted layer is selected.
- [ ] Pasted image layer reuses the same image asset id.
- [ ] Cmd/Ctrl+Z undoes the last Designer layer edit for add, delete, move, resize, rotate, style/property, text commit, and paste/duplicate.
- [ ] Designer undo keeps the restored layer selected when possible.
- [ ] Designer undo does not change Operator Preview, Program, or Output snapshots.

Layer stack:

- [ ] Layer row icons render.
- [ ] Layer row click selects the layer.
- [ ] Layer drag reorder works upward.
- [ ] Layer drag reorder works downward.
- [ ] Layer drag reorder works to top.
- [ ] Layer drag reorder works to bottom.
- [ ] Canvas/render order updates after layer reorder.
- [ ] Per-row layer trash deletes only the target layer.

Output isolation:

- [ ] Designer edits do not change Operator Preview until explicitly loaded.
- [ ] Designer edits do not change Program.
- [ ] Designer edits do not change Output.
- [ ] Designer layer reorder does not mutate Preview, Program, or Output.
- [ ] Designer Add to Sequence does not mutate the source graphic, Preview, Program, Output, runtime session identity, or persisted Project identity.

## Responsive Designer Smoke

- [ ] Designer usable at 1280x800 100% zoom.
- [ ] Designer usable at 1366x768 100% zoom.
- [ ] Designer usable at 1920x1080 100% zoom.
- [ ] Designer usable at 1920x1080 90% zoom.
- [ ] Designer usable at 1920x1080 110% zoom.
- [ ] At a constrained height such as 1280x650, Designer main/workspace scroll, left rail scroll, and graphics tray scroll each provide reachability without excessive blank space between canvas and tray.
- [ ] 21:9 ultrawide with 1080px height does not hide core Designer controls.
- [ ] Context toolbar does not overlap.
- [ ] Font / Size / Style / Text / Stroke / Width remain visible or reachable.
- [ ] Left rail scrolls independently if content exceeds height.
- [ ] Graphics tray remains visible or reachable.
- [ ] Canvas scales to available area without hiding controls.
- [ ] Output remains unaffected by Designer canvas scaling.

## Operator Smoke

Live layout:

- [ ] Preview monitor renders.
- [ ] Program monitor renders.
- [ ] Preview monitor/status treatment reads green.
- [ ] Program monitor/status treatment reads red, not yellow/gold.
- [ ] Live Controls render in one row.
- [ ] Live Controls include Next, Take, Swap, Clear Preview, Clear Program, Clear Both.
- [ ] Clear Both remains visually guarded.

Sequence workflow:

- [ ] Sequence rows render.
- [ ] Sequence row thumbnails render.
- [ ] The removed Add Graphic section, plus control, and collapse control do not render.
- [ ] Empty Sequence guidance directs users to Designer Add to Sequence.
- [ ] Send to Show remains deferred; no Send to Show control appears.
- [ ] Row select selects the row without loading Preview.
- [ ] Row Load loads Preview only.
- [ ] Row delete removes only the Sequence row.
- [ ] Sequence drag reorder works upward.
- [ ] Sequence drag reorder works downward.
- [ ] Sequence drag reorder works to top.
- [ ] Sequence drag reorder works to bottom.
- [ ] Next follows reordered Sequence order.

Live actions:

- [ ] Next loads the next Sequence item to Preview only.
- [ ] Take copies Preview to Program.
- [ ] Swap exchanges Preview and Program.
- [ ] Clear Preview clears Preview only.
- [ ] Clear Program clears Program only and blanks Output.
- [ ] Clear Both clears Preview and Program and blanks Output.
- [ ] Program/Output do not change on Sequence reorder.

Badges and shortcuts:

- [ ] Preview badge appears on loaded Preview row.
- [ ] Program badge appears on taken Program row.
- [ ] Preview badge/status is green.
- [ ] Program badge/status is red.
- [ ] Badges update correctly after Next.
- [ ] Badges update correctly after Take.
- [ ] Badges exchange correctly after Swap.
- [ ] Clear Preview clears Preview badges only.
- [ ] Clear Program clears Program badges only.
- [ ] Clear Both clears Preview and Program badges.
- [ ] Shortcuts card renders.
- [ ] `1-9` selects Sequence rows.
- [ ] `Arrow Up / Down` moves selection.
- [ ] `L` loads selected row to Preview.
- [ ] `N` triggers Next.
- [ ] `Enter` triggers Take.
- [ ] `S` triggers Swap.
- [ ] `Esc` clears Preview.
- [ ] `Shift+Delete / Shift+Backspace` clears Program.
- [ ] `Shift+Esc` clears Both.

## Output Smoke

- [ ] Output is blank before Program is set.
- [ ] Output has no Designer or Operator UI chrome.
- [ ] Output changes only when Program changes.
- [ ] Designer edits do not change Output.
- [ ] Operator Preview changes do not change Output.
- [ ] Row Load does not change Output.
- [ ] Next does not change Output.
- [ ] Take changes Output because Program changes.
- [ ] Swap changes Output because Program changes.
- [ ] Clear Preview does not change Output.
- [ ] Clear Program blanks Output.
- [ ] Clear Both blanks Output.
- [ ] Output renders text, image, rectangle, strip, pill, badge, star, rotation, and shape skew from Program snapshots.

## Project Persistence API Smoke

- [ ] With auth required, `/api/projects` without a bearer token returns `401 auth_required`.
- [ ] A valid Supabase session without current private-preview entitlement returns minimized `403 project_access_denied`.
- [ ] Pending, revoked, expired, missing, malformed, or failed entitlement checks deny all Project operations before body processing or Project queries.
- [ ] Invited and accepted users pass entitlement checking, then remain restricted to owner-scoped Projects.
- [ ] With `PROJECT_PERSISTENCE_ENABLED=false`, authenticated `/api/projects` fails closed with `503 persistence_disabled`.
- [ ] With `PROJECT_PERSISTENCE_ENABLED=true` and Supabase server config present, authenticated `GET /api/projects` returns Project summaries only.
- [ ] `GET /api/projects` does not include full `project_json`.
- [ ] Authenticated `POST /api/projects` creates a Project owned by the authenticated user, not any client-supplied owner field.
- [ ] Authenticated `GET /api/projects/:id` opens only an owned Project and updates `last_opened_at`.
- [ ] Authenticated `PUT /api/projects/:id` saves a sanitized whole Project document.
- [ ] A successful `PUT /api/projects/:id` response contains the same sanitized name and Project document accepted for storage; an unchanged or mismatched returned row reports `project_write_unconfirmed` and leaves the Show dirty.
- [ ] Authenticated `PATCH /api/projects/:id` renames a Project.
- [ ] Authenticated `PATCH /api/projects/:id` archives a Project.
- [ ] Authenticated `POST /api/projects/import` creates a new owned imported copy.
- [ ] Optional `GET /api/projects/:id/export` returns portable authority-free `.gfxproject.json` content.
- [ ] Missing or cross-user Project access returns `404 project_not_found`.
- [ ] Saved/imported/exported Project documents contain no Preview, Program, Output, Output token, auth, invite, admin, or owner authority fields.
- [ ] Unsupported embedded assets are rejected with `unsupported_asset`.
- [ ] Oversized Project documents are rejected with `project_too_large`.
- [ ] Output remains Program-only and unchanged by Project API calls.

## Full Rehearsal Smoke

Run the fuller script in `PASS_10K_REHEARSAL_CHECKLIST_AND_BETA_GAPS.md` before 11B Local Project/Show Gateway UI prototype work. This shorter list is a quick smoke companion:

- [ ] Create or edit multiple graphics in Designer.
- [ ] Use Brand defaults and confirm new layers inherit them.
- [ ] Use Text, Image, Rectangle, Strip, Pill, Badge, and Star.
- [ ] Apply fill, opacity, stroke, rotation, and Shape Skew X.
- [ ] Reuse an uploaded image from Image Bin after deleting its layer.
- [ ] Copy/paste a layer and confirm the duplicate is offset.
- [ ] Reorder Designer layers and confirm canvas order.
- [ ] Build a Sequence with Designer Add to Sequence, then open Operator.
- [ ] Reorder Sequence rows and confirm top/bottom drops.
- [ ] Load rows to Preview.
- [ ] Use Next, Take, Swap, Clear Preview, Clear Program, and Clear Both.
- [ ] Confirm Preview/Program badges remain accurate.
- [ ] Confirm Output follows Program only throughout.
- [ ] Capture rehearsal findings into GitHub Project / issue list before 11B.

## Deferred Smoke Areas

- [ ] Exact Designer/Operator drag insertion-marker parity remains deferred unless a future pass proves it without breaking reorder.
- [ ] Sports widgets/clocks/scores are future Elements/modules, not current MVP smoke.
- [ ] Autosave, teams/workspaces, storage/CDN, and wider-beta production hardening remain deferred.
- [ ] True rendered thumbnail/cache architecture is deferred until project model planning.
