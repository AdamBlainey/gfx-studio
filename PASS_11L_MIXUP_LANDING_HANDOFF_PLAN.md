# Pass 11L - MixUp Landing Page CTA Handoff Plan

## Summary

The MixUp landing page at `https://mixup.live/gfx-studio/` should act as the marketing and entry page for GFX Studio.

The product app currently lives at `https://gfx-studio.onrender.com`.

This pass prepares copy, CTA, and safety guidance for handing visitors from the Cloudflare-hosted landing page to the Render-hosted staging app. It does not implement auth, accounts, persistence, billing, telemetry, production storage, app behavior changes, Render config changes, OGraf, AI, templates, widgets, or landing-page code.

## Current Staging App

- App URL: `https://gfx-studio.onrender.com`
- Health URL: `https://gfx-studio.onrender.com/api/health`
- Host: Render staging/public-preview
- Runtime shape: Node-served app, not static-only
- Start command: `npm start`
- Server command: `node server.js`
- Frontend, `/api/sessions`, and Server-Sent Events are same-origin on Render
- Free instance cold starts are expected
- Current data is temporary and session-local
- Export `.gfxproject.json` files to keep Shows

The current staging app is suitable for internal demos and trusted preview, not broad production traffic.

## Landing Page Role

The landing page should:

- explain what GFX Studio is
- position the product clearly
- show beta/preview status honestly
- provide a CTA into the Render-hosted app when access posture allows it
- avoid implying production persistence, auth, accounts, workspaces, billing, or production-safe asset storage

The landing page should not become a login shell until auth exists. It should not promise that work is durable unless the copy also clearly tells testers to export `.gfxproject.json` files.

## Recommended CTA Language

Safe CTA options:

1. `Open Studio Preview`
2. `Launch GFX Studio Preview`
3. `Try the Staging Preview`

Recommended CTA:

`Open Studio Preview`

Reason: it is short, user-facing, and clear that the link opens a preview build rather than a production app.

Avoid:

- `Log in`
- `Sign up`
- `Start for free`
- `Use in production`
- `Create your account`

These imply auth, accounts, billing, production readiness, or persistence that do not exist yet.

## Landing Page Copy Direction

Recommended hero headline:

`Design broadcast graphics. Operate them live.`

Recommended subhead:

`GFX Studio is a browser-based graphics studio for lower thirds, live show graphics, and clean output into OBS, Wirecast, vMix, and other production tools.`

Recommended primary CTA:

`Open Studio Preview`

Recommended secondary safety note:

`Preview build: work is session-local for now. Export .gfxproject.json files to keep your Shows.`

Recommended small preview disclaimer:

`This staging preview is for demos and trusted testing. Persistence, accounts, billing, and production asset storage are not implemented yet.`

The copy should preserve the product positioning:

- browser-based broadcast graphics studio
- Canva-style design
- Deko-style live operation
- clean browser output for OBS, Wirecast, vMix, and similar tools
- preview/staging, not production-ready

## CTA Target

Candidate target:

`https://gfx-studio.onrender.com/?view=home&session=preview`

Tradeoff:

- a shared `preview` session is simple and memorable
- a shared `preview` session can collide if multiple people use it
- the landing page should eventually generate unique sessions, route users through an access gate, or rely on login once auth exists
- broad public visitors should not all enter the same session without a deliberate access decision

Recommendation for now:

- do not put the CTA live for broad public traffic until Adam decides access posture
- for private beta or trusted testers, use a direct staging link or a unique session id per tester
- if a public CTA is temporarily needed, use preview/staging copy and make session-local limitations highly visible

Safer trusted-tester examples:

- `https://gfx-studio.onrender.com/?view=home&session=preview-adam`
- `https://gfx-studio.onrender.com/?view=home&session=preview-h2r`
- `https://gfx-studio.onrender.com/?view=home&session=preview-will`

## Login / Auth Note

Login should not be shown until auth exists.

Future login likely belongs either:

- inside the app Home surface
- before Home as an access gate
- on the landing page as `Sign in` / `Join Beta` after issue `#40` is planned

Until then, landing-page CTAs should use preview language, not login or signup language.

## Beta Readiness Note

Current staging is suitable for:

- internal demos
- trusted preview links
- workflow review
- visual QA
- pre-beta rehearsal

It is not yet beta-ready until:

- full staging smoke passes
- tester guidance is written
- access posture is decided
- telemetry decision is made
- session isolation expectations are clear
- data-loss expectations are clear

## Future Copy Update After Will / H2R Feedback

Future discovery-informed positioning can emphasize:

- designed graphics plus live operation
- lower-third workflows
- real-time text corrections
- future social/comment highlighting
- future hardware/operator integration

Do not overpromise features that are not implemented. Social/comment highlighting, hardware integration, sports widgets, chat widgets, leaderboards, goals, animation runtime, OGraf, AI generation, auth, and persistence remain future work until explicitly scoped.

## Handoff Checklist

Before updating `https://mixup.live/gfx-studio/`:

- confirm `https://gfx-studio.onrender.com/api/health` returns `{"ok":true}`
- confirm the target URL opens Home
- confirm Output remains chrome-free and Program-only
- use preview/staging CTA language
- avoid login/signup/account language
- include the `.gfxproject.json` export safety note
- avoid production-ready claims
- decide whether the CTA is broad public, private beta, or internal-only
- decide whether to use a shared session id or tester-specific session ids

## What Not To Implement Yet

Do not implement:

- auth or login
- account creation
- workspaces
- persistence
- billing or Stripe
- telemetry
- AI generation
- OGraf
- template/widget features
- Render config changes
- production storage
- app behavior changes
- archive changes

## Final Recommendation

Use `Open Studio Preview` as the CTA language.

Keep MixUp as the marketing and product-positioning entry page. Link to Render only with clear preview/staging language and a visible `.gfxproject.json` keep-work note. Do not present the CTA as login, signup, or production access until auth, persistence, and access posture are deliberately planned.
