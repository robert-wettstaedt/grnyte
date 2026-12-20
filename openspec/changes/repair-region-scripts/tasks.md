# Tasks

Each test comes first and is seen red, then only the code that turns it green is written. Tests run on the throwaway
stack (`ci/local.sh up`, `ci/local.sh test <file>`, `ci/local.sh down`), never against the shared dev DB. They go in
`apps/web/src/lib/infra/db/scripts/region/regionScripts.server.test.ts`, each inside a transaction it rolls back, scoped to its own
fixture regions (no table-wide counts, so the `server` project, not `server-serial`). Groups 1 to 5 land first; group
6 lands after PR 1222 merges.

Tests sit at these seams only: `moveArea`, `splitRegion`, `purgeRegion` and (group 6) `recheckRegions`, observed
through what each returns and the rows it leaves; and lock waiting, observed from a second connection. Helpers in
`regionMove.ts` (`carryModeration`, `integrityCounts`, `regionScopedTables`) are proven through those seams, never
tested directly.

## 1. Script bodies as functions (design 6)

- [x] 1.1 Move `move-area.ts`'s body into `moveArea(tx, options)` in `moveArea.ts`; `move-area.ts` keeps env parsing, `connect`, `runTransaction` and printing. Verified by the dry run on the throwaway stack printing the same preflight failure as before (the three tables)
- [x] 1.2 The same for `split-region.ts` into `splitRegion(tx, options)` in `splitRegion.ts`. Verified the same way
- [x] 1.3 Test fixture: a source and a target region with members, a root area with a child area, a block, a route, a topo with an image, an ascent with a file, an event with a comment, plus helpers to add a report and a decision on any kind. Verified by a smoke test that calls `moveArea` in a dry run and expects the current three-table preflight failure

## 2. Move-area carries reports and decisions (design 1, 2)

- [x] 2.1 Test: `moveArea` on the fixture passes the table check. Green: add `content_reports`, `moderation_decisions`, `region_counters` to `HANDLED_TABLES`. Red: drop one of them again
- [x] 2.2 Test: for each kind in `removableKind`, an open report and a decision on a moving object end on the target region; a decision on a hard-deleted topo keeps the source. The test iterates `removableKind` itself, so a new kind fails it. Green: `carryModeration` in `regionMove.ts`, called by `moveArea` after `carryLog`. Red: skip the comment kind
- [x] 2.3 Test: a moving report whose reporter is not a member of the target, and one whose target membership is inactive, each make `moveArea` refuse and name the report, also with `allowNonMembers`. Green: the reporter check of design 2. Red: honour `allowNonMembers` in it
  - Apply note: "active member" means an active row whose role grants `region.read` (join `role_permissions`, as the 1222 sync lists do): an active `app_admin`-role row has no `region.read`, so such a reporter would pass yet lose sight of the report. Add that case to the test (security, round 2).
