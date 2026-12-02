# Design

## Context

See proposal.md, Why. Current state, on the feed package's branch (`feature/1215-add-r2-feed`, stacked on the
foundation's `feature/1214-add-r2-sync-foundation`):

- The `thread` stream (`deployment/powersync/sync-config.yaml`) is on demand. It carries the `reactions` of one event
  (`subscription.parameter('event_id')`, a number) in the regions the account may read, where
  `type = 'comment' OR deleted_at IS NULL`: comments and replies (deleted ones arrive blanked, with `removed_by`) and
  live emoji. It sets no priority. The `feed` stream also syncs root live emoji of windowed events into the same local
  `reactions` table, and `events` (with `comment_count`) for the window and each entity's latest event.
- Comment reads go through `commentList` (`src/lib/entities/reaction/resources.svelte.ts`) over `listComments`
  (`reaction/queries.ts`), which has no twin, so the PowerSync build sends it to `defaultSource`, a server read
  refreshed when the region's events marker moves (`src/lib/state/engine.powersync.ts`). Its one caller is
  `createThread` (`components/Reactions/thread.svelte.ts`), used by `CommentSheet.svelte` (enabled while open) and the
  event page (always, with a permalink highlight). `toComment` (`reaction/mapper.ts`) blanks a deleted root and splits
  children into replies and emoji.
