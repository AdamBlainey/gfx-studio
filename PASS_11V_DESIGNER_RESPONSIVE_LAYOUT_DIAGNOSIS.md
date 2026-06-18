# Pass 11V - Designer Responsive Layout Diagnosis

## Summary

Oscar's trusted-preview feedback reveals a likely responsive layout bug in the Designer surface at common desktop viewport heights and zoom levels. This pass diagnoses the likely cause and proposes a fix plan without changing layout yet.

This pass does not implement CSS/layout changes, canvas scaling changes, app behavior changes, auth, Supabase, persistence, telemetry, OGraf, comments/social, NDI, WebM/video support, multi-output, Fast Access Key assignment, landing page changes, Render config changes, or archive changes.

## Problem Statement

The current Designer UI does not reliably fit available viewport space at:

- 1280x800 Windows Edge VM
- 1920x1080 Mac Chrome at 100% zoom
- 1080p monitors with 16:9 and 21:9 aspect ratios
- browser zoom levels around 90-110%

Symptoms:

- context toolbar compression/overlap
- Size control appears missing or crowded
- bottom/lower progress or graphics area not visible
- Designer suffers before Operator/Output because it has the densest UI

Oscar's screenshots and follow-up suggest this is likely not bad `.gfxproject.json`. It is more likely a responsive layout / viewport-fit issue.

## Trusted-Preview Target Viewport Support

Minimum desktop targets for trusted preview:

- 1280x800 at 100% zoom
- 1366x768 at 100% zoom
- 1440x900 at 100% zoom
- 1920x1080 at 100% zoom
- 1920x1080 at 90% and 110% zoom
- 21:9 ultrawide with 1080px height

Clarifications:

- Mobile is not required yet.
- Tablet is not required yet.
- The app can require desktop browser.
- Common desktop/laptop sizes must not hide core controls.

## Layout Audit

### App Shell

Findings from `surfaces.css`:

- `body.view-designer` uses `overflow: hidden`.
- `.app-shell` uses `grid-template-rows: 58px 1fr`, `width: 100vw`, and `height: 100vh`.
- The top app nav consumes a fixed 58px row.
- Page-level scrolling is suppressed, so any unreachable inner content must be handled by inner scroll regions.

Risk:

If the Designer surface does not fit inside the remaining `1fr` row, the page itself cannot rescue the user with normal browser scroll.

### Designer Shell

Findings:

- `.designer-workspace` is a two-column grid: `320px 1fr`.
- `.surface-sidebar` has independent `overflow: auto`.
- `.canvas-workspace` is a vertical flex column with `padding: 20px 24px`, `gap: 10px`, `overflow: auto`, `align-items: center`, and `justify-content: flex-start`.
- `.designer-stage-area` uses `flex: 0 1 auto`, not a strong fill-and-shrink slot.
- `.designer-graphics-tray` is `flex: 0 0 auto`.

Risk:

The center area can become a tall stack of toolbar + stage + graphics tray. The stage can remain too large, the tray remains fixed in flow, and the parent scroll may be the only way to reach the bottom. At low heights this can make the graphics tray or lower status area feel missing.

### Context Toolbar

Findings:

- `.designer-context-toolbar` is `width: min(1200px, 100%)`, `min-height: 74px`, and `display: flex`.
- `.context-toolbar-group` is a single flex row with `flex-wrap: nowrap`, `overflow-x: auto`, and `overflow-y: hidden`.
- Toolbar fields use fixed minimum widths such as 88px, 52px, and color controls/swatches around 44-52px.
- Toolbar wrapping only turns on at `@media (max-width: 900px)`, which is viewport width based, not center-column width based.
- A 1280px wide viewport with a 320px sidebar and 48px center padding leaves roughly 912px for the center content before scrollbar/chrome effects. That is near the current wrap breakpoint.

Risk:

The toolbar can be wider than the available center column even on desktop-width windows because the left rail reduces usable center width. Horizontal scrolling may exist, but if the scroll affordance is subtle, controls around Font / Size / Style / Text / Stroke / Width can appear missing or crowded.

### Canvas / Stage

Findings:

- `.stage-preview` uses `aspect-ratio: 16 / 9`, `width: 100%`, and `max-width: 920px`.
- `.stage-preview--large` uses `max-width: min(1200px, 100%)`.
- There is no explicit max-height tied to the remaining viewport after toolbar, padding, and graphics tray.
- The canvas preserves 16:9 by width, not by both available width and available height.

Risk:

At constrained heights, the stage can be too tall for the available center area. Browser zoom changes effective CSS viewport size, which explains why zooming out improves visibility.

### Diagnostics / Status

Findings:

- The Designer sidebar includes a `Development Debug` details panel.
- The topbar includes project file/status controls.
- The center area includes the graphics tray below the canvas.

Risk:

Diagnostics and status UI may not be the direct cause of the toolbar issue, but at low heights they consume or compete for reachable space. The debug panel should never cover or crowd essential Designer workflow in staging.

## Likely Root Cause Hypothesis

Likely root cause:

