# TRANSFORM_IMAGE_ROADMAP.md

## Purpose

This document plans the bounding box, transform, resize, and image upload direction before implementing image layers.

The core rule remains:

- Designer may show editing affordances.
- Output must never show editing affordances.

Designer can eventually show bounding boxes, hover outlines, resize handles, rotation handles, crop handles, checkerboard backgrounds, helper text, and inspector controls. Output must render only the Program snapshot with no app chrome, diagnostics, buttons, handles, selection outlines, or helper text.

## Current Layer Model

Graphics render on a true 1920x1080 internal stage. Designer and Operator previews scale that stage down visually; Output anchors the Program render at the output viewport origin.

Layer order is the order of `graphic.layers`:

- Lower index means farther back.
- Higher index means farther front.
- DOM render order follows the layer array.

Designer renders the saved graphic selected by `activeDesignGraphicId` with `interactive: true`. Operator Preview renders `operatorPreviewGraphic.graphic`, which is a loaded snapshot. Program renders `programGraphic.graphic`. Output renders `programGraphic.graphic` with the non-interactive renderer path.

### Text Layer

Current text layers use:

```js
{
  id,
  type: "text",
  text,
  x,
  y,
  width,
  height,
  fontSize,
  fontFamily,
  fontWeight,
  fontStyle,
  textAlign,
  color
}
```

Text currently renders inside an absolutely positioned layer box. The CSS uses a single-line flex layout, so text alignment is supported but wrapping is not yet implemented. The base layer currently clips overflow through `.graphic-layer { overflow: hidden; }`.

### Rectangle Layer

Current rectangle layers use:

```js
{
  id,
  type: "rectangle",
  x,
  y,
  width,
  height,
  fill,
  opacity,
  borderRadius
}
```

Rectangles already share the same `x`, `y`, `width`, and `height` bounds model as text layers.

### Future Image Layer

Image layers should use the same shared bounds model:

```js
{
  id,
  type: "image",
  assetId,
  x,
  y,
  width,
  height,
  opacity,
  objectFit,
  preserveAspectRatio
}
```

The image layer should reference an asset by `assetId` rather than embedding the data URL directly in the layer.

## Shared Bounds And Transform Model

All visual layers should use a shared MVP bounds model:

```js
{
  id,
  type,
  x,
  y,
  width,
  height,
  opacity
}
```

Recommendations:

- `x`, `y`, `width`, and `height` should be mandatory for all visual layer types.
- Text, rectangle, and image layers should all use the same coordinate space and bounds semantics.
- `opacity` should remain per-layer where useful. Text does not need it immediately, but image and rectangle already benefit from it.
- Rotation should wait. Do not add `rotation` until resize handles are stable.
- Scale should wait. Prefer direct `width` and `height` for MVP instead of adding `scaleX` and `scaleY`.
- Aspect ratio lock should wait as a behavior flag for image resizing, not as a general transform primitive.

Future transform fields may include:

```js
{
  rotation,
  anchorX,
  anchorY,
  preserveAspectRatio,
  locked
}
```

Avoid adding unused transform fields early. The schema should grow when the UI can honestly edit and render those fields.

## Text Overflow Policy

Text is already bounded by `width` and `height`, but the current behavior is single-line and clipped by layer overflow.

Implemented MVP policy:

- Text should wrap inside its bounding box by default.
- Text should clip to its bounding box after wrapping.
- Text should not auto-expand by default.
- Font size should not auto-shrink in the MVP.
- A future Auto-size toggle can support auto-expanding width/height for titles and lower thirds.

Why:

- Wrapping and clipping are predictable for broadcast output.
- Auto-expand can unexpectedly push graphics outside safe regions.
- Shrink-to-fit can make live output hard to read.
- Lower thirds often need fixed title/subtitle zones that remain visually stable.

Pass 4J implemented this policy with the existing text layer `width` and `height` fields. Future text layer fields may include:

```js
{
  wrap: true,
  overflow: "clip",
  autoSize: false
}
```

Do not implement these extra fields until a later typography pass needs them.

## Designer Bounding Boxes

The current selected-layer outline is the start of a bounding box system.

Recommended behavior:

- Show bounding boxes only in Designer.
- Show the selected bounding box only when a layer is selected.
- Keep a subtle hover outline for interactive layers if it remains helpful.
- Show resize handles only when selected.
- Text, rectangle, and image should share the same handle component and pointer math.
- Operator and Output must never render handles or selection outlines.

Pass 4K implemented the first resize-handle slice:

- Selected bounding box for text and rectangle.
- Four corner resize handles for text and rectangle.
- Local draft resizing during pointermove.
- One saved-state update on pointerup.
- No rotation handle.
- No crop handle.
- No multi-select.

## Resize Handle Plan

Implemented MVP handle behavior:

- Use four corner handles for text and rectangle.
- Persist final `width` and `height` on `pointerup`, matching current drag behavior.
- During pointermove, update a local draft visual position/size to avoid flooding server actions.
- Clamp width and height to positive values.
- Keep `x` and `y` stable for right/bottom handle drags.
- Adjust `x` and/or `y` when dragging left/top handles.

Layer-specific behavior:

- Text: resizing changes text box width/height; font size does not change.
- Rectangle: resizing changes width/height freely.
- Image: preserve aspect ratio by default when image upload arrives.

