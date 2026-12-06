# Tasks

Test seams, agreed for test-first work. Tests go through these interfaces only, one red test and its minimal
implementation at a time:

1. **Server mutators, through push** (`mutators.server.test.ts`): answers, the rows the caller can read, and
   notifications.
2. **The device queue,** through `enqueue` and `createUploader` with a fake `Sender` (`queue.server.test.ts`). Only
   what `send` received and the refusal list are observed, never `queued_rows`, a hook or the `ps_crud` reader
   directly. The one exception is task 3.1's guard on the `ps_crud` row shape.
3. **The thread resource** (`resources.powersync.svelte.ts`).
4. **`Comments.svelte`.**
5. **`WriteOutcomes.svelte`.**

First slice: a comment sent twice by uuid gives one row and one notification (seam 1). Next: the drop (seam 2).

## 1. Schema and sync config

- [x] 1.1 Add `uuid` (`uuid`, not null, default `gen_random_uuid()`, unique index) to `reactions` in `schema.ts` with a
      one-line column comment, run `generate:drizzle` under the next free migration number (confirm 0157 against open
      branches), `generate:zero`, and verify on a throwaway database (`ci/local.sh up`) that every existing row has a
      distinct uuid after `npm run migrate`.
- [x] 1.2 Add the local-only `pending` column for `reactions` in `scripts/generate-powersync-schema.ts`, run
      `generate:powersync`, and verify `schema.server.test.ts` passes.
- [x] 1.3 Change both `reactions` queries in `deployment/powersync/sync-config.yaml` to `uuid AS id, id AS nid`, and
      verify `streams.server.test.ts` and `streams.local.server.test.ts` pass with a row's `id` equal to its uuid.

## 2. Server: ids, a repeatable create, delete and restore safe to send twice

- [x] 2.1 Widen `postCommentSchema.parentId` and `commentIdSchema.commentId` to serial or uuid, and add an optional
      `uuid` to `postCommentSchema`, in `reaction/dto.ts`. Leave `toggleReactionSchema` alone. Verify a dto test
      accepts both forms and rejects a non-uuid string.
  - Apply note (P23): these names and args stay accepted while a device may hold an intent, so a server
    rollback below this release is not possible once comments queue.
- [x] 2.2 Add `commentWhere(id)` in `reaction/edit.server.ts`, use it in the post (parent), delete and restore
      `requireRow` loaders, and switch every later use of the raw arg to the loaded row's serial `id`. Verify in
      `mutators.server.test.ts` that reply, delete and restore each work by uuid and refuse an unknown uuid with 404
      `comments_notFound`.
  - Apply note (P16): the raw-arg uses are `planRemoval`'s id, the answered `data`,
    `deletedComments.reactionFk`, and restore's update and delete by id.
  - Apply note (P21): the handler tests run through push in `mutators.server.test.ts`.
    `reaction.server.test.ts` only covers the notify helpers.
- [x] 2.3 Make `postCommentRow` insert under `uuid` with `onConflictDoNothing`, answer the existing row's serial to its
      author, and refuse another member's uuid with `error_server_title`. Verify tests that a second send makes one row
      and one notification, and that a foreign uuid is refused.
  - Apply note (P15): run the dedupe lookup FIRST, before the event and parent checks. A resend
    after the parent was deleted, or after the author deleted the comment (`user_fk` null), must still answer the
    first result. Match the lookup on `uuid` and `type = 'comment'`, and identify the author through
    `deleted_comments` when `user_fk` is null. A conflicting row hidden by RLS must refuse exactly as a visible one,
    never a 500 from `returning` coming back empty. The unique index tells a caller whether a uuid exists anywhere;
    that is accepted, since uuids only reach region readers.
  - Apply note (P33): `postComment` runs `asCaller`, and `deleted_comments` has no policy, so it can't be read as the
    caller. Use one narrow privileged select keyed on the stored row's id that answers only when the kept copy's
    `user_fk` is the caller's, and name it in `gates.test.ts`. Never move `postCommentRow` to `asPrivileged` as a
    whole.
- [x] 2.4 Make delete answer applied, writing nothing, on a comment already deleted (by its author or an admin) in a
      region the caller can read: the gate, the skip in `mutators.server.ts`, and `writeCommentDelete`'s race 404. Make
      restore answer applied on a comment of the caller's that already stands. Verify tests: delete twice, a delete
      after an admin removal, two deletes racing past the gate, restore twice, and a restore past the day still
      refused with 403 `form_noPermission`.
  - Apply note (P14): restore runs `asPrivileged`, so the "already stands" branch keeps `type = 'comment'`
    and `checkRegionPermission(READ)`.
  - Apply note (P34): the race's applied answer returns where `error(404)` is today, before the `deleted_comments`
    insert, `recordRemoval` and the notification drop. Test that an author's delete racing an admin removal leaves
    no `deleted_comments` row, and that a restore of that comment is refused.
