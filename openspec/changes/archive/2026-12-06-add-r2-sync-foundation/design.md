# Design

## Context

See proposal.md, Why. Current state:

- In the PowerSync build, `listEvents`, `listNotifications`, `countUnreadNotifications` and `listComments` have no
  twin. They are server reads that run the Zero query definitions on the app server
  (`src/lib/zero/source.powersync.svelte.ts:218-235`), and marker moves re-ask them
  (`src/lib/state/engine.powersync.ts:116-118`).
- `deployment/powersync/sync-config.yaml` has no events, changes, reactions or notifications. Every query is
  single-table and selects `*, id AS nid`. Membership goes through the `my_regions` CTE, which also holds the
  `contested_signup` guard.
- `drizzle/0153_faulty_nebula.sql` sets two patterns this change reuses: `SECURITY DEFINER` trigger functions with a
  pinned search path, and a `DO` block that adds tables to the `powersync` publication and only warns when the role
  does not own it.
- Server-only tables are defined in `src/lib/db/serverOnly.ts`, which `generate:zero` does not read. Existing pg_cron
  jobs are registered per deployment and call `/api/tasks/*` (`src/routes/api/tasks/notifications/+server.ts:25-36`).
  The database backup (`.github/workflows/backup-db.yml:134-135`) dumps the `public`, `drizzle`, `auth` and `storage`
  schemas. It also writes every `cron.job` row as a `cron.schedule(jobname, …)` call (`backup-db.yml:147-158`), and
  `deployment/RESTORE.md` step 5 replays that file.
- Writers that move events, beyond app inserts and deletes:
  - the fold refloat and the undo restore rewrite `created_at` (`src/lib/entities/event/event.server.ts:220-223,350`);
  - the guidebook route merge repoints `events.route_fk` and `changes.route_fk`
    (`src/lib/db/scripts/guidebook/guidebookApply.ts:816-817`);
  - `carryLog` moves events between regions (`src/lib/db/scripts/region/regionMove.ts:301-345`);
  - `split-region.ts` and `purge-region.ts` run with user triggers off (`session_replication_role = replica`).
- The newest migration is `0155`. `ci/seed.sql` seeds no region and no event, and `ci/local.sh` migrates before it
  seeds.
- Stream predicates are checked by PowerSync's own rules engine in tests (`src/lib/powersync/evaluate.server.ts`,
  `holdings` in `streams.server.test.ts`). That engine already takes requested streams with parameters
  (`streams.server.test.ts:279-284`). The running local service is shared by every checkout
  (`deployment/docker-compose.powersync.local.yml`) and replicates the shared dev DB.

## Goals / Non-Goals

**Goals:**
- A user's write is never cancelled by the upkeep of the flags, and waits at most for one worker run (under a
  second).
- The flags converge within seconds to the exact answer under every writer above, under concurrency and under
  scripts that bypass triggers.
- Stream predicates that are the tenancy boundary.
- Tests at the seams below.

The proposal's Non-goals apply.

**Non-Goals:**
- No new read path on the client.
- No change to any Zero query definition, mutator or remote function: reads stay Zero queries (server reads in the
  PowerSync build), writes stay mutators.
- No repair of the region scripts (`move-area`, `split-region`); see design 3.

## Decisions

### 1. The window is a flag the database keeps, not a stream rule

A stream cannot express "newest N", because stream queries have no `ORDER BY` or `LIMIT`. So
`events.feed_recent boolean not null default false` marks the newest 100 per `(region_fk, category)`. The flag is
synced as a column, which lets a device query stop at the window.

- **Category** is computed in SQL as `listEvents` does (`src/lib/entities/event/queries.ts:206-210`):
  - `ascent` is `ascent_fk IS NOT NULL AND verb <> 'remove'`;
  - everything else is `update`.
  
  It lives in one SQL function, `event_category(ascent_fk, verb)`, not in a column.
- **Feed-visible** follows the unscoped batch rule: `batch IS NULL OR batch_size IS NOT NULL` (`queries.ts:232-234`).
- **Mirrors:**
  - `changes.feed_recent` copies its event's flag.
  - `reactions.feed_recent` copies it too, but only for root emoji (`type = 'emoji' AND parent_fk IS NULL`).
  - A change or emoji copies its event's flags when it is inserted. The repair worker (decision 3) corrects any copy
    that a concurrent change to the event made stale.