Keyboard modifiers:

- Shift should eventually constrain aspect ratio.
- Option/Alt can later support resizing from center.
- Do not build modifier behavior in the first resize pass unless it stays very small.

## Image Asset And Layer Schema

Supported MVP upload formats:

- JPG
- PNG
- WebP

Recommended session shape:

```js
{
  assets: [
    {
      id: "asset-...",
      type: "image",
      fileName: "logo.png",
      mimeType: "image/png",
      dataUrl: "data:image/png;base64,...",
      width: 1200,
      height: 600,
      createdAt: "2026-05-14T00:00:00.000Z"
    }
  ],
  graphics: [
    {
      layers: [
        {
          id: "image-layer-...",
          type: "image",
          assetId: "asset-...",
          x: 160,
          y: 160,
          width: 600,
          height: 300,
          opacity: 1,
          objectFit: "contain",
          preserveAspectRatio: true
        }
      ]
    }
  ]
}
```

Pass 4L implemented the local MVP asset model. Sessions now include an `assets` collection, image layers reference assets by `assetId`, and Operator Preview / Program snapshots copy the asset bundle used by the graphic. Store image data URLs in the session for now, but keep layers referencing `assetId`. This makes the later server migration much cleaner because layers can keep the same schema while assets move from data URLs to server URLs or CDN URLs.

Image upload details:

- Preserve MIME type.
- Preserve PNG/WebP alpha through the data URL and renderer.
- Read natural image width/height after upload.
- Default display size should fit within a reasonable stage area while preserving aspect ratio.
- Implemented default max display size: 600px wide or 400px tall, whichever fits first.
- Default `objectFit` should be `"contain"`.
- Cropping should wait.

File size risks:

- Large data URLs can make sessions heavy.
- localStorage can fill quickly.
- Server session payloads and SSE events can become large.
- Browser memory use can spike with repeated uploads.

MVP mitigations:

- Block above 5 MB.
- Warning above 2 MB remains future polish.
- Reject unsupported MIME types.
- Store natural dimensions.
- Document that data URLs are local MVP storage, not final asset architecture.

Program snapshots include a copied asset bundle for assets used by the Program graphic. Operator Preview snapshots do the same when a saved graphic is loaded to Preview. This preserves broadcast-safe output if Designer later changes or deletes an asset before the next Take.

Suggested Program snapshot shape:

```js
{
  id: "program-snapshot-...",
  sourceGraphicId: "lower-third-demo",
  takenAt: "2026-05-14T00:00:00.000Z",
  graphic: { ... },
  assets: {
    "asset-logo-1": {
      id: "asset-logo-1",
      type: "image",
      dataUrl: "data:image/png;base64,...",
      mimeType: "image/png",
      width: 1200,
      height: 600
    }
  },
  playback: {
    state: "static"
  }
}
```

For future server/CDN architecture, the copied asset bundle can preserve stable URLs and versions instead of data URLs.

## Server-Side Migration Path

For now, project state can remain local/session-based:

- `graphics` are saved design documents.
- `assets` can live inside the session.
- Operator Preview and Program remain snapshots.
- Output renders Program only.

Shape the model for later server ownership:

- Asset IDs should be stable opaque IDs, not file names.
- Image layers should reference `assetId`.
- Asset records should hold renderable source information.
- Program snapshots should preserve enough render data to survive later Designer edits.
- Designer, Operator, and Output should be able to become separate clients coordinated by server-owned project/show state.

Future server model:

```txt
Designer client
  edits and saves graphic documents

Server/API/WebSocket layer
  owns projects, graphics, assets, show state, Preview, and Program

Operator client
  loads saved graphics into Preview snapshots
  controls Take, Clear, sequences, and macros

Output client
  subscribes to Program/render state
  renders clean output

Asset storage
  stores images in object storage or CDN
  exposes stable render URLs
```

Avoid browser-local-only assumptions in IDs and layer references. Data URLs are acceptable for the MVP only because this is still a local/simple app.

## Recommended Implementation Order

Recommended next pass:

1. Pass 4J - Text bounding box and overflow policy - implemented.
2. Pass 4K - Resize handles for text and rectangle - implemented.
3. Pass 4L - Image asset model and upload layer - implemented.
4. Pass 4M - Image resize and aspect-ratio polish.
5. Pass 4N - Image crop planning or implementation.

Do not implement image upload before at least the text bounds policy is clear. Image upload can work before resize handles, but it will feel incomplete and force awkward default sizing. The better path is:

- First make text boxes behave predictably.
- Then add shared resize handles for text and rectangle.
- Then add image upload using the same bounds and handle model.

This keeps image upload from becoming a one-off interaction path.

## Decisions

- Existing text layers should switch to wrap-and-clip as the default MVP behavior.
- Text should not auto-expand by default.
- Text should not shrink-to-fit by default.
- Local MVP image upload blocks above 5 MB; warning above 2 MB remains future polish.
- Program snapshots should include copied asset data for assets used by the Program graphic.

## Remaining Questions

- Should Designer show clipped-overflow warning affordances later?
- How soon should GFX Studio support safe-title/action guides on the Designer canvas?
- Should future server-side Program snapshots copy asset URLs by version, immutable asset revision, or both?
