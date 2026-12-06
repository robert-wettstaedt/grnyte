## Why

In the PowerSync build the feed, the "last edited" line on every area, block and route page, and the emoji chips on
cards are server reads. They fail offline, and the "last edited" line is a server read on the busiest pages. The
foundation (issue 1214, change `add-r2-sync-foundation`) now syncs the feed window and each entity's latest event to
the device. This change, R2's feed package (issue 1215), makes those screens read them, and lets an emoji tap work
offline.

## What Changes

- **The feed reads its window on the device.** The newest 100 feed-visible events per region and category are held
  on the device. Up to the horizon where any filtered category's window ends, the feed, its "N new" pill, the
  category and region filters, and the emoji chips read the device, live and offline. Past the horizon, "load older"
  asks the server online, as it does today. Offline, the list ends with a quiet "older entries need a connection"
  line instead of "Load older". The `?user=` filter stays a server read. A card whose route, block, area or ascent
  was deleted since shows the existing tombstone row on the device, since the device holds no deleted rows; the
  server keeps the name.
- **The "last edited" line reads the device.** `EventMeta` on area, block and route pages answers from the held
  window and latest events, including an event that names the entity only through its changes (a reorder). The log
  behind it stays a server read.
- **A recent event's page reads the device.** An event held in the window opens from the device, offline too. Other
  events stay server reads.
- **An emoji tap works offline.** `reactions.toggle` joins the offline queue. Its args gain an optional `on`, which
  says whether the tap holds or clears the emoji, so a resent tap never undoes itself. Without `on` the server still
  flips, for tabs loaded before the release. A queued emoji shows at once with no "Not uploaded yet" mark, can be
  tapped again while queued, and a later refusal shows in the existing refusal notice.

## Non-goals

- Entity logs, an old event's page, the feed past the window and `?user=` stay server reads; their Drizzle rewrite is
  R3.
- Any stream, schema or migration change (the foundation owns `sync-config.yaml` and the tables).
- The inbox, the unread count, `markRead`, `markFeedSeen` (inbox package) and comment threads (comments package).
- `favorite.set` and the other toggles offline.
- Joining a local window with a server page below the horizon: past the horizon the whole list is the server's.

## Capabilities

### New Capabilities

- `sync/local-feed`: which feed, "last edited" and event-page reads a PowerSync device answers itself, where the held
  window ends, and how the feed behaves past it online and offline.

### Modified Capabilities

- `sync/server-reads`: the "last edited" line and the first feed pages are no longer server reads in a PowerSync
  build; the requirement keeps the reads past the window.
- `sync/offline-writes`: an emoji tap joins the queueable writes, without the "Not uploaded yet" mark and without the
  edit lock of a row waiting to upload; a resent tap applies once.

## Impact

- **Entity modules.** `src/lib/entities/event/` (a new twin `resources.powersync.svelte.ts` of `resources.svelte.ts`,
  the `cut` flag on `eventList`, `feed.svelte.ts` exposing it), `src/lib/entities/reaction/` (`dto.ts`, `mutators.ts`,
  `edit.server.ts`, a new queue entry).
- **Components.** `src/lib/components/EventFeed/EventFeed.svelte` (the end line), `src/lib/components/Reactions/toggle.svelte.ts`
  (sends `on`, reads a queued answer), and the route `src/routes/(app)/(shell)/feed/+page.svelte` (passes `cut`).
  `EventMeta.svelte` and the routes `events/[id]`, `areas/[id]`, `blocks/[id]`, `routes/[id]` are unchanged; they read
  through `eventList`.
- **PowerSync seam.** `src/lib/powersync/sql.ts` (the card and scope statements), `twins.ts`, `queueable.ts`,
  `explain.server.test.ts`.
- **Copy.** One key, `feed_olderNeedConnection`, in `messages/en.json` and `messages/de.json`.
- **Entity modules, mapper.** `src/lib/entities/event/mapper.ts`: only its "never a tombstone" comment narrows; the
  existing tombstone row draws an absent subject.
- **Tables read.** `events`, `changes`, `reactions` as the foundation syncs them, plus the guidebook, activity, media
  and members tables a card already draws from. No table changes.
- **Client-breaking.** None: no URL, remote export or `manifest.id` changes. `reactions.toggle`'s args only widen;
  tabs loaded before the release send no `on` and keep the old flip. Its name and args stay accepted for as long as a
  device may hold a queued tap. Deploy order: zero-cache, then the app. A rollback reverts the device reads and the
  queue entry, never the server's `on`.
- **Branch.** Cut from `feature/1214-add-r2-sync-foundation`, opened stacked on the foundation's PR, released with or
  after it. Before release, the iPhone first-sync check reruns on a preview.
