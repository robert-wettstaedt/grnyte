# Tasks

Each test is seen red through the production edit named, then reverted (AGENTS.md). Server tests run on the throwaway
stack (`ci/local.sh`), never the shared dev DB.

## 1. The inbox and the count on the device

- [x] 1.1 Add `NOTIFICATION_ROW` to `src/lib/powersync/cardTree.ts` from the existing builders, and the inbox and
  unread statements to `src/lib/powersync/sql.ts`. Verify: `explain.server.test.ts` passes with both statements (they
  drive from `notifications`, so no exception); seen red by joining `NOTIFICATION_ROW`'s `actor` on a column with no
  index.
  - Apply note: `EVENT_CARD`'s `file` subtree is an inline literal; extract it into a builder that both nodes use,
    and check the feed's tests still pass.
- [x] 1.2 Write seam N1 in `src/lib/powersync/inbox.server.test.ts`: holdings into a Node PowerSync database, both
  statements mapped through `toNotification`, equal to `listNotifications` and `countUnreadNotifications` through
  `zero.run` (every row-drawing source type, a `content_removed` row from a left region, over 50 rows, over 100
  unread; a row about a soft-deleted subject compared without its entity, asserting none on the device). Normalise
  `createdAt` before comparing (the device floors to ms, Zero keeps the fraction; `toMs` in `feed.server.test.ts`).
  Verify:
  passes; seen red by dropping `subject` from `NOTIFICATION_ROW`, and by removing the `limit`.
  - Apply note: an actor who shares no region with the reader (never joined, or left: leaving deletes the member
    row) has no `users` row on the device, so the device credits "Someone" (plain icon, no profile) once the
    `members` stream has synced, while Zero names them. Expected: the reader cannot know who it was. N1 compares that
    row apart and pins both sides of the gate; seen red by syncing `users` by `notifications.actor_fk` in the `inbox`
    stream.
- [x] 1.3 Add the twin `src/lib/entities/notification/resources.powersync.svelte.ts` (`UNREAD_CAP`,
  `notificationList`, `unreadNotificationList` through `sqlResource`) and list it in `src/lib/powersync/twins.ts`.
  Verify: `twins.test.ts` passes; the PowerSync build's guard lists no notification module; seen red by leaving it
  out of `twins.ts`.
- [x] 1.4 Delete the `user_counters` hook in `src/lib/state/engine.powersync.ts`. Verify: no `user_counters` left in
  `src/lib/state`; the browser project still passes.

## 2. `markRead` names the time it covers

- [x] 2.1 Add `upTo` (epoch ms) to `markReadSchema` (`dto.ts`); pass `args` from the `markRead` def in
  `mutators.server.ts` to `markNotificationsReadRow` (`inbox.server.ts`), which filters
  `date_trunc('milliseconds', created_at) <= to_timestamp(upTo / 1000.0)`; the same rule in the Zero client mutator
  (`mutators.ts`, `Math.floor(createdAt) <= upTo`); the parameter in `markNotificationsRead` (`writes.ts`). Write the markRead half of seam N2 in
  `mutators.server.test.ts`. Verify: N2 passes (a resend leaves a new and a re-armed notification unread; the newest
  shown row with a microsecond `created_at` is marked by its own cursor; absent `upTo` marks all); seen red by
  comparing ids instead of time, and by dropping `date_trunc`.
  - Apply note: bound `upTo` (`z.positive()`, as `seenAt`), so a nonsense value answers 400 rather than a 500 the
    queue resends.
  - Apply note: restate design's first risk at apply. `created_at` comes from two clocks (the database's
    transaction-start `now()` on insert, the app server's `new Date()` on a re-arm), so a row is marked unseen when
    its transaction commits after the visit's newest row reached the device, or within the clock skew: a window of a
    transaction's length plus skew, not a millisecond. Accepted.
  - Apply note: a repeat event onto a row still unread on the server collapses without a change
    (`notification.server.ts`, `setWhere`), so while a mark is queued offline such a repeat is read with it. Name it
    as an accepted risk in design.
  - Apply note: an unread row older than all 50 held rows (a late commit, the window above) sends no mark, since
    none of the held rows is unread; the bell keeps it until a newer notification's visit covers it by time. Name it
    beside the first risk as accepted.
