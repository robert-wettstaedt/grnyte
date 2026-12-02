# Design

## Context

See proposal.md, Why. Current state, on the feed package's branch (`feature/1215-add-r2-feed`, stacked on the
foundation's `feature/1214-add-r2-sync-foundation`):

- The `inbox` stream (priority 1, auto-subscribed) syncs every own notification that is not queue-only, in a region the
  account may read or of a type that outlives membership, with all columns. `user_settings` (own) syncs in
  `essentials`; nothing on the device reads its `seen_up_to_event_at` (the feed keeps its seen cursor in memory).
- `notification/resources.svelte.ts` has no twin, so the PowerSync build answers `notificationList`
  (`listNotifications`, limit 50, with the entity relations) and `unreadNotificationList`
  (`countUnreadNotifications({ limit: 100 })`, read as `.data.length`) on the app server. `global.svelte.ts` reads
  the count as `undefined` until its phase is answered.
- `markRead` marks every unread row read, on the server (`inbox.server.ts`, `markNotificationsReadRow`, called by
  `mutators.server.ts` without args) and in the Zero client mutator. The inbox page marks once when the list is
  answered, or arriving while `syncCaughtUp()`, else on destroy. In the PowerSync build `syncCaughtUp()` is always
  true (`zero/source.powersync.svelte.ts`).
- A notification is re-armed in place: `notify` and `notifyOutOfBand` (`notification.server.ts`) upsert on the
  source key and, for a row already read (a report notice: any row), reset `created_at` to now and `read_at` to null,
  keeping the row's id. `created_at` has microsecond precision.
- `markFeedSeen` raises the watermark with `greatest` on the server; a resend is harmless.
- The queue (`src/lib/powersync/queue.ts`, `queueable.ts`) holds `ascents.create` and `reactions.toggle`. PowerSync
  applies no checkpoint while a queued write waits, so an optimistic local row stands until the server's row arrives.
- `cardTree.ts` declares the feed card's relation tree once (area, ascent, block, route and user builders; the file
  subtree inline in `EVENT_CARD`) for the raw SQL statement and its mapping back to Zero rows.
- `engine.powersync.ts` re-asks `countUnreadNotifications` and `listNotifications` when `user_counters` moves; that is
  the only app reader of `user_counters`.

## Goals / Non-Goals

**Goals:**
- Both inbox reads answer on the device, equal to the server's answer for the same data except where the device
  holds no deleted rows, proven at one seam.
- Both marks queue, write their optimistic row, and converge however often they are sent.

**Non-Goals:**
- No stream, column, migration or index change on the server.
- No change to the Zero build's reads; its `markRead` client mutator learns `upTo`.

## Decisions

### 1. A twin of `notification/resources.svelte.ts`

`notification/resources.powersync.svelte.ts` exports `UNREAD_CAP`, `notificationList` and `unreadNotificationList`
with the same signatures, listed in `twins.ts`. Both read through `sqlResource`, as the feed's twin does:

- `notificationList`: the inbox statement, newest 50 by `(created_at, nid)` descending, each row with its relation
  tree as JSON, mapped by `cardRow` to Zero's row and then by the existing `toNotification`. Streams: `inbox`,
  `guidebook`, `region_activity`, `media`, `members` (the tables a row draws from; `map` confirms before `guidebook`).
- `unreadNotificationList`: `select nid from notifications where read_at is null limit ?` with `UNREAD_CAP + 1`, read
  as rows like the Zero query. Stream: `inbox`.

There is no server branch. The device holds every notification either read can answer: the stream carries all of
the account's retained rows (retention bounds them at 30 days after read, 90 unread), and the inbox keeps the
server's 50-row window rather than showing more. On a never-synced device both are arriving until their streams
confirm; `global.svelte.ts` already reads that as an unknown count, so the bell and the installed app's badge stay as
they were. A server read for that first wait would be a second path for a once-per-device delay, as the feed package
also decided. Offline after a sync, both answer from disk.

The stream mirrors the read policy and the server queries' filters (queue-only types out; member regions or
outliving types), so the statements add none. Seam N1 holds that against the server.

Rejected: TanStack DB collections (`psResource`): the row tree needs the same correlated subqueries the feed uses.

### 2. The inbox row tree in `cardTree.ts`

A new exported node `NOTIFICATION_ROW` over `notifications`, aliased `n`, nests what `listNotifications` relates:
`actor`, `area` (with parent), `ascent` (author and route tree, no files), `block` (area, geolocation, topos with
file), `route`, `file` (the file tree `EVENT_CARD` declares inline, which equals `relatedFileTree`; extracted into a
builder both nodes use), `subject`. It is built from the module's builders, not a copy. `cardSql` and `cardRow` need
no change. `toNotification` splices `ascent.files` empty, as today.