- `listComments` is the contract: roots `type = 'comment'`, `parent_fk IS NULL`, live or with a live comment child,
  newest first by `(created_at, id)`, limit 30 growing by 30; children live only, oldest first, each with its live
  children (a reply's emoji); users joined on every level.
- Device reads: `sqlResource` (`src/lib/powersync/resource.svelte.ts`) runs a `sql.ts` statement and answers once its
  named streams are confirmed this session (`streamConfirmed`, `db.svelte.ts`), and offline once they ever synced
  (`powerSyncStatus().forStream({ name, parameters: null })`). Both are keyed by stream name only, and a confirmation lasts the session; no client code
  subscribes to a stream with parameters yet.
- Comment writes are direct writes that wait for the device's checkpoint before answering (`zero/write.powersync.ts`),
  so an own comment is on the device when the composer clears.

## Goals / Non-Goals

**Goals:**

- One decision point: the twin's `commentList`. `createThread`, the sheet, the event page and `Comments.svelte` keep
  their code.
- Device answers equal to the server's for the same data, proven at one seam, page by page.
- A bounded number of held threads whatever the reader does, since the stream's buckets count against a per-connection
  limit that stops all sync when passed.

**Non-Goals:**

- No stream, schema, migration, mutator or copy change. The Zero build is untouched.
- No offline comment writes (the offline write foundation package).

## Decisions

### 1. A twin of `reaction/resources.svelte.ts`

`src/lib/entities/reaction/resources.powersync.svelte.ts` exports `commentList` and `COMMENT_PAGE_SIZE` with the Zero
module's signatures, listed in `src/lib/powersync/twins.ts`. While `enabled`, it holds the event's thread (decision 3)
and reads it through `sqlResource` over one statement (decision 2), mapped through the existing `toComment` and
reversed, as the Zero module does. It never falls back to the server read: before the first sync it reads loading
(decision 4). Alternatives: a twin of `thread.svelte.ts` (two places would know about engines), a server read until
the first sync (a second path for a fraction of a second).

### 2. The thread statement

`COMMENTS_SQL` in `src/lib/powersync/sql.ts`, one parameter, the event id. It always returns exactly one row, two
scalar subqueries and no `from`: the event's `comment_count` (null when the device does not hold the event, decision 5) and a
JSON array of every root, newest first by the comment's `created_at` then `nid`, each a tree shaped as `ReactionRow`:
the root's columns, `user`, and `children` (live comment and emoji children, oldest first, each with its live children
and `user`). The tree is a `CardNode` over `reactions` (`COMMENT` in a new `src/lib/powersync/commentRows.ts`, beside
`threadAnswer`, which cuts and maps the row for the twin and the tests) built by `cardTree.ts`'s `cardSql` and mapped
back by `cardRow`, as the feed's card is, so `toComment` takes it unchanged; only the outer list of roots and the count are written by
hand. It cannot hang off the `events` row as the card does: an old event's page holds the thread without the event.
The limit is not a parameter: the twin's `select` slices the roots to it, so "load
earlier" keeps the statement's key and the rows on screen (`sqlResource` empties them when the key changes). A thread
is bounded by one event's comments, so reading all roots is cheap.
Roots follow `listComments`: `type = 'comment'`, `parent_fk IS NULL`, and `deleted_at IS NULL` or an EXISTS of a live
comment child. Live means `deleted_at IS NULL` at every level, so blanked replies and withdrawn emoji never draw.
`explain.server.test.ts` already fails a `SCAN reactions` in any step after the first, where `reactions` sits here; this change adds an assertion that the read
over `reactions` is a search using the `event_fk` index, not `parent_fk` (which would read every event's roots). No region filter is needed: the
stream only delivers rows of readable regions, and the `feed` stream's root emoji fail `type = 'comment'`.

### 3. Holding a thread: subscriptions with parameters, and the cap

A new `src/lib/powersync/threads.ts` owns the `thread` stream. `holdThread(eventId)` calls
`db.syncStream('thread', { event_id }).subscribe({ priority: 1, ttl: 3600 })` and returns a release that unsubscribes;
the twin calls it from an effect while `enabled` and the database is open, so closing a sheet or leaving the page
starts the hour. Priority 1 puts an open thread ahead of a cold guidebook sync.

The cap is a `localStorage` list of this account's threads (event id, last opened or closed), which every tab shares
and which survives reloads, keyed per account and removed with the account's file like the queue's key
(`closedThreadsKey`, `db.svelte.ts`). A hold lists its thread, so a page that unloads with it open still leaves it to
age; a release stamps it again. Threads open in this page never count. While more than 19 others are listed, a hold
evicts those stamped longest ago with `syncStream('thread', { event_id }).unsubscribeAll()`, so opening the 21st drops
the oldest. The bound is 20 listed plus those open in the page. A release that lands after the account changed writes
nothing. A thread open in another tab can be evicted; that tab reads loading until it opens the thread again.

Task 1.1 settled the mechanism on the local stack (`@powersync/node` against the service): `unsubscribeAll()` removes a
closed subscription's rows and its status entry within a second, as does a release with `ttl: 0`. The status cannot
tell open from closed: `expiresAt` is set from the first subscribe and `active` stays true after a release, so the cap
cannot be read from it.

Confirmation becomes per subscription: `db.svelte.ts` keys `confirmed` by stream name and parameters
(`streamConfirmed(name, parameters?)`), and `sqlResource`/`resourceOf` accept a stream description
`{ name, parameters }` beside a bare name, using it for both `streamConfirmed` and `forStream`. Bare names keep
today's meaning, so no other twin changes. A confirmation with parameters is dropped when its subscription leaves the
status (evicted or expired), so a thread whose rows left never reads as confirmed and empty.

### 4. Before the first sync

Online, the thread reads loading until its streams are confirmed in this session, as `sqlResource` already does for
unconfirmed streams; `QueryState` shows its skeleton, never the empty state. It waits on the `thread` subscription for
the event and on `members` (the `users` rows of authors), so no comment draws without its author. A second thread is
not confirmed by the first, which the per-subscription key guarantees. Priority 1 orders an open thread ahead of other
buckets on a warm device; on a cold first sync it may wait behind `members` and reads loading meanwhile.

### 5. Offline

The twin's phase offline:

- the thread's subscription ever synced (`forStream({ name: 'thread', parameters: { event_id } }).subscription.hasSynced`,
  kept across reloads while the subscription is kept): answered from disk, as any synced read;
- not synced, event held with `comment_count = 0`: answered empty, so `QueryState` draws "no comments yet";
- not synced, count above 0: `unavailable` with `excluded: false`, which `QueryState` draws as the existing "Not
  downloaded" notice (`error_notDownloaded_*`);
- not synced, event not held: `unavailable` with `excluded: true`, the existing offline notice.

No new copy. The comment button keeps drawing the count from the card.

