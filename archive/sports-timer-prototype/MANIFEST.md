# Sports Timer Prototype Manifest

This archive preserves the existing timer/widget prototype by copy, not move. The active app files remain in place.

## Snapshot Location

```txt
archive/sports-timer-prototype/source/
```

## Preserved Areas

### Three Surfaces

- `source/views.js`: editor, scorekeeper, and display DOM mounting.
- `source/view-controller.js`: routes sessions into editor, scorekeeper, or display controllers.
- `source/router.js`: view/session URL parsing and view link generation.
- `source/editor.css`: editor surface styling.
- `source/scorekeeper.css`: scorekeeper surface styling.
- `source/display.css`: display/output surface styling.
- `source/base.css`: shared shell, stage, widgets, and debug styling.

### Timer, Clock, Scores, Fouls

- `source/game-logic.js`: game clock, score, period, and default reset actions.
- `source/sport-modules.js`: basketball shot clock, fouls, possession, bonus, and planned sports presets.
- `source/tests/reducers.test.js`: reducer coverage for game clock, scores, fouls, possession, bonus, shot clock, and reset behavior.

### Widgets and Rendering

- `source/renderer-overlay.js`: overlay widget renderer and sport-driven text resolution.
- `source/editor-bindings.js`: widget selection, editing, dragging, visibility, and layout updates.
- `source/font-library.js`: prototype font presets used by widgets and sports modules.
- `source/session-model.js`: default layout, widget state, canvas state, sports state, and migration/repair logic.

### Reset and Debug Tools

- `source/app.js`: debug panel mounting, debug rendering, reset session control, session JSON copy control, live clock repaint loop.
- `source/debug-runtime.js`: in-browser debug state and event recording.
- `source/game-logic.js`: `restoreDefaultSession` action.
- `source/editor-bindings.js`: editor reset-to-default control binding.

### Local Sync Experiments

- `source/server.js`: same-origin static server, session REST API, game/sport action endpoints, layout patch endpoint, SSE transport.
- `source/session-store.js`: client-side session cache, REST hydration, SSE subscription, layout flushing, action queues, conflict handling.
- `source/session-model.js`: session repair and backward-compatible migration helpers.

### Display / Output Mode

- `source/display.css`: transparent display/body behavior and full-frame overlay stage.
- `source/renderer-overlay.js`: display-safe render path with selection and labels disabled by controller options.
- `source/view-controller.js`: display controller setup and display metadata.
- `source/index.html`: CSS and app entrypoint wiring for all views.

## Root Docs Included In Snapshot

- `source/README.md`: old repo README at archive time.
- `source/AGENTS.md`: old agent direction at archive time.
- `source/package.json`: old local run/test scripts at archive time.

## Preservation Rule

Do not delete this archive during the direction reset. If the old sports work is reintroduced, use this as reference material and migrate ideas into the new graphics-first architecture deliberately.
