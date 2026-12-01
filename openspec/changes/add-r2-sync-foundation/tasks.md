# Tasks

The work runs in vertical slices at the seams of design 6. Each test comes first and is seen red, then only the code
that turns it green is written.

- **Where it runs.** Groups 1 to 9 run on the throwaway stack only (`ci/local.sh up`, `test`, `down`). Never migrate
  the shared dev DB from a worktree.
- **The migration.** `0156` grows slice by slice. Until merge, rebuild the throwaway stack from it.
- **Test files.** Tests through `holdings` go in `src/lib/powersync/streams.server.test.ts`. Tests that read whole
  tables or run concurrent transactions (3.x, 4.x, 5.4) go in a new `src/lib/powersync/syncFlags.server.test.ts`,
  listed in `SERIAL_TESTS` (`vite.config.ts`).
- **The worker.** Every test that moves the window, a latest event or a mirror calls `process_sync_flag_queue()`
  before it asserts, through one test helper. pg_cron is never awaited in a test.
- **Group 10** runs after merge, from the main checkout.

## 1. Setup

- [x] 1.1 Confirm `0156` is free across open branches and PRs (`ls drizzle`, `gh pr list`), and note the check in the PR body
- [x] 1.2 Fixtures in `streams.server.test.ts`: events with changes and root emoji, one notification of each kind that matters, a thread with a removed root. `removeFixtures` deletes events and notifications before the regions. Verified by the existing suite staying green. Each new table joins `REGION_TABLES` (or its own list) in the slice whose stream first reads it, never before
  - Apply note: add "feed window", "feed-visible event", "latest event", "refloat", "user key", "rebuild key" and "bulk writer" to CONTEXT.md in this group (reader, rounds 1 and 8).

## 2. Window (S1)

- [x] 2.1 Test: a new ascent event is held at once, before any worker run, and nothing of the other region is. Green: `feed_recent` on `events`, its `BEFORE INSERT` mark (design 3), the `feed` stream's events query, `events` in `REGION_TABLES`, and `generate:drizzle`, `generate:zero`, `generate:powersync`. Red: the stream query without its flag condition
- [x] 2.2 Test: with 101 ascent events in a region, after a worker run the member holds the newest 100 and not the oldest. Green: `sync_internal.sync_flag_queue`, the queueing triggers and `process_sync_flag_queue()` with the pair recompute (design 3). Red: rank over 101 in the recompute
  - Apply note: give 0153's `events_touch_marker` a condition that skips updates changing only `feed_recent` or `latest`, as `notifications_touch_marker_update` skips `pushed_at`, so a recompute does not bump `region_counters` again. The reactions mirror also fires the 0115/0117 count triggers: skip flag-only updates there too (reader, grounding, round 1).
  - Apply note: every new stream query selects `*, id AS nid` (grounding, round 1).
- [x] 2.3 Test: two events added to one category in one transaction push out both of the oldest after a worker run. Green: the set-based unflag. Red: unflag only rank 101
- [x] 2.4 Test: the oldest event's changes and root emoji leave with it, a windowed event's arrive, and a comment on a windowed event is never held. Green: the mirrors on `changes` and `reactions` and their stream queries. Red: skip the mirror update
- [x] 2.5 Test: deleting a windowed event brings the 101st back after a worker run. Green: the delete path. Red: an insert-only trigger
- [x] 2.6 Test: an emoji or change inserted after its event is held with it at once, and a reply's emoji is not. Green: the `BEFORE INSERT` copy on changes and root emoji. Red: drop the copy on emoji
- [x] 2.7 Test: an emoji inserted on an event while another transaction pushes that event out of the window is not held after a worker run. Green: the emoji's queued event key and the worker's mirror step. Red: queue nothing for root emoji
- [x] 2.8 Test: a bulk import counts once in the window. Green: the batch rule in the recompute. Red: drop the rule
- [x] 2.9 Test: an older event whose `created_at` is rewritten to now (the fold refloat path, `event.server.ts:220-223`) is held in the window after a worker run. Green: `UPDATE OF created_at`. Red: drop the column from the trigger list
- [x] 2.10 Test: moving an event to another region with triggers on (`carryLog`) updates both regions' holdings after a worker run. Green: old and new region both queued. Red: queue NEW only