A notification about a soft-deleted subject draws the tombstone row on the device: the streams sync live rows only,
so `entity` is undefined and `NotificationRow.svelte` draws that state, while the server read and the Zero build still
name the subject. This is the same exception the feed's cards carry, and the spec states it. `content_removed` and
`content_restored` draw no row at all (`sourceTraits(...).row` is false), so a removal notice from a left region
renders without its region's rows.

`explain.server.test.ts` holds the new statements to indexes for every table they join or look up. The statements
drive from `notifications`, which the scan check already allows (`innerSteps` skips the driving step), so no exception
is added.

### 3. `markRead` with `upTo`, a time cursor

- `markReadSchema` gains `upTo: z.optional(z.int())`, the newest held notification's `created_at` in epoch
  milliseconds, the form `markFeedSeen`'s `seenAt` already takes.
- Server: `mutators.server.ts` passes `args` to `markNotificationsReadRow`, which adds
  `date_trunc('milliseconds', created_at) <= to_timestamp(upTo / 1000.0)` to its `where` when given; without it,
  today's "mark all" stays for tabs loaded before the release (removed one release later in issue 1224).
- Zero client mutator: the same rule on its optimistic update, `Math.floor(createdAt) <= upTo`: Zero hands a
  microsecond `timestamptz` as fractional milliseconds (`timestampToFpMillis` in zero-cache), as the feed's
  `Math.round(seen.createdAt)` already allows for.
- `writes.ts`: `markNotificationsRead(userId, upTo)`.

Why time, not id: a re-armed notification keeps its id and gets a new `created_at`. An id cursor would mark it read
although the member never saw it in its new state, and the push cron would then never send it. With a time cursor a
re-arm after the visit is newer than the cursor and stays unread; a resend marks the same set, minus rows already
read. Truncating to milliseconds makes the newest shown row match its own cursor.

### 4. When the inbox page marks

