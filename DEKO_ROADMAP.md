# DEKO_ROADMAP.md

## Purpose

This document captures the Deko-informed architecture plan for GFX Studio before adding image upload, animation, or sequence playback.

GFX Studio should keep the current three-surface model:

- Designer creates graphics.
- Operator controls Preview and Program.
- Output renders clean Program only.

## Current State Model

The current session model is intentionally small:

```js
{
  graphics: [],
  activeDesignGraphicId: "lower-third-demo",
  operatorPreviewGraphic: {
    id: "operator-preview-lower-third-demo",
    sourceGraphicId: "lower-third-demo",
    loadedAt: "2026-05-13T00:00:00.000Z",
    graphic: { ... },
    playback: {
      state: "preview"
    }
  },
  programGraphic: null
}
```

`graphics` stores reusable saved graphic definitions. Designer edits mutate graphics in this list through `activeDesignGraphicId`. Operator Preview renders `operatorPreviewGraphic.graphic`, which is a loaded snapshot/instance of a saved graphic. Take copies the current Operator Preview snapshot into `programGraphic`. Clear Preview sets `operatorPreviewGraphic = null`. Clear Program sets `programGraphic = null`. Output renders `programGraphic.graphic`.

Program snapshot isolation was introduced in Pass 4B, so Program is no longer a live reference to the shared editable graphic. Operator Preview snapshot isolation was introduced in Pass 4E, so Designer edits no longer mutate Operator Preview until the operator loads the saved graphic to Preview again.

## Deko-Informed Principles

- Preview and Program must become isolated broadcast states.
- Take should copy the current Preview into Program.
- Output should render a Program snapshot, not a shared editable Designer object.
- Operator actions should be fast, predictable, and safe under live pressure.
- Designer edits should not disturb live Output unless the operator explicitly Takes again.
- Sequence, motion, and asset systems should build on the same Preview/Program contract.

## Program Snapshot Isolation

Implemented model:

```js
{
  graphics: [],
  activeDesignGraphicId: "lower-third-demo",
  operatorPreviewGraphic: {
    id: "operator-preview-lower-third-demo",
    sourceGraphicId: "lower-third-demo",
    loadedAt: "2026-05-13T00:00:00.000Z",
    graphic: {
      id: "lower-third-demo",
      name: "Demo Lower Third",
      width: 1920,
      height: 1080,
      background: "transparent",
      layers: []
    },
    playback: {
      state: "preview"
    }
  },
  programGraphic: {
    id: "program-snapshot-...",
    sourceGraphicId: "lower-third-demo",
    takenAt: "2026-05-12T00:00:00.000Z",
    graphic: {
      id: "lower-third-demo",
      name: "Demo Lower Third",
      width: 1920,
      height: 1080,
      background: "transparent",
      layers: []
    },
    playback: {
      phase: "in",
      startedAt: "2026-05-12T00:00:00.000Z"
    }
  }
}
```

Take should deep-copy the current Operator Preview graphic into `programGraphic.graphic`. Clear Program should set `programGraphic = null`. Output should render `programGraphic.graphic`.

Keep `activeDesignGraphicId` as the Designer working document selection. Keep `operatorPreviewGraphic` as the queued Operator Preview snapshot/instance. Legacy sessions with `previewGraphicId` should repair that value into both `activeDesignGraphicId` and an Operator Preview snapshot. Legacy sessions with `operatorPreviewGraphicId` should repair into an Operator Preview snapshot. Legacy sessions with `programGraphicId` should be repaired into `programGraphic` snapshots when the referenced graphic exists.

## Clear Preview And Clear Program

Deko-style operation should support both:

- Clear Preview: clear the queued graphic from Operator Preview.
- Clear Program: clear the on-air Program snapshot.

Recommended MVP behavior:

```js
operatorPreviewGraphic: null
programGraphic: null
```

Clear Preview is implemented and sets `operatorPreviewGraphic = null`. It does not affect Designer, Program, or Output. Operator Preview becomes empty. Designer remains on `activeDesignGraphicId`.

Operator should expose separate secondary buttons:

- Clear Preview
- Clear Program

Output should ignore Preview entirely.

## Sequence / Rundown Model

The first sequence model should be a lightweight Operator rundown, not a full automation system.

Suggested state:

```js
{
  sequence: [
    {
      id: "seq-1",
      graphicId: "lower-third-demo",
      label: "Open Lower Third",
      effectIn: "cut",
      effectOut: "clear",
      hold: "manual"
    }
  ],
  currentSequenceIndex: 0
}
```