## 3. Concurrency and the worker (S2), access (S6), the alarm (S7)

Every assertion here is about what an account holds (S1), whether a write commits, or how many worker runs pass until
it settles. None reads the queue table.

- [x] 3.1 Test (`syncFlags.server.test.ts`): two transactions add to one region and category and commit at the same time. After one worker run exactly 100 are held. Green: the worker recomputes each pair from committed data. Red: the worker handles only the first queued key per region
  - Apply note: hold both transactions open past their inserts (two connections, a barrier before both commit), so both commit before the worker runs (reader, round 1).
- [x] 3.2 Test (`syncFlags.server.test.ts`): a transaction holds the boundary event (rank 100) row-locked by an uncommitted delete while an insert commits and the worker runs. The worker run returns within a second and the insert never waited. Once the delete commits, the next run leaves exactly 100 held. Green: `lock_timeout` and skipping a key in the worker (design 3). Red: drop `lock_timeout`, and the worker blocks
- [x] 3.3 Test (`syncFlags.server.test.ts`): each writer that deadlocks when flags are recomputed inside the user's transaction runs concurrently with an insert into the same category. All commit with no `40P01`, and after a worker run exactly 100 are held. The writers are:
  - an emoji swap through `toggleReactionRow` (`reaction/edit.server.ts:208-235`);
  - a boundary delete and a refloat through `event.server.ts`;
  - an entity merge through `merge/repoint.server.ts`;
  - a hard ascent delete;
  - two `deleteAccountData` calls for accounts that share regions.

  Red: recompute the pair inside the user's transaction (a deferred trigger at commit) instead of queueing it, the design rounds 3 and 4 rejected

