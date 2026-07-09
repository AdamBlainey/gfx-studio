# Pass 14 - Project Persistence Closeout

## Final Branch And Commit

- Branch: `feature/project-persistence-foundation`
- Final implementation checkpoint before this closeout doc: `07b112e Clarify invite sign-in copy`
- App staging target: `https://gfx-studio.onrender.com`

## What Pass 14 Delivered

Pass 14 moved GFX Studio from export-only trusted preview toward account-owned Project persistence for invited private beta testers.

Delivered:

- Supabase `public.projects` schema foundation, RLS policies, and grants.
- Protected `/api/projects` endpoints for account-owned Project create, list, open, save, rename, archive, import, and export.
- Server-side Project sanitation that strips owner authority fields, auth/admin/invite fields, Output tokens, Preview, Program, Output state, transient UI state, undo stacks, and clipboard state.
- Signed-in Home Project list backed by `/api/projects`.
- Create New Show as an account-owned Project.
- Persisted Project open into Designer, Operator, and Output routes.
- Explicit Save Show, visible dirty state, persisted rename consistency, and topbar cleanup.
- Import as a new owned Show, not an overwrite of the currently open Project.
- Export remains portable and authority-free.
- Persisted Home card labels distinguish saved/imported/current Shows.
- Persisted surface loading and Project switch cleanup to avoid stale local/session first-paint flashes.
- Runtime boundary: `/api/projects` owns signed-in authoring state; `/api/sessions` is runtime transport only.
- Request Access notification via Resend for private beta intake.
- Clearer auth gate copy separating invited-user Magic Link sign-in from Request Access.

## Intentionally Deferred

- No Pass 15 work.
- No autosave.
- No teams, organizations, or collaboration.
- No Supabase Storage/CDN asset pipeline.
- No per-Project Output tokens.
- No billing, templates monetization, or entitlements.
- No pre-check of invite status before Magic Link send.
- No wider-beta endpoint/session/output hardening beyond the Pass 14 boundary fixes.
- No changes to `archive/sports-timer-prototype`.

## Hosted Env Assumptions

Render staging should have:

```dotenv
AUTH_REQUIRED=true
BETA_INVITE_REQUIRED=true
PROJECT_PERSISTENCE_ENABLED=true
PUBLIC_APP_ENV=staging
SUPABASE_URL=<private configured value>
SUPABASE_PUBLISHABLE_KEY=<browser-safe configured value>
SUPABASE_SECRET_KEY=<server-only service-role value>
ACCESS_REQUEST_NOTIFY_ENABLED=true
ACCESS_REQUEST_NOTIFY_TO=beta@mixup.live
ACCESS_REQUEST_NOTIFY_FROM=GFX Studio <notifications@mixup.live>
RESEND_API_KEY=<server-only Resend API key>
```

`mixup.live` is verified in Resend. Do not expose or commit real server-only values.

## Rollback

Fast persistence rollback:

```dotenv
PROJECT_PERSISTENCE_ENABLED=false
```

This should preserve auth/invite gating while disabling persisted Project API behavior. Request Access and OBS-safe Output should remain independently smoke-tested after rollback.

## Verification

Local final checks:

- `npm test` passes: 481/481.
- `git diff --check` clean.
- `git status --short archive/sports-timer-prototype` clean.

Hosted checks independently verified during closeout:

- `GET /api/health` returns `200` with `{"ok":true}`.
- `GET /api/auth/config` reports auth configured, auth required, invite required, and `PUBLIC_APP_ENV=staging`.
- `GET /api/auth/config` does not expose server-only env vars such as `SUPABASE_SECRET_KEY`, `RESEND_API_KEY`, notify recipient, or notify sender.
- `GET /api/projects` without bearer token returns `401 auth_required`.
- Hosted `app.js` contains the Pass 14H auth gate copy:
  - `Already invited? Enter your invited email to receive a magic link.`
  - `Magic link sent. If this email is invited, the link will open GFX Studio. If not, request access below.`
  - `This email is signed in but is not on the GFX Studio private-preview invite list. Sign out and request access, or use an invited email.`

Hosted checks that require an invited tester browser session or second tester account:

- Request Access sends Resend notification.
- Magic Link invited-user flow works.
- Non-invited signed-in user gets the clarified Invite required copy.
- Home loads saved Shows.
- Create saved Show.
- Open Designer.
- Edit text.
- Save Show.
- Refresh / sign out / sign in / reopen.
- Open Operator with Preview/Program clear.
- Take to Program.
- Output shows Program only.
- Reopen saved Show and confirm Preview/Program clear.
- Export `.gfxproject.json` and confirm no owner/project/runtime/auth fields.
- Direct Designer/Operator route asks to open saved Show from Home.
- Cross-user Project access blocked if a second tester account is available.

## Known Beta Caveats

- Use explicit Save Show. There is no autosave.
- Direct signed-in Designer/Operator routes intentionally ask users to open a saved Show from Home first, preventing stale cached authoring state from painting.
- Output is Program-only and render-only; Designer edits and Operator Preview do not affect Output until Take.
- Export remains the portable backup path.
- Embedded assets are still stored inside the Project JSON within conservative size/type limits; Supabase Storage is deferred.
- Session/runtime endpoints are not the final wider-beta security model. Issue #56 tracks endpoint/session/output hardening before broader beta.
- Request Access notifies Adam, but approval remains manual.
- Magic Link can authenticate a non-invited email; GFX Studio then blocks authorization with Invite required. This is intentional to avoid invite pre-check enumeration.

## First Tester Instructions

Send testers a short note:

```text
GFX Studio is in private beta.

Use your invited email to sign in with Magic Link.
If you are not invited yet, use Request Access on the sign-in page.

Open saved Shows from Home.
Use Save Show explicitly after edits.
Use the Output URL for OBS/browser source.

Please do not use staging for real paid/client shows yet.

Report anything confusing, layout issues, save/reopen issues, and Output issues.
```

## GitHub Issue Closeout

Recommended:

- Close #14 after this closeout is reviewed and merged. Pass 14 delivered the planned account-owned Project persistence foundation and signed-in Home/Save/Open workflow.
- Keep #56 open for wider-beta endpoint/session/output hardening.
- Keep #15 open for Supabase Storage/CDN or a future durable asset storage model.
- Keep #44 open until Adam completes and records full private-beta hosted smoke from an invited browser session.
- #16 can likely close if the intended scope was persisted saved graphics plus Operator Sequence authoring state. If #16 is meant to track deeper product modeling beyond Project JSON, keep it open with a narrowed title/body.
- UI/layout issues #50, #51, and #53 appear addressed by the trusted-preview stabilization passes, but close them only after Adam confirms the final hosted smoke still passes on target browser sizes.

## Merge Readiness

The branch is technically ready for PR/merge after:

- Adam completes the invited-account hosted smoke checklist above, or accepts the remaining browser-session items as manual beta smoke.
- The closeout doc is reviewed.
- Any desired issue closures are handled.
