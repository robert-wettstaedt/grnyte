## Why

In the PowerSync build a comment thread is a server read. Others' comments reach an open thread only when the
region's events marker moves and the read is fetched again, which takes a few seconds, and a thread cannot be read
offline. The foundation (issue 1214, change `add-r2-sync-foundation`) added an on-demand `thread` stream that carries
one event's comments, replies and emoji. This change, R2's comments package (issue 1217), makes an open thread read
the device through that stream, so comments from others show within a second and recently opened threads read
offline.

## What Changes

- **An open thread reads the device.** While a thread is open (the feed's comment sheet, or an event's page), the
  device subscribes to the `thread` stream for that event and the thread reads its rows locally, live. Paging ("load
  earlier", a permalink growing the window) keeps today's limits and order. A removed comment shows as its
  placeholder while it has a live reply, and is hidden otherwise, as the server read does today.
- **Closed threads stay on the device for a while.** A closed thread's subscription is kept for an hour; at most 20
  are kept per device, and opening a 21st evicts the oldest closed one.
- **Offline.** A thread on the device reads as of its last sync. A thread not on the device shows the existing empty
  state when its event's comment count is 0, and the existing "Not downloaded" notice otherwise. An event not on the
  device shows the existing offline state.
- **Before the first sync.** A thread opened for the first time shows its loading skeleton until its stream has
  synced, with no server read in between.
- **The measurement.** A small script times a comment posted from a second browser until it shows in an open thread
  on the local stack, median of three; one manual run on production follows the release.
- `listComments` leaves the events-marker rerun of the PowerSync build, since no thread is a server read any more.

## Non-goals

- Posting, replying, deleting or restoring a comment offline. These stay online writes, refused offline as today;
  the offline write foundation with comments as its first user is a separate package (a sub-issue of 1148).
- Editing a comment.
- Any stream, schema or migration change (the foundation owns `sync-config.yaml` and the tables).
- The Zero build: its `listComments` is already live and is unchanged.
- The feed, the "last edited" line, emoji chips on cards (feed package); the inbox and unread count (inbox package).

## Capabilities

### New Capabilities

- `sync/comment-threads`: how a PowerSync device holds and reads comment threads: subscription while open, the kept
  set and its cap, live updates from others, and what a thread shows offline and before its first sync.

### Modified Capabilities

- `sync/server-reads`: a thread is no longer a server read in a PowerSync build, so the stale-read requirement's
  thread scenarios leave it (the events marker no longer refetches a thread).

## Impact

- **Entity modules.** `src/lib/entities/reaction/`: a new twin `resources.powersync.svelte.ts` of
  `resources.svelte.ts` (`commentList`). `queries.ts`, `mapper.ts` and the mutators are unchanged.
- **Components and routes.** None change: `Reactions/thread.svelte.ts`, `CommentSheet.svelte`, `Comments.svelte` and
  `src/routes/(app)/events/[id]/+page.svelte` read through `commentList`.
- **PowerSync seam.** `src/lib/powersync/sql.ts` (the thread statement), `twins.ts`, `db.svelte.ts` (subscriptions
  with parameters and confirmation per subscription), a new thread-subscription module beside it,
  `src/lib/state/engine.powersync.ts` (the marker line). The thread tree reuses `cardTree.ts`'s builder unchanged.
- **Docs.** CONTEXT.md's change marker entry no longer names threads.
- **Tables read.** `reactions` (as the `thread` stream and the `feed` stream sync it), `events.comment_count`, and the
  `users` rows the `members` stream syncs. No table changes.
- **Scripts.** `scripts/measure-comment-latency.ts` and an `npm run measure:comments` entry in `package.json`.
- **Copy.** None new.
- **Client-breaking.** None: no URL, remote export, mutator or `manifest.id` changes. Deploy order: zero-cache, then
  the app. A rollback reverts to the server read.
- **Branch.** Cut from `feature/1215-add-r2-feed`, opened stacked on the feed package's PR, released with or after it.
