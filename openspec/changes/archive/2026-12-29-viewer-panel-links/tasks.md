# Tasks

## 1. Links in the viewer

- [x] 1.1 In `MediaLightbox.svelte.test.ts`, close the panel under an open viewer, once without and once with a popover on the viewer. Verify that the first test fails because the viewer goes, and the second with the error seen in the browser.
- [x] 1.2 In `MediaViewer.svelte`, refuse the library's request to dismiss while the window has the desktop layout. Verify the first test passes, and that the viewer still goes with the panel when the window gets narrow.
- [x] 1.3 In `Modal.desktop.svelte`, close the popover through its own state on that request. Verify the second test passes.

## 2. Verification

- [x] 2.1 Drive at 1280x800 in Chrome and Firefox from the day panel, with a real press and with Enter: "View ascent" and an uploader with another profile open their pages, no error is logged, nothing on the new page stays hidden from screen readers or blocked for clicks, and Back works.
- [x] 2.2 Drive the same two links at 375x667 from the day sheet, and at 1280x800 from a route page.
- [x] 2.3 Verify that Close, Escape and the browser's Back still close the viewer over the panel and on a route page, and that closing right after paging works.
- [x] 2.4 Run prettier, eslint, the `browser` vitest project, typecheck, `lint:duplication`, `lint:unused` and `lint:health`. Verify all pass, apart from the known `storybook.requires` entry.