- [x] 2.5 Run `npm run test:mutation:server -- 'src/lib/entities/reaction/edit.server.ts'` (read `stryker/README.md`
      first) and verify that no survivor is left in the changed handlers.

## 3. The queue's general rules

- [x] 3.1 Add the optional `creates`, `refersTo`, `removes` and `restores` hooks to `QueueEntry` in
      `src/lib/powersync/queue.ts`, and one helper that reads the queued intents in order from `ps_crud`. Verify a
      test fails if the helper meets a changed row shape.
- [x] 3.2 Add the local-only `queued_rows` table (`id`, `state`, `root`, `args`) and `write_outcomes.cause` in
      `localTables.ts`. Clear `sent` and `refused` rows once no intent is queued, and `dropped` rows after a day. Verify
      through seam 2: an Undo a day after the drop still sends exactly one create.
- [x] 3.3 In `createUploader`, mark a create `sent` before sending it. Drop (mark `dropped`, complete unsent) a create
      that was never tried and is deleted before it uploads, together with every intent naming it, unless another
      queued create refers to it. For a create standing after a delete and Undo, drop only the remove and restore
      pairs. Send a restore of a `dropped` uuid as its create, from the stored args, and mark it `sent`. Verify tests
      for: - written and deleted; - deleted with a reply waiting (all sent); - deleted after it uploaded (sent); - deleted and undone; - sent without an answer, then deleted (both sent); - the drop kept across a held 500 and a reopened database; - Undo after the queue emptied (one create sent); - Undo while the delete still waits behind a held write (the delete skipped, one create sent).
  - Apply note (P36): the "standing" skip is decided at the create, but after the create is sent `queued_rows` only
    says `sent`. Decide it at the remove instead: a remove of `u` with a restore of `u` queued after it is completed
    unsent. A restore that still goes out is harmless under D8.
  - Apply note (P40, major, converged): a substituted create can be retried. Its `sent` row records the restore's
    write id as `root`, every retry of that intent substitutes the create again, and its outcome is kept and refused
    as a create (with the stored text), so Copy and Open have the text. Add a test: Undo after the drop, the
    substituted create held with no answer and then resent, ending with one comment on the server.
  - Apply note (P41): clear a `dropped` row only after a day AND once no queued intent names it. Otherwise a restore
    queued online and then stuck offline for more than a day goes out as a plain restore and is refused.
  - Apply note (P37): in the held-500 test, put the held write between the create and the delete, so that the stored
    decision is what the reload exercises.
- [x] 3.4 In `createUploader`, refuse without sending every intent naming a `refused` uuid, with `cause` set to the
      root's write id, and mark the rows it creates `refused` under the same root. Verify tests for: - a refused comment with a reply and the reply's delete (one root, nothing sent); - a reply to a reply (same root); - an unrelated later write still sent; - the same after reopening the database; - a refusal settled by an online form, with a dependent queued behind it.
- [x] 3.5 Group refusals in `db.svelte.ts` `watchRefusals` (roots only, dependents attached) and make dismissing a root
      remove its dependents. Verify in `db.svelte.test.ts`.
- [x] 3.6 Write the rules into CONTEXT.md under **intent** and **refusal** (every intent sent as made, the one exception
      for a create never tried and deleted, dependents refused with their create, `queued_rows`). Add the queued comment
      exception to AGENTS.md's "creates and deletes await `.server`" line. Verify no em-dash.
  - Apply note (P25): the main-spec requirements "Queued writes are sent in the order they were made" and "A
    refusal that arrives later is shown until dismissed" have no MODIFIED block. The new ADDED requirements state the
    exceptions. If `openspec validate` or archive flags the overlap, add MODIFIED blocks quoting the sibling-merged
    text.
- [x] 3.7 Run `npm run test:mutation:server -- 'src/lib/powersync/queue.ts'` (read `stryker/README.md` first) and
      verify that no survivor is left in the drop, attempted and refusal branches.

## 4. Comment writes on the device

- [x] 4.1 Add `uuid` and `pending` to `CommentListItem` (`reaction/dto.ts`), `reaction/mapper.ts` and the `COMMENT`
      card tree in `commentRows.ts`. Verify `mapper.test.ts` and `threads.test.ts` cover both builds' rows.
