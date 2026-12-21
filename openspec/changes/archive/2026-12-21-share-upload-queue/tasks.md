# Tasks

"Shared tests" means `npx vitest run` in `packages/shared`; "web tests" means `npx vitest run --project server <files>` in
`apps/web` (`--project browser` for files not named `*.server.test.ts`). Web paths are relative to `apps/web/src/lib/`. Every
new test is seen red once by breaking the code it covers. A group is one commit. Task numbers of
the issue: groups 1 to 4 are A3.7, group 5 is A3.8, group 6 is A3.9.

## 1. Edit in place

Test first: the names in 1.6 (a stored name comes out of `describeRow`, and `namedSubject` words it). The v4 case of 1.3 and the emoji cases of 1.5 hold before and after, so each is seen red by breaking the code.

- [x] 1.1 Record the baseline of design 7: a throwaway server test, not committed, that parses every shape in `queueable.contract.json` and wrong shapes for each mutator with `serverMutatorDefs` and writes the results and issues to a file outside the repository (create). Verify the file holds all 33 names, and an entry with an issue for each.
  - Apply note: for the ten mutators that move, one wrong shape per check: an unknown key in `was`; each number just outside its range; a non-uuid string id; a zero and a negative id; a bad enum value; two emoji and a letter as an emoji; an empty comment and one of 5001 characters.
- [x] 1.2 Remove what design 11 lists, in place (`queue.ts`, `contract/subject.ts`, `deviceRemoval.ts`, `reaction/model/dto.ts`, `upload.ts`, `validation/zod.ts`, and the `createdWords` mock in `sync/write/write.test.ts`, modify). Verify the queue tests, the web typecheck and `npm run lint:unused` pass.
- [x] 1.3 Take the write id in `enqueue` (`sync/powersync/queue/queue.ts`) from SQLite's `uuid()` (modify). Verify the queue tests pass, and a new case that the id is a v4 uuid.
- [x] 1.4 In `queue.ts`, build the query string of `parentlessHref` with `encodeURIComponent` and replace `findLast` with `filter(...).at(-1)`; type `deleteCommentQueue` by `commentIdSchema` (modify). Verify the queue tests pass.
- [x] 1.5 Build the `isEmoji` expression when it is called (`entities/feed/reaction/model/dto.ts`, modify), and drop the sentence about its regex from the build target comment in `apps/web/vite.config.ts` (modify). Verify a test through `toggleReactionSchema`: one emoji, a skin tone and a joined one pass; two emoji and a letter fail.
- [x] 1.6 Return the stored name and a block's `order` from `describeRow` and `createEntry`, add `order` to `Subject`, and create `sync/powersync/db/namedSubject.ts` with its test; call it from `subjectOf` in `db.svelte.ts` (modify). Verify the test: a nameless block at order 2 reads "Block 3", a nameless route and a nameless block without an order read "Unnamed", and a name is trimmed.
- [x] 1.7 Move `queuedKey` and `queuedOnDevice` out of `queue.ts` into `sync/powersync/queue/queuedOnDevice.ts` (create) and repoint `db.svelte.ts` and `ui/connectivity/engine.ts` (modify). Verify the key text is unchanged and the web typecheck passes.

## 2. Forms

Test first: `formError` in 2.3, with its two texts written out in full.

- [x] 2.1 Add `zod` to the dependencies of `packages/shared/package.json`, the `forms`, `queue`, `entities` and `upload` entries to `exports` and `imports`, and `#messages/*` to `imports` (modify). Verify `npm ls zod` shows the version the web app uses, once.
- [x] 2.2 Move `components/forms/validation/zod.ts` to `packages/shared/src/forms/zod.ts` with `git mv`, leave the one-line re-export of design 2, and move the exemption in `eslint.config.js` (modify). Verify `zod.locale.test.ts` passes unchanged and is red without the `config` call.
- [x] 2.3 Create `packages/shared/src/forms/formError.ts` and its test, and call it from the web's `formError` (modify). Verify the test holds the exact text for a key with and without a parameter, and the web typecheck still refuses a wrong parameter.
- [x] 2.4 Move `intFromString`, `stringToInt`, `stringToIntOptional` and `rowIdFromString` from `validation/schemas.ts` to `packages/shared/src/forms/fields.ts`, and repoint their importers (modify). Verify both typechecks pass.

