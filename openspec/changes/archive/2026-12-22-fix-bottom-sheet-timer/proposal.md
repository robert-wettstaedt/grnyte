# Proposal

## Why

The web test run fails now and then with `ReferenceError: document is not defined`, reported against
`MemberRow.svelte.test.ts`, also on `develop` and on pull requests that did not touch it. The trace points at
`svelte-bottom-sheet/dist/BottomSheet/Sheet/Sheet.svelte:222`: when a sheet opens, the library starts a 100 ms
`setTimeout` that focuses the sheet and calls `document.addEventListener`. Nothing clears that timer, neither on
close nor on unmount. A test that opens a sheet in its last 100 ms leaves the timer pending, vitest tears the
file's jsdom down, and the callback then runs without a `document`. Vitest reports the uncaught exception and
fails the whole run. Whether it fires depends on how long the worker lives after the file, hence the flake.

## What Changes

- `apps/web/vitest-setup.js`, which every file of the `browser` (jsdom) vitest project loads, tracks the
  timeouts started while a file runs and cancels the ones still pending when the file's tests are done. A
  timer can then no longer outlive the DOM it was written for, whichever component or library started it.
  Not after each test: module state that holds a timer handle (`retryTimer` in `online.svelte.ts`) would keep
  a cancelled handle and never schedule again within the file.
- This covers every test that opens the bottom sheet (`Modal.mobile.svelte`, the explore `Panel.svelte` and
  `Modal.mobile.svelte`, `MarkdownEditor.svelte` and what renders them), with no edit to any of those tests.
  It also covers the app's own retry timer in `online.svelte.ts`, which leaks the same way out of
  `collections.test.ts`.
- A test beside the setup file shows that the cancel stops a pending timeout.

## Non-goals

- No retry, skip, longer timeout or `dangerouslyIgnoreUnhandledErrors`.
- No patch of, fork of or upgrade of `svelte-bottom-sheet` (2.3.1 is the latest stable; 3.0 is a release
  candidate). The missing `clearTimeout` is worth reporting upstream; that report is not part of this change.
- No change to production code. In the app the stray callback only adds one `click` listener on `document`
  when a sheet unmounts within 100 ms of opening.
- `setInterval` and `requestAnimationFrame` are left alone: no failure traces to them.

## Capabilities

### New Capabilities

None. Test tooling only (`skip_specs: true`).

### Modified Capabilities

None.

## Impact

- `apps/web/vitest-setup.js` and a new `apps/web/vitest-setup.test.ts`. No entity module, route or table.
- Not client-breaking: no URL, remote function export or `manifest.id` changes.
- Risk: none seen. The cancel runs once the last test of a file is done, where no test is left to wait for a timer.