- Designer vertical layout is not fully viewport-constrained.
- Center canvas/stage and toolbar expect more vertical/horizontal room than available.
- Left rail and bottom tray are not independently scrollable enough for low-height desktop cases.
- Context toolbar needs wrapping, horizontal overflow affordance, or compact grouping based on available center width, not just total viewport width.
- Canvas needs scale-to-fit available width and height rather than assuming a large fixed stage.
- Debug/status UI may be stealing usable space at low heights.

This explains why:

- 1920x1080 mostly works but feels constrained
- 90% zoom improves the layout
- 67% zoom makes much more visible
- 1280x800 Windows Edge VM loses lower areas

## Proposed Fix Strategy

### Fix A - App Shell Viewport Discipline

- Keep the app shell using full viewport height.
- Ensure surface body areas use `min-height: 0` where flex/grid children must shrink.
- Avoid accidental page-level overflow if inner panels should scroll.
- Confirm the topbar height is accounted for in Designer's available area.

### Fix B - Designer Layout Grid/Flex

- Designer should be a constrained grid/flex layout:
  - fixed/top app nav
  - left rail with independent vertical scroll
  - center work area with `min-height: 0`
  - bottom graphics tray reachable and scrollable if needed
- Ensure center column can shrink without hiding toolbar/tray.
- Consider a center layout where toolbar and graphics tray have fixed/auto rows and the stage is the flexible `minmax(0, 1fr)` row.

### Fix C - Context Toolbar Resilience

Options:

- allow toolbar groups to wrap to a second row
- use horizontal scroll for toolbar at small widths with clearer affordance
- reduce label/input min widths
- make color swatches compact
- collapse less-used controls into a secondary row at constrained widths

Recommended safest first fix:

- Keep all controls visible/reachable.
- Allow wrap based on available space earlier than 900px, or make the toolbar a grid/flex layout that can wrap within the center column.
- Reduce the most rigid min-widths only where controls remain usable.
- Prefer a two-row toolbar over hidden/overlapped controls.

### Fix D - Canvas Scale-To-Fit

- Canvas/stage should preserve 16:9 but fit within available center area.
- Scale should consider both width and height.
- At low heights, the stage should shrink so graphics tray remains visible.
- Avoid relying on browser zoom for fit.
- Do not distort Output rendering.

Potential approach:

- Use CSS `aspect-ratio` plus a max-height tied to viewport/available center area if feasible.
- If pure CSS cannot solve the available-height math, use a small `ResizeObserver` to set Designer preview scale bounds only.

### Fix E - Debug / Status Panel

- Ensure development/debug overlay does not cover essential controls at low heights.
- Consider hiding/collapsing diagnostics in staging or at constrained heights if it blocks workflow.
- Keep diagnostics available for development, but not at the expense of trusted-preview usability.

## Libraries / Roll-Your-Own Assessment

No new library is likely needed for the next pass.

Use standard responsive layout tools:

- CSS `aspect-ratio`
- CSS grid/flex `minmax(0, 1fr)` and `min-height: 0`
- `overflow: auto`
- `clamp()`
- container queries if appropriate
- `ResizeObserver` only if pure CSS cannot determine scale cleanly

Do not copy overlays.uno. Oscar's reference is useful as a product signal: canvas workspaces must fit dynamic screen sizes. GFX Studio should solve this with normal responsive layout and scale-to-fit behavior.

Libraries may become useful later if GFX Studio needs advanced pan/zoom/canvas workspace controls, but not for the immediate toolbar/canvas/tray fit issue.

## Proposed Implementation Plan For Next Pass

Recommended next pass:

`11W - Designer Responsive Layout Fix`

Likely scope:

- adjust `surfaces.css`
- maybe adjust `views.js` markup only if necessary
- no model changes
- no route changes
- no Output renderer changes except shared shell safety if needed
- add smoke docs for viewport targets
- add tests/doc coverage if possible
- manual smoke at:
  - 1280x800
  - 1366x768
  - 1920x1080
  - 1920x1080 at 90/100/110% zoom
  - 21:9 ultrawide with 1080px height if available

Acceptance criteria for 11W:

- Context toolbar does not overlap.
- Font / Size / Style / Text / Stroke / Width remain visible or clearly reachable.
- Canvas scales to available area without hiding controls.
- Graphics tray remains visible or reachable.
- Left rail scrolls independently.
- Output remains Program-only and unaffected by Designer preview scaling.

## Manual Smoke Still Needed

Before closing the issue, run a browser smoke with real viewport sizing:

- 1280x800 at 100% zoom
- 1366x768 at 100% zoom
- 1440x900 at 100% zoom
- 1920x1080 at 100% zoom
- 1920x1080 at 90% and 110% zoom
- 21:9 ultrawide with 1080px height if available

Also request from Oscar if still reproducible:

- browser version
- OS version
- actual browser zoom
- viewport size from devtools or screenshot metadata
- `.gfxproject.json` if a specific saved Show makes the issue worse

## Final Recommendation

Pause auth/Supabase implementation long enough to fix or explicitly park this trusted-preview layout issue.

Proceed with `11W - Designer Responsive Layout Fix` before returning to auth if the public-preview Designer remains cramped at common desktop sizes. The likely fix is CSS/layout work, not Project data repair.
