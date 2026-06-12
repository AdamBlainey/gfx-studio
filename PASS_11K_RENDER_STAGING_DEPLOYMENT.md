# Pass 11K - Render Staging Deployment

## Summary

GFX Studio now has a first Render staging/public-preview deployment.

This deployment is a hosted preview for rehearsing the current Home, Designer, Operator, and Output flows on a real URL. It is not production infrastructure and does not add persistence, auth, accounts, workspaces, billing, backend storage, object storage, AI, OGraf, sports widgets, animation runtime, or production deployment architecture.

The durable keep-work path remains explicit `.gfxproject.json` export/import.

## Live Staging URL

- Staging URL: `https://gfx-studio.onrender.com`
- Health check: `https://gfx-studio.onrender.com/api/health`

The service is expected to cold-start on Render's free tier. First requests after inactivity may be delayed by 50+ seconds.

## Render Deployment Details

Observed Render deployment facts:

- Render deployed commit: `7ec234b7d176198d8a19efc8f44889265e50af64`
- Commit message: `Add Render staging prep`
- Node.js runtime observed in Render logs: `24.14.1`
- Build/install: `npm install` completed successfully
- Start command: `npm start`
- Runtime command: `node server.js`
- Server log: listening on `http://localhost:10000`
- Service status: live
- Health path: `/api/health`
- Render supplied `PORT`
- Render defaulted `WEB_CONCURRENCY=1`
- Render warning: free instance spins down with inactivity and may delay requests by 50+ seconds

No `render.yaml` was added for this deployment record. No package `engines` field was added in this pass because the deployed service already ran successfully and the Node version is recorded as an observed staging fact, not a product runtime contract.

## Expected Staging Behavior

Staging should behave like the current local Node-served preview shell:

- Home/Gateway loads on `/?view=home` and `/?view=gateway`
- Designer loads on `/?view=designer`
- Operator loads on `/?view=operator`
- Output loads on `/?view=output`
- frontend, session API, and Server-Sent Events remain same-origin
- Output remains Program-only and UI-free
- Designer edits do not change Output
- Preview changes do not change Output
- Program changes drive Output
- explicit `.gfxproject.json` export/import remains the way to keep work

Expected staging limitations:

- no durable persistence
- no localStorage autosave
- no backend database
- no object storage
- no auth, accounts, workspaces, teams, or billing
- no production asset safety guarantees
- sessions can be lost on service restart, deploy, sleep recovery, or instance replacement
- Home multi-Show drafts remain temporary and browser/session-local
- staging should not be used for production shows or sensitive customer assets

## Smoke Checklist

Minimum deployment smoke:

- `GET /api/health` returns `{"ok":true}`
- Home route loads on the public URL
- `GET /api/sessions/:sessionId` returns session JSON
- Output route loads with no app chrome
- Designer route loads
- Operator route loads
- Create New Show works
- Blank Show template works
- Import Show accepts `.gfxproject.json`
- Export Show downloads `.gfxproject.json`
- Designer can create common layers
- Operator can add a graphic to Sequence
- Operator can Load to Preview and Take to Program
- Output changes only when Program changes
- two windows with the same session id share updates
- different session ids do not collide
- cold start behavior is understood
- service restart/sleep state loss is understood

## Smoke Results

Verified on `https://gfx-studio.onrender.com`:

- `/api/health`: PASS. Returned `{"ok":true}`.
- Home route: PASS. `/?view=home&session=render-smoke&reset=1` returned HTTP 200.
- Session API: PASS. `/api/sessions/render-smoke` returned JSON session state.
- Browser Home route: PASS. `/?view=home&session=render-smoke-browser&reset=1` rendered `body.view-gateway` with a Gateway root and Home/Show copy.
- Browser Output route: PASS. `/?view=output&session=render-smoke-browser` rendered `body.view-output` with an Output root and no `.app-topbar` or `.surface-nav`.

Manual verification required before treating staging as beta-ready:

- Designer route full interaction smoke
- Operator route full interaction smoke
- Create New Show
- Blank Show template
- Import Show
- Export Show
- Designer create/edit layer workflow
- Operator Sequence, Load, Take, Swap, Clear workflow
- two-window Server-Sent Events behavior
- different-session non-collision behavior
- cold-start tester messaging

## Final Recommendation

Keep Render staging as the public preview target for current workflow demos and pre-beta rehearsal.

Use it to validate routing, hosted session transport, Home/Show language, Designer editing, Operator live control, and Program-only Output. Keep `.gfxproject.json` export visible as the keep-work path, and do not present staging as durable production software until persistence, auth, storage, and deployment architecture are explicitly designed.
