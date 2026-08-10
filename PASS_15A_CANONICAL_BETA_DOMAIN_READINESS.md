# Pass 15A - Canonical Beta Domain Readiness

## Summary

Pass 15A prepares the repository for `https://gfxstudio.mixup.live` as the canonical beta URL while keeping `https://gfx-studio.onrender.com` available as Render infrastructure and rollback access.

No external Render, Cloudflare, Supabase, or DNS settings were changed in this pass.

## Current Inventory

- Canonical beta origin: `https://gfxstudio.mixup.live`.
- Render infrastructure origin: `https://gfx-studio.onrender.com`.
- Local development origin default: `http://localhost:8000`.
- `APP_BASE_URL` already existed in server config and now acts as the safe public app-origin contract.
- `/api/auth/config` now exposes only the normalized public `publicAppBaseUrl`; it does not expose server secrets or notification addresses.
- Supabase magic-link initiation now uses a safe redirect URL built from trusted origin policy plus the current relative app path.
- Supabase callback parsing and cleanup remain in `supabase-client.js`.
- Home, Designer, Operator, and Output links are generated from route/session IDs; Output identity remains the `view=output` route and current `session` id.
- `/api/projects` remains the account-owned authoring source of truth.
- `/api/sessions` remains runtime/live transport only.
- Preview, Program, Output, tokens, auth, invite, and admin data remain outside persisted Project documents.

## Implementation

- Added `origin-policy.js` as the centralized repository-side origin boundary.
- Local development keeps the active local origin, even if `APP_BASE_URL` points at hosted beta.
- Hosted beta can present canonical user-facing links when `APP_BASE_URL=https://gfxstudio.mixup.live`.
- Render infrastructure remains usable when canonical config is absent or malformed.
- Auth redirects strip hash fragments so access and refresh tokens are not echoed into new magic-link URLs.
- No query parameter is treated as a trusted origin or redirect target.
- Programmatic `history.pushState` navigation stays on the active browser origin because browsers cannot push cross-origin history states.

## Configuration Contract

Required hosted beta env:

```dotenv
APP_BASE_URL=https://gfxstudio.mixup.live
PUBLIC_APP_ENV=staging
AUTH_REQUIRED=true
BETA_INVITE_REQUIRED=true
PROJECT_PERSISTENCE_ENABLED=true
SUPABASE_URL=<private configured value>
SUPABASE_PUBLISHABLE_KEY=<private configured value>
SUPABASE_SECRET_KEY=<private service-role value>
RESEND_API_KEY=<server-only Resend key>
ACCESS_REQUEST_NOTIFY_ENABLED=true
ACCESS_REQUEST_NOTIFY_TO=beta@mixup.live
ACCESS_REQUEST_NOTIFY_FROM=GFX Studio <notifications@mixup.live>
```

Local development may keep:

```dotenv
APP_BASE_URL=http://localhost:8000
PUBLIC_APP_ENV=local
```

## Deployment Runbook

### A. Prerequisites

- Render service for GFX Studio is healthy on `https://gfx-studio.onrender.com`.
- Adam can access Render service settings.
- Adam can access Cloudflare DNS for `mixup.live`.
- Adam can access Supabase Auth URL configuration.
- Supabase Project persistence migrations, grants, and RLS are already applied.
- Resend sender `notifications@mixup.live` is verified.
- Current Render env can be edited without exposing values in the repo.
- OBS and Wirecast are available for browser-source verification before replacing production show sources.

### B. External Configuration Sequence

1. Render custom domain
   - Service: Render.
   - Area: GFX Studio service settings, Custom Domains.
   - Hostname: `gfxstudio.mixup.live`.
   - Target/value: Use the exact target displayed by Render for `gfxstudio.mixup.live`.
   - Why: Render must know to serve the app for the canonical beta hostname.
   - Verify: Render shows the custom domain as pending DNS or verified.
   - Undo: Remove `gfxstudio.mixup.live` from Render custom domains.

