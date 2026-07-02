# Pass 13G - Trusted Preview Surface Repairs

## Issues Fixed

- Fixed Home vertical reachability on constrained-height viewports by making the gateway shell the explicit vertical scroll container and preventing horizontal overflow.
- Fixed Designer constrained-height reachability by making the Designer workspace/main surface vertically scrollable, removing the expanding blank canvas row, and preserving independent left rail and graphics tray scrolling.
- Converted the Designer graphics tray from a single forced horizontal row to a responsive wrapping grid that grows with card rows before falling back to an inner tray scrollbar at a larger viewport-aware max height.
- Made text typography controls predictable during direct canvas text editing. The current model applies color, font family, and font size to the whole selected text layer. When toolbar or Inspector controls are used during text editing, direct text editing intentionally exits first, the text draft is committed, the selected layer remains selected, and the native Font/Size/Color controls operate normally.

## Intentionally Not Changed

- No Supabase Project persistence was added.
- Auth gate, Request Access, beta invite logic, Supabase config, and Resend behavior were not changed.
- `/api/admin/invite-funnel`, `/api/beta-invites/check`, and `/api/projects` behavior were not changed.
- OBS-safe Output bypass and Program-only Output behavior were not changed.
- `archive/sports-timer-prototype/` was not touched.
- Designer-to-Operator snapshot isolation remains unchanged.

## Smoke Steps

- Open `/?view=gateway&session=demo` at a constrained height such as 1280x650. Confirm Home scrolls vertically, Templates are reachable, and no horizontal page scroll appears.
- On Home, confirm Create New Show, Import Show / Project File, Open Designer, Open Operator, Open Output, Rename, Duplicate, Export This Show, and Delete still work.
- Open `/?view=designer&session=demo` at a constrained height such as 1280x650. Confirm the left rail scrolls independently, the Designer main/workspace surface can scroll vertically, the canvas remains usable, and the Graphics tray can be reached without relying on only the left rail scroll.
- Create or duplicate enough graphics to add multiple tray rows. Confirm graphics cards wrap into a grid, the tray expands naturally to show rows, the Designer main/workspace scroll reaches the expanded tray, and the tray uses its own vertical scroll only after reaching its larger max height.
- Select a text layer, change Text Color, Font, and Size from the contextual toolbar, and confirm each change applies.
- Enter direct canvas text editing, select some text, then open and use Text Color, Font, and Size. Confirm direct text editing exits before the control opens, each picker remains usable, each change applies to the whole text layer, and the selected layer remains obvious.
- Confirm shape Fill and Stroke controls still apply to rectangle/star layers.
- Confirm Designer edits still do not affect Output until Operator loads/takes a Program snapshot.
