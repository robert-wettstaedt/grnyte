## 1. Cancel timeouts that outlive their file

- [x] 1.1 Add `apps/web/vitest-setup.test.ts`: a timeout is pending, the cancel runs, the timeout never fires. Seen red with the handle no longer recorded.
- [x] 1.2 In `apps/web/vitest-setup.js`, wrap `globalThis.setTimeout` to record pending handles and clear them in an `afterAll`.

## 2. Verify

- [x] 2.1 With `document` removed for 200 ms after a file's last test: `Sheet.svelte:222` throws out of `MemberRow.svelte.test.ts` and `TopoPhotoStrip.svelte.test.ts`, and `online.svelte.ts` out of `collections.test.ts`, without the fix; none of them with it, over the whole `browser` project.
- [x] 2.2 Run the files that render the bottom sheet together 30 times in a row: no failure.
- [x] 2.3 Sweep over the touched paths: prettier, eslint, the `browser` vitest project, typecheck, `lint:duplication`, `lint:health`. No app drive: no runtime code changes.

## Discovered

- [ ] [later] #1426 `Modal.svelte` preloads `Modal.mobile.svelte` unawaited at import. A test file that ends mid-load fails the run when the module body reaches `document`. `MemberRow.svelte.test.ts` awaits the import in a `beforeAll`; `MarkdownEditor.svelte.test.ts` and `TopoPhotoStrip.svelte.test.ts` do not.