- [x] 3.4 Test: while one worker run is open (its transaction held by the test), a second run changes nothing an account holds; the first run's effects appear once it commits. Green: `pg_try_advisory_xact_lock`. Red: drop the try-lock
- [x] 3.5 Test: with more queued work than one run can finish in 300 ms (several regions' new events), holdings converge over a few runs and no run takes over 0.8 s. Green: the time budget. Red: drop the budget check, so a run hits the statement timeout and nothing converges
- [x] 3.6 Test: a transaction inserts an event and holds its commit while a worker run processes the same pair. After it commits, the next run applies its effect (no write is lost). Green: claiming a key's rows with `DELETE … RETURNING` in the key's subtransaction. Red: delete the key's rows up to the maximum id read, after the recompute
- [x] 3.7 Test: ten keys queued first are each blocked by a held row (together more than one run's budget), and a key queued after them still settles within a few runs. Once the rows are released, the blocked keys settle too. Green: the skip count and its ordering. Red: order by age only
- [x] 3.8 Test: with every fixture region re-queued by `enqueue_region`, a member's new event settles within two worker runs, and a write that touches a row the worker updates commits without `40P01`. Green: `rebuild` keys ordered after user keys. Red: order without the `rebuild` flag
- [x] 3.9 Test: during a `deleteAccountData` transaction and during a guidebook import transaction, each large enough to exceed one run, another member's write settles within one worker run. A plain write on the same pooled connection after each bulk transaction also settles within one run. Green: `set_config('sync_internal.bulk', 'on', true)` in `guidebookApply.ts` and `deleteAccountData` (`user/delete.server.ts`), and the triggers' `= 'on'` test. Red: drop the setting in `deleteAccountData`
- [x] 3.10 Test (S6): connected as `anon` and as `authenticated`, selecting from or inserting into `sync_internal.sync_flag_queue` or `sync_internal.latest_events`, and calling the worker or `enqueue_region`, each fail with a permission error. Red: grant `USAGE` on the schema
- [x] 3.11 Test (S7): `POST /api/tasks/cleanup` with a user key older than 2 minutes sends one admin alert through the alert's existing test fake; a second call within the hour sends none; an old rebuild key alone sends none. Green: the queue-age check in `src/routes/api/tasks/cleanup/+server.ts` through `errorAlert.server.ts`. Red: count rebuild keys too
  - Apply note: once the jobs run on the shared dev DB (group 10), the shared helper that runs the worker in tests must not race the cron job. It loops worker runs until the test's writes have settled, rather than trusting one call. The throwaway stack has no pg_cron (reader, rounds 5 and 7).

## 4. Window against the server read (S3)

- [x] 4.1 Test: for each region and category of the fixture, the held window equals `listEvents({ regionFk, category, limit: 100 })` run through `zero.run` (`event/testContext.ts`). Green: nothing new beyond 2.x. Red: the category function without its `verb <> 'remove'` clause
- [x] 4.2 Test: events inserted with triggers off (`session_replication_role = replica`), then `enqueue_region(region)` and a worker run, give the same window as 4.1. Green: `enqueue_region`, and the migration's backfill calls it per region. Red: `enqueue_region` without its pair keys
- [x] 4.3 Test: a root emoji whose mark was set wrong with triggers off, under an event whose own mark is right, is held correctly after `enqueue_region` and a worker run; so is a change left marked under an unmarked event. Green: rebuild keys re-derive the mirrors of every flagged event and clear marks on children of unflagged events. Red: a rebuild key re-derives only events whose flag changed

## 5. Latest per entity (S1, S3)

- [x] 5.1 Test: an area's, block's and route's newest event is still held after it leaves the window. Green: `latest_events` (design 2), `latest` on `events` and `changes`, the stream condition. Red: the stream without `latest`
- [x] 5.2 Test: a reorder of an area's blocks is held as the newest event of each moved block. Green: objects named in `changes` are noted. Red: own object only
- [x] 5.3 Test: deleting an entity's newest event holds the next newest, and a route merge (`guidebookApply.ts:816-817`, repointing `route_fk` on events and changes) moves the merged route's newest event to the kept route. Green: the delete recompute and `UPDATE OF` the object columns. Red: leave the pointer on delete
- [x] 5.4 Test (`syncFlags.server.test.ts`): for every area, block and route of the fixture, the held newest equals `listEvents({ limit: 1, scope })` through `zero.run`. The same holds after rows are inserted with triggers off and `enqueue_region` runs. Red: enqueue own objects only
- [x] 5.5 Test: after an event is deleted with triggers off, `enqueue_region` leaves no `latest_events` row pointing at it, and the entity's held newest equals 5.4's server read. Red: enqueue without the orphan delete

## 6. Inbox (S1, S4)

- [x] 6.1 Test: an account holds its own notifications and never another member's. Green: the `inbox` stream, `notifications` in the table lists. Red: drop the `auth.user_id()` condition
- [x] 6.2 Test: a queue-only kind never arrives. Green: the exclusion list. Red: an empty list
  - Apply note: write the lists as JSON-array literals (`source_type NOT IN '["…"]'`). `NOT (source_type IN …)` compiles but routes a queue-only row into the bucket (grounding, round 1).
- [x] 6.3 Test: after the account leaves a region, that region's notifications leave its device, except a kind that outlives membership. Green: the membership-or-outliving condition. Red: drop the outliving branch
- [x] 6.4 Test: the YAML lists equal `QUEUE_ONLY` and `OUTLIVES_MEMBERSHIP`. Red: add a type to one side

## 7. Thread (S1)

- [x] 7.1 Test: a member subscribed with an event id holds every comment, reply and live emoji of that event, and no other event's. A withdrawn emoji is not held. Green: the `thread` stream. Red: drop the `event_fk` condition
  - Apply note: pass the event id as a number. A string asks for a bucket that never matches (grounding, round 1).
  - Apply note: a live comment matches both branches of the `OR`, and the engine emits it twice into one bucket. Count held rows by id (grounding, round 2).
- [x] 7.2 Test: a non-member subscribed with that id holds nothing. Red: drop the membership condition
  - Apply note: the fixture needs a live emoji in another region, so that a thread condition written without parentheses (`… AND type = 'comment' OR deleted_at IS NULL`) turns this red (security, round 2).
- [x] 7.3 Test: a root removed through `writeCommentDelete` (`reaction/edit.server.ts:266-296`) while it has a live reply arrives with no body and no author (`comments/removed-placeholders`). Red: that handler keeping `body`
- [x] 7.4 Test: a member of three regions subscribed to one thread uses three thread buckets. The bucket count is pinned so the comments package's budget (design 4) holds. Red: the thread query without its membership CTE, which gives one bucket
  - Apply note: the red edit also removes the CTE's `with:` entry. Otherwise the rules engine refuses the config for an unreferenced CTE, and the test goes red for the wrong reason (grounding, round 3).

## 8. Boundary

- [x] 8.1 Test: a contested signup holds nothing from the new streams. Red: drop the guard on one new query
  - Apply note: the contested account's fixture needs a `content_removed` notification. Otherwise the inbox's outliving branch, which does not pass through `my_read_regions`, is never exercised (security, round 1).
- [x] 8.2 Test: deactivating a membership removes that region's events, changes and emoji from the device. Red: a query without `my_read_regions`
- [x] 8.3 Test: an active membership with the `app_admin` role holds nothing of the new streams for that region, as RLS answers it no events (`read.remote.test.ts:106-110`). Green: `my_read_regions` (design 4). Red: use `my_regions`
- [x] 8.4 Test: the role list in `my_read_regions` equals the roles that `role_permissions` grants `region.read`. Red: add `app_admin` to the list

## 9. Measurements and sweep

- [x] 9.1 On the throwaway database, generate a region of production size (at least 50,000 events with changes and emoji). Time 1,000 single-event inserts, one 1,000-event transaction and 1,000 root-emoji inserts, each with and without the triggers. Also time how long the worker takes to drain the queue those writes leave, and the slowest single key. Also time how long `enqueue_region` of that region takes to drain with the worker's real budget (300 ms every 5 s), and a 1,000-object import. Record the numbers in the PR. Stop if any write is more than double, a single key takes over 100 ms, or either drain takes over an hour
  - Result: writes 1.04 to 1.35 times slower with the triggers; enqueue_region of a 50,000-event region drains in 13 to 19 runs (1 to 2 min); a 1,000-object import in 2 to 3 runs. The slowest key, the pair left by 1,000 new events before one worker run, took 82.7 to 100.8 ms. The user accepted it (no realistic member write reaches it; bulk writers queue rebuild keys).
- [x] 9.2 Hand the user the count query (design, Migration Plan 3) and record each region's `pct`. Stop at 10% for the biggest region
  - Result: the biggest region adds 11,321 newest events, 153 window events and 6,026 changes, about 5.3 MB of row JSON on top of about 4.5 MB today (row count over 100%). The user replaced the 10% line with a device measurement before release (10.5).
- [x] 9.3 Over the touched paths: `npx prettier --write`, `npx eslint`, `npx vitest run --project server` and `--project server-serial`, typecheck (`svelte-check`), `npm run lint:unused`, `lint:duplication`, `lint:health`
- [x] 9.4 Add the four tables to the publication list in `deployment/docker-compose.powersync.local.yml` (its comment, lines 7-14). Verified by the diff
- [x] 9.5 The migration's `DO` block registers `sync-flag-worker` (`'5 seconds'`, the cron command of design 3) and `sync-flag-nightly` (`enqueue_region` for every region) by name where `pg_cron` exists. It skips them where pg_cron is absent and fails where it refuses a seconds schedule. Add both jobs to the job list in the `backup-db.yml` comment. Verified by the throwaway stack migrating with no schedule, and by 10.4
- [x] 9.6 `.github/workflows/backup-db.yml` dumps `--schema=sync_internal`, and `deployment/RESTORE.md` gains the two steps of design 3: create the schema in step 1 and restore it in step 4's `pg_restore`, then run `enqueue_region` for every region after step 5. Verified by the diff, and by restoring a fresh dump into the throwaway stack: `pg_restore` reports no errors, `latest_events`' foreign key exists, an event insert succeeds and the worker drains the queue
  - Apply note: the "Restoring over a project that is not empty" block (`RESTORE.md:20-37`) also needs `drop schema if exists sync_internal cascade` (grounding, reader, round 8).

## 10. After merge, from the main checkout on the shared stack

Both builds read the new columns, so they can be driven only once the shared dev DB holds `0156`.

- [ ] 10.1 Migrate the shared dev DB with `develop`, check that `pg_publication_tables` lists the four tables, and reload the shared service. Verified by the service log showing the new streams
- [x] 10.2 `streams.local.server.test.ts` (`POWERSYNC_LOCAL=1`): a member's `PsClient` subscribed to `thread` gets the event's rows, and a non-member's gets none (S5). Red: run it against a copy of the config without the membership condition, on a separate service port, never the shared one
  - Apply note: the second service creates its own replication slot on the shared DB. Drop it afterwards, or the DB keeps retaining WAL (reader, round 2).
  - Done before merge (2026-12-01) on a separate stack: own Postgres with logical replication, MongoDB and PowerSync 1.27.2 on the branch's config, and a stand-in for GoTrue's password grant signing with the CI secret. Green; red against that service restarted with the thread's membership condition removed (the non-member's client then held the thread).
- [x] 10.3 Zero build and PowerSync build (`PUBLIC_SYNC_ENGINE=powersync`): drive the feed, inbox, a comment thread and an area page at 375x667 and 1280x800, and confirm nothing changed
  - Done before merge (2026-12-01) on the separate stack with region-32-sized data: PowerSync build in desktop Safari, Zero build in Chrome with its own zero-cache (0156's columns replicated, no query errored). All four screens render at both sizes; the console holds only existing warnings and a 404 static asset. Safari's automation window is hidden, so its fade-ins stay at opacity 0 there: checked at DOM level.
- [x] 10.4 On the shared dev DB, `cron.job` lists the worker and the nightly enqueue, and `cron.job_run_details` shows the worker's runs succeeding. A worker run made to sleep 1 s is cancelled at 800 ms under the deployed pg_cron mode. After an event insert, the queue is empty again within 10 seconds (`select count(*) from sync_internal.sync_flag_queue`)
  - Done before merge (2026-12-01) on Postgres 16 with pg_cron 1.6 and `cron.use_background_workers = off`, production's mode (production: pg_cron 1.6.4, `deadlock_timeout` 1 s, the `region.read` roles as listed). Both jobs registered by name, the worker's runs succeed, an event insert left the queue empty within 1 s, and a worker made to sleep 1 s was cancelled at 803 and 805 ms. 10.1's session repeats the job and drain check on the shared dev DB.
- [x] 10.5 Release gate. On the shared dev stack, a generated region of the biggest production region's size (about 8,300 routes, 1,800 blocks, 1,200 areas, 16,000 events, 6,000 changes; no production data). On the iOS Simulator (the iPhone only if the simulator cannot show it), time a member's first sync on the PowerSync build until feed and guidebook are usable, and record the bytes the service sent. Repeat with the `feed` stream removed from the config. Record both on the issue. Stop before release if the feed stream adds more than 3 seconds to first sync
  - Measured before merge (2026-12-01) on a separate stack (own Postgres, MongoDB, PowerSync 1.27.2; the worktree's config) with a generated region of region 32's counts, desktop Safari standing in for the Simulator, cold device. `feed` at priority 2: the guidebook (priority 2) completed at 2.1 to 2.4 s against 1.3 s without `feed`. Moved to priority 3: the guidebook completes at 1.28 to 1.46 s against 1.32 to 1.36 s without `feed` (no delay); the full sync takes 2.2 to 2.4 s against 1.3 s. `feed` adds 17,026 ops and about 0.8 MB gzip. The iPhone is not measured.

## Workflow follow-up

- Run `/review-loop` with `+security` before handing back. The user opens the PR into `develop` and merges it.
- Deploy order: migrate production and check the publication, push the stream config, wait for one `powersync_*` slot, then deploy the app.
- Note the actual days on the issue at close. Then the feed, inbox and comment packages get their changes.
