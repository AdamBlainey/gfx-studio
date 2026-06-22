# GFX Studio Release Notes

Current preview page: [mixup.live/gfx-studio](https://mixup.live/gfx-studio/)

Release notes target: [mixup.live/gfx-studio/release-notes](https://mixup.live/gfx-studio/release-notes/)

Studio preview: [gfx-studio.onrender.com](https://gfx-studio.onrender.com)

Export `.gfxproject.json` files to keep your work.

## Current Preview - Trusted Preview Stabilization

GFX Studio is now available as a public/trusted preview for browser-based broadcast graphics workflows. This preview focuses on proving the core Designer -> Operator -> Output loop before production accounts and persistence are enabled.

GFX Studio combines Canva-style graphic design, Deko-style live operation, and clean browser output for OBS, Wirecast, vMix, and similar tools.

## What's New

- **Three-surface workflow:** Create in Designer, operate with Preview and Program in Operator, and send a clean Program-only Output to broadcast software.
- **Home and Show entry:** Start, import, rename, duplicate, export, and open session-local Shows from the Home surface.
- **Designer graphic creation:** Build saved graphics with text, image, rectangle, strip, pill, badge, and star layers.
- **Image and layer tools:** Upload and reuse images through the Image Bin, edit text directly on the canvas, and reorder, copy, paste, rotate, skew, style, or delete layers.
- **Operator Preview/Program workflow:** Build a Sequence, load graphics to Preview, then use Next, Take, Swap, and clear controls while keeping Program isolated.
- **Clean Program output:** Output is chrome-free and changes only when Program changes.
- **Manual Show portability:** Import and export `.gfxproject.json` files as the current keep-work path.
- **Responsive Designer improvements:** The Designer layout has been hardened for common desktop viewport sizes and zoom levels following trusted-preview feedback.
- **Beta access groundwork:** Auth and invite-gating groundwork is being tested locally before wider beta access. Public preview remains export-based.

## Current Limitations

- Work is temporary and session-local unless it is exported.
- Export a `.gfxproject.json` file to keep work between sessions.
- No production cloud project saving is available yet; Project persistence remains disabled.
- Billing, teams, workspaces, and production asset storage are not available yet.
- This preview should not be used for critical production shows.
- The public preview runs on staging infrastructure and may sleep, restart, or take time to wake.

## Recent Internal Milestones

- The Render staging preview has been deployed and smoke-tested across Home, Designer, Operator, and Output.
- The Home/Gateway surface now provides a clearer local Show entry workflow.
- The Designer responsive layout was improved based on trusted-preview feedback.
- Supabase magic-link auth and invite allowlist behavior are being tested locally as groundwork for controlled beta access.
- Project persistence remains disabled until invite, row-level security, and persistence smoke tests pass.

## Coming Next

- Live invite allowlist smoke testing.
- Account-owned Shows only after Project persistence and row-level security smoke tests pass.
- Continued trusted-tester feedback and workflow hardening.
- More live graphics modules guided by broadcaster and streamer feedback.
- Further Operator workflow improvements for fast, confident live use.

Advanced roadmap areas such as comments, multi-output, WebM/video support, NDI, OGraf export, and assigned Fast Access Keys are not part of the current preview release.
