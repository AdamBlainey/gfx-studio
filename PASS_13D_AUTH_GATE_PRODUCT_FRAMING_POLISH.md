# Pass 13D — Auth Gate Product Framing Polish

## Summary

This pass makes the hosted private-preview auth gate feel more like the branded GFX Studio entry surface instead of a bare login card. It adds concise product framing around the existing magic-link and Request Access forms while preserving auth, invite, request-access, Output, and API boundaries.

## Context

Trusted testers and approved requesters should usually enter through the branded MixUp landing page at `https://mixup.live/gfx-studio/`, but the hosted app auth gate still needs to stand on its own when someone arrives directly or after clicking the landing CTA.

## Product Framing

The gate now frames GFX Studio as:

- `GFX Studio Private Preview`
- `Live graphics for modern streams.`
- Designer — create graphics and layouts.
- Operator — load, preview, take, and clear live graphics.
- Output — render the Program feed as a clean browser source.

The copy reinforces the core workflow:

```txt
Design broadcast graphics, operate them live, and send a clean browser-source output to OBS, Wirecast, vMix, or your encoder.
```

## Auth Card

The auth card keeps the existing behavior and adds clearer entry copy:

- `Enter GFX Studio`
- `Use your invited email to receive a magic link.`
- `Not invited yet? Request access and Adam will review it manually.`
- `Project saving is not enabled yet. Export a .gfxproject.json file to keep work from this preview.`

## Preserved Behavior

- Magic-link sign-in still works for invited users.
- Request Access still opens the existing form.
- Request Access still creates pending rows and returns generic success.
- Duplicate requests remain non-enumerating.
- Pending and revoked users still cannot enter app surfaces.
- Invited users can enter app surfaces.
- Home, Designer, and Operator remain auth-gated when auth is required.
- `?view=output&session=...` still bypasses auth as render-only Output for OBS.
- Output remains chrome-free and does not show auth/product-framing UI.
- `/api/beta-invites/check` without bearer token remains `401`.
- `/api/projects` remains disabled/protected.
- Project persistence remains disabled.

## Not Implemented

- DNS changes.
- Render routing changes.
- Resend or Supabase config changes.
- Landing page changes.
- Safe margins.
- Undo.
- Project persistence.

## Smoke Checklist

- Open unauthenticated Home with auth required and confirm the branded product-framing gate appears.
- Confirm the magic-link form is visible.
- Confirm the Request Access control and form still work.
- Confirm the `.gfxproject.json` export-to-keep note remains visible.
- Open unauthenticated Designer and confirm the auth gate appears.
- Open unauthenticated Output and confirm clean Output appears without auth/product-framing UI.
- Confirm `/api/beta-invites/check` without bearer token remains `401`.
- Confirm `/api/projects` remains disabled/protected.

## Final Recommendation

Keep this as a copy and styling checkpoint. The next changes should come from tester feedback, not from expanding auth, persistence, or landing-page scope.
