# Tasks

## 1. Stack above the sheet and keep it open

- [x] 1.1 Create `viewer/MediaLightbox.svelte.test.ts` with a fixture that renders the lightbox on a page, beside a `Modal` that holds a thumbnail. Reuse `Modal/sheetTestEnv.ts`, and mock `MediaStage.svelte`. Add tests that the viewer's level is above the phone sheet's and below that of the delete step opened from it, that one Escape closes the viewer and leaves the sheet open, that the next one closes the sheet, and that a viewer on the page or over a desktop panel has no level of its own. Verify the first three fail on today's code.
- [x] 1.2 In `Modal/layout/depth.ts` and `Modal.svelte`, announce an open phone sheet. In `MediaViewer.svelte`, read the top one, set the level to `scrimLevel(depth) - 1` and hold the sheet while mounted. Verify the tests of 1.1 pass, and that the desktop one fails when desktop panels are announced too.
- [x] 1.3 Add a test that a sheet without a scrim is above the sheet it is in, verify it fails, and raise such a sheet in `Modal.mobile.svelte`.

## 2. Give focus back

- [x] 2.1 Add tests that closing the viewer returns focus to the button that opened it, in a sheet and on the page, and to what is around that button when its photo is gone. Verify they fail on today's code. Add one for a page that was opened on an unknown `?media`, and one for a photo that goes while `?media` stays.
- [x] 2.2 In `MediaLightbox.svelte`, call `returnFocus` when the viewer opens, and its result when the viewer goes and when `?media` changes after that. Verify the tests of 2.1 pass.

## 3. Verification

- [x] 3.1 Drive the calendar's day sheet at 375x667 in Chrome, with real taps and keys: close by the button, Escape and Back; open Share, playback speed and the delete step, and cancel each; confirm a delete on a test upload. Verify the viewer is on top, the sheet stays open, and focus is in the sheet. Repeat opening and closing in Firefox. Check a vertical swipe and a tapped thumbnail in Safari, which does not focus the button; if neither can be driven, say so at hand-over. Remove the test data.
- [x] 3.2 Drive the viewer from the day panel at 1280x800, with its Share popover and a tooltip, and from the recent sessions list and a route page at both sizes. Verify it looks and pages as before and gives focus back.
- [x] 3.3 Run prettier, eslint, the `browser` vitest project, typecheck, `lint:duplication`, `lint:unused` and `lint:health` over the touched paths. Verify all pass.

What 3.1 and 3.2 did not cover: the swipe was driven with synthetic touches in Chrome only, nothing was driven on a phone or in iOS Safari, and the test video did not load, so playback behind the speed sheet was not seen.
