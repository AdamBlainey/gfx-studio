# Pass 13I - Status Colors And Shape Clarity

## Issues Fixed

- Made Designer shape marks more visually distinct across the Brand card, Design buttons, contextual toolbar state, and layer list icons.
- Rectangle now reads as a rectangular swatch, Strip as a thin horizontal bar, Pill as a wider rounded pill, Badge as a compact badge, and Star as a star.
- Updated Operator Preview and Program visual language to match broadcast convention: Preview is green and Program/live is red.
- Removed the previous gold/yellow Program row accent and Program badge treatment. Yellow remains reserved for warning/intermediate states such as missing-source indicators.

## Not Changed

- No persistence was added.
- Auth gate, Request Access, invite logic, Resend, admin endpoints, dashboard, and `/api/projects` behavior were not changed.
- OBS-safe Output behavior was not changed.
- Operator behavior and the Preview/Program snapshot model were not changed.
- Designer layer geometry and creation behavior were not changed.
- Pass 13G Designer scroll/tray behavior and Pass 13H safe margins/undo behavior remain intact.
- `archive/sports-timer-prototype/` was not touched.

## Smoke Steps

- Open Designer and confirm the Brand card shape marks for Rectangle, Strip, Pill, Badge, and Star are distinguishable at small size.
- Confirm Design buttons show distinct marks for Rectangle, Strip, Pill, Badge, and Star.
- Confirm creating Rectangle, Strip, Pill, Badge, and Star layers still produces the expected geometry.
- Select matching layers and confirm contextual toolbar and layer list marks remain visually distinct.
- Open Operator and load a Sequence row to Preview. Confirm Preview indicators, row accent, and badge read green.
- Take Preview to Program. Confirm Program indicators, row accent, and badge read red, not yellow/gold.
- Confirm Clear Both remains visually guarded and does not get confused with Program.
- Confirm Output remains Program-only and visually unchanged.