A time window was rejected: a quiet region would empty its feed. A stream subquery over flagged events was rejected
because it costs one parameter lookup per row, which comes near the 1,000 limit across several regions.

### 2. Latest per entity is a server table plus a flag

`EventMeta` runs the newest event through the line builder (`src/lib/components/EventFeed/EventMeta.svelte:71,74`).
So the device needs the event row and its changes, not only a timestamp.

**The table.** `latest_events`:
- columns `object_type text`, `object_id bigint`, `event_fk bigint` (the region comes from the event, so the table has
  no `region_fk` and stays out of the region scripts' table check);
- primary key `(object_type, object_id)`, for `area`, `block` and `route`;
- `event_fk` references `events` with cascade delete;
- in schema `sync_internal` with RLS enabled and no policies, like `deleted_comments`. It is server-only, in no stream
  and in no publication.

**The flag.** `events.latest` is true while any `latest_events` row points at the event, and `changes.latest`
mirrors it.

**Which objects an event touches:** its own object column, plus every object column named by its `changes` rows. That
is the `scope` rule of `listEvents` (`queries.ts:216-229`).

**Newest** is by `(created_at, id)` descending. The batch rule does not apply here, because a scoped read lists batch
tails.

A per-event flag alone cannot tell when an event stops being the latest of every entity it touched. With the table,
insert, delete and repoint are each one indexed lookup per object.

Denormalising "last edited by and when" onto the entity rows was rejected. The line builder needs the event, and
every event would rewrite a route or block row in the guidebook stream.

### 3. User writes only mark their own row and queue; one worker repairs the rest

Keeping the window exact means changing rows that other transactions may hold: the event pushed out, the 101st that
comes back, the old latest event. Doing that inside the user's transaction under a region lock deadlocks, because
Postgres locks a row before any of its triggers runs, and the paths that write events are spread across the code
(plan review rounds 3 and 4). So, following the record-now, repair-later pattern (a trigger queue drained by cron),
the user's transaction never touches another row and never takes a lock for this.

**In the user's transaction, no other row and no lock:**
- **A new event marks its own row** in a `BEFORE INSERT` trigger:
  - `feed_recent` when it is feed-visible, because a new event is always the newest of its category;
  - `latest` when its own object column is an area, block or route.
- **A new change or root emoji copies its event's flags** in a `BEFORE INSERT` trigger. That is a plain read of
  committed or own data, with no lock beyond the foreign key's `KEY SHARE`.
- **Every write that may move the window or a latest event appends a key** to `sync_flag_queue`:
  - `events`: `INSERT`, `DELETE`, and `UPDATE OF` `region_fk`, `created_at`, `batch`, `batch_size`, `ascent_fk`,
    `verb` and the six object columns, with old and new values;
  - `changes`: `INSERT`, `DELETE`, and `UPDATE OF` `event_fk` and the six object columns;
  - root emoji: `INSERT`.

  Cascaded deletes fire the same `AFTER DELETE` row triggers, so merges, account deletion, region deletion and hard
  deletes are covered without any change to their code. Flag updates, `comment_count` and `promoted` writes queue
  nothing.

**The queue** is `sync_internal.sync_flag_queue`:
- columns:
  - `id bigserial`;
  - `region_fk`, and nullable `category`, `object_type`, `object_id` and `event_fk`;
  - `queued_at timestamptz`;
  - `skips int default 0`;
  - `rebuild boolean`: false for keys a user's write queued, true for keys from `enqueue_region` or a bulk writer.
    Rebuild keys go last;
- no foreign keys, so a queue row written inside a cascading region or account delete never fails;
- insert-only for writers, so two writers never wait on each other's queue rows;
- in a schema of its own, `sync_internal`, together with `latest_events`, defined in `src/lib/db/serverOnly.ts`. Zero
  never sees them, and neither sync engine replicates them (zero-cache publishes every table in `public`);
- RLS on with no policies. No API role gets `USAGE` on the schema, and the trigger functions are its only writers.

**The worker** is the function `sync_internal.process_sync_flag_queue()`. Each pg_cron tick runs it as one short
transaction, as the owner, with no commits inside. So there is no procedure, no session lock and no commit rules to
get wrong (plan review rounds 5 and 6). The cron command is
`set statement_timeout = '800ms'; select sync_internal.process_sync_flag_queue();`, and it runs every 5 seconds.
Every name in the function is schema-qualified.
1. It takes the transaction-level `pg_try_advisory_xact_lock(<namespace>, 0)` and returns at once if another run
   holds it. The lock ends with the transaction, so it never leaks. The namespace is registered beside the existing
   keys (`src/lib/remote/lock.server.ts`).
2. It takes keys in this order: user keys before rebuild keys, then fewest earlier skips, then oldest. It stops taking
   keys once 300 ms have passed since it started. A key it skipped is not taken again in the same run.
3. Each key runs inside its own `BEGIN … EXCEPTION` block (a subtransaction):
   - it sets `lock_timeout = '50ms'`;
   - it claims the key's committed queue rows with `DELETE … RETURNING`. A queue row that is not yet committed is
     invisible to that delete, so it stays queued for the next run, and no write is lost;
   - it recomputes from scratch, updating only rows whose value differs:
     - for a `(region, category)` pair: the newest 100 visible rows get `feed_recent`, every other flagged row of the
       pair loses it, and the mirrors on the changes and root emoji follow. A user key re-derives the mirrors of
       every event whose flag changed. A rebuild key re-derives those of every event of the pair that is flagged, so
       a mirror that drifted while its event's flag stayed right is repaired too;
     - for an object: `latest_events` from the scope rule, then `events.latest` and its `changes` mirror for the
       events that gained or lost a pointer;
     - for an event: the mirrors on its `changes` and root emoji.
4. When a key hits `lock_not_available`, its block rolls back, which also puts its claimed queue rows back. The
   handler then adds one to those rows' `skips` count, and the worker moves on to the next key. So a key that keeps
   meeting a held row drops behind the others instead of being taken first every run.
5. `query_canceled` is not caught. If the 800 ms statement timeout fires, the whole run rolls back, every claimed row
   goes back to the queue, and the next run starts again. That keeps a run bounded at 0.8 s.

A key slow enough to hit that timeout on every run would stall the whole queue. The key order is the same every run,
so the run rolls back every key before it and never reaches any key after it. The 10-second promise would then break
in every region. Two things guard against it:
- task 9.1 holds every key under 100 ms on a production-sized region;
- the existing cleanup task (`src/routes/api/tasks/cleanup/+server.ts`, called by pg_cron) reads the oldest user
  key's age (`select now() - min(queued_at) from sync_internal.sync_flag_queue where not rebuild`) and sends the
  existing admin alert (`src/lib/entities/notification/errorAlert.server.ts`) when it is over 2 minutes, at most once
  an hour.

A key with several queue rows is ordered by the largest `skips` among them, so new rows for a busy key do not bring it
back to the front.

**What a user's write may meet:**
- **It never waits on the worker's advisory lock.**
- **It may wait for the rest of one worker run, at most about 0.8 seconds.** A comment-count update, a delete or a
  refloat of a row the worker has updated waits until the run commits. The 300 ms budget makes that a fraction of a
  second, and the statement timeout bounds it at 0.8 s.
- **It is never cancelled.** The worker waits at most 50 ms for any row a user holds, then gives up on that key and
  releases what it took for it. A cycle therefore lasts at most 50 ms. A user's deadlock check only runs after it has
  waited `deadlock_timeout`. That is 1 s by default, which is longer than a whole run. The argument needs it above
  about 0.85 s, and Migration Plan 3 checks it on production.

**What a device may see in between:** the newest event and its emoji arrive at once. For up to a run or two (about 5
to 10 seconds) a device may also hold the row the new event pushed out, or the previous latest event of an entity.
Device queries take the newest 100 and the newest event, so neither is shown.

The trigger functions live in `public`, as `0153`'s do, and are `SECURITY DEFINER` with
`search_path = sync_internal, public, pg_temp`. They schema-qualify every table. The worker and `enqueue_region` are
owner-run invoker functions in `sync_internal`. EXECUTE on every new function is revoked from `PUBLIC`, `anon` and
`authenticated`, as in `drizzle/0143_block_grade_counts.sql`.

**The rebuild enqueues, it does not recompute.** `sync_internal.enqueue_region(region_id)` queues, as rebuild keys,
every `(region, category)` pair and every area, block and route of a region. The pair keys also cover the mirrors,
so it queues no per-event key. It also deletes `latest_events` rows whose event is gone. The worker drains rebuild
keys only after user keys, so a user's write still converges within 10 seconds while a rebuild is pending.

**Bulk writers queue rebuild keys.** The guidebook import (`guidebookApply.ts`) and `deleteAccountData` can touch
thousands of objects in one transaction. Each calls `set_config('sync_internal.bulk', 'on', true)`, which lasts only
for the transaction. The triggers test `current_setting('sync_internal.bulk', true) = 'on'`. After the transaction the
setting reads back as an empty string, so the test must compare to `'on'` and never test for null. Such a transaction
queues its keys as rebuild keys. Its own flags converge later, within the hour that task 9.1 measures, and it never
delays other members' 10-second updates.
- The guidebook import's route merge runs inside that transaction, so it is bulk too.
- The app's own merges (`merge/repoint.server.ts`) and every single write stay user keys.

`enqueue_region` is used three ways:
- the migration's backfill calls it for every region, and deploy waits for the queue to drain before the stream
  config goes live (Migration Plan 4);
- pg_cron calls it for every region nightly, as a safety net for any write that slipped past the queue;
- the region-script repair (follow-up) calls it after a move or split.

**Scheduling.** The migration's `DO` block registers two jobs by name with `cron.schedule(jobname, …)`, so running it
again replaces them rather than adding copies:
- `sync-flag-worker`: `'5 seconds'`, the cron command above;
- `sync-flag-nightly`: `enqueue_region` for every region.

These jobs are not registered per deployment like the `/api/tasks/*` jobs, because they need no URL or secret. Where
pg_cron is absent (the throwaway stack) the block skips them. It fails where pg_cron refuses a seconds schedule, since
a slower worker would break the 10-second promise. The nightly backup already dumps every `cron.job` row and
RESTORE.md step 5 replays it, so both jobs come back after a restore without a new step.

**Backups.** `backup-db.yml` adds `--schema=sync_internal` to the dump. `deployment/RESTORE.md` gains two steps:
1. Step 1 creates the `sync_internal` schema, because `pg_restore --schema` never creates one (`RESTORE.md:53`).
   Step 4's single `pg_restore` includes `--schema=sync_internal`, so `latest_events`' foreign key to `public.events`
   is created after the events exist. The schema's data is not needed.
2. After step 5, `enqueue_region` runs for every region, which rebuilds both tables.

Without the schema, every event insert would fail on the missing queue.

**The region scripts are out of scope.** `move-area.ts` and `split-region.ts` cannot run today. Their preflight
(`assertTableCatalogue`, `src/lib/db/scripts/region/regionMove.ts:106-116`) refuses three tables that carry a
`region_fk` column but are missing from `HANDLED_TABLES`: `region_counters`, `moderation_decisions` and
`content_reports`. A follow-up issue repairs them, and calls `enqueue_region` after a move or split, because
`split-region` runs with triggers off. The new tables live outside `public`, so this change adds nothing to that
preflight.


### 4. Streams

They are added to `sync-config.yaml` with `*, id AS nid` and the `contested_signup` guard on every query, including
any branch that does not pass through a membership CTE. Membership goes through a new CTE, `my_read_regions`: active
memberships whose role is one of the roles granted `region.read`, as a JSON-array literal (today `region_user`,
`region_maintainer`, `region_admin`). The table policies (`authorize_in_region('region.read', …)`) answer the same,
including for an active `app_admin` membership, which they refuse. A test holds the list equal to the roles that
`role_permissions` grants `region.read`.

**`feed`** (auto-subscribed, priority 2):
- events in member regions with `feed_recent = true OR latest = true`;
- changes with the same filter;
- reactions in member regions with `feed_recent = true AND type = 'emoji' AND parent_fk IS NULL AND
  deleted_at IS NULL`. The type condition is a second guard against a mirror bug that would carry comment bodies.

**`inbox`** (auto-subscribed, priority 1). Notifications where:
- `auth_user_fk = auth.user_id()`;
- the source type is not a queue-only kind;
- and either the region is a member region, or the source type is one that outlives membership.

  The kind lists are JSON-array literals, which is the form the rules engine accepts. A test holds them equal to
  `QUEUE_ONLY` and `OUTLIVES_MEMBERSHIP` (`src/lib/entities/notification/sourceType.ts`).

**`thread`** (on demand). Reactions where:
- `event_fk = subscription.parameter('event_id')`;
- the region is a member region;
- and `(type = 'comment' OR deleted_at IS NULL)`, parenthesised so both branches keep the parameter and membership
  conditions.

  It carries comments, replies and live emoji. A withdrawn emoji keeps its author, so it never syncs. A deleted
  comment syncs already blanked (`src/lib/entities/reaction/edit.server.ts:266-296`), so a device can show a
  placeholder while the comment has a live reply. `accept_potentially_dangerous_queries` stays unset. The event id
  is sent as a number.

**Buckets.** A membership CTE makes one bucket per member region in each stream. A thread subscription therefore
costs one bucket per member region, all but one empty. Each connection also holds:
- one bucket per member region for each region-scoped stream (seven after this change);
- one bucket per co-member in `members`.

The budget for the comments package (the later package that opens threads): at most 20 kept thread subscriptions,
each with a 1-hour expiry. That adds at most 20 × the member's regions to the total above, which stays well below
1,000 for real memberships. A test pins the thread bucket count for a member of several regions.

**Tenancy.** The existing streams use plain active membership. For an active membership with the `app_admin` role
they therefore sync region data that RLS refuses (`ci/seed.sql:13-21` grants `app_admin` only `app.admin`). The new
streams do not, because they use `my_read_regions`. The existing streams are left as they are and go to a follow-up
issue.

### 5. Client schema only

`generate:powersync` derives tables from the stream config, so it adds `events`, `changes`, `reactions` and
`notifications` to `src/lib/powersync/schema.ts`. Nothing imports them yet.

`generate:zero` picks up the new columns. The two `sync_internal` tables stay out of the Zero schema. Zero runs
without legacy queries (`zero-schema.gen.ts`, `enableLegacyQueries: false`), so no client could query them even if
they were in it.

### 6. Tests: red, green at agreed seams

The work runs in vertical slices: one test, then only the code that turns it green.

**Seams:**
- **S1, what an account holds.** Real writes on the throwaway DB, then `replicate()`, observed through `holdings`:
  PowerSync's rules engine over `sync-config.yaml`, routing rows as the service does. The held rows' synced columns
  (`feed_recent`, `latest`) are part of what a device gets, so asserting them is at the seam.
- **S2, concurrent writers and the worker.** Real concurrent transactions, then a call of `process_sync_flag_queue()`,
  observed through S1. Tests call the worker directly rather than waiting for pg_cron. Two things are pinned here: a
  user's write is never cancelled by the worker, and the worker skips a held row and finishes it on a later run.
- **S3, agreement with the server read.** Held window and latest rows against `listEvents` run through the Zero
  executor (`zero.run`, as in `src/lib/entities/event/queries.test.ts`):
  - the newest 100 per region and category;
  - `limit 1, scope` per area, block and route.

  It also covers the backfill: rows inserted with triggers off, then `enqueue_region`, must agree too.
- **S6, access as a database role.** Connected as `anon` and as `authenticated`, every use of `sync_internal` fails.
- **S7, the cleanup task's response.** `POST /api/tasks/cleanup` with an aged user key sends one admin alert through
  the alert's existing test fake.
- **S8, a dump and restore round trip** on the throwaway stack. This is a verification step, not a vitest test.
- **S4, literal lists.** The YAML's source-type lists against the TS constants, and the `my_read_regions` role list
  against the roles that `role_permissions` grants `region.read`.
- **S5, the running service (after merge, from the main checkout).** A headless `PsClient` subscribes to `thread` on
  the shared local service. The service replicates the shared dev DB and mounts the main checkout's config, and a
  worktree may neither migrate that DB nor change that config. So this check runs once this change is merged into `develop`.

**Not tested directly:**
- **Internals.** The trigger functions, `latest_events`, the queue's rows, the `rebuild` flag and the skip counts.
  No assertion reads the queue table. Their effects are observed through S1, S2 and S3: what an account holds, and
  how many worker runs pass until it settles.
- **The statement-timeout rollback.** This is Postgres's own behaviour. Review reproduced it, and task 10.4 checks it
  under the deployed pg_cron mode.
- **The generated schemas.** Existing tests cover them.
- **The write cost and the production count.** These are measurements, recorded in the PR.

Each test is seen red through the production edit its task names, then reverted (AGENTS.md).

## Risks / Trade-offs

- **[A writer outside the trigger list moves an event]** → The triggers cover every column the window and the scope
  read, and the test list names each known writer. A script that disables triggers must call `enqueue_region`.
- **[Write amplification on both engines]** → Only rows whose value changes are updated. The 0153 marker trigger on
  `events` gets a condition that skips updates changing only the new flags, so a recompute does not bump the region
  marker twice. Stop line: the triggers must not more than double the time of 1,000 inserts, nor of one 1,000-event
  transaction.
- **[First sync grows]** → Run the count query below before deploying the config. Stop at 10% of the biggest region's
  synced rows.
- **[Thread parameter is client-controlled]** → Membership is checked in the query. Tests pin the non-member case and
  the bucket count.
- **[A device briefly holds an extra row]** → For about 5 to 10 seconds, the row a new event displaced or an old
  latest event may still be on a device. Device queries take the newest 100 and the newest event, so neither is
  shown.
- **[The worker falls behind or stops]** → New events still arrive at once, because their own row is marked on insert.
  Only clean-up lags. `select count(*) from sync_internal.sync_flag_queue` shows the backlog, and the nightly enqueue
  repairs anything missed.
- **[Queue bloat]** → Writers only insert, and the worker deletes what it has handled. Its only update is the skip
  count of a key it skipped. That is a few rows per event
  write, far from the churn that bloats busy Postgres queues.
- **[pg_cron cannot schedule in seconds]** → Seconds need pg_cron 1.5 or later. Production's version is checked before
  deploy. Where seconds are refused, the migration fails rather than quietly breaking the 10-second promise.

## Migration Plan

1. Coordinate the number `0156` with any open branch. Edit `schema.ts`, run `generate:drizzle`, then append the
   functions, triggers, backfill and publication `DO` block to the generated SQL. Run `generate:zero` and
   `generate:powersync`. In a worktree, use the throwaway stack only (`ci/local.sh`).
2. **Backfill**, in the migration: `enqueue_region` for every region. Then a `DO` block schedules the worker
   (`'5 seconds'`) and the nightly enqueue where `pg_cron` exists, and fails where pg_cron refuses seconds. The
   throwaway stack has no pg_cron, and its tests call the worker directly.
3. **Count query** (the user runs it on production, read-only, before the config is deployed). It reports what the
   new streams would select per region against what the region syncs today:

   ```sql
   with w as (select region_fk, count(*) filter (where rn <= 100) as window_rows from (
       select region_fk, row_number() over (partition by region_fk,
         (ascent_fk is not null and verb <> 'remove') order by created_at desc, id desc) as rn
       from events where batch is null or batch_size is not null) e group by region_fk),
   l as (select region_fk, count(*) as entities from (
       select region_fk from areas union all select region_fk from blocks union all select region_fk from routes) x
       group by region_fk),
   g as (select region_fk, count(*) as synced_now from (
       select region_fk from routes union all select region_fk from ascents union all select region_fk from blocks
       union all select region_fk from areas) y group by region_fk)
   select g.region_fk, g.synced_now, w.window_rows, l.entities as latest_rows_upper_bound,
     round(100.0 * (coalesce(w.window_rows,0) + coalesce(l.entities,0)) / g.synced_now, 1) as pct
   from g left join w using (region_fk) left join l using (region_fk) order by g.synced_now desc;
   ```

   Per account: `select max(c) from (select count(*) c from notifications group by auth_user_fk) n;`. Roles:
   `select role from role_permissions where permission = 'region.read' order by 1;` must list exactly the roles in
   `my_read_regions`. pg_cron: `select extversion from pg_extension where extname = 'pg_cron';` must be 1.5 or later.
   `show deadlock_timeout;` must be above 850 ms (design 3). `show cron.use_background_workers;` is recorded. Task 10.4
   proves the 800 ms cut under the shared dev DB's mode. If production's mode differs, the cut is checked there once
   after deploy.
   Changes and
   emoji add a multiple of the window. If `pct` is near the line, also count `changes` per windowed event.
4. **Deploy:**
   1. Migrate production, then check that `pg_publication_tables` lists the four tables for `powersync`. The `DO` block
      only warns when the role does not own the publication.
   2. Wait until `sync_internal.sync_flag_queue` is empty, which means the backfill has drained.
   3. Push the stream config, then wait for the service to reprocess and return to one `powersync_*` slot.
   4. Deploy the app, which carries only the generated schemas.
5. **Rollback:** remove the three streams from the config and redeploy it. The columns, table and triggers are inert
   for both engines.
