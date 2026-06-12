# Pass 11I - Deployment Readiness and Online Staging Plan

## Summary

GFX Studio is close to an online staging or public-preview deployment, but the deployment shape must respect the current local session/server architecture. The app is not a static-only bundle today. It uses a Node server to serve frontend files and provide shared session transport for Designer, Operator, Output, and multi-window workflows.

The recommended first staging target is a single Node web service that serves the app and the current session API together. This keeps deployment simple while preserving the working Home / Design / Operate / Output flow.

This pass does not deploy the app and does not implement persistence, authentication, accounts, workspaces, billing, production storage, real templates/widgets, OGraf, AI, or GitHub sprint setup.

## Current Runtime Shape

The current app runs from `npm start`, which executes:

```bash
node server.js
```

`server.js` currently:

- serves static frontend files from the repo root, including `index.html`, CSS, and JavaScript modules
- exposes `GET /api/health`
- exposes session endpoints under `/api/sessions/:sessionId`
- supports `GET /api/sessions/:sessionId`
- supports `PATCH /api/sessions/:sessionId/state`
- supports `POST /api/sessions/:sessionId/actions`
- supports `POST /api/sessions/:sessionId/reset`
- exposes `GET /api/sessions/:sessionId/events` as a Server-Sent Events stream
- keeps server session state in process memory using `Map`
- listens on `0.0.0.0`
- uses `process.env.PORT` when provided and falls back to port `8000`

`session-store.js` currently:

- hydrates from `/api/sessions/:sessionId`
- writes local mutations back to `/api/sessions/:sessionId/state`
- dispatches actions through `/api/sessions/:sessionId/actions`
- listens for remote session updates with `EventSource`
- falls back to polling if EventSource is unavailable
- uses browser `localStorage` as a client-side cache for the current session id

`router.js` currently:

- supports `?view=gateway`, `?view=home`, `?view=designer`, `?view=operator`, and `?view=output`
- maps `home` to the internal `gateway` view
- isolates working state by `session` query parameter

The local Home multi-Show list is an in-memory browser-session rehearsal model. It is not written to durable storage. Current `.gfxproject.json` import/export is the explicit keep-your-work path.

## Recommended First Staging Shape

Use a single Node web service serving both:

- the frontend application
- the current session API and SSE transport

This is the safest first staging shape because:

- the frontend expects same-origin `/api/sessions/...` endpoints
- Designer, Operator, and Output can share a `session` id through the same server process
- Server-Sent Events are already implemented
- `PORT` is already supported for hosting platforms
- no separate API service, database, or storage layer exists yet
- static-only hosting would lose the current shared session transport

Static-only hosting is not recommended for the first staging deployment unless the session transport is rewritten or separated. Cloudflare Pages-style static hosting may become useful later if the frontend and session API are split deliberately.

## Dev / Staging / Production

### Local Dev

- URL intent: `http://localhost:8000`
- Runtime: `npm start`
- Persistence expectation: no durable server persistence; browser cache and in-memory server state only
- Auth expectation: none
- Data durability expectation: export `.gfxproject.json` to keep work
- Users: local developer and manual smoke testers

### Staging / Public Preview

- URL intent: hosted public or semi-public preview URL
- Runtime: single Node web service
- Persistence expectation: no durable server persistence
- Auth expectation: none unless a separate access gate is explicitly added later
- Data durability expectation: in-memory/server-process state can disappear; users must export `.gfxproject.json`
- Users: internal demos, trusted collaborators, and carefully briefed preview testers

Staging should be treated as a workflow demo and product-shape preview, not a production tool for real shows.

### Eventual Production

- URL intent: stable product domain
- Runtime: likely frontend plus durable backend APIs
- Persistence expectation: durable project/show storage
- Auth expectation: accounts, workspaces, and roles after deliberate architecture
- Data durability expectation: user projects/assets persist safely
- Users: beta and eventually paying customers

Production architecture is not part of this pass.

## Safe-To-Expose Boundaries

