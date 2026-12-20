# Design

## Context

See proposal.md (Why). The scripts live in `apps/web/src/lib/infra/db/scripts/region/` and talk raw SQL through postgres.js:

- `regionMove.ts` is the shared core: `HANDLED_TABLES`, `assertTableCatalogue`, `carryContent`, `carryLog`,
  `carryFirstAscensionists`, `integrityCounts`, `Preflight`, `runTransaction`.
- `move-area.ts` runs with triggers on. `carryLog` moves events, and `touch_marker` keys both the OLD and NEW region
  (`drizzle/0153_faulty_nebula.sql`), so both change markers already move.
- `split-region.ts` sets `session_replication_role = replica`, which turns off user triggers and every ON DELETE
  action. It checks after teardown that no `HANDLED_TABLES` row is left on the source.
- `purge-region.ts` discovers every `region_fk` table and deletes from all of them, `moderation_decisions` included.

The three tables:

- `content_reports`: `region_fk` NOT NULL, CASCADE. Admins of that region read and close them; a reporter reads their
  own only with read permission there. `object_type` is one of area, block, route, topo, ascent, file, comment, with
  a text `object_id`.
- `moderation_decisions`: `region_fk` nullable, SET NULL, kept for appeals. `reverseDecision`
  (`entities/moderation/reverse.server.ts`) restores the object with full rights in `decision.region_fk` and answers
  410 when it is null.
- `region_counters`: one change marker per region, CASCADE, written only by `flush_markers` as insert-or-increment.
  `flush_markers` is a deferred constraint trigger, so it fires at commit. `user_counters` is the same marker per
  account, moved by notification writes; it has no `region_fk`, so the catalogue check never names it.

This change reads no Zero query and adds no mutator or remote function: scripts only.

## Goals / Non-Goals

**Goals:**

- Reuse the core's shape: one new carry step and new integrity checks in `regionMove.ts`, used by both scripts.
- Make each script testable the way `guidebookApply.ts` is.

**Non-Goals:**

- No change to how the app itself moves reports (`entities/guidebook/merge/write/repoint.server.ts`) or reverses decisions.
- `purge-region.ts` gets the decisions fix only; its change markers and feed data are not reworked.

## Decisions

### 1. Reports and decisions follow their object by kind (`carryModeration`)

A new `carryModeration(tx, source)` in `regionMove.ts` runs after `carryContent` and `carryLog`. For both tables and
each kind, it sets `region_fk` to the region of the object's row where that row exists, the report or decision is on
`source`, and the row's region differs. Kind to row: area, block, route, topo, ascent to the table of that name by
integer id; file to `files` by its text id; comment to `reactions`. A removed comment keeps its placeholder reaction
row, and soft-deleted areas, blocks and routes still move, so their decisions follow. A hard-deleted topo or file has
no row, so its decision stays on the source.

Alternative: map through `map_area` / `map_block` / `map_route` and the move's temp tables. Rejected: split builds
different temp tables than move-area, while "the object's current region" reads the same in both and is what a
reversal acts on.

`integrityCounts` gains two checks: a report, and a decision, whose existing object sits in another region. Move-area
compares them before and after, as it does the rest.

### 2. Reporters must be active target members

Move-area gains its own preflight check, separate from the `strangers` query that `ALLOW_NON_MEMBERS` relaxes:
reports whose object is in the moving set and whose reporter has no `region_members` row in the target with
`is_active`. Any such report fails the run, named, with no override. The moving set reuses the move's temp tables
(`map_*`, `moving_ascent`, `moving_file`, `moving_event`); comments are reactions on `moving_event`; topos are those
on `map_block`.

### 3. Split: what it refuses, nulls and deletes

- Preflight: fail, naming them, on every open report on the source that no new region can hold:
  - `object_type = 'area'` on a root id;
  - `'comment'` on a reaction under a root area's events, under a membership event the split drops (the same set the
    comment-loss gate counts), or under a profile event: split copies those reactions into every new region with new
    ids and deletes the original, so the report has no single comment to follow;
  - any kind whose object row no longer exists (a hard-deleted topo or file, a deleted ascent): such a report stays
    open until the app's cleanup task closes it with a notice to the reporter.
- Categories: `content_reports` stays in `CONTENT_TABLES` (zero rows may remain on the source). `CONTENT_TABLES` is
  derived from `HANDLED_TABLES` (`split-region.ts:92`), so `moderation_decisions` and `region_counters` are
  excluded from it explicitly, as their own category. Both are handled before the pre-teardown check
  (`split-region.ts:437`): decisions still on the source whose object is gone, a dissolved root area, or a comment the
  split drops or copies get `region_fk` null; the source's marker row is deleted. The post-teardown check over
  `HANDLED_TABLES` then finds neither.
