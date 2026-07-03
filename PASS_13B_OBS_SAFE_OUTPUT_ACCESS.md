# Pass 13B — OBS-Safe Output Access

## Summary

Oscar's first private-preview feedback surfaced a core livestream blocker: the authenticated Output URL worked in the same signed-in browser session, but OBS Browser Source does not share that session or its cookies. OBS therefore saw the private-preview auth gate instead of the clean graphics output.

This pass makes `?view=output` an OBS-safe render-only route while keeping Home, Designer, Operator, Supabase invite checks, request access, and Project persistence boundaries unchanged.

## Product Thesis

Canva for editing. Deko for operating.

Output is the encoder-facing renderer. It must stay clean, chrome-free, and practical for OBS, Wirecast, vMix, and similar browser-source workflows.

## What Changed

- `view=output` can mount the clean Output surface without first rendering the private-preview auth gate.
- The bypass is limited to Output mode.
- Designer, Operator, and Home remain protected when `AUTH_REQUIRED=true`.
- `/api/beta-invites/check` remains bearer-token protected.
- `/api/projects` remains protected/disabled.
- Request Access behavior remains non-enumerating.
- Project persistence remains disabled.

This OBS-safe exception does not bypass Designer, Operator, Home, API routes, invite checks, or Project persistence.

## Why Output Is Public In This Pass

OBS Browser Source cannot complete the interactive magic-link auth flow or reuse the tester's normal browser session. Requiring the same auth gate for Output blocks the main broadcast workflow.

For the current private preview, Output is a render-only surface. It does not expose the app shell, auth controls, invite status, project lists, admin controls, or persistence APIs.

## Boundaries Preserved

- No full app access is granted through Output.
- No API route is made public.
- No invite list or invite row data is exposed.
- No auth state is exposed in Output.
- No Supabase keys, tokens, tester emails, cookies, project refs, or magic-link URLs are added to the route.
- No Project persistence is enabled.

## Local Smoke Checklist

1. Start local server with private env values:

   ```bash
   node --env-file=.env server.js
   ```

2. Open normal unauthenticated app route:

   ```txt
   http://localhost:8000/?session=auth-smoke&reset=1
   ```

   Expected: private-preview auth gate appears.

3. Open unauthenticated Output route:

   ```txt
   http://localhost:8000/?view=output&session=preview
   ```

   Expected: clean Output surface appears with no auth gate, sign-in form, request-access form, gateway copy, or app chrome.

4. Add the local Output URL to OBS Browser Source if available.

   Expected: OBS shows clean Output, not the auth gate.

5. Confirm API boundaries:

   - `/api/beta-invites/check` without bearer token returns `401`.
   - `/api/projects` remains protected/disabled.

## Hosted Smoke Checklist

- Normal hosted app route shows the private-preview auth gate for unauthenticated users.
- Hosted `?view=output&session=...` renders clean Output without auth UI.
- Home / Designer / Operator remain invite-gated for app access.
- Output remains chrome-free.
- Program graphic appears in Output for the requested session.
- Request Access still creates pending requests without revealing invite status.
- Pending and revoked users cannot enter app surfaces.
- Invited users can enter app surfaces.
- `/api/beta-invites/check` without bearer token remains `401`.
- `/api/projects` remains disabled/protected.

## Security Caveat

Public render-only Output links are acceptable for this controlled preview, but they are not a complete long-term access model. Before wider release, consider signed Output links, per-show output tokens, expiring renderer URLs, or a separate output access policy that does not require interactive browser login.

## Not Implemented

- Signed Output links.
- Output tokens.
- Project persistence.
- Invite admin UI.
- Safe margins.
- Undo.
- OBS-specific UI.
- Any change to Supabase keys, policies, or secrets.

## Final Recommendation

Keep Output publicly renderable for OBS compatibility during private preview, but treat signed or scoped Output links as a pre-wider-beta security follow-up.