2. Cloudflare DNS
   - Service: Cloudflare.
   - Area: `mixup.live` DNS records.
   - Record type: Use the record type Render specifies for the custom domain, commonly `CNAME`.
   - Hostname/name: `gfxstudio`.
   - Target/value: Use the exact target displayed by Render for `gfxstudio.mixup.live`.
   - Why: DNS must route the canonical beta hostname to Render.
   - Verify: Cloudflare record exists and DNS resolves to the Render-provided target.
   - Undo: Delete or disable the `gfxstudio` DNS record.

3. Cloudflare proxy mode
   - Service: Cloudflare.
   - Area: DNS record for `gfxstudio`.
   - Proxy choice: Follow current Render custom-domain guidance for Cloudflare. If Render requires direct validation, set DNS-only until TLS is issued; enable proxy only after confirming Render supports it for this service.
   - Why: Incorrect proxy mode can block Render domain verification or TLS issuance.
   - Verify: Render custom domain verifies and `https://gfxstudio.mixup.live/api/health` returns `{"ok":true}`.
   - Undo: Return the record to DNS-only or remove it.

4. TLS issuance and verification
   - Service: Render and browser.
   - Setting: Render-managed certificate for `gfxstudio.mixup.live`.
   - Why: Supabase magic links and browser-source URLs require HTTPS.
   - Verify: Browser shows a valid certificate for `https://gfxstudio.mixup.live`.
   - Undo: Revert DNS/custom-domain setup and use the Render infrastructure URL.

5. Supabase Site URL
   - Service: Supabase.
   - Area: Authentication URL configuration.
   - Value: `https://gfxstudio.mixup.live`.
   - Why: Supabase should treat the canonical beta domain as the primary auth return site.
   - Verify: New magic links return to `https://gfxstudio.mixup.live`.
   - Undo: Restore the previous Site URL if canonical auth fails.

6. Supabase redirect allow-list
   - Service: Supabase.
   - Area: Authentication redirect URLs.
   - Add: `https://gfxstudio.mixup.live/*`.
   - Keep temporarily: `https://gfx-studio.onrender.com/*`.
   - Keep local if used: `http://localhost:8000/*` or the exact local dev origin.
   - Why: Canonical beta, Render rollback, and local dev callbacks need explicit allow-list coverage.
   - Verify: Magic-link callback succeeds on the canonical domain and still works on the Render rollback URL if tested.
   - Undo: Remove canonical entry and restore the previous allow-list.

7. Render environment variables
   - Service: Render.
   - Area: Environment.
   - Set: `APP_BASE_URL=https://gfxstudio.mixup.live`.
   - Keep: existing auth, invite, persistence, Supabase, and Resend env values.
   - Why: Repository-side origin policy uses this as the explicit canonical user-facing URL.
   - Verify: `https://gfxstudio.mixup.live/api/auth/config` returns `publicAppBaseUrl: "https://gfxstudio.mixup.live"`.
   - Undo: Set `APP_BASE_URL` back to the previous Render value or localhost fallback, then redeploy.

8. Redeploy
   - Service: Render.
   - Action: Redeploy the current main build after env changes.
   - Why: The Node process must read the updated env.
   - Verify: `/api/health` and `/api/auth/config` pass on the canonical host.
   - Undo: Redeploy the previous known-good commit or use the Render infrastructure URL.

9. Application verification
   - Service: Browser.
   - URL: `https://gfxstudio.mixup.live`.
   - Why: Confirm app, auth, persistence, and links operate on canonical beta.
   - Verify: Complete the verification matrix below.
   - Undo: Direct testers back to `https://gfx-studio.onrender.com` while reverting config.

10. OBS verification
    - Service: OBS Browser Source.
    - URL: canonical Output URL generated by GFX Studio.
    - Why: Output redirects are intentionally not forced until browser-source verification passes.
    - Verify: Program renders, refresh/reconnect works, and no app chrome appears.
    - Undo: Use the previous Render-host Output URL.

