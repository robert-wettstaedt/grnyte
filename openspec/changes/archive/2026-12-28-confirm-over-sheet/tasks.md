# Tasks

## 1. Stack above the sheet and keep it open

- [x] 1.1 Create `Modal/Modal.svelte.test.ts` with a fixture: a sheet that holds a confirm step. Add one test per way of closing the step: Cancel, the main action, the space beside the card, Escape. Each expects the step closed and the sheet still open. Add one that presses the card's text and expects both open, one that the backdrop takes the press beside the card (pinned by its class, as jsdom has no hit testing), and one that presses Escape again after the step has closed and expects the sheet closed. Verify that all but the Cancel test fail on today's code.
- [x] 1.2 In the same file, add tests that the step's level is above its sheet's, also for a sheet inside a sheet, that a step out on the page has no level of its own, and that a press beside a step on the page closes it unless it is not modal, as in the media viewer. Verify the first two fail on today's code.
- [x] 1.3 In `Modal/layout/depth.ts`, add the level formula that `Modal.mobile.svelte` holds today and the hold's context. Use the formula in `Modal.mobile.svelte` and `Dialog.svelte`. Verify the tests of 1.2 pass.
- [x] 1.4 Publish the hold in `Modal.svelte`, take it in `Dialog.svelte` while open, and pass it to the library in `Modal.mobile.svelte`. In a sheet, let the backdrop take the press beside the card and close the step on its click. Verify the tests of 1.1 pass, and that the second Escape test fails when the hold is never let go.

## 2. Close a day's panel with its last ascent

- [x] 2.1 In `ProfileView.svelte`, close the day panel and clear the selected day once that day has no ascent left. Verify in the drive of 3.1.

## 3. Verification

- [x] 3.1 Drive the profile's calendar day at 375x667 and 1280x800 in Chrome, by tapping and not with scripted clicks: Cancel, Escape, the space beside the card, deleting one of two ascents, deleting the last one. Verify the card is on top, the panel stays or closes as specified, focus is not on `body`, and the console has no new warning. Repeat Cancel and both deletions in Firefox. Remove the test data.
- [x] 3.2 Drive a confirm step on a page, one from a More menu and the one in the media viewer at both sizes. Verify they look and close as before.
- [x] 3.3 Run prettier, eslint, the `browser` vitest project, typecheck, `lint:duplication`, `lint:unused` and `lint:health` over the touched paths. Verify all pass.