The page computes the cursor at send time from the rows it holds: `Math.floor` of the largest `createdAt` (whole
milliseconds in both builds, matching the server's truncation). The page is "ready" when the list is answered or
arriving, `syncCaughtUp()` holds and the user row is known (today's gates: Zero reports a reconnect `complete` at
once with last session's rows, and the mark names its reader). A visit is open until it closes:

- While open and ready, it sends whenever a held row is unread and the cursor is newer than the last one sent.
- The first time it is ready with the list answered, it sends if that holds, and then closes, whether it sent or not.
- On destroy while still open, it sends once more if that holds.
- Once closed it sends nothing more, on destroy included. With no unread row held it sends nothing.

So rows that land while the list is still settling (last session's rows on disk, then this session's sync) are all
marked, and a row landing after the list is answered stays unread until the next visit, as the spec requires. In the
PowerSync build `syncCaughtUp()` is always true; online, `answered` means this session's streams confirmed, and
offline it means the rows on disk once the streams ever synced (latched per mount), which is the visit the offline
scenarios mark. In the Zero build a visit opened offline is not ready until the device reconnects and catches up, so
it settles then, as today. The "new" set the visit shows is unchanged.

Rejected: changing the PowerSync `syncCaughtUp()` (the feed reads it too, and offline it must stay true).

### 5. Queue entries

`notification/queue.ts` exports two entries, listed in `queueable.ts` as `notifications.markRead` and
`notifications.markFeedSeen`. Both `reopen` answer `undefined` (no form); a late refusal shows in the existing notice.

- `markRead.apply`: reads the account's unread rows (`nid`, `created_at`), keeps those whose `created_at` converted
  by `toZeroRow`'s millisecond rule is at or before `upTo`, and sets their `read_at` to now as an ISO string. Without
  `upTo` it writes nothing (no queued intent lacks it).
- `markFeedSeen.apply`: raises the account's local `user_settings.seen_up_to_event_at` to `seenAt` when newer,
  compared through the same rule. Nothing on the device reads it; AGENTS.md asks every queued entry to write its
  optimistic row, so it is kept and not tested.

Both names and arg shapes stay accepted for as long as a device may hold an intent.

The two marks are not "changes" to the person: `queueable.ts` also exports `READ_STATE`, the set
`{'notifications.markRead', 'notifications.markFeedSeen'}`, and a new `queuedChanges` beside `queuedWrites`
(`src/lib/powersync/queue.ts`) counts intents without those names. `noteQueued` mirrors `queuedChanges`, so the
sign-out prompt (`SignOutGuard`, `mayDiscard`) never counts a mark. `refreshQueued`'s online drain keeps waiting on
`queuedWrites` (every intent), so online a sign-out still sends a queued mark within `DRAIN_MS`, as today's direct
POST did; only a mark still queued after that (offline, or a slow upload) is discarded without asking, and those
notifications show unread again after the next sign-in. Uploading is unchanged: the uploader sends every intent in
order.

Rejected: counting the marks (an offline member who opened the feed three times would be told "3 changes haven't
uploaded" about writes they never made).

Rejected: skipping `markFeedSeen` when the device's watermark is already ahead (an engine read in `writes.ts` for no
saved server work); queueing only offline.

### 6. The `user_counters` hook goes

`engine.powersync.ts` deletes `onMarkerMove('user_counters', ...)`. With both reads on the device nothing is left for
it to re-ask. The stream query, table and triggers stay until a follow-up issue retires them; `onMarkerMove` and the
`region_counters` hook are unchanged.

### 7. Tests at agreed seams

Fakes stand only at the outer boundaries named. Each test is seen red through the production edit its task names.

- **N1, agreement with the server** (server project, throwaway DB). Real writes, the foundation's `holdings` for an
  account loaded into a Node PowerSync database with the client schema, the twin's statements run and mapped through
  `toNotification`, against `listNotifications` and `countUnreadNotifications` through `zero.run` over the same data:
  one row of every source type that draws a row, a `content_removed` row from a region the account left, more than
  50 rows, more than 100 unread. A row about a soft-deleted subject is compared with its entity left out, and the
  device side asserts no entity (the tombstone).
- **N2, the marks through the server mutators** (server project, `zeroClient` push into `mutators.server.ts`, as the
  existing `mutators.server.test.ts`). `markRead { upTo }` sent twice with a new notification and a re-armed
  notification in between leaves both unread; the newest shown row (microsecond `created_at`) is marked by its own
  millisecond cursor; `markRead` without `upTo` marks all.
- **N3, a queued mark read back through the twin** (server project, Node PowerSync database without a service).
  Enqueue `markRead` and read the inbox and count statements as read up to `upTo` only. Enqueue both marks and an
  ascent: `queuedChanges` (what the sign-out prompt counts) answers 1, `queuedWrites` (the drain) 3. Never the queue tables.
- **N4, the inbox page** (browser project). The existing `page.svelte.test.ts` with `writes.ts` faked: the cursor is
  the newest held `createdAt`; a row landing while the list is arriving triggers a newer send; once answered, a later
  row triggers none; nothing held sends nothing, also on destroy; rows seen unread keep their "new" mark.
- **Not a test: the Zero client mutator.** Verified by the Zero build's drive, as in the feed package.
- **Drives** of both builds at 375x667 and 1280x800: the inbox and bell offline after a sync, the inbox opened offline
  then online (the server rows read), a notification created or re-armed after the visit stays unread, the feed opened
  offline then online (watermark moved, checked in psql).

## Risks / Trade-offs

- **[A row created at or before the cursor but reaching the device after the visit]** → marked read unseen.
  `created_at` comes from two clocks (the database's transaction-start `now()` on insert, the app server's
  `new Date()` on a re-arm), so the window is a transaction's length plus clock skew, not a millisecond. Accepted.
- **[An unread row older than all 50 held rows]** (a late commit, the window above) → no mark is sent, since no held
  row is unread; the bell keeps it until a newer notification's visit covers it by time. Accepted.
- **[A repeat event while a mark is queued offline]** → a repeat onto a row still unread on the server collapses
  without a change (`notification.server.ts`, `setWhere`), so the queued mark reads it too. Accepted.
- **[Leaving before the first device read]** → the first watch result takes a moment (50 row trees on a phone), and a
  back tap in it marks nothing; the badge keeps those rows until the next visit. Accepted: marking unseen rows would
  need a cursor the page never showed.
- **[Every feed mount queues a mark]** → online, each queued write holds checkpoints until it is sent, usually under a
  second; today the same POST is sent directly. Accepted.
- **[A sign-out drops marks still queued after the drain]** (offline, or an upload slower than `DRAIN_MS`) → those notifications show unread again and the push digest may repeat the
  feed; accepted, since they are read state and the sign-out prompt is for the person's changes.
- **[A queued mark refused]** → only on auth, which the uploader already holds and resends; a final refusal shows in
  the existing notice once.
- **[Inbox statement re-runs on every write to a table a row reads]** → a guidebook burst rebuilds up to 50 rows;
  same mitigation path as the feed (split into an id watch plus a row watch) if a drive shows it.

## Migration Plan

1. Implement on a branch cut from `feature/1215-add-r2-feed`; open its PR stacked on the feed package's.
2. Release with or after the feed package's deploy week: zero-cache, then the app. No migration and no stream change.
3. Rollback: revert the twin, the page and the queue entries only, never `upTo` on the server, which a queued mark
   still on a device needs.
4. One release later, issue 1224 also removes the server's "mark all" branch. A follow-up issue retires
   `user_counters` (stream query, table, triggers).
