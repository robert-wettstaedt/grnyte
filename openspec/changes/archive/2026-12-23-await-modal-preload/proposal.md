# Proposal

## Why

`Modal.svelte` preloads its mobile or desktop branch when the module is imported, and nothing waits for that
import (`preloadBranch` in `overlay/Modal/layout/branch.ts`; the explore `Modal.svelte` and `Panel.svelte` do the
same). The module script of `Modal.mobile.svelte` calls `document.addEventListener`. When a test file ends while
the import is still loading, vitest tears the file's jsdom down, the module body runs without a `document`, and
vitest fails the whole run with an unhandled error although every test passed. The timeout fix in
`vitest-setup.js` does not cover this, because an import is not a timer.

## What Changes

- `apps/web/vitest-setup.js`, which every file of the `browser` (jsdom) vitest project loads, waits for the
  dynamic imports still loading when the file's tests are done (`vi.dynamicImportSettled()`), and then cancels
  the pending timeouts as before. In that order, because a module that finishes loading can start a timeout.
- This covers every unawaited import, whichever component starts it, with no guard in any test file.
- The `beforeAll` import goes from the test files that needed it only as a guard against the teardown:
  `MediaGrid.svelte.test.ts` and `routes/f/[id]/page.svelte.test.ts`.
- It stays in `SimilarRoutes.svelte.test.ts`, `MoveSheet.svelte.test.ts` and `MemberRow.svelte.test.ts`. There it
  has another use: the tests open the sheet, and a cold compile of its chunk can outlast `findBy`'s one second.
  `MemberRow` named only the teardown in its comment, so its comment now gives this reason, and its hook gets the
  30 seconds the other two have. Without the import, its first test that opens the sheet took close to half a second.

## Non-goals

- No retry, skip or `dangerouslyIgnoreUnhandledErrors`.
- No change to production code. The preload is eager on purpose (see the comment in `Modal.svelte`), and the
  `document` listener has to be added at load to run ahead of the sheet library's own.

## Capabilities

### New Capabilities

None. Test tooling only (`skip_specs: true`).

### Modified Capabilities

None.

## Impact

- `apps/web/vitest-setup.js`, its test, and three test files. No entity module, route or table.
- Not client-breaking: no URL, remote function export or `manifest.id` changes.
- Risk: an import that never settles would hold its file until the hook times out. The hook gets 30 seconds, as
  the guards had, because a cold compile on a busy machine can exceed the default ten.
