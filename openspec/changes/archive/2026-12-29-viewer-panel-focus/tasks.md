# Tasks

## 1. Focus in the viewer

- [x] 1.1 In `viewer/MediaLightbox.svelte.test.ts`, move the desktop setup of the existing panel test into a helper. Add tests for a viewer opened from a desktop panel: focus is in the viewer after it opens, Tab from its last control goes to its first one, the Share popover is still open with focus inside after its switch is pressed, and focus is on the photo after the viewer closes. Verify that the first three fail on today's code because focus is in the panel, and that the last one passes before and after.
- [x] 1.2 In `MediaViewer.svelte`, turn on the dialog's focus trap when a modal dialog is open as the viewer opens, and update the comment above the `Dialog`. Verify the tests of 1.1 pass, and that the tests of Escape and of focus return for a viewer opened from a page and from a phone sheet still pass.
- [x] 1.3 In `Dialog.svelte`, always trap focus. Verify with a test that Tab from the last button of the viewer's delete step goes to its first one, seen failing without it.
- [x] 1.4 In `MediaViewer.svelte` and `Modal.desktop.svelte`, answer the library's question for a first element with `false` once they are gone. Verify with a test that deletes the file with the delete step open, and one that narrows the window with a viewer inside the panel: each run fails when its guard is removed.
- [x] 1.5 In `MediaViewer.svelte`, take the Report link out of the Tab order while it is held back. Verify with a test that Tab passes over it until the reports have answered, seen failing without it, and in the drive that it is reachable once shown.

## 2. Verification

- [x] 2.1 Drive the day panel at 1280x800 in Chrome and Firefox with real key presses: focus on opening, Tab and Shift+Tab around the viewer, the Share switch and focus on "Copy link", ascent details, the delete step, and Escape one layer at a time back to the thumbnail. Set the test file's visibility back afterwards and verify it in the database.
- [x] 2.2 Verify that a viewer over the panel leaves the page usable when the window goes from 1280 to 600 pixels, and when the viewer is closed by the browser's Back. "View ascent" and the uploader link fail there with and without this change: #1774.
- [x] 2.3 Verify nothing changed on a route page: at 1280x800 and at 375x667, focus enters the viewer, and the fields in Share and Source can be typed in.
- [x] 2.4 Run prettier, eslint, the `browser` vitest project, typecheck, `lint:duplication`, `lint:unused` and `lint:health` over the touched paths. Verify all pass.
