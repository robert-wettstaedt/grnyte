# Plan review: add-r2-sync-foundation

Status: clean (accepted after round 8; the later TDD rewrite of design 6 and tasks groups 2 to 4 changed tests only, and the user skipped its re-review on 2026-12-01)

## Rounds

- Round 1: snapshot `8dd1ab926cc1ecfb6d893c4892062af32d1efee2`. Reviewers: reader, grounding, and security (the plan
  names `src/lib/db/schema.ts` and `drizzle/`). Result: 3 blockers and 9 majors, not clean. Every finding held, in
  whole or in part, and the fixes went into the artifacts.

- Round 2: snapshot `f0ba270a55a0d2f6001001e40ec88f677d2b1bdc`. Reviewers: a fresh reader, plus the resumed grounding
  and security reviewers. Result: 2 blockers and 2 majors, not clean. P10 was reopened and P6 reopened in part. Every
  finding held, and the fixes went into the artifacts.

- Round 3: snapshot `b72f55c110a5c1a65e586a4b9c3f251f9b3ba4ef`. Reviewers: a fresh reader, plus the resumed grounding
  and security reviewers. Result: 3 blockers and 3 majors, not clean, so the 3-round cap is reached. P31 and P7 are
  reopened, and P30 is reopened in part. Grounding reproduced the deadlock on a scratch postgres:16. Findings P46 to
  P53 wait for the user's ruling (decisions D1 and D2 below).

## Paraphrases (round 3, reader, verbatim)

**What this proposes.** The plan lays the server-side groundwork for moving the feed, the inbox, comment threads and
"last edited" lines onto PowerSync devices. No client reader comes yet. Postgres keeps `events.feed_recent` on the
newest 100 feed-visible events per region and category, and mirrors it onto changes and root emoji. A server-only
`latest_events` table, plus `events.latest` and `changes.latest`, marks each area's, block's and route's newest
event, whether the event names the entity in its own column or through its changes. Row triggers note the touched
pairs, objects and late-child event ids in a pg_temp table, and take a per-region advisory lock at first touch. A
deferred trigger recomputes at commit, and `rebuild_sync_flags(region)` serves the backfill and the scripts
(move-area, split-region). Migration 0156 publishes events, changes, reactions and notifications. Three streams
(`feed`, `inbox` and an on-demand `thread`) gate on a new `my_read_regions` CTE (roles granted region.read) plus the
contested-signup guard, and the client schemas are regenerated.

**How the existing system works, per this plan.** In the PowerSync build, listEvents, listNotifications,
countUnreadNotifications and listComments have no twin. They are server reads, asked again when a marker moves.
sync-config.yaml streams are single-table `*, id AS nid` queries gated by `my_regions` (any active membership) with a
contested_signup guard, so an active app_admin membership already syncs rows that RLS refuses. Migration 0153 set the
pattern of noting in a row trigger and acting in a deferred commit trigger, and the publication DO-block pattern.
Events are also moved by the refloat/undo created_at rewrite, the guidebook route merge, carryLog (move-area,
triggers on) and split/purge-region (replica mode). regionMove's HANDLED_TABLES preflight already fails, because
region_counters is not registered.

Both paraphrases match the intent. The undefined term "line builder" is on lines unchanged since round 1, so it is out
of scope for this round.

Rulings (user, 2026-12-01): decision 1 (a), decision 2 (a). Applied before round 4.

- Round 4: snapshot `dbe1557fd575ef63d34499428a2ddf7ae40ed59f`, an extra round after the cap, which the user
  approved. Result: 2 blockers and 3 majors, not clean.
  - Grounding reproduced a deadlock between an emoji swap and an event insert.
  - The reader found the entity merge (`merge/repoint.server.ts:101-104`) and the production canary teardown
    (`db/testAccounts.ts:45`) missing from the writer list, about 44 test teardowns that would raise, and a deadlock
    on a parent row's lock.
  - Each round's lock fix has exposed new writers or lock orders. Decision 3 waits for the user.

