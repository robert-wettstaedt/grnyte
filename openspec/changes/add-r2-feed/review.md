# Review: add-r2-feed

Status: clean

## Rounds

- Round 1, snapshot `56b92c8f64bf01a2f4d9840bfe1551143d37d28b` (foundation branch at `5af049d6`): reader, grounding,
  security. 2 decisions (both answered by the user and fixed), 21 findings (security clean), 13 fixed, 0 rejected, 8 apply
  notes.
- Round 2, snapshot `af41a5784b5eb9b2a84b6f09df40282fc76407b1`: fresh reader, grounding, security. 0 decisions, 5
  findings (security clean; P1 to P5 and P10 to P19 confirmed), 3 fixed, 0 rejected, 2 apply notes.
- Round 3, snapshot `928f1033ab4463d36bff9ef469b2d7aa3adba71f`: fresh reader, grounding, security. 2 findings (security
  clean; P1, P22 to P24 confirmed, P22 reopened as P27), 2 fixed after the round, 0 rejected. Cap reached; the fixes
  are wording. User (2026-12-02): accepted the P27 reach and marked the review clean.
- After round 3 (2026-12-02): a TDD seam pass and a subtract pass revised design 6 and 7 and tasks 3.1, 3.2, 5.2 to
  5.4 and 6.2: fakes only at the outer boundaries, chips read through the card statement, no Zero client mutator test,
  the client mutator's flip branch and the toggle's `held` readback removed. User (2026-12-02): skip the review round, mark clean.

## Paraphrases

Round 2, reader (both match the intent):

- **What this proposes:** In the PowerSync build, a twin of `event/resources.svelte.ts` makes `eventList` answer
  from device rows for the feed down to the horizon, EventMeta's `limit 1, scope` read, and an event page held with
  `feed_recent = 1`; everything else goes to the Zero module's own `eventList`, a server read. The twin holds its last
  rows across window moves and source switches, keeps an answered server list offline, and sets `cut` only offline
  without a server answer. Cards whose subject was soft-deleted show a tombstone on the device. `reactions.toggle`
  gains an optional `on` and becomes queueable with a local apply.
- **How the existing system works, per this plan:** The foundation's `feed` stream syncs `feed_recent` and `latest`
  events and changes plus root live emoji, repaired within 5 to 10 s. `eventList` has no twin and is a server read
  through `defaultSource`, which carries rows only from another live server read of the same list; `sqlResource`
  restarts empty on a parameter change. The guidebook and activity streams sync only live rows. `reactions.toggle`
  flips on both sides; the queue holds only `ascents.create`.

Round 1, reader:

- **What this proposes:** In the PowerSync build, a twin of `event/resources.svelte.ts` makes `eventList` answer
  from synced rows for the feed down to the "horizon" (where some region/category window of 100 flagged rows ends),
  for EventMeta's `limit 1, scope` read, and for an event page held with `feed_recent = 1`; everything else stays a
  server read. Offline past the horizon the list carries `cut` and ends with a "need a connection" line.
  `reactions.toggle` gains an optional `on` that sets rather than flips and becomes queueable, with a local apply
  that soft-clears or inserts the emoji row.
