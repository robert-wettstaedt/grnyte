# Design

## Context

See proposal.md, Why. Current state that shapes the approach:

- **The device queue.** `src/lib/powersync/queue.ts` holds it.
  - `enqueue` writes the optimistic rows and an intent row (`mutations`, insert-only) in one transaction.
  - `createUploader` sends one PowerSync crud transaction at a time, in order. It keeps the answer in the local
    `write_outcomes` table, and throws only while the answer may still change (no answer, 401, 429, a 500 under the
    cap).
  - `queueable.ts` maps mutator names to a `QueueEntry` (`apply`, `reopen`). `write.powersync.ts` queues a mutator
    whose name is listed there, unless the call passes `direct`.
- **Ascents as the model.** `ascents` is the precedent for rows created offline:
  - a `uuid` column next to the serial, synced as `uuid AS id, id AS nid`;
  - a negative random local `nid`, and a local-only `pending` column (`scripts/generate-powersync-schema.ts`);
  - a server create that dedupes with `onConflictDoNothing({ target: ascents.uuid })` and `madeBefore`.
  - The milestone design (`migrate-sync-to-powersync-milestone/design.md`, Ids) fixes this as the rule for every
    table whose rows are created offline.
- **Comments.** Comments are `reactions` rows with `type = 'comment'`, serial id only, synced as `id AS nid`. The
  thread tree (`commentRows.ts`, `cardTree.ts`) joins `parent_fk` to `nid`.
  - `postComment`, `deleteComment` and `restoreComment` take serial ids and are not queueable.
  - A second delete is refused with 403 `form_noPermission`: the row is still readable, so `requireRow` finds it, and
    the gate's `deletedAt == null` check fails. Only a delete that raced past the gate meets `writeCommentDelete`'s 404.
  - A second restore is refused the same way (403), because the `deleted_comments` copy is gone.
