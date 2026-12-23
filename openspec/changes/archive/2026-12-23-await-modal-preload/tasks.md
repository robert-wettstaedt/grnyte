## 1. Wait for imports that outlive their file

- [x] 1.1 Remove the `beforeAll` guard from `MediaGrid.svelte.test.ts` and `routes/f/[id]/page.svelte.test.ts`. Keep it in `MemberRow.svelte.test.ts` with its remaining reason.
- [x] 1.2 In `apps/web/vitest-setup.test.ts`, test that an import started and not awaited has finished once the end-of-file hook is done. Seen red without the wait.
- [x] 1.3 In `apps/web/vitest-setup.js`, wait for pending imports, then cancel pending timeouts, in the one `afterAll`.

## 2. Verify

- [x] 2.1 With `document` removed for 200 ms after a file's last test: without the fix the run fails on the import of `Modal.mobile.svelte` out of `MediaGrid.svelte.test.ts`; with it the whole `browser` project reports no unhandled error.
- [x] 2.2 Sweep over the touched paths: prettier, eslint, the `browser` vitest project, typecheck, `lint:unused`, `lint:duplication`, `lint:health`. No app drive: no runtime code changes.
