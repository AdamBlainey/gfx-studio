# GFX Studio

GFX Studio is a browser-based broadcast graphics studio for broadcasters and streamers.

See `DOCS_INDEX.md` for the current documentation map and historical pass-doc cleanup plan.

The new product direction is inspired by:
- Canva-style graphic design
- NewBlue Titler-style live graphics
- Pinnacle/Avid Deko-style live operation

The current direction is not a sports timer app. Sports timers, clocks, scores, fouls, and sports widgets may return later as modules or layers inside the broader graphics system.

## Product Surfaces

GFX Studio should preserve three permanent surfaces:

- **Designer / Editor**: Canva-style graphic creation.
- **Operator / Live Control**: Deko-inspired Preview/Program operation, graphic bins, Take / Clear, and fast live control.
- **Clean Output / Renderer**: transparent encoder-facing browser output compatible with OBS, Wirecast, vMix, and similar tools.

Designer and Operator are both now strong checkpoint surfaces. Output remains Program-only for MVP.

Designer uses a bottom Graphics tray for saved project graphics and file-management actions, keeping the left rail focused on tools and properties.

The next major milestone is a real end-to-end rehearsal:

```txt
Designer -> Operator -> Output
```

After rehearsal findings are captured, project management and persistence information architecture should be planned deliberately. Persistence, backend, auth, and billing are not implemented yet.

Manual Show import/export exists as explicit file-based portability through `.gfxproject.json` files. The Show name can be edited in the Designer and Operator topbar, export filenames follow that Show name, and importing a Show restores the internal Project name while clearing Preview and Program runtime state. The file remains the GFX Studio Project format. This is not autosave, localStorage persistence, backend storage, authentication, billing, or a project management dashboard.

The first local-only Home/Gateway plan is captured in `PASS_11A_LOCAL_PROJECT_SHOW_GATEWAY_PLAN.md`: user-facing Show language should wrap the existing internal Project schema before any backend/auth/dashboard implementation.

A local Home prototype is available at `/?view=gateway&session=demo` and `/?view=home&session=demo`. It presents an in-memory multi-Show list for the current browser session, links each Show to Design / Operate / Output, and reuses the explicit `.gfxproject.json` import/export path. Create New Show, Duplicate, Rename, Delete, Import Show, Export Show, and per-card Export are local Home rehearsals only; the list is lost on refresh, and opening a Show replaces the current working session and clears Preview and Program runtime state. Template cards are visible as future direction, but only Blank Show is active; future templates are disabled placeholders. Designer and Operator currently share that active working Show; a future split between Active Design Show and Active Live Show may be needed before production live use. This is not autosave, durable persistence, localStorage persistence, backend storage, authentication, billing, workspaces, accounts, or a full project dashboard.

Recent rehearsal UX notes are captured in `PASS_12A_DESIGNER_MULTI_SELECT_PLAN.md` and `PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN.md`. Multi-select and Deko-style Fast Access Keys are planned future passes, not current behavior.

The current operating phase is trusted preview stabilization. The first two-week sprint should prioritize public-path smoke, trusted tester feedback, H2R/Will roadmap capture, telemetry planning, and auth/access posture before broad feature work. See `PASS_11N_FIRST_TWO_WEEK_SPRINT_PLAN.md`.

Keyboard shortcuts are intentionally simple for trusted preview: Designer copy/paste supports macOS Command and Windows/Linux Control, while Operator `1-9` shortcuts are row-index shortcuts. Assigned Fast Access Keys remain future roadmap work. See `PASS_11O_CROSS_PLATFORM_SHORTCUT_AUDIT.md`.

Telemetry is planned, not implemented. Trusted preview currently relies on smoke tests, structured tester feedback, and GitHub issue capture; future telemetry should track workflow counts and errors, not creative content. See `PASS_11P_LIGHTWEIGHT_TELEMETRY_PLAN.md`.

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

