# Tasks

"Shared tests" means `npx vitest run` in `packages/shared`; "web tests" means `npx vitest run --project server <files>` in
`apps/web` (`--project browser` for files not named `*.server.test.ts`). Web paths are relative to `apps/web/src/lib/`. Every
new test is seen red once by breaking the code it covers. A group is one commit, except that group 4 is two. Task numbers of
the issue: groups 1 to 4 are A3.7, group 5 is A3.8, group 6 is A3.9.

## 1. Edit in place

Test first: the names in 1.6 (a stored name comes out of `describeRow`, and `namedSubject` words it). The v4 case of 1.3 and the emoji cases of 1.5 hold before and after, so each is seen red by breaking the code.

- [x] 1.1 Record the baseline of design 7: a throwaway server test, not committed, that parses every shape in `queueable.contract.json` and wrong shapes for each mutator with `serverMutatorDefs` and writes the results and issues to a file outside the repository (create). Verify the file holds all 33 names, and an entry with an issue for each.
  - Apply note: for the ten mutators that move, one wrong shape per check: an unknown key in `was`; each number just outside its range; a non-uuid string id; a zero and a negative id; a bad enum value; two emoji and a letter as an emoji; an empty comment and one of 5001 characters.
- [ ] 1.2 Remove what design 11 lists, in place (`queue.ts`, `contract/subject.ts`, `deviceRemoval.ts`, `reaction/model/dto.ts`, `upload.ts`, `validation/zod.ts`, and the `createdWords` mock in `sync/write/write.test.ts`, modify). Verify the queue tests, the web typecheck and `npm run lint:unused` pass.
- [ ] 1.3 Take the write id in `enqueue` (`sync/powersync/queue/queue.ts`) from SQLite's `uuid()` (modify). Verify the queue tests pass, and a new case that the id is a v4 uuid.
- [ ] 1.4 In `queue.ts`, build the query string of `parentlessHref` with `encodeURIComponent` and replace `findLast` with `filter(...).at(-1)`; type `deleteCommentQueue` by `commentIdSchema` (modify). Verify the queue tests pass.
- [ ] 1.5 Build the `isEmoji` expression when it is called (`entities/feed/reaction/model/dto.ts`, modify), and drop the sentence about its regex from the build target comment in `apps/web/vite.config.ts` (modify). Verify a test through `toggleReactionSchema`: one emoji, a skin tone and a joined one pass; two emoji and a letter fail.
- [ ] 1.6 Return the stored name and a block's `order` from `describeRow` and `createEntry`, add `order` to `Subject`, and create `sync/powersync/db/namedSubject.ts` with its test; call it from `subjectOf` in `db.svelte.ts` (modify). Verify the test: a nameless block at order 2 reads "Block 3", a nameless route and a nameless block without an order read "Unnamed", and a name is trimmed.
- [ ] 1.7 Move `queuedKey` and `queuedOnDevice` out of `queue.ts` into `sync/powersync/queue/queuedOnDevice.ts` (create) and repoint `db.svelte.ts` and `ui/connectivity/engine.ts` (modify). Verify the key text is unchanged and the web typecheck passes.

## 2. Forms

Test first: `formError` in 2.3, with its two texts written out in full.

- [ ] 2.1 Add `zod` to the dependencies of `packages/shared/package.json`, the `forms`, `queue`, `entities` and `upload` entries to `exports` and `imports`, and `#messages/*` to `imports` (modify). Verify `npm ls zod` shows the version the web app uses, once.
- [ ] 2.2 Move `components/forms/validation/zod.ts` to `packages/shared/src/forms/zod.ts` with `git mv`, leave the one-line re-export of design 2, and move the exemption in `eslint.config.js` (modify). Verify `zod.locale.test.ts` passes unchanged and is red without the `config` call.
- [ ] 2.3 Create `packages/shared/src/forms/formError.ts` and its test, and call it from the web's `formError` (modify). Verify the test holds the exact text for a key with and without a parameter, and the web typecheck still refuses a wrong parameter.
- [ ] 2.4 Move `intFromString`, `stringToInt`, `stringToIntOptional` and `rowIdFromString` from `validation/schemas.ts` to `packages/shared/src/forms/fields.ts`, and repoint their importers (modify). Verify both typechecks pass.

## 3. Schemas

Test first: none. The contract test and the baseline of 1.1 cover the move.

- [ ] 3.1 Move the schemas of design 9 for ascents, favorites, notifications and reactions into `schema.ts` files under `packages/shared/src/entities/`, with `COMMENT_MAX_LENGTH`, `optimisticReactionId`, `isEmoji`, `normalizeEmoji` and the favorite constants, and repoint every importer (modify). Verify both typechecks and the contract test pass.

## 4. The queue

Test first: none. The moved tests keep their expected values.

Two commits: 4.1 to 4.4, then 4.5.