- `carryModeration` runs after the root areas are deleted (`split-region.ts:433`), not right after `carryLog`:
  `carryContent` first gives each root the new region, and a decision on a root must end null, not there.
- Region markers: after the move, `insert into region_counters (region_fk, events) select region_id, 1 from
new_region on conflict (region_fk) do update set events = region_counters.events + 1`, the statement
  `flush_markers` runs.
- Account markers: `carryLog` re-regions notifications and the teardown deletes some, which with triggers on would
  move each recipient's `user_counters.notifications` (`0153`'s `notifications_touch_marker*`). Before the move the
  split records the distinct `auth_user_fk` of the source's notifications, and at the end increments their
  `user_counters` the same way, so open apps reload the inbox and unread count.

### 4. Locks

At the start of each transaction, before the preflight reads:

- `select ... from regions where id in (...) order by id for update` on every region the run reads or writes
  (move-area: source and target; split: source). Settings writers lock the same row (`settings.server.ts`).
- `pg_advisory_xact_lock(hashtext(ns), id)` with the namespaces from `$lib/infra/remote/access/lock.server.ts` `LOCK`, imported by
  relative path: `regionMembers` on every region whose members are read or copied (move-area: target; split: source);
  split also takes `regionOwner` on the owner, since it adds regions to their count.

Order: region rows by id, then owner, then members, so two runs cannot deadlock each other.

### 5. Settings copy is an exception

Split's `insert into regions (...) select ... from regions` copies `settings` verbatim under the row lock of 4. A new
region has nothing to merge into, so the merge `settings.server.ts` exists for has no work. `AGENTS.md` names split
beside `e2e/fixtures.ts` as the second exception.

### 6. Script bodies become functions

`moveArea(tx, options)`, `splitRegion(tx, options)` and `purgeRegion(tx, options)` move into new `moveArea.ts`,
`splitRegion.ts` and `purgeRegion.ts`, beside the core, returning what the scripts print. `move-area.ts`,
`split-region.ts` and `purge-region.ts` keep env parsing, `connect`, `runTransaction`, printing, and (task group 6)
the re-check, whose `recheckRegions(sql, regionIds)` lives in `regionMove.ts`. `purge-region.ts` today repeats
`connect` and `runTransaction` and the catalogue query of `assertTableCatalogue`; its entry switches to the first two,
and one `regionScopedTables(tx)` in `regionMove.ts` serves both catalogue readers.

Tests sit only at the three functions, `recheckRegions`, and lock waiting seen from a second connection. The core's
helpers are proven through them. A test calls the function in a transaction it rolls back,
as `guidebookApply.server.test.ts` does with `applyOps`. The entry file names do not change, so operator commands
keep working.

### 7. Feed re-check after commit

After `runTransaction` returns committed, the entry script runs `select sync_internal.enqueue_region($1)` per region
in its own statement. The scripts connect as the database owner, which may execute it (EXECUTE is revoked only from
`PUBLIC`, `anon`, `authenticated`). A failure prints the exact statements and exits non-zero. For split, the source's
`latest_events` rows point at deleted events; `enqueue_region` of any region deletes such rows, so the new regions'
calls cover it.

Move-area runs with triggers on, and PR 1222 queues a user key for every event whose `region_fk` changes. A large
move would put thousands of keys ahead of members' own writes. So move-area also calls
`set_config('sync_internal.bulk', 'on', true)` at the start of its transaction, as 1222's bulk writers do, which
queues its keys as rebuild keys. Split runs triggers-off and queues nothing.

This lands after PR 1222 merges, which creates the function and the bulk setting. Until then the nightly `enqueue_region` covers a run
within 24 hours.

## Risks / Trade-offs

- [A content write lands mid-run and keeps the source region] → unchanged; the module comments keep "run while nobody
  edits", and the integrity checks catch a row left inconsistent.
- [A report or decision on a kind added later is not carried] → `removableKind` is a closed tuple; a test asserts
  `carryModeration` covers every member of it.
- [Purge, triggers off, still leaves markers and feed data stale] → out of scope here; noted for the R2 follow-ups.
- [The re-check lands after a split already ran on the old code] → the nightly re-check repairs it.

## Migration Plan

No schema change and no migration. Ship task groups 1 to 5 in one commit set; group 6 after PR 1222 merges. Rollback
is a revert; the scripts are run by hand only.