11. Wirecast verification
    - Service: Wirecast browser/web source.
    - URL: canonical Output URL generated by GFX Studio.
    - Why: Wirecast may differ from OBS in redirect, TLS, or web-source handling.
    - Verify: Program renders, refresh/reconnect works, and no app chrome appears.
    - Undo: Use the previous Render-host Output URL.

### C. Verification Matrix

- Canonical application URL: `https://gfxstudio.mixup.live` loads the auth gate.
- Render infrastructure URL: `https://gfx-studio.onrender.com` still loads for verification and rollback.
- Auth gate: copy remains invite-aware and does not expose server config.
- Magic-link request: redirects are issued for `https://gfxstudio.mixup.live` when `APP_BASE_URL` is canonical.
- Magic-link callback: invited user lands signed in and token fragments are cleaned from the URL.
- Invite sign-in: invited user reaches Home.
- Request Access: generic success appears and Resend notification still sends when configured.
- Project list: Home loads owned saved Shows.
- Project creation: Create New Show creates an owned Supabase Project row.
- Project save: Save Show persists authoring state and current Show name.
- Reload: saved authoring state survives browser refresh.
- Sign-out and sign-in: saved Shows remain available.
- Designer: editing and explicit Save Show still work.
- Operator: Preview and Program start clear after reopen.
- Preview: Load Preview remains runtime only.
- Program output: Take updates Program and Output.
- OBS browser source: canonical Output URL renders Program only, with no chrome.
- Wirecast browser/web source: canonical Output URL renders Program only, with no chrome.
- Browser refresh: canonical Home/Designer/Operator refreshes do not flash stale local authoring.
- Output reconnect: canonical Output reconnects to the same session route.
- Existing Render-host access: Render URL remains usable and is not forcibly redirected.
- Local development: `npm start` local origin remains active and local auth redirects do not become production URLs.

### D. Rollback

1. OBS/Wirecast browser-source URLs
   - Switch any browser sources back to their previous `https://gfx-studio.onrender.com/?view=output&session=...` URLs.
   - This preserves output route identity and authored Projects.

2. Render environment
   - Set `APP_BASE_URL` back to the previous value or a safe non-canonical value.
   - Redeploy so the Node process reads the rollback env.

3. Supabase URL configuration
   - Restore the previous Site URL if canonical callbacks fail.
   - Keep the Render redirect allow-list entry during rollback.

4. Cloudflare DNS
   - Disable proxy or remove the `gfxstudio` record if DNS/TLS is the issue.

5. Render custom domain
   - Remove the custom domain only after testers and browser sources are back on the Render infrastructure URL.

6. Application deployment
   - If repository behavior must roll back, deploy the previous known-good commit.
   - Do not delete Supabase Project rows; rollback should preserve authored Projects.

## Local Smoke

```bash
npm start
```

Use the local URL printed or implied by the server, commonly `http://localhost:8000`.

- Confirm `http://localhost:8000/api/health` returns `{"ok":true}`.
- Confirm `/api/auth/config` does not expose server-only values.
- Confirm local links keep `http://localhost:8000`.
- With local auth env configured, request a magic link and confirm the redirect target keeps the local origin.
- Confirm `/?view=output&session=local-smoke` remains chrome-free.

## Security Notes

- `APP_BASE_URL` is public and must contain only the intended app origin.
- `SUPABASE_SECRET_KEY`, `RESEND_API_KEY`, bearer tokens, cookies, and magic-link URLs remain server-only.
- The app does not trust query-string return URLs as canonical origins.
- Auth redirect helpers strip hash fragments before sending a new magic-link request.
- Render direct access remains available; there is no automatic Output redirect in this pass.

## Non-Goals

- No Render, Cloudflare, Supabase, or DNS changes.
- No forced Output redirects.
- No Output token implementation.
- No Project ownership changes.
- No Operator redesign, Send to Show, multiple outputs, storage providers, billing, Sports Pack, Alisa, or OGraf.