Auth gate branding and Request Access implementation are captured in `PASS_12H_AUTH_GATE_REQUEST_ACCESS.md`. The gate now uses GFX Studio private-preview styling, preserves invited-user magic-link sign-in, and adds a narrow non-enumerating access-request endpoint that can create pending requests only. The request path needs service-role insert access on `beta_invites`; Project persistence remains disabled.

Private-preview tester feedback showed that OBS Browser Source cannot share the authenticated app session. `PASS_13B_OBS_SAFE_OUTPUT_ACCESS.md` documents the render-only Output exception: Home, Designer, and Operator remain invite-gated, while `?view=output` can render clean Output without auth chrome so OBS can use the browser-source URL. Project persistence remains disabled.

Auth gate product framing polish is captured in `PASS_13D_AUTH_GATE_PRODUCT_FRAMING_POLISH.md`. The hosted gate now explains the Designer -> Operator -> Output workflow while preserving magic-link sign-in, Request Access, render-only Output, and disabled Project persistence boundaries.

Invite funnel admin visibility is captured in `PASS_13E_INVITE_FUNNEL_ADMIN_DASHBOARD.md`. The server exposes a token-protected, read-only `GET /api/admin/invite-funnel` endpoint for checking pending/invited private-preview requests. It requires a private `ADMIN_DASHBOARD_TOKEN`, returns only a minimized admin shape, and does not add approvals, telemetry, or Project persistence.

## Local Run

```bash
npm start
```

The app and shared session transport run together on [http://localhost:8000](http://localhost:8000).

## Deployment Status

Online staging is live as a Render public-preview service. The current app should be treated as a Node-served preview shell: `npm start` serves both the frontend and the shared session API/Server-Sent Events transport.

Current Home/Show data is temporary and session-local unless the gated Supabase spike is explicitly configured for local testing. There is no production persistence, backend storage, authentication, accounts, workspaces, or billing enabled on the public preview yet. Export a `.gfxproject.json` file to keep work beyond the current preview session.

See `PASS_11I_DEPLOYMENT_READINESS_PLAN.md` for the current deployment-readiness plan, safe exposure boundaries, and staging smoke checklist.

### Current Staging URL

Render staging is available at [https://gfx-studio.onrender.com](https://gfx-studio.onrender.com).

This is a staging/public-preview deployment, not production infrastructure. Render's free instance may sleep after inactivity, so first requests can cold-start slowly. Current data remains temporary/session-local on staging; export `.gfxproject.json` to keep work.

See `PASS_11K_RENDER_STAGING_DEPLOYMENT.md` for the recorded deployment details and public smoke results.

### Landing Page Handoff

The intended marketing and entry page is [https://mixup.live/gfx-studio/](https://mixup.live/gfx-studio/). That landing page should hand trusted testers to the Render staging app with preview/staging CTA language, not login/signup language yet.

Recommended CTA copy is `Open Studio Preview`. Keep the `.gfxproject.json` export note visible because persistence, auth, accounts, workspaces, billing, and production storage are not implemented. See `PASS_11L_MIXUP_LANDING_HANDOFF_PLAN.md`.

### Release Notes

Public-preview release copy is maintained in [`docs/public/GFX_STUDIO_RELEASE_NOTES.md`](docs/public/GFX_STUDIO_RELEASE_NOTES.md) for the MixUp release notes page. It keeps the current session-local, export-to-keep, and production-readiness boundaries explicit.

### Render Staging Prep

The first staging target is a single Render Node Web Service. Use `npm start` as the start command and `/api/health` as the health check path. No required environment variables or secrets are needed; Render supplies `PORT`.

Current data remains temporary/session-local on staging. Export `.gfxproject.json` to keep work. See `PASS_11J_RENDER_STAGING_PREP.md`.

When enabling invite-gated auth on Render, configure the required Supabase env vars through Render's private environment settings only. Do not commit or screenshot real values. See `PASS_12E_RENDER_INVITE_GATE_DEPLOYMENT_PREP.md`.

## Archive

The previous sports timer/widget prototype has been preserved under:

```txt
archive/sports-timer-prototype/
```

This archive is reference material only. It should not drive new product direction unless sports modules are explicitly reintroduced.