- [x] 2.4 Add the two checks to `integrityCounts`: a report, and a decision, whose existing object sits in another region. Verified through `moveArea`: with `carryModeration` temporarily skipping the comment kind, `moveArea` throws naming the report check and the decision check (not only 2.2's assertion failing); restored, 2.2 is green
- [x] 2.5 Test: after `moveArea` and `set constraints all immediate` (the marker trigger is deferred to commit, and the test never commits), both regions' `region_counters` rows moved. Green: none expected, the triggers do it; if red, stop and ask the user, since the plan assumes move-area needs no marker code. Red: run the move with `session_replication_role = replica`
  - Apply note: building the fixture with triggers on leaves the source's marker pending; run `set constraints all immediate` and read the baseline after the fixture, before `moveArea`, or the source half cannot go red (reader, round 2).

## 3. Split carries, refuses, nulls and moves markers (design 1, 3)

- [x] 3.1 Test: open reports on a root area, on a comment on a root area's card, on a comment on a profile-event card, and on a deleted topo each make `splitRegion` refuse and name them. Green: the preflight counts of design 3. Red: count only the area kind
  - Apply note: also test a report on a comment under a dropped membership event, or that arm can be removed with every test green (reader, round 2).
  - Apply note: an ascent is hard-deleted only when erasable (`ascent/lifecycle.server.ts:64`), otherwise soft-deleted and its report moves; the "object gone" arm keys on a missing row, not on the kind (security, round 2).
- [x] 3.2 Test: reports and decisions on surviving content end on the new region holding it; decisions on a dissolved root area and on a profile-card comment end with a null region. Green: `moderation_decisions` and `region_counters` excluded from `CONTENT_TABLES`, `carryModeration` called after the root delete, the null update before the pre-teardown check. Red: skip the null update (the post-teardown check throws)
  - Apply note: null only decisions whose object is gone, a dissolved root, or a dropped or copied comment, not every remaining one: a blanket null would hide a decision `carryModeration` failed to carry, which the integrity checks (scoped to the new regions) cannot see (reader, round 1).
- [x] 3.3 Test: after `splitRegion`, the source has no `region_counters` row and every new region's marker exists and moved. Green: the delete before the pre-teardown check and the insert-or-increment of design 3. Red: drop the insert
- [x] 3.4 Test: after `splitRegion`, the `user_counters` of a member with a notification on the source moved, and a member without one did not. Green: the recorded recipients and their increment (design 3). Red: drop the increment
- [x] 3.5 Update `split-region.ts`'s module comment: what it does with reports, decisions and markers, and drop the cutover-window wording that no longer holds. Verified by reading the diff

## 4. Locks and the settings exception (design 4, 5)

- [x] 4.1 Test: a second connection holding the source region's row `for update` makes `splitRegion` wait (it times out under `lock_timeout`), and the same for the `regionMembers` and `regionOwner` advisory keys; likewise `moveArea` on the target's row and members key. The row-lock cases need a COMMITTED fixture region (a second connection cannot see the rolled-back one), created in `beforeAll` and deleted in `afterAll`. Green: the locks at the start of each function, namespaces from `LOCK`. Red: remove one lock at a time
  - Apply note: take the locks in the app's order, members, then owner, then region rows by id (`transferRegionOwnership`, region and account delete take `regionMembers` before writing `regions`); the design's "rows, owner, members" order would deadlock beside them (grounding, round 1).
  - Apply note: move-area knows its source only after reading the area row, so it reads the area first, then locks source and target (reader, round 1).
- [x] 4.2 `AGENTS.md`: name `split-region.ts` beside `e2e/fixtures.ts` as an exception to the `settings.server.ts` rule, copying `settings` verbatim under the row lock. Verified by reading the diff
- [x] 4.3 `move-area.ts` module comment: say which locks it takes and that content writes still are not held. Verified by reading the diff

## 5. Purge keeps decisions

- [x] 5.1 Create `purgeRegion.ts` with `purgeRegion(tx, options)`, moving `purge-region.ts`'s body there as in group 1. The entry drops its own `DATABASE_URL` check, argument guard, `postgres(...)` and rollback handling for `connect('purge-region')` and `runTransaction` from `regionMove.ts`; the table list comes from a new `regionScopedTables(tx)` in `regionMove.ts`, read inside the transaction, which `assertTableCatalogue` uses too. Verified by a dry run on the throwaway stack printing the same table counts as before, and both scripts' table checks unchanged (2.1 stays green)
- [x] 5.2 Test: a purge keeping the region leaves its decisions with their region; a purge with `dropRegion` leaves them with a null region. Green: exclude `moderation_decisions` from the delete loop and null its region only with `dropRegion`. Red: put it back in the loop

## 6. Feed re-check after commit (design 7, after PR 1222 merges)

- [ ] 6.1 Rebase on `main` with PR 1222 merged, and rebuild the throwaway stack so `sync_internal.enqueue_region` exists. Verified by `select sync_internal.enqueue_region(<fixture region>)` succeeding there
- [ ] 6.2 Test: `moveArea` leaves its `sync_internal.sync_flag_queue` keys marked `rebuild`, not as user keys. Green: `set_config('sync_internal.bulk', 'on', true)` at the start of `moveArea` (design 7). Red: drop the call
- [ ] 6.3 Add the post-commit step as `recheckRegions(sql, regionIds)` in `regionMove.ts`, run by both entry scripts after a committed run only. Test: it queues rebuild keys for each given region (read `sync_internal.sync_flag_queue`); on a failure it throws an error whose message holds the statements to run. Red: skip the last region
- [ ] 6.4 Entry scripts: `move-area` passes source and target, `split-region` every new region; a dry run passes nothing; a failure prints the statements and exits non-zero. Verified on the throwaway stack: a committed move and split each leave queue rows for those regions, a dry run leaves none

## 7. Verification sweep

- [x] 7.1 Issue 1218's done condition: on the throwaway stack, a fixture region dry-runs and then commits a move and a split with every preflight passing. Record the commands and output summary in the PR body
- [x] 7.2 Over the touched paths: `npx prettier --write`, `npx eslint`, `ci/local.sh test apps/web/src/lib/infra/db/scripts/region`, `./node_modules/.bin/svelte-check --tsconfig ./tsconfig.json`, `npm run lint:unused`, `npm run lint:duplication`, `npm run lint:health`
- [x] 7.3 Driving the app at 375x667 and 1280x800: not applicable, no UI changes. The open-app reload after a split is covered by the marker assertions of 3.3 and 3.4 and the existing marker-to-reload wiring
