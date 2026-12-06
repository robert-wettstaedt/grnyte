# Proposal

## Why

In the PowerSync build a comment can only be posted, answered, deleted or restored online. Issue 1229 makes these
writes work offline, and with them settles the general rules for rows created offline (their id, writes that refer to
them before they upload, and what happens when the server refuses one). Offline editing of areas, blocks and routes
will follow the same rules later.

## What Changes

- **Rows created offline get their id on the device.** `reactions` gains a `uuid` column next to its serial id, as
  `ascents` has. The device makes the uuid, the row syncs under it, and later writes name it, also before the row
  uploads. A create sent twice applies once.
- **Comment writes queue on the device.** Posting, answering, deleting and restoring your own comment join the
  device queue in the PowerSync build. Moderator removal stays an online write.
- **Comment writes name a comment by serial or uuid.** `parentId` and `commentId` accept either form, and
  `postComment` gains `uuid`. Args only widen, so tabs from before the release keep working. The emoji tap keeps its
  serial: you can't react to your own comment, and nobody else sees one that hasn't uploaded.
- **A comment written and deleted before it uploads never reaches the server.** Nothing is sent and nobody is
  notified, as long as the device never tried to send the comment. A comment that already has your own answer
  waiting is sent, and the delete leaves the usual placeholder. The decision is stored on the device, so it survives
  a reload, and Undo still brings the comment back.
- **A refused create takes its dependents with it.** Answers, deletes and restores that name a refused comment, at
  any depth, are refused on the device without being sent, under one notice. The notice offers the text back: open
  the thread with the composer filled, or copy it when the card is gone.
- **A comment waiting to upload** shows the "Not uploaded yet" mark and can be answered and deleted (with Undo).
- **Posting offline in a thread not on the device** is allowed. The "Not downloaded" notice stays above your new
  comments, and a comment posted on a card with no comments shows in place of "no comments yet".
- **Delete and restore are safe to send twice.** A delete of a comment that is already gone, or a restore of one that
  already stands, answers applied and changes nothing.

## Non-goals

- Editing a comment (no such write exists).
- Moderator removal offline.
- Emoji on a comment that hasn't uploaded. Only its author can see it, and authors can't react to their own comments.
- Offline writes for areas, blocks or routes. This change only sets the rules they will follow.
- Merging a create with later edits into one write. Every intent is sent as made. The only exception is a row deleted
  before its create was ever tried.
- The Zero build: it accepts the wider args and gets the column. It doesn't queue anything.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/offline-writes`:
  - Comment writes become queueable.
  - A comment waiting to upload carries the mark and can be deleted and answered.
  - New requirements cover:
    - device ids for rows created offline
    - removing a create that was deleted before it uploaded
    - refusing the writes that depend on a refused create
    - a refused comment offering its text back
    - region admin removal needing a connection
    - deletes and restores that are safe to send twice
- `sync/comment-threads`:
  - "A thread offline" shows your own comments waiting to upload.
  - You can post offline in a thread the device does not hold.

## Impact

- **Tables:**
  - `reactions` gains `uuid uuid not null default gen_random_uuid()`, unique. This is one migration, with existing
    rows backfilled by the default. Drizzle, Zero and PowerSync schemas are regenerated.
  - Local only, no migration: a new `queued_rows` table (what the uploader decided per uuid), a `cause` column on
    `write_outcomes`, and a `pending` column on the device's `reactions`.
- **Sync config.** `deployment/powersync/sync-config.yaml`: every `reactions` query selects `uuid AS id, id AS nid`.
  The data streams that sync reactions sync again once. The order is: migrate first, then the sync config, then
  the app.
- **Entity module `src/lib/entities/reaction/`:**
  - `dto.ts`: the widened schemas, and `uuid` and `pending` on `CommentListItem`.
  - `mapper.ts`.
  - `edit.server.ts`: uuid lookup, dedupe on `uuid`, idempotent delete and restore.
  - `mutators.server.ts`: skips the delete write for a comment already deleted.
  - `queue.ts`: queue entries for the comment writes.
  - `resources.powersync.svelte.ts`: pending rows in a thread that was never held.
  - `writes.ts`: uuid ids and `direct` (no PowerSync code; Undo after a drop is handled in the queue layer).
- **PowerSync seam:**
  - `src/lib/powersync/queue.ts`: optional hooks on `QueueEntry` saying which row an intent creates, refers to,
    removes or restores. The uploader uses them, through `queued_rows`, to drop deleted creates and to refuse
    dependents.
  - `queueable.ts`.
  - `localTables.ts`.
  - `db.svelte.ts`: refusal grouping.
  - `commentRows.ts`: `uuid` and `pending`.
- **Components:**
  - `src/lib/components/Reactions/`: `Comments.svelte` and `CommentComposer.svelte`.
  - `WriteOutcomes/WriteOutcomes.svelte`: one notice per group, Copy.
  - `src/routes/(app)/events/[id]/+page.svelte`: `restore` fills the composer.
  - `src/routes/(app)/remove/[kind=removable]/[id]/RemovalForm.svelte`: sends `direct`.
- **i18n.** `ascents_notUploaded` becomes the shared `queued_notUploaded`, and there is a new `queued_copy`, both in
  en and de.
- **Docs:**
  - CONTEXT.md **intent** and **refusal** gain the rule for removing a create before it uploads, and the refusal of
    dependents.
  - AGENTS.md's "creates and deletes await `.server` (ids are serial)" gains the queued comment exception.
- **Client-breaking.** No URL, remote export or `manifest.id` changes. Mutator names stay, and args only widen. A tab
  loaded before the release keeps sending serial ids, which the server still accepts. Queued intents naming uuids
  mean the server can't be rolled back below this release.
- **Archive order.** The deltas build on `add-r2-feed`, `add-r2-inbox` and `add-r2-comments`, which must be archived
  first.