## 3. Schemas

Test first: none. The contract test and the baseline of 1.1 cover the move.

- [x] 3.1 Move the schemas of design 9 for ascents, favorites, notifications and reactions into `schema.ts` files under `packages/shared/src/entities/`, with `COMMENT_MAX_LENGTH`, `optimisticReactionId`, `isEmoji`, `normalizeEmoji` and the favorite constants, and repoint every importer (modify). Verify both typechecks and the contract test pass.

## 4. The queue

Test first: none. The moved tests keep their expected values.

- [x] 4.1 Declare the timers and `AbortController` in `packages/shared/src/globals.d.ts`, and move `entities/ref/subject.ts` to `queue/keys.ts` and `queue.ts` to `queue/queue.ts` with `git mv`, its types from `@powersync/common`; `Conflict` moves there from `components/forms/seed/was.ts` (modify). Verify the shared typecheck passes.
- [x] 4.2 Move `queue/contract/subject.ts` and `entities/device/deviceRemoval.ts` to `packages/shared/src/queue/` with `git mv` (modify). Verify the shared typecheck passes.
- [x] 4.3 Move the ascent, favorite, notification and reaction `write/queue.ts` files to `packages/shared/src/entities/` with `git mv`, create `queue/queueable.ts` with their ten mutators and `READ_STATE`, and build the web's `queueable` from it (modify). Verify the contract test passes over all 33 with `queueable.contract.json` unchanged, and `grep` finds no `@powersync/web` in `packages/shared`.
- [x] 4.4 Repoint every remaining web importer: the guidebook entries, `entities/device/`, `sync/write/write.ts`, `db.svelte.ts`, `engine.ts`, `undo.ts`, `route/write/writes.ts`, `WriteOutcomes`, `editSession.svelte.ts` and the tests (modify). Verify the web typecheck passes.
- [x] 4.5 Add `@powersync/node` to the shared `devDependencies`, move `queue.harness.ts`, keep it out of the library typecheck and the mutation run, and move the tests that need no web code (`queue.test`, `queue.server.test`, `queue.devicerows`, `queue.comments`, `queue.favorites`) beside the queue (modify). Verify the shared tests run them, and both packages together run as many cases as before.
  - Apply note: the "read a queued markRead back" case of `queue.server.test.ts` needs the web's mappers and stays in the web app, and so does the "saves a route made offline by its device uuid" case of `queue.favorites`, which queues `routes.create`. The emoji case of `queue.server.test.ts` reads its card with `cardRow(EVENT_CARD, ...)` from `powersync/cardTree`. `queueable` in the moved tests is the library's.

## 5. The `refused` callback

Test first: every case of 5.1, one at a time, starting with the plain server refusal.

- [x] 5.1 Add `refused` to `createUploader` and call it as design 8 describes (modify). Verify new cases in `queue.server.test.ts`: a server refusal calls it once with its intent and message, when `write_outcomes` already holds it; an applied write never; an edit behind a refused edit once; a write in a refused create's group once; a dropped write never; a callback that throws leaves the queue empty and the next write sent; an edit retried after its transaction did not complete, whose outcome now names itself as `cause`, not a second time.
  - Apply note: for the retry, pass the uploader a `Proxy` over the harness database whose first transaction's `complete` throws. No harness change is needed.

## 6. Upload limits

Test first: `imageRejection` with a plain `{ name, size }`, red in the typecheck.

- [x] 6.1 Move the limits of design 10 from `entities/guidebook/file/upload/upload.ts` to `packages/shared/src/upload/limits.ts` with their tests, and repoint their importers (modify). Verify the shared tests and the rest of `upload.test.ts` pass, and `imageRejection` takes a plain `{ name, size }`.

## 7. Docs and the parent plan