- Round 5: snapshot `0973c6d0049104a3a391d40e866541d2ed9ab14e`, on the queue design. Result: 1 blocker and 5
  majors, all in the worker's mechanics and all fixed without changing the approach (P63 to P77). P56 to P61 are
  confirmed moot.

- Round 6: snapshot `3bed82dd34b5069b4464c8153a507392c3983e49`. Result: 1 blocker and 3 majors, all in the worker's
  mechanics. They were fixed by making the worker one function call per cron tick with a time budget (P78 to P84).

- Round 7: snapshot `af55b76b379bb4362bbe89c9b11f6d78bbb6e9a0`. Security found it clean apart from apply-notes.
  Grounding reproduced the worker on Supabase's Postgres 17 image with pg_cron: it works, and no user is cancelled.
  The reader found 1 blocker (a contradicted claim about the cron dump) and 3 majors (timeout handling, restore
  order, bulk writes). All are fixed (P85 to P93).

- Round 8: snapshot `d9552699bb17fdcfd55bb9676565b7cfafc67f0e`. Security found it clean apart from notes. Grounding
  found no blocker or major. The reader found 4 majors, all in the round-7 bulk-writer text and the alarm. All are
  fixed (P94 to P103). These fixes have not been re-reviewed.

Ruling (user, 2026-12-01): decision 3 (b), lock-free writes and a repair worker. The decision-1 lock design is
replaced. Design 3, tasks group 3, the proposal and the spec were rewritten before round 5. P56 to P61 are moot
under (b), and round 5 checks that.

## Decision for the user (round 4)

3. **The synchronous recompute** (P56 to P60). Options:
   - (a) Keep decision 1(a) and extend it: emoji toggle, merges, hard-delete callers, the canary and every test
     teardown take the lock. Also handle or accept the parent-row deadlock.
   - (b) Make user writes lock-free.
     - A new event, emoji or change sets its own flags at insert. A new event is always the newest, so its row is
       right at once.
     - Everything else is queued and repaired by one worker every few seconds: unflagging the row it displaced, a
       delete bringing a row back, a refloat, a merge, mirrors.
     - The worker's statements give up fast (`lock_timeout`) rather than ever making a user write wait or abort.
     - Effect: a device may briefly hold a row or two beyond the window, or an old latest event, until the next pass.
       It never misses the newest one.

## Decisions for the user (round 3)

1. **The region lock** (P46, P47, P48, P49). Taking it in a row trigger comes after the row lock, so it deadlocks.
   Options:
   - (a) Writers take the lock explicitly, in sorted order, before their first event or root-emoji write. The row
     trigger raises an error when the lock is not held, so a writer that forgets fails its tests instead of
     deadlocking in production.
   - (b) Commit only queues the touched keys, and one worker recomputes them every few seconds. No write ever waits,
     but flags lag by the interval.
2. **The region scripts** (P50, P51). `HANDLED_TABLES` is missing `region_counters`, `moderation_decisions` and
   `content_reports` already at HEAD, so `split-region` and `move-area` cannot run today. Options:
   - (a) Split them out into a follow-up issue: repair the scripts, and call `rebuild_sync_flags` after a move or
     split. F then drops `latest_events.region_fk` and tasks 5.5 to 5.7.
   - (b) Repair the scripts inside F.

## Paraphrases (round 2, reader, verbatim)

**What this proposes.** This change lays the server-side groundwork for moving the feed, inbox, comment threads and
"last edited" lines onto PowerSync devices; nothing reads the new data yet. The database keeps a `feed_recent` flag on
the newest 100 feed-visible events per region and category. It also keeps a `latest` flag on each area's, block's and
route's newest event, tracked in a server-only `latest_events` table. Both flags are mirrored onto `changes`, and
`feed_recent` also onto root emoji. Row triggers note what was touched in a temp table. A deferred trigger recomputes
at commit under a per-region advisory lock, and `rebuild_sync_flags(region)` serves the backfill and the trigger-less
scripts. Migration 0156 publishes the four tables, three streams are added (`feed`, `inbox`, and an on-demand
`thread` keyed by event id), and the client schema is regenerated.

