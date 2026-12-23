## 1. Fix

- [x] 1.1 Add a test in `Modal.mobile.svelte.test.ts` that puts the opening frame first and holds the mount's timers back, and see it fail on the old code and on a timer started in the frame
- [x] 1.2 Open the sheet in `Modal.mobile.svelte` only after that timer, tracked through the library's `onclose`
- [x] 1.3 Count openings under load with and without the fix: 960 each, stuck 75 without, 0 with

## 2. Verify

- [x] 2.1 Check in a real browser that a sheet opened that way closes on an outside click and on Escape
