## Why

In the PowerSync build the inbox and the unread count (bell, feed tab dot, installed app badge) are server reads: the
inbox says it needs a connection offline, and the count is a server read at every app start. Marking the inbox read
and the feed's seen mark are refused offline. The foundation (issue 1214, change `add-r2-sync-foundation`) now syncs
every own notification to the device in the `inbox` stream. This change, R2's inbox package (issue 1216), makes those
screens read the device and queues both marks offline.

## What Changes

- **The inbox reads the device.** The newest 50 notifications, with the row each one draws, answer from the device,
  live and offline once the device has synced. On a device that never synced, the inbox shows arriving until the
  notifications and the rows they draw land. A notification about a deleted route, block, area or ascent shows it as
  deleted on the device, as feed cards do.
- **The unread count reads the device.** Counted on the device, capped as today (99, "99+"); it retires the
  `countUnreadNotifications` server read at app start. Unknown until the stream lands on a cold device.
- **Marking the inbox read works offline and applies once.** `notifications.markRead` joins the offline queue. Its
  args gain an optional `upTo`, the time of the newest notification the inbox showed; the server and both client
  mutators mark only unread rows from then or before, so a resend never marks a notification that arrived, or came
  back as unread, after the visit. The inbox sends nothing when it showed no row. Without `upTo` the server still marks everything, for tabs loaded before
  the release.
- **The feed's seen mark works offline.** `notifications.markFeedSeen` joins the offline queue. Its args are unchanged:
  the mark only moves forward, so a resend is harmless.
- **Queued marks are not "changes".** The sign-out prompt's count of writes not uploaded leaves both marks out; a
  sign-out with only marks queued asks nothing; online it still sends them first, as today.
- **The notifications marker hook goes.** The client no longer re-asks inbox reads when `user_counters` moves; the
  synced rows carry every change.

## Non-goals

- Any stream, schema or migration change (the foundation owns them). Retiring `user_counters` server side is a
  follow-up issue.
- Showing more than 50 inbox rows on the device.
- Removing the server's "mark all" branch for a missing `upTo` (issue 1224, one release later).
- The feed and emoji (feed package, 1215) and comment threads (comments package, 1217).
- A "Not uploaded yet" mark for either queued mark.

## Capabilities

### New Capabilities

- `sync/local-inbox`: which inbox and unread-count reads a PowerSync device answers itself, how a cold device behaves,
  and what marking the inbox read covers.

### Modified Capabilities

- `sync/server-reads`: the inbox and the unread count are no longer server reads in a PowerSync build; the offline
  inbox, notifications marker and "leaving before the inbox shows" scenarios change.
- `sync/offline-writes`: marking the inbox read and the feed's seen mark join the queueable writes, without the "Not
  uploaded yet" mark and outside the sign-out prompt's count; a resent mark applies once. Written against the feed package's version of this capability.

## Impact

- **Entity module.** `src/lib/entities/notification/`: a new twin `resources.powersync.svelte.ts` of
  `resources.svelte.ts` (`notificationList`, `unreadNotificationList`, `UNREAD_CAP`), `dto.ts` (`upTo`),
  `mutators.ts` (Zero client mutator honours `upTo`), `mutators.server.ts` (passes the args on), `inbox.server.ts`
  (`markNotificationsReadRow` honours `upTo`),
  `writes.ts` (passes `upTo`), a new queue entry `queue.ts`.
- **Routes.** `src/routes/(app)/notifications/+page.svelte` sends the newest shown notification's time, and nothing when none is shown. The
  feed, `(app)/+layout.svelte`, `global.svelte.ts` and `EventFilters.svelte` are unchanged; they read through the
  resources.
- **PowerSync seam.** `src/lib/powersync/cardTree.ts` (the inbox row node, reusing the card builders), `sql.ts` (inbox
  and count statements), `twins.ts`, `queueable.ts`, `explain.server.test.ts`; `src/lib/state/engine.powersync.ts`
  (the `user_counters` hook removed).
- **Tables read.** `notifications` (inbox stream), `user_settings` (essentials), and the guidebook, activity, media and
  members tables an inbox row draws from. No table changes.
- **Copy.** None.
- **Client-breaking.** None: no URL, remote export or `manifest.id` change. `markRead`'s args only widen; tabs loaded
  before the release send no `upTo` and keep "mark all". Both mutators' names and args stay accepted for as long as a
  device may hold a queued mark. Deploy order: zero-cache, then the app. A rollback reverts the twin and the queue
  entries, never `upTo` on the server.
- **Branch.** Cut from `feature/1215-add-r2-feed` (both edit `queueable.ts`), its PR stacked on the feed package's,
  released with its deploy week or after.