**How the existing system works, per this plan.** In the PowerSync build, `listEvents`, `listNotifications`,
`countUnreadNotifications` and `listComments` are server reads: the app server runs the Zero query definitions, and
marker moves re-ask them. `sync-config.yaml` syncs no events, changes, reactions or notifications. Its streams are
single-table `*, id AS nid` queries gated by the `my_regions` CTE with a `contested_signup` guard. Migration 0153 set
the pattern this change reuses: a SECURITY DEFINER row trigger notes what moved, a deferred constraint trigger acts
once at commit in sorted order, and a `DO` block adds tables to the publication, only warning when the role does not
own it. Several writers move events outside plain inserts and deletes: the refloat/undo `created_at` rewrite, the
guidebook route merge, `carryLog`, and `split-region`/`purge-region` running in replica mode.

Both paraphrases match the intent.

## Paraphrases (round 1, reader, verbatim)

**What this proposes.** Lay the server-side groundwork for moving the feed, inbox, comment threads and "last edited"
lines onto PowerSync devices, with no reader yet. The database keeps two flags: `feed_recent` marks the newest 100
feed-visible events per region and category (ascent vs update), and `latest` marks each area/block/route's newest event
(tracked in a server-only `latest_events` table); both are mirrored onto changes (and feed_recent onto root emoji).
Migration 0156 adds the columns, deferred commit-time triggers under a per-region advisory lock, a backfill, and
publishes the four tables. Three streams (`feed`, `inbox`, on-demand `thread` keyed by event id) are added to
sync-config.yaml, plus generated client schemas.

**How the existing system works, per this plan.** In the PowerSync build, listEvents, listNotifications,
countUnreadNotifications and listComments are server reads: the app server runs the Zero query definitions,
re-fetched when a region/user change marker moves. sync-config.yaml syncs no events, changes, reactions or
notifications; its streams are single-table queries gated by a `my_regions` CTE (active memberships) with a
contested_signup guard. Migration 0153 introduced the pattern of a SECURITY DEFINER row trigger that notes touched keys
in a transaction setting and a DEFERRABLE INITIALLY DEFERRED constraint trigger that acts once at commit in sorted
order, and a DO block that adds tables to the powersync publication (warning without ownership).

Both paraphrases match the intent.

## Claim table (round 1, grounding)

| Claim | Status |
|---|---|
| Server reads without twin, `source.powersync.svelte.ts:218-230` | holds (218-235) |
| Marker refresh `engine.powersync.ts:116-118` | holds |
| Stream config conventions, `0153` pattern, newest migration `0155` | holds |
| Category, batch, scope, order rules of `listEvents` | holds |
| `EventMeta.svelte:71-75`, `events_region_fk_created_at_idx`, primary keys | holds |
| Notifications predicate "mirrors the read policy" | partial (policy needs `region.read`) |
| `QUEUE_ONLY` / `OUTLIVES_MEMBERSHIP`, comment blanking, removed-placeholders spec | holds |
| `carryLog` moves events; "touch_marker already handles" | holds only for move-area; split-region bypasses triggers |
| `holdings` takes parameterised streams; `PsClient` subscribes with parameters | holds |
| `REGION_TABLES` step stays green | contradicted |
| `ci/local.sh` throwaway stack runs S5 | contradicted |
| Seeded data exercises the backfill | contradicted |
| `generate:powersync` derives tables from the config; drizzle-zero covers every table | holds |
| sync-rules 0.44.0 accepts `subscription.parameter`, `flag = true`, OR with `IN my_regions` | holds |
| SQL literal lists in the inbox predicate | contradicted (JSON arrays only) |

## Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P1 | reader, grounding | design.md:132-134, tasks.md:29,37 | blocker | The backfill is untested: `ci/seed.sql` has no events, and migrate runs before the seed | fixed | Backfill is `rebuild_sync_flags`; 4.2 and 5.4 insert with triggers off, then rebuild and compare |
| P2 | reader, grounding | tasks.md:50,65 | blocker | S5 and the PowerSync drive need the shared service and shared DB, which a worktree may not touch | fixed | Group 10 runs after merge from the main checkout; its red uses a separate service port |
| P3 | grounding | tasks.md:11 | blocker | Adding tables to `REGION_TABLES` before any stream reads them turns two tests red; `removeFixtures` leaves events | fixed | 1.2 adds each table in the slice that first streams it, and cleans events and notifications |
| P4 | reader | design.md:70, tasks.md:18 | major | Ranking at most 101 leaves stale flags when one transaction adds several events | fixed | Set-based unflag (design 3.2), task 2.2 |
| P5 | reader, grounding, security | design.md:66-81 | major | Other writers (refloat, undo restore, route merge, change deletes) and the trigger-firing columns are uncovered | fixed | `UPDATE OF` lists (design 3), tasks 2.7 and 5.3 |
| P6 | grounding | design.md:80-81 | major | `split-region` and `purge-region` bypass triggers | fixed | `rebuild_sync_flags` called by split, purge deletes `latest_events`, task 5.5 |
| P7 | reader | design.md:38-40,76 | major | A child insert copies its flag outside the lock | fixed | Children note their pair; mirror at commit under the lock; task 2.5 red |
| P8 | reader, grounding | tasks.md:15 | major | 2.1's red is vacuous | fixed | 2.1 now asserts the oldest of 101 is not held |
| P9 | reader | tasks.md:49 | major | 7.3's red is a fixture edit | fixed | Removal through `writeCommentDelete`, red in that handler |
| P10 | reader, grounding | design.md:101-103, spec.md:60-61 | major | "Mirrors the read policy" overclaims (`region.read` vs active membership) | fixed (round 2) | Round 1 changed only the wording. Grounding reopened it in round 2 as a blocker: `app_admin` holds only `app.admin` (`ci/seed.sql:14`), so an active `app_admin` membership would get rows RLS refuses. Now the new streams use `my_read_regions` (design 4), tested by 8.3, 8.4 and a spec scenario. The same gap in the existing streams goes to a follow-up issue |
| P11 | grounding | design.md:142-143 | major | "No assertion reads a flag" conflicts with S3: window and latest share a bucket | fixed | S1 now counts held rows' synced columns as part of the seam |
| P12 | security, reader | design.md:110-111 | major | The thread syncs withdrawn emoji with their authors | fixed | `type = 'comment' OR deleted_at IS NULL`; spec and 7.1 |
| P13 | security | design.md:112 | major | Thread buckets multiply by member regions; no budget | fixed | Budget of 20 subscriptions with a 1-hour expiry in design 4; task 7.4 pins the count |
| P14 | security, reader | design.md:95-99 | apply-note | The inbox's outliving branch needs its own contested guard | apply-note | Design 4 guards every branch; note on 8.1 |
| P15 | security, reader | design.md:50-51 | apply-note | `latest_events` RLS, primary key and foreign key are unspecified | fixed | Design 2 states them |
| P16 | security | design.md:69 | apply-note | Advisory lock has no namespace | fixed | Two-key lock registered in `lock.server.ts` (design 3) |
| P17 | security | design.md:90 | apply-note | Feed reactions query relies on the flag alone | fixed | Type and parent conditions added (design 4); 2.3 tests a comment is not held |
| P18 | reader, grounding | 0153 triggers | apply-note | Flag updates re-fire the marker and count triggers | apply-note | Note on 2.1 |
| P19 | reader | design.md:62-66 | apply-note | String-setting dedupe is quadratic for big transactions | fixed | Temp table (design 3); 9.1 times a 1,000-event transaction |
| P20 | reader, grounding | tasks.md:29,37 | apply-note | Whole-table and concurrent tests belong in `SERIAL_TESTS`; executor unnamed | fixed | `syncFlags.server.test.ts` in `SERIAL_TESTS`; `zero.run` named |
| P21 | reader | tasks.md:24 | apply-note | Concurrency red needs both recomputes before either commit | apply-note | Note on 3.1 |
| P22 | reader, grounding | tasks.md:47 | nit | `holdings` already takes parameterised streams | fixed | Hedge removed |
| P23 | reader | deploy | apply-note | Check `pg_publication_tables` at deploy; shared-stack publication list | fixed | Migration Plan 4 and task 10.1 |
| P24 | reader | proposal, design | apply-note | Committed artifacts cite gitignored decisions and agent memory; new terms not in CONTEXT.md | fixed (refs) / apply-note (CONTEXT) | References removed; CONTEXT.md note on 1.2 |
| P25 | grounding | design.md:96-99 | apply-note | The rules engine rejects SQL literal lists; `NOT (... IN ...)` misroutes | apply-note | Design 4 says JSON arrays; note on 6.2 |
| P26 | grounding | design 4 | apply-note | `event_id` must be a number | apply-note | Design 4 and note on 7.1 |
| P27 | grounding | design 4 | apply-note | New queries omit `*, id AS nid` | apply-note | Design 4 and note on 2.1 |
| P28 | grounding | design.md:34-36 | nit | Category parity test duplicated with S3 | fixed | Only S3 (4.1) remains |
| P29 | reader | design.md:116, tasks.md:49 | blocker | `split-region` dissolves the source into one region per root area, not two; replica mode skips the cascade on `latest_events` | fixed | Design 3 scripts; task 5.7 rebuilds each new region and deletes the source's rows |
| P30 | reader, grounding | regionMove.ts:11,106-116 | major | `latest_events.region_fk` fails the `HANDLED_TABLES` preflight; `region_counters` already does at HEAD; `move-area.ts` unplanned | fixed | Tasks 5.5 and 5.6 |
| P31 | reader | design.md:103-104,112 | major | Taking the lock at commit, after row locks, can deadlock a delete or refloat against an insert | fixed | Lock taken at first touch (design 3); task 3.2 |
| P32 | reader | design.md:109-110, tasks.md:73 | major | A child insert notes its whole pair, so one emoji costs the whole region history; 9.1 runs on an empty DB | fixed | Children note their event id (design 3); 9.1 on a generated 50,000-event region, emoji inserts timed |
| P33 | security | design.md:115-117 | apply-note | `rebuild_sync_flags` keeps default EXECUTE grants | fixed | REVOKE stated in design 3 |
| P34 | security | design.md:138-141 | apply-note | The thread `OR` needs parentheses; 7.2 needs a cross-region live emoji | fixed / apply-note | Design 4; note on 7.2 |
| P35 | security | design.md:93-94,113 | apply-note | Temp table must be `pg_temp`-qualified and dropped at commit | fixed | Design 3 |
| P36 | security | design.md:148-151 | apply-note | Budget leaves out existing buckets | fixed | Design 4 counts them |
| P37 | security | design.md:153-156 | apply-note | Role grants should be checked on production | fixed | Role query in Migration Plan 3 |
| P38 | grounding | tasks 7.1 | apply-note | A live comment is emitted twice into one bucket | apply-note | Note on 7.1 |
| P39 | grounding | tasks.md:65 | apply-note | 7.4's red names no concrete edit | fixed | Red: thread query without its membership CTE |
| P40 | grounding | tasks.md:78 | apply-note | No throwaway app stack recipe for the drive | fixed | Drives move to 10.3, after merge |
| P41 | grounding | spec inbox | nit | `QUEUE_ONLY` is the push queue, not a digest | fixed | Spec wording |
| P42 | reader | design.md:117 | apply-note | Purge edit is redundant | fixed | Removed; design 3 says purge needs no edit |
| P43 | reader | design.md:183, tasks.md:65 | apply-note | "F" and "package C" undefined | fixed | Reworded |
| P44 | reader | tasks.md:82 | apply-note | Compose publication list is a tracked file outside the PR | fixed | Task 9.4 in this change |
| P45 | reader | tasks.md:83 | apply-note | The second service's slot on the shared DB | apply-note | Note on 10.2 |
| P46 | grounding, reader, security | design.md:103-107, tasks 3.2 | blocker | A row trigger runs after the row lock, so the first-touch advisory lock deadlocks a delete or refloat against an insert (reopens P31); reproduced on postgres:16 | fixed | After the ruling: Decision 1 |
| P47 | security | design.md:110 | blocker | "Only region scripts touch two regions" is contradicted: `deleteAccountData` (`user/delete.server.ts:117-159`) deletes events across regions in one transaction | fixed | After the ruling: Decision 1; under (a) it locks its regions in sorted order first |
| P48 | reader, security | design.md:108-109 vs 58-59 | major | A late root emoji takes no lock, so its mirror can stay flagged after a concurrent unflag (reopens P7) | fixed | After the ruling: Decision 1; under (a) emoji writers lock too |
| P49 | security, reader | tasks 3.2 | major | 3.2 passes without proving anything unless the deleted event is the window boundary | fixed | Fix with decision 1: 3.2 deletes the rank-100 event |
| P50 | grounding | design.md:132-134, tasks 5.5 | blocker | `moderation_decisions` and `content_reports` are also missing from `HANDLED_TABLES`, so the preflight still fails (reopens P30) | fixed | After the ruling: Decision 2 |
| P51 | reader | tasks 5.6 | major | `move-area.ts` runs with triggers on, so its rebuild is redundant and 5.6's red cannot fail | fixed | After the ruling: Decision 2 (moot under (a)) |
| P52 | reader | split-region.ts:492-500 | apply-note | The postcondition loop throws on the source's `region_counters` row | fixed | After the ruling: Decision 2 |
| P53 | reader | design.md:230-231 | apply-note | Lock held for a whole guidebook import | fixed | Follows decision 1 |
| P54 | reader | design.md:139 | apply-note | The role list must be a JSON-array literal | apply-note | Holds; written (design 4, note on 7.4) |
| P56 | grounding | design 3 | blocker | An emoji swap (`reaction/edit.server.ts:208-235`) row-locks the old emoji, then waits for the region lock, which deadlocks with an event insert's mirror update (reopens P46, P48); reproduced | decision | Decision 3 |
| P57 | reader, security | design.md:115-120 | blocker | Writer list incomplete: entity merge `merge/repoint.server.ts:101-104` and production canary `db/testAccounts.ts:45` would raise | decision | Decision 3 |
| P58 | reader, grounding | tasks 3.2, 3.6, 9.3 | major | About 44 test teardowns and `testDb.ts:65` delete events without the lock and would raise | decision | Decision 3 |
| P59 | reader | design.md:125-129 | major | A `BEFORE DELETE` trigger runs after the parent row lock; an insert naming that parent under the region lock cycles | decision | Decision 3 |
| P60 | reader, security, grounding | design.md:118 | apply-note | `deleteAccountData` locks must cover regions from its data (actor_fk nulling, sole-region deletes before :117) | decision | Decision 3 |
| P61 | security | design 3 risks | apply-note | Emoji now serialise with event writes; no lock timeout | decision | Decision 3 |
| P62 | security, reader | `rebuild_sync_flags` | apply-note | The orphan cleanup's scope against purge and e2e replica-mode deletes | apply-note | Holds either way: the cleanup is global, run by the rebuild and by purge |
| P63 | security, reader, grounding | design.md:130-134,156 | blocker | Postgres refuses `COMMIT` in a `SECURITY DEFINER` or `SET` procedure, and a transaction-level try-lock is released by the first commit; reproduced | fixed | Worker is a plain owner-run procedure, schema-qualified, session-level try-lock with unlock on every exit (design 3); task 3.4 pauses past a commit |
| P64 | grounding, reader | design.md:133,141 | major | Deleting queue rows "up to the max id read" after the recompute loses a key whose row committed late; reproduced | fixed | Claim with `DELETE … RETURNING` in the key's transaction; task 3.5 |
| P65 | security, reader | design.md:159-162 | major | The nightly rebuild, one transaction without timeouts, can hold or deadlock user writes | fixed | Rebuild only enqueues (`enqueue_region`), worker drains it; task 3.6 |
| P66 | reader | spec.md:49-58 | major | "SHALL never wait" cannot hold: the worker's row locks make a user wait one key | fixed | Spec and goals say never cancelled, waits at most one short step; worker gets `statement_timeout` |
| P67 | grounding | tasks 3.3 | major | 3.3's red edit closes no cycle | fixed | Red: recompute inside the user's transaction |
| P68 | reader | backup-db.yml:134-135 | major | `sync_internal` is neither backed up nor restored; after a restore every event insert fails | fixed | Design 3 Backups; task 9.6 |
| P69 | grounding, reader | design 5 | apply-note | Nothing keeps the new tables out of drizzle-zero | fixed | Defined in `src/lib/db/serverOnly.ts` (design 3) |
| P70 | security | design 3 | apply-note | Unqualified names under the definer search path can be shadowed | fixed | `sync_internal` first and every table qualified |
| P71 | security | design 3 | apply-note | No `USAGE` for API roles should be stated and tested | fixed | Design 3; task 3.7 |
| P72 | security | design 3 | apply-note | No cap on keys per run | fixed | At most 500 keys per run |
| P73 | reader | design 3, tasks 9.5 | apply-note | The one-minute fallback breaks the 10 s promise | fixed | Migration fails instead |
| P74 | reader | tasks 3.x | apply-note | Tests race the cron job once it runs on the shared dev DB | apply-note | Note on 3.7 |
| P75 | reader | design.md:14-17, proposal.md:63-64, design.md:104 | apply-note | Leftovers of the lock design; pg_ivm cited wrongly | fixed | Rewritten |
| P76 | reader | design 3 | apply-note | Queue must have no foreign keys; existing pg_cron convention unnamed | fixed | Design 3 |
| P77 | reader | tasks order | nit | 9.5 before 9.4, 10.4 before 10.3 | fixed | Reordered |
| P78 | security, grounding, reader | design 3 worker step 1 | blocker | PL/pgSQL refuses COMMIT inside a block with an exception handler, so the planned unlock cannot be built (reopens P63 in part); reproduced | fixed | Worker is now one function per cron tick: no commits, transaction-level try-lock, per-key subtransactions (design 3); task 3.4 |
| P79 | security, reader | design 3 step 3, spec | major | A `statement_timeout` set inside a procedure never bounds the next key (reopens P66 in part); reproduced | fixed | The timeout sits on the cron command (800 ms); a 300 ms time budget per run; spec says under one second |
| P80 | grounding | spec.md:51-52 | major | Keys longer than about 0.9 s can let a user's deadlock check cancel the user | fixed | A whole run is bounded at 0.8 s and the worker waits at most 50 ms for a row, so no cycle outlives a user's 1 s deadlock check |
| P81 | grounding, reader | design 3, spec 10 s | major | A nightly or backfill backlog (per-event keys, 500 per run) delays user keys for minutes | fixed | `rebuild` keys go after user keys; the rebuild queues pairs and objects, not events; task 3.6 |
| P82 | security, grounding, reader | design Backups | apply-note | The restore loses the cron jobs, and `pg_restore --schema` does not create the schema | fixed | `schedule_jobs()`, restore order, re-enqueue (design 3); task 9.6 |
| P83 | security | design 3 | apply-note | `enqueue_region` should be stated as invoker | fixed | Design 3 |
| P84 | reader | proposal, tasks 4.2, 3.3 | nit | Leftover rebuild and lock-design wording; deploy step for draining the queue missing | fixed | Reworded; Migration Plan 4.2 |
| P85 | reader | design.md:197,200 | blocker | Contradicted: the backup already dumps every `cron.job` row and RESTORE.md step 5 replays it, so the new `schedule_jobs()` restore step duplicates jobs | fixed | Jobs registered by name in the migration; restore step dropped; context cites `backup-db.yml:147-158` |
| P86 | grounding, reader | design 3 step 4, tasks 3.4 | major | Catching `query_canceled` per key contradicts "the whole run rolls back" and loses the 0.8 s bound; reproduced | fixed | `query_canceled` not caught; only `lock_not_available` per key; task 3.4 red |
| P87 | reader, security | design Backups | major | Restoring `sync_internal` before `public` breaks `latest_events`' foreign key | fixed | Schema created in step 1, restored in step 4's single `pg_restore`; 9.6 checks errors and the constraint |
| P88 | reader, grounding | design 3, spec 10 s | major | Bulk user writes (import, account deletion) queue thousands of user keys and delay others past 10 s | fixed | Bulk writers set `sync_internal.bulk` and queue rebuild keys; spec states their minutes; task 3.6 |
| P89 | grounding, reader | design 3 | apply-note | One slow or blocked key can starve the queue | fixed | Skip count orders keys; skipped key not retaken in a run; queue-age alarm; 9.1 holds keys under 100 ms |
| P90 | grounding | design 3 rebuild | apply-note | Rebuild keys miss mirrors that drifted while the flag was right | fixed | Rebuild keys re-derive mirrors of every flagged event; task 3.6b |
| P91 | security | design 3 | apply-note | "Never cancelled" rests on `deadlock_timeout` | fixed | Stated; production check in Migration Plan 3 |
| P92 | reader | tasks 10.4 | apply-note | The 800 ms bound unverified under the deployed pg_cron mode | fixed | 10.4 checks a sleeping run is cancelled at 800 ms |
| P93 | reader | spec.md:53 | nit | "pending rebuild" undefined in the spec | fixed | Reworded |
| P94 | reader | proposal.md:54-55, tasks | major | The bulk setting changes two write paths the proposal says are unchanged, and no task owns the edit | fixed | Proposal Impact names both files; task 3.6a with red in `deleteAccountData` |
| P95 | reader | spec.md:15,53-60,64 | major | "Bulk writes converge within minutes" contradicts the 10 s requirements and the deletion scenario; the guidebook merge is bulk | fixed | Spec gives imports and account deletions an hour, the scenario says so; design separates the import's merge from app merges |
| P96 | reader | spec 54, tasks 9.1 | major | "Within minutes" is neither bounded nor measured | fixed | Promise is an hour; 9.1 measures both drains against it |
| P97 | reader | design.md:170-173 | major | A slow key stalls the whole queue, and the nightly log warning reaches no one | fixed | Stall stated; the cleanup task sends the admin alert when the oldest user key is over 2 minutes (task 3.6c) |
| P98 | security, grounding | design 3 bulk | apply-note | The setting must be transaction-local and compared to 'on' (it reads back empty, not null) | fixed | Design 3 bulk paragraph; task 3.6a |
| P99 | grounding | design 3 rebuild | apply-note | Rebuild misses stray child flags under an unflagged event | apply-note | Note on 3.6b |
| P100 | grounding, reader | RESTORE.md:20-37 | apply-note | The non-empty restore path must drop `sync_internal` | apply-note | Note on 9.6 |
| P101 | reader | design Risks, ordering | apply-note | Stale "writers only insert"; which row's skips orders a key | fixed | Risks line; max skips per key |
| P102 | reader | Migration Plan 3 | apply-note | Production's `cron.use_background_workers` unchecked | fixed | Recorded; cut checked on production if the mode differs |
| P103 | reader, security | CONTEXT.md, queue-age warning | nit | Undefined terms; a warning nobody reads | fixed | CONTEXT note on 1.2; the warning replaced by the alert |
| P55 | grounding | tasks 7.4 | apply-note | 7.4's red must also drop the CTE entry, or the config refuses to load | apply-note | Holds; written (design 4, note on 7.4) |