### 6. The marker line

`'listComments'` leaves `onMarkerMove('region_counters', ...)` in `engine.powersync.ts`: no live `listComments` server
read remains in this build. `'listEvents'` stays for the reads the feed package left on the server. The change marker
entry in CONTEXT.md drops the threads with it.

### 7. The latency measurement

`scripts/measure-comment-latency.ts`, run as `npm run measure:comments` against a production build of the PowerSync
engine served on the local stack. Two headless Chromium contexts sign in as two seeded members of one region
(credentials from the environment, as the e2e suite takes them). A opens an event's page; B posts a comment through
the composer. The script records the time B's mutate request is answered and the time the text appears in A's DOM
(a `MutationObserver` stamping `performance.timeOrigin + now()` in the page), and prints the median of three runs of
answer-to-shown, with tap-to-shown beside it. It refuses a base URL that is not local and deletes its comments in a
`finally`, by its run tag through `DATABASE_URL`. Deletion latency is driven (C4), not measured. Not run in CI. After release,
one manual run on production with two devices.

### 8. Tests at agreed seams

- **C1, agreement with the server.** The foundation's `holdings` test helper (a `thread` subscription for the event
  included) loaded into a Node PowerSync database, `COMMENTS_SQL` run, sliced and mapped as the twin does, equal to
  `listComments` through `zero.run` over the same data: first page and the page after "load earlier"; a deleted root
  with and without a live reply; a deleted reply; emoji on a comment and on a reply; a withdrawn emoji; a root emoji of
  the event (never in the thread); an event held with no comments (count 0); an event not held (count null). In `src/lib/powersync/comments.server.test.ts`, written like the feed package's `feed.server.test.ts`.
- **C2, holding threads.** `threads.ts` with the SDK faked only at `syncStream`: subscribe with priority 1 and TTL 3600
  while held; release on close; with 20 closed, opening another evicts the one closed longest ago; open threads never
  count against the cap; another account starts with none closed. Plus `db.svelte.ts`'s per-subscription confirmation through its
  public functions, and its drop when the subscription leaves the status.
- **C3, the twin's phase.** Browser test of `commentList` with the statement runner and status faked: loading until the
  thread and `members` are confirmed; "load earlier" keeps the rows on screen; offline held, empty, "Not downloaded" and offline states.
- **C4, drives.** Both builds at 375x667 and 1280x800: a thread updating live from a second browser; offline, a held
  thread, a never-opened one with and without comments, an old event's page.
- **C5, the measurement** (decision 7), median under one second, recorded in the PR.

Each test is seen red through one production edit, named in its task. No assertion reads PowerSync's internal tables.

## Risks / Trade-offs

- **[The bucket limit]** → Each held thread costs one bucket per region the account reads, and passing 1,000 buckets
  stops all sync on that connection (`PSYNC_S2305`). The cap of 20 bounds it; C2 pins the cap, and the foundation's
  stream tests pin the per-thread bucket count.
- **[`unsubscribeAll()` may not evict at once]** → Settled by task 1.1: it evicts within a second (decision 3).
- **[Offline expiry is undocumented]** → Whether the hour runs while the device is offline or closed is not in the
  docs. A thread that expired offline falls to the not-held states, which are honest; the spec promises an hour from
  last open, measured while online.
- **[A stale count offline]** → The count-only states read the event's count as of the last sync, like every offline
  view.
- **[Two engines]** → The Zero build keeps its query; C1 holds the device's answer to it, so they cannot drift
  silently.
- **[A thread stream that never confirms]** → The thread reads loading while online and shows its skeleton
  with no other signal: the syncing pill is held only while arriving, and the status bar's stall check runs only after
  a return from hidden. Every device read shares this on a cold sync. No server fallback by design.

## Migration Plan

1. Merge after the feed package; release with or after the foundation's deploy week: zero-cache, then the app. No
   migration and no stream change.
2. Before release, run `npm run measure:comments` on the local stack and record the median in the PR; after release,
   one manual run on production.
3. Rollback: revert the app; threads go back to the server read. Held thread rows on devices expire within the hour.

## Open Questions

None.