- **Emoji.** You can't react to your own comment: the server refuses it, and the picker is hidden on your own line.
- **PowerSync docs.** They recommend client UUIDs mapped to serial ids on the server
  ([client-id](https://docs.powersync.com/usage/sync-rules/client-id),
  [sequential-id-mapping](https://docs.powersync.com/tutorials/client/data/sequential-id-mapping)). For a write that
  will never apply, they recommend completing it rather than throwing, since throwing holds every later write
  ([write-path concepts](https://docs.powersync.com/handling-writes/write-path/concepts.md)). They offer no way to
  edit or merge queued entries, and no tracking of which writes depend on which; both are ours to build.

Reads stay as they are: threads read the device (`add-r2-comments`). Writes stay Zero custom mutators, run on the app
server by `/api/sync/mutate`. No remote function changes.

## Goals / Non-Goals

**Goals:**

- Rules for rows created offline that areas, blocks and routes can reuse without reshaping the queue: optional
  `QueueEntry` hooks, read by the uploader.
- Comment writes that are safe to send twice and late, on the server.

**Non-Goals:**

- A generic way to merge a create with later edits.
- Changing PowerSync's own queue (`ps_crud`) in any way other than completing transactions.
- Any change to the Zero build's behaviour.

## Decisions

### D1. `reactions.uuid`, synced as the row id

Add `uuid uuid not null default gen_random_uuid()`, with a unique index. The default backfills existing rows when the
migration runs. Every `reactions` query in `sync-config.yaml` selects `uuid AS id, id AS nid`. The serial stays the
primary key and the foreign key target, and all URLs keep the serial.

The device makes ids with `randomId()` (v4, which also works on insecure origins, unlike `crypto.randomUUID`).

- _Alternative:_ uuid primary keys. Rejected in the milestone design: every foreign key would change type, and the
  id-based URLs would need redirects.
- _Alternative:_ a `parent_uuid` column kept in step by triggers (PowerSync's tutorial). Not needed: on the device a
  reply points at its parent's local `nid`, and the server looks up `parentId` in the mutator (D2).

### D2. One parameter, serial or uuid

These args become `z.union([positive int, z.uuid()])`:

- `postCommentSchema.parentId`
- `commentIdSchema.commentId` (used by delete and restore)

`postCommentSchema` gains an optional `uuid`. A union only widens, so tabs from before the release keep sending
integers. One parameter can't hold both forms or neither, which two parameters would need a rule against.

The emoji tap (`toggleReactionSchema.commentId`) stays serial only. You can't react to your own comment
(`toggleReactionRow` refuses `row.userFk === user.id`, and `CommentReactions.svelte` hides the picker on your own
line), and nobody else can see a comment that hasn't uploaded. So no emoji ever names one, and the emoji queue and the
Zero `toggle` don't change.

A new helper in `reaction/edit.server.ts`, `commentWhere(id)`, returns `eq(reactions.id, n)` or
`eq(reactions.uuid, s)`. Every comment handler uses it inside its existing `requireRow` loader, so the gate still reads
the stored row. When a uuid has no row, `requireRow` answers 404 `comments_notFound` (`require.server.ts`). This is the
server-side check behind D5. After the gate, every handler uses the loaded row's serial `id`, never the raw arg, for
the writes, `deleted_comments`, `planRemoval` and the answered data.

### D3. A create that is safe to repeat

`postCommentRow` inserts with `uuid` and `onConflictDoNothing({ target: reactions.uuid })`. When nothing was inserted,
it reads the caller's row under that uuid and answers its id, as the first send did. Notifications run only for an
insert. A uuid that belongs to another member's row, or to a row the caller can't read, is refused with
`error_server_title` and nothing more, as ascents' `madeBefore` refuses.

### D4. Hooks on `QueueEntry`, read by the uploader

`QueueEntry` gains four optional hooks, each from args to a uuid, and a fifth, `text(args)`, the words a refusal gives back:

- `creates(args)`: the row the intent creates, if any.
- `refersTo(args)`: the row it answers (a reply's parent). A delete or restore names its row through `removes` or `restores`.
- `removes(args)`: the row it deletes.
- `restores(args)`: the row it brings back.

Entries without hooks behave exactly as today.

**The decision is stored, not held in memory.** A new local-only table, `queued_rows`, keeps one row per uuid the
queue has decided something about: `{ id: uuid, state: 'sent' | 'dropped' | 'refused', root: write id, args }`. Every
tab's uploader reads it, so a decision outlives the upload pass, a reload, and another tab taking over the upload.
`sent` and `refused` rows are cleared once no intent is queued. `dropped` rows are kept for a day, the server's own
Undo window, because the in-place Undo can still run after the queue empties. It is kept apart from `write_outcomes`, which a form's `settle` and a
dismissal delete while dependents may still be queued.

**The attempted mark.** Before it sends an intent with `creates(args) = u`, the uploader writes `u` as `sent`. A
create marked `sent` is never dropped. Its send may have been applied with the answer lost, so a later delete must
reach the server.

When the uploader reaches a create of `u` that is not marked, it reads the intents still queued (`ps_crud` rows of
type `mutations`, in order) and works out `u`'s net state:

- **Removed:** the last `removes`/`restores` of `u` is a remove, and no other queued intent `creates` a row that
  `refersTo` `u`. The uploader writes `u` as `dropped`, with the create's args, and completes the create without
  sending it. Every later intent naming a `dropped` uuid (`refersTo`, `removes`, `restores`) is completed unsent too.
  Nothing reaches the server, so nobody is notified.
- **Standing**, after a delete and Undo: the create is sent (marked `sent` first). Of the later intents naming `u`,
  the remove/restore pairs are completed unsent, so the comment isn't deleted and silently restored, which would lose
  its notification. Everything else is sent in order.
- **Otherwise:** sent as today.

Completing an intent unsent means calling `complete()` on its crud transaction when the uploader reaches it. Intents
stay in order and are never removed early.

**Undo after the drop.** The in-place Undo can outlive the drop. It queues `restoreComment(u)` as always, so
`writes.ts`, which both builds share, doesn't change. The queue layer handles the rest:

- **On the device:** the restore entry's `apply` re-inserts the local row from the stored args when the drop has
  already removed it.
- **At upload:** the uploader sends a restore of a `dropped` uuid as that uuid's create, from the stored args, and
  marks `u` as `sent`.

Intents naming `u` that were queued before the restore (the original delete, still waiting behind a held write: one whose answer may still change, so the uploader throws
and PowerSync resends it later) are
skipped while `u` is `dropped`. Intents queued after it are sent normally. The server never saw the first create, so
the uuid is still free.

The decision is made when the create is reached, so an intent queued after it was sent is sent normally. The rule
(every intent sent as made, apart from a row deleted before its create uploaded) goes into CONTEXT.md under
**intent**.

- _Alternative:_ delete the create's `ps_crud` row when the delete is queued. Rejected: it writes to PowerSync's
  internal table, which is undocumented.
- _Alternative:_ merge a create with later edits. Rejected by decision: the feed already merges several actions on
  one thing, and an edit followed by a delete still sends both, because the delete can be refused or undone.

### D5. Refusing dependents on the device

`write_outcomes` gains one column: `cause`, the write id of the refusal an intent was refused under.

When the server refuses an intent with `creates(args) = u`, the uploader writes `u` as `refused` in `queued_rows`,
with `root` set to that intent's write id. Before sending any intent, it looks up each uuid in `refersTo`, `removes`
and `restores`. When one is `refused`, it keeps a refusal for this intent with `cause = root`, completes it without
sending, and, if this intent `creates` a row `v`, writes `v` as `refused` under the same root. So a reply to a refused
reply is refused under the same notice, at any depth.

`db.svelte.ts` `watchRefusals` lists only rows without a `cause` and attaches the rows that have one. Dismissing a
refusal removes its dependent rows too; `queued_rows` keeps `refused` until the queue is empty, so a dependent still
queued is refused under the same root. The server-side not-found from D2 covers a device that missed the cascade.

### D6. The comment queue entries

`reaction/queue.ts` gains entries for `reactions.postComment`, `reactions.deleteComment` and
`reactions.restoreComment`, registered in `queueable.ts`. Their `apply` steps:

- **post:** inserts the local row with:
  - `id = uuid`, a negative random `nid`, and `pending = 1`;
  - `parent_fk` = the parent's `parent_fk ?? nid`, since the server files a reply to a reply under the comment it
    answers (`postCommentRow`);
  - `region_fk` from the local `events` row;
  - `auth_user_fk` and `user_fk` of the account.
- **delete:** sets `deleted_at` and `removed_by = 'author'` on the local row. The server's placeholder rule then
  hides it or shows the placeholder.
- **restore:** clears them.

`reopen` returns `/events/<id>` (a literal path, as the ascent entry's `/routes/<id>/ascents/add`, since
`entityHref` has no event kind), or `undefined` when the event isn't on the device. `WriteOutcomes.svelte` already
appends `?restore=<write id>`, as for ascents.

**Comments carry their uuid and pending state.**

- `CommentListItem` (`reaction/dto.ts`) gains `uuid` and `pending`, filled by `reaction/mapper.ts` from both builds'
  rows. Zero's generated schema carries `uuid` after `generate:zero`, and `pending` is false there.
- The `COMMENT` card tree in `commentRows.ts` selects both.
- `writes.ts` `deleteComment` and `restoreComment` take `number | string` plus an optional `{ direct }`. The PowerSync
  build's callers (`Comments.svelte`, `CommentComposer.svelte`'s reply) pass the uuid, and the in-place Undo keys on
  it.
- `RemovalForm.svelte` passes `direct: true`, so a removal stays online and is refused offline.

`pending` on `reactions` is a local-only column, added in `scripts/generate-powersync-schema.ts`, as ascents have.

The three mutator names and their widened args stay accepted for as long as a device may hold an intent (AGENTS.md,
queueable rule).

### D7. (dropped)

No emoji can name a comment that hasn't uploaded (D2), so the emoji queue is unchanged.

### D8. Idempotent delete and restore

Delete: when the loaded row is a comment that is already deleted, in a region the caller can read, the handler
answers applied (the serial id) and writes nothing. That means no stamp, no `deleted_comments` row and no
notification drop. A comment that is gone reveals nothing new by being gone; its placeholder already says so. Today
that gate answers 403 `form_noPermission` (the row is still readable), and `mutators.server.ts` always runs
`writeCommentDelete`. Both change: the server mutator skips `writeCommentDelete` when the gate answered "already
deleted", and `writeCommentDelete`'s 404 for a delete that raced past the gate becomes the same applied answer.

Restore: when the row is a comment that stands, in a region the caller can read, and its `user_fk` is the caller's,
the handler answers applied. Past the day, the gate still refuses as today (403 `form_noPermission`). Restore runs
`asPrivileged`, so these checks are the whole gate.

The write ids recorded in `applied_writes` still cover a resend within 30 days. This covers a resend after that, and
a race between two devices.

### D9. The marker and the notice

- The comment row shows the same mark as an ascent, in place of its time (the server stamps the time on upload), and sorts last in its thread, where its server copy lands. `ascents_notUploaded` is renamed to `queued_notUploaded` (en and
  de) and used by both. It is one key in the `queued_*` domain, rather than a comment key copied from an ascent one.
- `WriteOutcomes.svelte` shows one entry per root refusal:
  - "Open" (`queued_open`) when there is an `href`;
  - otherwise "Copy" (a new `queued_copy`) for a comment group, which copies the comment texts of the root and its
    dependents, in order, joined by blank lines (`Refusal.text`, from each entry's `text` hook), through `src/lib/state/clipboard.svelte.ts`.
- On the event page, a `restore` query naming a refused comment group fills the composer with the same joined text.
  The refusal is dismissed once that comment is posted again, as the ascent form does.

### D10. Composer in a thread that was not downloaded

`Comments.svelte` keeps the "Not downloaded" notice (drawn by `QueryState`), and renders the device's own pending rows
for that event below it. The composer stays enabled.

`resources.powersync.svelte.ts` currently answers "empty" for a thread that was never held when the card's count is 0. It now answers the device's own pending rows instead, so a comment posted offline on a card with no comments
shows.

The card count reads the synced `events.comment_count`, so it moves only once the server's copy arrives. Opening the
sheet holds the thread (`add-r2-comments`), so it syncs once online.

An event the device doesn't hold shows the offline state, as today, with no composer: posting needs the event's
`region_fk`.

## Risks / Trade-offs

- **A full re-sync of every stream that holds reactions** when `uuid AS id` deploys, because the row ids change.
  Mitigation: deploy outside peak hours. The data per device is small (the feed window, plus up to 20 threads).
- **The lookahead reads `ps_crud`**, whose row shape (`data ->> '$.type'`) is undocumented. `queuedWrites` already
  depends on it. Mitigation: one helper reads it, and a test in `queue.server.test.ts` breaks on a shape change.
- **Upload stops while the queue is being read.** The lookahead runs once per create, over a queue that is normally
  short. Mitigation: none needed at this size. If guidebook queues grow large, cap the read.
- **A reply to a refused parent made from another device** isn't caught by the cascade. It still hits the server's
  not-found (D2), and shows as its own refusal.
- **The `restore` query on the event URL** is a new optional parameter, not a route change. An old tab ignores it.
- **A comment posted offline in a thread closed more than an hour before reconnecting** loses its thread hold
  (`threads.ts`, 3600 s). The server copy then doesn't sync until the thread is opened again, though the upload
  still applies.

## Migration Plan

1. Migration: add the column, with the default backfilling it, and the unique index. Run `generate:drizzle`,
   `generate:zero` and `generate:powersync`. Coordinate the migration number with other branches; the next free one
   is 0157 today.
2. Deploy `sync-config.yaml` with `uuid AS id` to the PowerSync service. Clients re-sync those streams.
3. Deploy the app, with the server accepting either form and the PowerSync build queueing comment writes.

Rollback:

- Redeploy the previous app only together with a server that keeps accepting the uuid args. Devices may hold queued
  comment intents that name uuids, and an old server would refuse them.
- Revert the sync config, which triggers one more re-sync.
- Leave the column in place.

## Open Questions

None.