- [x] 2.2 The inbox page marks per design 4: cursor `Math.floor` of the newest held `createdAt`; ready means answered
  or arriving, `syncCaughtUp()` and the user row known; sends while the visit is open, ready, and a newer cursor with
  an unread held row exists; the first ready answered state sends if due and closes the visit; destroy sends only
  while open. Extend `src/routes/(app)/notifications/page.svelte.test.ts` (seam N4). Verify: N4 passes (a fractional
  `createdAt` sends its floor; a row landing while arriving sends again; answered but not caught up neither sends
  nor closes; answered with nothing newer closes without a send, and a later row then sends nothing, on destroy
  included; nothing unread held sends nothing; the existing "waits for the user row" test still passes; rows seen
  unread keep "new"); seen red by latching after the first send, by closing without `syncCaughtUp()`, and by sending
  on destroy after close.
  - Apply note: the existing test "marks on leaving when no row was shown" expects a send; rewrite it to expect none.
  - Apply note: closing early shows only as a missing later send, so the "answered but not caught up" test must then
    set `syncCaughtUp()` true and expect the send; otherwise the red edit "closing without `syncCaughtUp()`" stays
    green.
  - Apply note: the visit rules replace the page's `marked` latch, its mark-once effect and the `onDestroy`
    mark-if-not-marked (`notifications/+page.svelte:52-67`); nothing of them stays beside the new logic.

## 3. Both marks queued

- [x] 3.1 Add `src/lib/entities/notification/queue.ts` with `markRead` and `markFeedSeen` entries (design 5) and list
  them in `src/lib/powersync/queueable.ts`. Write seam N3 in `src/lib/powersync/queue.server.test.ts`. Verify: N3
  passes (a queued `markRead` reads back through the inbox and count statements as read up to `upTo` only); seen red
  by dropping the time condition.
- [x] 3.2 Confirm the existing "moves the feed watermark forward only" test in `mutators.server.test.ts` holds the
  queued resend case. Verify: seen red by replacing `greatest` with the plain value in `markEventFeedSeenRow`.
- [x] 3.3 Export `READ_STATE` from `src/lib/powersync/queueable.ts`; add `queuedChanges` (intents not in it) beside
  `queuedWrites` in `src/lib/powersync/queue.ts`; `noteQueued` (`src/lib/powersync/db.svelte.ts`) mirrors
  `queuedChanges`, while `refreshQueued`'s drain keeps looping on `queuedWrites`. Extend N3: both marks and one ascent
  queued, `queuedChanges` answers 1 and `queuedWrites` 3. In `src/lib/powersync/db.svelte.test.ts`, make the fake
  `get` answer per statement and assert that online, with only a mark queued, `refreshQueued` keeps draining while
  the mirror reads 0. Verify: both pass; N3 seen red by dropping the name filter, the browser test by draining on
  `queuedChanges`.
  - Apply note: `queue.ts` must stay free of entity imports (its first line); `queuedChanges` takes the excluded names
    as a parameter (`db.svelte.ts` passes `READ_STATE`), so N3 in the server project can still call it.
  - Apply note: the existing "mirrors its count of queued writes" test (`db.svelte.test.ts:550`) must set the
    `queuedChanges` answer once the fake `get` answers per statement.

## 4. Verification sweep

- [x] 4.1 Over the touched paths: `npx prettier --write`, `npx eslint`, `npx vitest run --project server` and
  `--project browser`, typecheck, `npm run lint:unused`, `lint:duplication`, `lint:health`. Verify: all green; any
  baseline only shrinks.
- [x] 4.2 Drive the PowerSync build (`PUBLIC_SYNC_ENGINE=powersync`) at 375x667 and 1280x800: inbox and bell offline
  after a sync; inbox opened offline, then online (rows read on the server, psql); a notification created, and one
  re-armed, after the visit stay unread; the feed opened offline, then online (`seen_up_to_event_at` moved, psql);
  sign out offline with only marks queued (no prompt), and online right after an inbox visit (no prompt, rows read on the server, psql); a cold device shows the inbox arriving, never empty. Verify: each observed, with screenshots.
- [x] 4.3 Drive the Zero build at 375x667 and 1280x800: opening the inbox marks it read (the client mutator honours
  `upTo`), bell clears, a later notification stays unread. Verify: observed.

## Workflow follow-up

- Add the removal of `markRead`'s "mark all" branch to issue 1224.
- Open a follow-up issue to retire `user_counters` (stream query, table, triggers).
