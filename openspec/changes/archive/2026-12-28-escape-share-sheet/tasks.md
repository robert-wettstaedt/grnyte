# Tasks

## 1. One layer per Escape

- [x] 1.1 In `viewer/MediaLightbox.svelte.test.ts`, render the real `ShareSheet.svelte` instead of the empty mock. Add a test, for a viewer opened from the page and from a sheet, that Escape with Share open closes only the Share sheet, that focus is then on the Share button, that the next Escape closes the viewer, and, from a sheet, that the one after closes that sheet. Verify both cases fail on today's code because the viewer is gone after the first press.
- [x] 1.2 In `MediaViewer.svelte`, prevent the dialog's Escape while `getTopSheet()` returns a sheet other than the one the viewer was opened from. Verify the tests of 1.1 pass, and that the case from a sheet fails when the comparison with that sheet is dropped.

## 2. Verification

- [x] 2.1 Drive a route video at 375x667 in Chrome with real key presses: Escape in Share, Source, ascent details and playback speed closes only that sheet, focus is in the viewer, and the next Escape closes the viewer. Repeat Share from a day's sheet, and in Firefox. If the test video does not play, so that playback speed cannot be opened, say so at hand-over. Remove any test data.
- [x] 2.2 At 1280x800, verify that Escape in the Share popover and in the delete step still closes only that, and that the next one closes the viewer.
- [x] 2.3 Run prettier, eslint, the `browser` vitest project, typecheck, `lint:duplication`, `lint:unused` and `lint:health` over the touched paths. Verify all pass.