- [ ] 4.1 Declare the timers and `AbortController` in `packages/shared/src/globals.d.ts`, and move `entities/ref/subject.ts` to `queue/keys.ts` and `queue.ts` to `queue/queue.ts` with `git mv`, its types from `@powersync/common`; `Conflict` moves there from `components/forms/seed/was.ts` (modify). Verify the shared typecheck passes.
- [ ] 4.2 Move `queue/contract/subject.ts` and `entities/device/deviceRemoval.ts` to `packages/shared/src/queue/` with `git mv` (modify). Verify the shared typecheck passes.
- [ ] 4.3 Move the ascent, favorite, notification and reaction `write/queue.ts` files to `packages/shared/src/entities/` with `git mv`, create `queue/queueable.ts` with their ten mutators and `READ_STATE`, and build the web's `queueable` from it (modify). Verify the contract test passes over all 33 with `queueable.contract.json` unchanged, and `grep` finds no `@powersync/web` in `packages/shared`.
- [ ] 4.4 Repoint every remaining web importer: the guidebook entries, `entities/device/`, `sync/write/write.ts`, `db.svelte.ts`, `engine.ts`, `undo.ts`, `route/write/writes.ts`, `WriteOutcomes`, `editSession.svelte.ts` and the tests (modify). Verify the web typecheck passes.
- [ ] 4.5 Add `@powersync/node` to the shared `devDependencies`, move `queue.harness.ts`, keep it out of the library typecheck and the mutation run, and move the tests that need no web code (`queue.test`, `queue.server.test`, `queue.devicerows`, `queue.comments`, `queue.favorites`) beside the queue (modify). Verify the shared tests run them, and both packages together run as many cases as before.
  - Apply note: the "read a queued markRead back" case of `queue.server.test.ts` needs the web's mappers and stays in the web app, and so does the "saves a route made offline by its device uuid" case of `queue.favorites`, which queues `routes.create`. The emoji case of `queue.server.test.ts` reads its card with `cardRow(EVENT_CARD, ...)` from `powersync/cardTree`. `queueable` in the moved tests is the library's.

## 5. The `refused` callback

Test first: every case of 5.1, one at a time, starting with the plain server refusal.

- [ ] 5.1 Add `refused` to `createUploader` and call it as design 8 describes (modify). Verify new cases in `queue.server.test.ts`: a server refusal calls it once with its intent and message, when `write_outcomes` already holds it; an applied write never; an edit behind a refused edit once; a write in a refused create's group once; a dropped write never; a callback that throws leaves the queue empty and the next write sent; an edit retried after its transaction did not complete, whose outcome now names itself as `cause`, not a second time.
  - Apply note: for the retry, pass the uploader a `Proxy` over the harness database whose first transaction's `complete` throws. No harness change is needed.

## 6. Upload limits

Test first: `imageRejection` with a plain `{ name, size }`, red in the typecheck.

- [ ] 6.1 Move the limits of design 10 from `entities/guidebook/file/upload/upload.ts` to `packages/shared/src/upload/limits.ts` with their tests, and repoint their importers (modify). Verify the shared tests and the rest of `upload.test.ts` pass, and `imageRejection` takes a plain `{ name, size }`.

## 7. Docs and the parent plan

- [ ] 7.1 Update the paths in `CONTEXT.md` (**intent**), `apps/web/AGENTS.md` and `.agents/skills/scaffold-entity/SKILL.md`, and in `packages/shared/AGENTS.md` the allowed globals, zod and the `entities/` layout (modify). Verify `grep` finds no moved path in them.
- [ ] 7.2 In `add-native-app/design.md`, name the new files in the context and decisions 1 and 5, that `blocks.create` moves with #1292 and the other guidebook entries with the native edit screens, how the app reads `cause`, and that Save is queueable now, where decision 34 and the proposal's non-goal say it waits for #1148; in its `tasks.md`, list #1374, the check of design 6, under the foundations (#1299) (modify). Verify `openspec validate add-native-app` passes and each named file exists.

## 8. Verification sweep

- [ ] 8.1 Run 1.1's throwaway test again. Verify its file equals the baseline, then delete the test.
- [ ] 8.2 Over the touched paths: `npx prettier --write`, `npx eslint`, the shared tests, the web `browser`, `server` and `server-serial` projects, both typechecks, `npm run lint:unused`, `lint:duplication`, `lint:health` (`npm run lint:baseline` only for entries the moves made stale), a production build, then `npx vitest run src/sw.size.test.ts` in `apps/web`. Verify all clean.
  - Apply note: the database tests need the throwaway Postgres of `ci/local.sh`.
- [ ] 8.3 Run `queue.local.server.test.ts` with `POWERSYNC_QUEUE_LOCAL=1` against a local PowerSync service on the throwaway database. Verify it ran and passed, not skipped.
- [ ] 8.4 Run the shared mutation tests over `queue/queue.ts`, `forms/` and `upload/`. Verify the survivors are listed under this task, for the pull request to copy.
  - Apply note: the suites for creates, deletes, edits and moves stay in the web app, so check a `queue.ts` survivor against them before calling it one.
- [ ] 8.5 Drive the upgrade: on a build of the base commit, go offline and queue an ascent, a route edit, a new block without a name, a comment and an emoji; serve the new build in the same browser profile and go online. Verify each write reaches the server once and the queue is empty.
- [ ] 8.6 Drive at 375x667 and 1280x800, in en and de: an ascent logged offline shows at once and uploads; a refused edit of a nameless block shows the notice with "Block 3" and reopens its form; a photo of the wrong type and one over the limit are refused with today's text. Verify no console errors.

## Discovered

- [ ] [later] #1375 A refused edit, move, merge, reorder or restore loses its message and its notice when the app closes after its row is marked refused and before the transaction completes: the retry overwrites the outcome with itself as `cause`. Reproduced on today's queue. A fix must also keep a dismissed refusal dismissed, let a corrected edit through, and not hold later edits behind a write that was applied on the retry. After a refused restore, the writes dropped with its row must also be refused; today they vanish without a notice.