- [x] 7.1 Update the paths in `CONTEXT.md` (**intent**), `apps/web/AGENTS.md` and `.agents/skills/scaffold-entity/SKILL.md`, and in `packages/shared/AGENTS.md` the allowed globals, zod and the `entities/` layout (modify). Verify `grep` finds no moved path in them.
- [x] 7.2 In `add-native-app/design.md`, name the new files in the context and decisions 1 and 5, that `blocks.create` moves with #1292 and the other guidebook entries with the native edit screens, how the app reads `cause`, and that Save is queueable now, where decision 34 and the proposal's non-goal say it waits for #1148; in its `tasks.md`, list #1374, the check of design 6, under the foundations (#1299) (modify). Verify `openspec validate add-native-app` passes and each named file exists.

## 8. Verification sweep

- [x] 8.1 Run 1.1's throwaway test again. Verify its file equals the baseline, then delete the test.
- [x] 8.2 Over the touched paths: `npx prettier --write`, `npx eslint`, the shared tests, the web `browser`, `server` and `server-serial` projects, both typechecks, `npm run lint:unused`, `lint:duplication`, `lint:health` (`npm run lint:baseline` only for entries the moves made stale), a production build, then `npx vitest run src/sw.size.test.ts` in `apps/web`. Verify all clean.
  - Apply note: the database tests need the throwaway Postgres of `ci/local.sh`.
- [x] 8.3 Run `queue.local.server.test.ts` with `POWERSYNC_QUEUE_LOCAL=1` against a local PowerSync service on the throwaway database. Verify it ran and passed, not skipped.
- [x] 8.4 Run the shared mutation tests over `queue/queue.ts`, `forms/` and `upload/`. Verify the survivors are listed under this task, for the pull request to copy.
  - Apply note: the suites for creates, deletes, edits and moves stay in the web app, so check a `queue.ts` survivor against them before calling it one.
  - Result: 639 mutants, 450 killed. Of the 155 left in `queue.ts`, the web suites kill 87. The 68 others are in moved lines, but for `refused?.`, where the call without a callback throws and is caught. They are:
    - messages of errors, and the check for an unexpected `ps_crud` row (72, 73, 211, 216, 354);
    - optional chaining on answers and entries that the tests always give (199, 208, 210, 213, 242, 447, 449, 451, 509);
    - the end of a send: its timer, `abort` and the failure count (165 to 167, 217), and a send that gets no answer (163);
    - the order and the marks of dropped rows sent again (238, 244, 245, 249, 258, 388, 389), and the day after which they are forgotten (365, 366);
    - an edit whose transaction has no id (266), the return values of steps that end a write (268, 298, 308, 313, 327, 332, 338, 347), and shortcuts that save a query (301, 317, 320);
    - the order in which a refused group is queued again (447 to 451), and a stored answer or conflict that is missing (464, 513);
    - the range of a device's temporary number (521) and an id that is not text (525).
  - Not checked against the web suites: `forms/fields.ts` (23, tested by the web's form schemas), `forms/zod.ts` (1, killed by the web's `zod.locale.test.ts`), and in `upload/limits.ts` (10) MIME types, the video limit and names without an extension.
- [x] 8.5 Drive the upgrade: on a build of the base commit, go offline and queue an ascent, a route edit, a new block without a name, a comment and an emoji; serve the new build in the same browser profile and go online. Verify each write reaches the server once and the queue is empty.
- [x] 8.6 Drive at 375x667 and 1280x800, in en and de: an ascent logged offline shows at once and uploads; a refused edit of a nameless block shows the notice with "Block 3" and reopens its form; a photo of the wrong type and one over the limit are refused with today's text. Verify no console errors.

## Discovered

- [ ] [later] #1375 A refused edit, move, merge, reorder or restore loses its message and its notice when the app closes after its row is marked refused and before the transaction completes: the retry overwrites the outcome with itself as `cause`. Reproduced on today's queue. A fix must also keep a dismissed refusal dismissed, let a corrected edit through, and not hold later edits behind a write that was applied on the retry. After a refused restore, the writes dropped with its row must also be refused; today they vanish without a notice.
- [ ] [later] #1376 An edit of a row made offline is lost when the row is deleted, the upload decides to send none of it, and Undo comes after that: only the create is sent, with its first values. Reproduced on today's queue. A retried Undo can also split a refused group into two notices.