Safe for first staging/public-preview:

- Home / Shows entry surface
- Designer checkpoint surface
- Operator checkpoint surface
- Program-only Output
- session-id-based demos
- `.gfxproject.json` import/export
- in-memory session rehearsal

Important boundaries:

- no user accounts exist
- no production persistence, auth, accounts, workspaces, billing, or production asset storage exists yet
- no private customer files should be trusted to staging
- no sensitive production data should be uploaded
- in-memory server data can disappear on restart
- local browser cache can be cleared by the user/browser
- `.gfxproject.json` export is the current durable handoff
- staging is not a beta promise
- staging should not be used to operate production shows

## Not Implemented Yet

The following remain deliberately unimplemented:

- durable persistence
- autosave/localStorage project persistence
- database storage
- production asset storage
- authentication
- accounts
- workspaces
- teams
- roles
- billing
- real templates/widgets
- sports widgets
- chat widgets
- leaderboards/goals
- animation runtime
- Active Design Show / Active Live Show split
- Operator Include in Show filtering
- Designer multi-select
- Fast Access Key assignment system
- OGraf import/export
- AI graphics generation
- deployment automation
- GitHub sprint board setup

## Staging Smoke Checklist

Run this checklist against any deployed preview URL:

- Home loads at `?view=home&session=staging-smoke`
- Gateway alias loads at `?view=gateway&session=staging-smoke`
- Designer loads at `?view=designer&session=staging-smoke`
- Operator loads at `?view=operator&session=staging-smoke`
- Output loads at `?view=output&session=staging-smoke`
- Create New Show works
- Blank Show template creates a new local Show
- Import Show accepts a `.gfxproject.json` file
- Export Show downloads a `.gfxproject.json` file
- Designer can create Text, Rectangle, and Image layers
- Designer can edit fill, opacity, stroke, text, rotation, and Shape Skew X
- Operator can add a graphic to Sequence
- Operator can Load a Sequence row to Preview
- Operator can Take Preview to Program
- Output remains chrome-free
- Output changes only when Program changes
- Preview changes do not change Output
- Clear Program / Clear Both blank Output
- Refresh loss and restart loss are understood until persistence is scoped
- two browser windows with the same `session` id share updates
- different `session` ids do not collide under current architecture
- no archive files are changed in the repo

## Environment Variables and Secrets

Current required environment variables:

- none

Current optional environment variables:

- `PORT`: server port, defaults to `8000`

Current secrets:

- none

Do not add AI keys, storage credentials, database URLs, auth secrets, or billing credentials until those systems are explicitly scoped.

## Hosting Implications

The current app should run on a host that supports:

- Node HTTP services
- long-lived HTTP responses for Server-Sent Events
- same-origin static files and `/api` endpoints
- one process or sticky routing for a given session if multiple instances are used
- assigned port through `PORT`

Single-process staging is simplest. Multi-instance staging without shared storage or sticky sessions can split sessions across processes and cause confusing state loss. Serverless/static-only environments are risky for the current session transport.

## Open Questions

- Which deployment target should host the first staging/public-preview URL?
- Should staging be public, unlisted, or protected by a simple access gate later?
- Which domain or subdomain should be used?
- Are current `session` ids enough isolation for public-preview demos?
- Should staging disable or limit image uploads before production asset storage exists?
- What data retention expectations should be shown to testers?
- What logging/error visibility is enough for the first public preview?
- Should SSE be monitored explicitly on the chosen host?
- When should an Active Design Show / Active Live Show split be planned?
- When should durable persistence begin after staging smoke?

## Final Recommendation

Deploy the first online staging/public preview as a single Node web service running `npm start`. Keep copy and tester guidance explicit: the app is a preview shell with session-local work, no auth, no durable persistence, and `.gfxproject.json` export as the keep-your-work path.

Do not pursue static-only hosting for the first staging pass unless the session API is split out deliberately. Do not add backend persistence, accounts, workspaces, billing, OGraf, AI, or real template/widget systems as part of deployment readiness.