- **How the existing system works, per this plan:** The foundation's `feed` stream syncs `events` and `changes`
  flagged `feed_recent` (newest 100 per region/category) or `latest` (an entity's newest event), plus root live emoji
  on `feed_recent` events. Today every event read goes through `eventList`, which has no twin, so it is a server read
  via `defaultSource`; twins read via `psResource` or `sqlResource`. `reactions.toggle` flips on both sides; the
  queue holds only `ascents.create`, and a queued write answers `{ queued: true }` after 10 s online or at once
  offline.

Both match the intent.

## Claims

Round 1, grounding: 36 claims. Contradicted: the twin cannot import its Zero sibling (design 1); the `feed` route is
unchanged (proposal Impact); the generator has an index list for `events` (design 4); `explain.server.test.ts` holds
the statements to indexes (only four tables checked). Missing: "runbook 2.6", the "about 1 s" device gate wording, a
Zero client mutator test harness. All others hold (foundation stream predicates, flag semantics, `eventList` callers,
`listEvents` contract, resource gating, `{ queued: true }`, toggle id scheme, `QueueEntry`, `holdings`, `toZeroRow`,
`toEvent`, spec headers).

## Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P1 | reader | proposal.md:60-61, design.md:92-100, local-feed/spec.md:12-14 | blocker | Cards about a soft-deleted or merged area, block, route or ascent lose their name and row on the device: the guidebook and activity streams sync only `deleted_at IS NULL` (foundation `sync-config.yaml:44-45,55,73`), while `withObject` and the mapper rely on the soft-deleted row (`event/mapper.ts:53-56`, `cases/route.ts:293`) | fixed | User (2026-12-01): tombstone on the device; design 4, local-feed spec exception and scenario, task 2.7, keys in 3.3 |
| P2 | reader | design.md:71-75, local-feed/spec.md:32-35 | blocker | The `after` list behind the "N new" pill finds few rows, so with a horizon it would go to the server online | fixed | design 2: an `after` cursor at or newer than the horizon is complete on the device; task 2.4 tests it |
| P3 | reader | design.md:65-67, 72 | major | Between a window event's delete and the worker's repair (5 to 10 s, up to an hour for bulk keys) a pair holds 99 rows, reads as whole history, and online shows a false end of the feed | fixed | User (2026-12-01): accept, as recommended; design Risks "A short window for a few seconds" |
| P4 | reader | design.md:74-75, 85, local-feed/spec.md:54-58 | major | Going offline swaps an answered server list (150 rows) back to device rows plus `cut`, so rows vanish under the reader | fixed | design 1: an answered server list keeps its rows offline; `cut` only without a server answer; spec scenario "Losing the connection deep in the feed"; task 3.1 |
| P5 | reader | design.md:183-184, proposal.md:62-64 | major | Rollback "revert the app" also strips `on` from the server, so a resent `on: true` flips off | fixed | Migration Plan 4 and proposal Impact: revert the twin and queue entry only, never `on` |
| P6 | reader, grounding | design.md:69-71 | apply-note | No `category` column on the device; order by text `id`; horizon row must be included ("at or newer") | apply-note | design 2 now says CASE, `nid`, "at or newer"; apply note under 2.1 |
| P7 | reader | design.md:92-96 | apply-note | Reuse `sql.ts`'s route statement parts; build E1 on `event/testContext.ts` | apply-note | design 4 sentence; apply note under 1.1 |
| P8 | reader, grounding | design.md:128-132 | apply-note | on, off, on re-inserts the same local id; delete first or upsert | apply-note | design 6 and task 5.3 red step |
| P9 | reader, grounding | tasks.md:44 | apply-note | `queue.local.server.test.ts` is gated on `POWERSYNC_QUEUE_LOCAL` and a live service; copying it never runs | apply-note | design 7 and task 5.3 |
| P10 | reader, grounding | tasks.md:51, design.md:173 | apply-note | "runbook 2.6" and "about 1 s" name nothing in either plan | fixed | task 6.3 and design Risks now describe the timing and cite the foundation's task 10.5 |
| P11 | reader | design.md:84-85 | apply-note | The button-to-line swap is an `{#if}` on a press: needs `fade` (AGENTS.md transitions) | apply-note | design 3 sentence; apply note under 3.2 |
| P12 | reader, grounding | design.md:133-135 | apply-note | `busy` holds the bar up to 10 s online while a queued write waits | apply-note | apply note under 5.4 |
| P13 | grounding | design.md:53-54 | blocker | "The twin cannot import its Zero sibling" is contradicted: the resolver leaves imports from PowerSync code alone (`vite.sync-engine.ts:17-18,71`) | fixed | design 1 and task 1.2: the server branch is the sibling's `eventList` |
| P14 | grounding | proposal.md:55-56, tasks.md 3.2 | blocker | `feed/+page.svelte` must pass `cut` (it passes `hasMore`, `EventFeed.svelte` reads only props) | fixed | proposal Impact, design 3, task 3.2, x-paths |
| P15 | grounding | design 1, task 3.1 | major | `sqlResource` restarts empty on a parameter change, so every "load older" inside the window blanks the feed | fixed | design 1: the twin holds the last rows on a window move; task 3.1 tests it red |
| P16 | grounding | design.md:56-58 | apply-note | `defaultSource` carries only from another live server read; a fresh one starts at `[]` | fixed | design 1 now says so; the twin holds the rows itself |
| P17 | grounding | task 2.6, design.md:102 | major | The explain check matches only four tables, so new statements pass while scanning | fixed | design 4 and task 2.6: widen the check, seen red first |
| P18 | grounding | design.md:103 | blocker | The generator has no per-table index list | fixed | design 4 and task 2.6: an extra-index list in the generator, only if a scan remains; x-paths |
| P19 | grounding | design.md:95-97 | apply-note | `toZeroRow` maps from PowerSync names; camelCase nested JSON maps to nulls | fixed | design 4: nested objects keep PowerSync names, `toZeroRow` per nested table |
| P20 | grounding | task 5.2 | apply-note | No harness runs a Zero client mutator's optimistic write | apply-note | apply note under 5.2 names the test and its fake `tx` |
| P21 | grounding | task 1.1 | apply-note | Load every card table into the holdings world, not only events, changes, reactions | apply-note | apply note under 1.1 |
| P22 | grounding | design.md:117-123, local-feed/spec.md:14-15, 38-41, task 2.7 | major | An absent row also drops the parent `parentOf` reads (`mapper.ts:354-362`), so grouping differs; a live subject under a deleted parent gets no label | fixed | design 4 lists both as accepted reach; spec exception widened, scenario "An ascent on a deleted route"; task 2.7 covers it |
| P23 | grounding | proposal.md, design.md:120, x-paths | apply-note | "the card case that names the subject" misnames `event/cases/*.ts`, a test catalogue | fixed | wording removed with P24; the mapper comment is the only code change |
| P24 | reader | design.md:124-130, tasks 2.7 and 3.3, proposal | major | A tombstone already exists (`cardView.ts:311` state `tombstone`, `HydratedRow.svelte` with `common_*` labels); the plan built a second one with four new keys, and task 2.7's red step was the existing path | fixed | design 4 reuses the existing path; keys dropped from 3.3 and proposal; task 2.7 red step now breaks it |
| P25 | reader | design.md:56, 84-94 | apply-note | A disabled device read answers `[]` with no horizon, so the choice would loop between device and server | apply-note | apply note under 3.1: device read stays enabled, only the server read is gated |
| P26 | reader | design.md:75-77, local-feed/spec.md:62-64 | apply-note | A pair of exactly 100 events sets a horizon: offline it ends with the connection line though nothing older exists | apply-note | design Risks "A region and category with exactly 100 events" |
| P27 | reader, grounding | design.md:136-137, local-feed/spec.md:46, tasks.md:29 | blocker | A live ascent or file under a deleted parent maps to `row: 'none'` (`mapper.ts:243,308`), which `HydratedRow.svelte` does not draw: no route row and no tombstone, not "a row without the name" | fixed | design 4, spec scenario and task 2.7 reworded to the code; user accepted the reach (2026-12-02) |
| P28 | reader | local-feed/spec.md:67-69 | major | The spec forbade the end line when nothing older exists, which the exactly-100 risk breaks | fixed | spec requirement states the exactly-100 exception |
