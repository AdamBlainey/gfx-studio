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
  operatorPreviewGraphicId: "lower-third-demo",
  programGraphic: null
}
```

`graphics` stores reusable graphic definitions. Designer edits mutate graphics in this list through `activeDesignGraphicId`. Operator Preview renders `operatorPreviewGraphicId`. Take copies the current Operator Preview graphic into `programGraphic`. Clear Preview sets `operatorPreviewGraphicId = null`. Clear Program sets `programGraphic = null`. Output renders `programGraphic.graphic`.

Program snapshot isolation was introduced in Pass 4B, so Program is no longer a live reference to the shared editable graphic. Designer edits after Take update Preview, but they should not affect Program/Output until Take is pressed again.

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
  operatorPreviewGraphicId: "lower-third-demo",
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

Take should deep-copy the current Preview graphic into `programGraphic.graphic`. Clear Program should set `programGraphic = null`. Output should render `programGraphic.graphic`.

Keep `activeDesignGraphicId` as the Designer working document selection. Keep `operatorPreviewGraphicId` as the queued Operator Preview selection. Legacy sessions with `previewGraphicId` should repair that value into both fields. Legacy sessions with `programGraphicId` should be repaired into `programGraphic` snapshots when the referenced graphic exists.

## Clear Preview And Clear Program

Deko-style operation should support both:

- Clear Preview: clear the queued graphic from Operator Preview.
- Clear Program: clear the on-air Program snapshot.

Recommended MVP behavior:

```js
operatorPreviewGraphicId: null
programGraphic: null
```

Clear Preview is implemented and sets `operatorPreviewGraphicId = null`. It does not affect Designer, Program, or Output. Operator Preview becomes empty. Designer remains on `activeDesignGraphicId`.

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

Sequence steps should reference graphics, not snapshots. Loading a step should set Preview to that step's `graphicId`. Take should snapshot the current Preview into Program. This keeps rundowns editable and lets each Take capture the latest Designer version.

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

Suggested image layer:

```js
{
  id: "image-1",
  type: "image",
  src: "data:image/png;base64,...",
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
      name: "Sponsor Logo.png",
      mimeType: "image/png",
      width: 1200,
      height: 400,
      src: "..."
    }
  ]
}
```

Layers should eventually reference `assetId`, while snapshots preserve enough render data to keep Output stable.

## Recommended Implementation Order

1. Pass 4B - Program snapshot isolation - implemented
2. Pass 4C - Clear Preview / Clear Program - implemented
3. Pass 4D - Add new text layer - implemented
4. Pass 4E - Add rectangle layer
5. Pass 4F - Image upload layer for JPG / PNG / WebP
6. Pass 5A - Sequence/rundown skeleton
7. Pass 5B - Basic graphic-level animation in/out

Snapshot isolation now protects live Output before graphics become richer and heavier. Clear Preview now clears only the Operator queue, leaving Designer work intact. Add Text is the first true Designer layer-creation feature and uses the same Design/Preview/Program contract. Rectangle and image layers can expand Designer next. Sequence and animation should wait until Take, Clear, and Output state are unambiguous.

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