Sequence steps should reference saved graphics, not Program snapshots. Loading a step should copy the referenced saved graphic into `operatorPreviewGraphic`. Take should snapshot the current Operator Preview into Program. This keeps rundowns editable while preventing Designer edits from changing an already-loaded Preview unexpectedly.

Effects and motions can start as metadata on sequence steps, then feed the Program snapshot playback state when Take occurs.

Do not build sequence playback, macros, auto-advance, or multi-channel output yet.

## Animation / Motion Model

Start with graphic-level animations. Layer-level animation should wait until the core Program snapshot model is stable.

Suggested graphic-level shape:

```js
{
  animations: {
    in: {
      type: "fade",
      durationMs: 300,
      easing: "ease-out"
    },
    out: {
      type: "fade",
      durationMs: 250,
      easing: "ease-in"
    }
  }
}
```

First useful effects:

- cut
- fade
- slide

Wipes, per-layer choreography, and timeline editing should wait.

Operator Take should create a Program snapshot and start the in-animation. Clear Program should eventually run the out-animation before clearing, but the first pass can clear immediately for safety. Output should render animation from `programGraphic.playback` plus the snapshot's animation metadata.

The smallest useful animation pass after snapshot isolation is a cut/fade in-animation on Take with no timeline editor.

## Image Upload / Asset Layers

Users will need JPG, PNG, and WebP uploads. PNG/WebP alpha must be preserved through Designer, Operator Preview, Program, and Output.

Before image upload implementation, see `TRANSFORM_IMAGE_ROADMAP.md` for the shared bounds, resize, text overflow, and asset model plan.

Suggested image layer:

```js
{
  id: "image-1",
  type: "image",
  assetId: "asset-1",
  x: 120,
  y: 120,
  width: 640,
  height: 360,
  opacity: 1,
  objectFit: "contain"
}
```

MVP asset storage can use data URLs in the session because the app is still local/simple. Risks:

- large sessions
- slower localStorage hydration
- SSE payload bloat
- browser memory pressure

Mitigation for MVP:

- cap upload size
- accept only JPG, PNG, and WebP
- preserve MIME type in `src`
- store width/height metadata
- document that this is not final asset storage

Image upload should come after Program snapshot isolation. Otherwise, editing or replacing an image after Take could unexpectedly mutate live Output through the current shared graphic reference.

Future asset library shape:

```js
{
  assets: [
    {
      id: "asset-1",
      fileName: "Sponsor Logo.png",
      type: "image",
      mimeType: "image/png",
      width: 1200,
      height: 400,
      dataUrl: "data:image/png;base64,..."
    }
  ]
}
```

Layers should eventually reference `assetId`, while snapshots preserve enough render data to keep Output stable.

## Recommended Implementation Order

1. Pass 4B - Program snapshot isolation - implemented
2. Pass 4C - Clear Preview / Clear Program - implemented
3. Pass 4D - Add new text layer - implemented
4. Pass 4E - Designer save / Operator load architecture - implemented
5. Pass 4F - Add rectangle layer - implemented
6. Pass 4G - Layer ordering controls - implemented
7. Pass 4H - Font controls - implemented
8. Pass 4I - Bounding box / transform / image upload planning - documented
9. Pass 4J - Text bounding box and overflow policy - implemented
10. Pass 4K - Resize handles for text and rectangle - implemented
11. Pass 4L - Image asset model and upload layer - implemented
12. Pass 4M - Image resize and aspect-ratio polish
13. Pass 5A - Sequence/rundown skeleton
14. Pass 5B - Basic graphic-level animation in/out

Snapshot isolation now protects live Output before graphics become richer and heavier. Clear Preview now clears only the Operator queue, leaving Designer work intact. Add Text is the first true Designer layer-creation feature. Pass 4E made Operator Preview a loaded snapshot/instance instead of a live design reference. Rectangle layers now provide the first simple shape primitive for lower-third and panel composition. Layer ordering controls let users place panels behind text and preserve that order through Load to Preview, Take, and Output. Font controls make text layers more useful for lower thirds and title design. Bounding-box, transform, and image upload planning separated text overflow, resize handles, and asset schema before upload work begins. Text now wraps and clips inside its layer bounds. Text and rectangle layers now have basic Designer-only corner resize handles. Image upload now uses session assets, image layers, and copied Preview/Program asset bundles. Sequence and animation should wait until Take, Clear, and Output state are unambiguous.

## What Not To Build Yet

- Full Canva clone
- Image library management beyond MVP storage
- Timeline editor
- Per-layer animation choreography
- Sequence auto-advance
- Macros
- FastAction Keyboard hardware integration
- Multi-channel Program output
- Cloud asset storage
- Auth, billing, or accounts
