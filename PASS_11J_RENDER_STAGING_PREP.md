# Pass 11J - Render Staging Prep

## Summary

This pass prepares GFX Studio for a first Render staging/public-preview deployment as a single Node web service.

The repo already has the runtime pieces Render needs for a simple web service:

- `npm start` runs `node server.js`
- `server.js` listens on `process.env.PORT` with fallback `8000`
- `server.js` binds to `0.0.0.0`
- `/api/health` returns a simple JSON health response
- the same Node service serves frontend files and `/api/sessions` state transport
- Server-Sent Events are available at `/api/sessions/:sessionId/events`
- no required secrets or environment variables exist

This pass does not deploy the app and does not add persistence, auth, storage, accounts, workspaces, billing, real templates/widgets, AI, OGraf, or production infrastructure.

## Why Render / Single Node Service

Render is a good first staging target because it can host a GitHub-connected Node Web Service with low operations overhead.

A single Node service is the safest first staging shape because it:

- matches the current `npm start` runtime
- preserves same-origin frontend, API, and SSE behavior
- avoids a premature static frontend plus API split
- avoids designing storage/auth/deployment architecture before the product needs it
- lets the current Home / Design / Operate / Output flows be tested on a real URL
- supports the current `PORT` environment variable convention

Cloudflare Pages can remain the right home for `mixup.live/gfx-studio/` as a landing page or marketing entry. The GFX Studio app itself currently needs Node-hosted session transport and is not static-only.

## Expected Render Service Settings

Recommended first Render setup:

- Service type: Web Service
- Environment: Node
- Repository: GitHub repo connected to GFX Studio
- Branch: `main`
- Build command: Render default or `npm install`
- Start command: `npm start`
- Health check path: `/api/health`
- Environment variables: none required
- `PORT`: supplied by Render
- Region: choose the closest reasonable region
- Instance: free or lowest-cost staging instance if available
- Auto-deploy: acceptable for staging if Adam wants main pushes to deploy automatically

Do not add secrets for this pass. Do not configure databases, object storage, auth providers, billing providers, or AI keys.

## Staging URL Placeholders

Use placeholders until the actual Render service exists:

- `https://<render-service>.onrender.com`
- later custom app domain if needed

The MixUp landing page can later link to the Render app URL once staging has passed smoke.

## Render YAML Decision

No `render.yaml` is added in this pass.

Reason:

- the first deployment is expected to be created through Render UI or GitHub deploy setup
- current settings are simple enough to document directly
- avoiding `render.yaml` keeps the repo from overcommitting service names, regions, plans, or auto-deploy behavior too early
- no secrets or infrastructure resources are needed

If Render setup stabilizes, a later pass can add a minimal `render.yaml` with one web service, `npm start`, and `/api/health`.

## Known Staging Limitations

Render staging should be treated as a workflow preview, not production.

Known limitations:

- free services may sleep
- cold starts may delay the first request
- in-memory server state is lost on restart, deploy, sleep recovery, or instance replacement
- browser cache can be cleared
- Home multi-Show state is a local/in-memory rehearsal model
- `.gfxproject.json` export is the current keep-your-work path
- multiple instances require shared storage or sticky sessions; avoid multi-instance for first staging
- no private customer assets should be uploaded
- no production shows should be operated from staging
- no beta promise should be made until limitations are understood

## Render Smoke Checklist

After Render creates the preview URL, run:

- `GET https://<render-service>.onrender.com/api/health` returns `{"ok":true}`
- `https://<render-service>.onrender.com/?view=home&session=render-smoke&reset=1` loads Home
- `https://<render-service>.onrender.com/?view=designer&session=render-smoke` loads Designer
- `https://<render-service>.onrender.com/?view=operator&session=render-smoke` loads Operator
- `https://<render-service>.onrender.com/?view=output&session=render-smoke` loads Output with no chrome
- `GET /api/sessions/render-smoke` returns session state
- Create New Show works
- Blank Show template creates a local Show
- Import Show accepts `.gfxproject.json`
- Export Show downloads `.gfxproject.json`
- Operator can add a graphic to Sequence
- Operator can Load to Preview
- Operator can Take to Program
- Output changes only when Program changes
- two browser windows with `session=render-smoke` receive same-session updates
- a different `session=render-smoke-other` does not collide
- cold start wake-up is acceptable for staging expectations
- restart/sleep state loss is understood and documented to testers

## Rollback / Removal

If staging misbehaves:

- disable auto-deploys in Render
- disconnect the Render service from GitHub
- delete the Render service if needed
- remove or hide any MixUp landing-page CTA that points to staging

No production data is expected in this staging pass, so rollback should be operationally simple.

## Final Recommendation

Use Render for the first online staging/public-preview app deployment as a single Node Web Service.

Configure it through Render UI or GitHub deploy setup first. Use `npm start`, `/api/health`, `main`, and no required environment variables. Keep the app clearly labeled as a preview with temporary/session-local data and `.gfxproject.json` export as the durable path.
