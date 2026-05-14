# SMOKE_TESTS.md

## Current Smoke Tests

The active app is now the three-surface broadcast graphics studio skeleton.

## Documentation / Archive Smoke Test

- [ ] Repo still opens normally
- [ ] Existing source files are not accidentally deleted
- [ ] `archive/sports-timer-prototype/` exists
- [ ] Archive README exists
- [ ] Root documentation files exist
- [ ] Product direction is clear
- [ ] Archived sports timer prototype remains untouched

## Skeleton App Smoke Test

- [ ] `/?view=designer&session=demo` loads
- [ ] `/?view=operator&session=demo` loads
- [ ] `/?view=output&session=demo` loads
- [ ] For fresh-session testing, start with `/?view=designer&session=smoke001&reset=1`
- [ ] Open matching `/?view=operator&session=smoke001`
- [ ] Open matching `/?view=output&session=smoke001`
- [ ] `?reset=1` resets the session to the default demo graphic
- [ ] Reset Session button works on Designer
- [ ] Reset Session button works on Operator
- [ ] Session Diagnostics show session id, graphics count, Preview id, and Program id
- [ ] Operator Take sends Preview snapshot to Program
- [ ] Operator Clear removes Program graphic
- [ ] Designer edits do not change Operator Preview until Load to Preview is pressed
- [ ] Operator Load to Preview refreshes Preview from the saved Designer graphic
- [ ] After Take, Designer edits do not change Preview, Program, or Output until Load to Preview and Take are pressed again
- [ ] Second Take updates Program/Output with latest loaded Preview
- [ ] Clear Preview clears Preview without changing Program
- [ ] Clear Preview does not clear the Designer working canvas
- [ ] Clear Preview does not change Output
- [ ] Take with Preview clear does not disturb Program
- [ ] Clear Program clears Program snapshot and Output
- [ ] Clear Program clears Program/Output without changing Preview
- [ ] Reset restores default Preview and clears Program
- [ ] Output has no UI chrome
- [ ] Output remains clean and does not show diagnostics/reset controls
- [ ] Output is blank before Take
- [ ] Output shows Program after Take
- [ ] No sports/timer controls appear in active skeleton

## Designer MVP Smoke Test

- [ ] Designer Add Text creates a new text layer
- [ ] New text layer appears in layer list
- [ ] New text layer appears on canvas
- [ ] New text layer is selected automatically
- [ ] Inspector can edit the new text layer
- [ ] New text layer can be dragged
- [ ] Operator Preview does not reflect new layer until Load to Preview is pressed
- [ ] Operator Preview reflects new layer after Load to Preview
- [ ] Output does not change until Take
- [ ] Take includes new text layer in Program snapshot
- [ ] Designer Add Rectangle creates a new rectangle layer
- [ ] New rectangle appears in layer list
- [ ] New rectangle appears on canvas
- [ ] New rectangle is selected automatically
- [ ] Inspector can edit rectangle x/y/width/height/fill/opacity
- [ ] Rectangle can be dragged
- [ ] Operator Preview does not show rectangle until Load to Preview
- [ ] Take includes rectangle in Program snapshot
- [ ] Output renders rectangle cleanly after Take
- [ ] Designer can send selected layer backward
- [ ] Designer can bring selected layer forward
- [ ] Designer can send selected layer to back
- [ ] Designer can bring selected layer to front
- [ ] Rectangle can be placed behind text
- [ ] Layer order does not update Operator Preview until Load to Preview
- [ ] Layer order does not update Output until Load to Preview + Take
- [ ] Designer text layer can change font family
- [ ] Designer text layer can change font weight
- [ ] Designer text layer can toggle italic
- [ ] Designer text layer can change text alignment
- [ ] Font edits do not update Operator Preview until Load to Preview
- [ ] Font edits do not update Output until Load to Preview + Take
- [ ] Text wraps inside its layer box
- [ ] Text clips after wrapping instead of spilling outside the box
- [ ] Text selected outline matches the layer box
- [ ] Text width/height inspector controls change the text box
- [ ] Text bounding behavior does not update Operator Preview until Load to Preview
- [ ] Text bounding behavior does not update Output until Load to Preview + Take
- [ ] Selected text layer shows resize handles in Designer
- [ ] Selected rectangle layer shows resize handles in Designer
- [ ] Resizing text changes width/height but not font size
- [ ] Resizing rectangle changes width/height
- [ ] Resize persists after pointerup
- [ ] Inspector width/height update after resize
- [ ] Resize handles do not appear in Operator Preview
- [ ] Resize handles do not appear in Output
- [ ] Resize edits do not update Operator Preview until Load to Preview
- [ ] Resize edits do not update Output until Load to Preview + Take
- [ ] Designer can upload JPG image
- [ ] Designer can upload PNG image
- [ ] Designer can upload WebP image
- [ ] Oversized image above 5 MB is rejected
- [ ] Unsupported file type is rejected
- [ ] Uploaded image appears as image layer
- [ ] Uploaded image appears in layer list
- [ ] Image layer is selected automatically
- [ ] Image layer can be dragged
- [ ] Image layer can be resized
- [ ] Image opacity can be edited
- [ ] Image objectFit can be changed
- [ ] Operator Preview does not update until Load to Preview
- [ ] Take includes image and asset bundle in Program snapshot
- [ ] Output renders image cleanly after Take
- [ ] Output shows no editor handles/chrome
- [ ] Designer can select a text layer from the layer list
- [ ] Designer can select a text layer on the canvas
- [ ] Designer inspector can edit text
- [ ] Designer inspector can edit font size
- [ ] Designer inspector can edit color
- [ ] Designer inspector can edit x/y position
- [ ] Operator Preview reflects Designer edits only after Load to Preview
- [ ] Take sends edited graphic to Program
- [ ] Output renders edited Program without editor chrome
- [ ] Output does not show selected-layer outlines
- [ ] Designer can drag a selected text layer on the canvas
- [ ] Dragging updates the layer x/y position
- [ ] Inspector x/y reflects the dragged position
- [ ] Operator Preview reflects the dragged layer position
- [ ] Take sends dragged position to Program
- [ ] Output renders dragged Program position without drag UI

## Future App Smoke Tests

Once the new skeleton exists:

- [ ] `/designer` loads
- [ ] `/operator` loads
- [ ] `/output` loads
- [ ] Designer can create a basic graphic
- [ ] Operator can send a graphic to Program
- [ ] Output renders Program cleanly
- [ ] Clear removes Program graphic
- [ ] Keyboard shortcut for Take works
- [ ] Keyboard shortcut for Clear works