- [x] 4.2 Add queue entries for `reactions.postComment`, `reactions.deleteComment` and `reactions.restoreComment` in
      `reaction/queue.ts`, with their hooks and `reopen` (`/events/<id>`, or `undefined` when the event isn't on the
      device), and register them in `queueable.ts`. Verify in `queue.server.test.ts` that each writes the expected
      local row (a reply to a reply filed under `parent_fk ?? nid`; a restore of a `dropped` uuid re-inserting its
      row from the stored args) and that the hooks name the right uuids.
  - Apply note (P26): restore's `apply` must also bring back the body, `user_fk` and `auth_user_fk` when the
    server's erased delete has already synced. Read them from the queued delete's local snapshot, or keep showing
    the pending row until upload.
- [x] 4.3 Make `writes.ts` `deleteComment` and `restoreComment` take `number | string` plus `{ direct }`. Have the
      PowerSync callers pass the uuid and the in-place Undo key on it. Subtract: `deleteComment` becomes a plain
      `write` (no answered id), and the Undo state in `Comments.svelte` drops the field that held that id; the
      server keeps answering it for older tabs. `writes.ts` stays free of PowerSync code (it has
      no twin; the queue layer handles a drop). Verify in `Comments.svelte.test.ts` that delete then Undo on a pending
      comment restores it, and that a real Zero `vite build` still passes `zeroGuard` (the guards skip vitest).
  - Apply note (P35): the composer's reply sends `parentId: thread.replyTo?.id` (`CommentComposer.svelte:53`); for a
    parent that hasn't uploaded it must send `replyTo.uuid`.
- [x] 4.4 Pass `direct: true` from `RemovalForm.svelte`, and verify in `write.powersync.test.ts` that a removal is
      refused offline and never queued.

## 5. Thread UI

- [x] 5.1 Show the "Not uploaded yet" mark on a pending comment in `Comments.svelte`, and allow answering and deleting
      it. Verify in `Comments.svelte.test.ts`.
- [x] 5.2 In `resources.powersync.svelte.ts`, answer the device's own pending rows for a thread that was never held:
      in place of "empty" when the count is 0, and below the "Not downloaded" notice otherwise. Subtract: the
      `answer.count === 0` shortcut goes; the pending rows decide whether the thread is empty. Keep the composer
      enabled whenever the event is on the device. Verify in `resources.powersync.svelte.test.ts` and
      `Comments.svelte.test.ts` that the card count is unchanged.
  - Apply note (P27): a comment posted offline in a thread closed more than an hour before reconnecting loses
    its hold (`threads.ts` TTL). Consider holding the thread of every comment still queued.
- [x] 5.3 On the event page, fill the composer from a `restore` query naming a refused comment group, and dismiss the
      refusal once it is posted again, as `routes/(app)/routes/[id]/ascents/add/+page.svelte` does. Verify in a
      component test.
- [x] 5.4 Show one entry per root refusal in `WriteOutcomes.svelte`, with Copy (through
      `src/lib/state/clipboard.svelte.ts`) for a comment group whose card is gone. Verify in a component test that
      Copy puts the joined texts on the clipboard.
- [x] 5.5 i18n: rename `ascents_notUploaded` to `queued_notUploaded` and add `queued_copy`, in both `messages/en.json`
      and `messages/de.json` (sorted, no em-dash) through `/add-i18n-keys`. Verify `npm run check` finds no stale key.

## 6. Verification sweep

- [x] 6.1 Over the touched paths, run `npx prettier --write`, `npx eslint`,
      `npx vitest run --project server` and `--project browser`, and the typecheck (`svelte-check` beside a live
      server). Then run `npm run lint:unused`, `lint:duplication` and `lint:health`. Verify that all pass, with no new
      baseline entries.
- [x] 6.2 Drive the PowerSync build (`PUBLIC_SYNC_ENGINE=powersync`) on the throwaway stack, at 375x667 and 1280x800: - comment and answer offline, then reconnect; - write and delete offline (the server holds nothing, nobody is notified); - delete and Undo offline; - a refused comment with an answer (one notice, Open fills the composer); - post in a thread that was not downloaded, and on a card with no comments.
      Verify each against its spec scenario, with psql checks on `reactions` and `notifications`.
- [x] 6.3 Drive the Zero build once: post, answer, delete and Undo online, and react to someone else's comment.
      Verify that it behaves as before the change.

## Workflow follow-up

- Before archiving, archive `add-r2-feed`, `add-r2-inbox` and `add-r2-comments`, whose deltas these build on.
- Release order: migrate, deploy `sync-config.yaml`, deploy the app.
