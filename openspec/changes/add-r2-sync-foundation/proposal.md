## Why

After the PWA cutover, the feed, the inbox, comments and every "last edited" line are server reads. They fail
offline, and they caused the post-switch pooler overload. R2 (issue 1151) moves them onto the device. This change
is its foundation: the data the device must hold, kept correct on the server. Nothing reads it yet. Three later
packages add the readers: feed, inbox and comments.

## What Changes

- **Feed window.** A `feed_recent` flag on `events` marks the newest 100 feed-visible events per region and
  category (ascents, updates). The flag is mirrored onto those events' `changes` and their root emoji `reactions`.
  A new event marks itself when it is inserted. Everything else (unflagging the event it pushed out, deletes, moves)
  is queued and repaired by a background worker every few seconds, so a user's write never locks another row.
- **Latest event per entity.** A server-only table `latest_events` records the newest event of every area, block and
  route, counting events that name the entity through `changes`. A `latest` flag on `events` marks those events, and
  is mirrored onto their `changes`.
- **Backfill.** One migration (`0156`) computes both flags for existing rows, adds `events`, `changes`, `reactions`
  and `notifications` to the `powersync` publication, installs the triggers, and schedules the worker.
- **New streams** in `deployment/powersync/sync-config.yaml`:
  - `feed`: flagged events, changes and root emoji, in member regions.
  - `inbox`: the account's own notifications, in member regions or of a kind that outlives membership.
  - `thread`: on demand, keyed by an event id. One event's comments, replies and live emoji, checked against region
    membership.
- **Client schema.** The four tables join the PowerSync client schema (`generate:powersync`).
- **Count query.** A read-only query sizes the new rows on production before the stream config is deployed. It stops
  at 10% of the biggest region's synced rows.

No screen changes. Both builds behave as before.

## Non-goals

- Device-side readers for the feed, `EventMeta`, emoji chips, inbox, unread count or threads (the later packages).
- Mutator arg changes: `markRead`'s cursor (inbox package) and `reactions.toggle`'s explicit on/off (feed package).
- Entity logs, an old event's page, and the feed past its window. These stay server reads until Zero is removed.
- Any change to Zero, zero-cache or `/api/zero/*`.

## Capabilities

### New Capabilities

- `sync/device-data`: what a signed-in device holds of events, notifications and comment threads, and the boundary
  that keeps everything else off it.

### Modified Capabilities

None. `comments/removed-placeholders` already requires that a placeholder carries neither words nor author to any
device. The thread stream relies on that and the spec tests it; the requirement itself is unchanged.

## Impact

- **Tables.** `events`, `changes` and `reactions` gain flag columns. Two server-only tables, `latest_events` and
  `sync_flag_queue`, live in a new `sync_internal` schema that no sync engine replicates. Files: `drizzle/0156_*.sql`,
  `src/lib/db/schema.ts`, and the generated Zero and PowerSync schemas (`src/lib/zero/zero-schema.gen.ts`,
  `src/lib/powersync/schema.ts`). Two application write paths change, each by one line marking it as a bulk write:
  `src/lib/db/scripts/guidebook/guidebookApply.ts` and `src/lib/entities/user/delete.server.ts`. Otherwise triggers
  queue every write that matters,
  including cascades.
- **Scheduled jobs.** pg_cron runs the repair worker every 5 seconds, and re-queues every region nightly.
- **Region scripts.** `move-area` and `split-region` cannot run today. A follow-up issue repairs them and has them
  re-queue the regions they touch.
- **Streams.** `deployment/powersync/sync-config.yaml`, and the stream tests
  (`src/lib/powersync/streams.server.test.ts`, `streams.local.server.test.ts`).
- **Entity modules read from, not changed.** `src/lib/entities/event/queries.ts` (the window and scope rules mirror
  it), `notification/queries.ts` and `notification/sourceType.ts` (the inbox predicate), `reaction/queries.ts`.
- **Write cost.** A user's write adds only its own flags and a few queue rows. The worker's flag updates on older
  events, changes and emoji replicate to both engines. Stop line: the triggers must not more than double the time of
  1,000 inserts, and a worker run stays under 1 second.
- **Backups.** `.github/workflows/backup-db.yml` dumps the new `sync_internal` schema, and `deployment/RESTORE.md`
  restores it.
- **Deploy order.** Migrate, then the service config, then the app. No URL, remote function export or `manifest.id`
  changes, so already-loaded tabs are unaffected.
- **Initial sync.** Every device's first sync grows by the window, the latest-event rows and its notifications.
  The production count (stop at 10% of the biggest region) bounds it here. The feed package rechecks an iPhone's
  first sync before its release.
- **Shared stack.** The running-service check and the drives of both builds need the shared dev DB at `0156`, so they
  run after merge, from the main checkout.
- **Tenancy.** The new streams admit only memberships whose role may read the region, as RLS does. The existing
  streams admit any active membership, which also covers an `app_admin` membership. That gap is left to a follow-up.
