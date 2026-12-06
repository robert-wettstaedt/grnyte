# Plan review: add-r2-inbox

Status: clean

## Rounds

- Round 1: snapshot `ceef2824` (parent `feature/1215-add-r2-feed` at `6c3b7039`). Reviewers: reader, grounding,
  security. Not clean: 1 blocker, 7 major. 1 decision.
- Round 2: snapshot `004269f3`. Reviewers: reader (fresh), grounding, security. Not clean: 1 blocker, 2 major.
  Round 1 fixes confirmed (P1 except the Zero build, see P17).
- Round 3 (cap): snapshot `b3ace93d`. Reviewers: reader (fresh), grounding, security. Not clean: 1 blocker (P24),
  1 major (P25), fixed after the round and not yet re-reviewed. Security and grounding clean of blockers and majors.
- Round 4 (confirmation, user's call past the cap): snapshot `fb88fd78`. P24 to P27 confirmed fixed. Security clean;
  1 blocker (P28, a contradicted sentence; behaviour unchanged) and 1 major (P29, spec scope), both wording, fixed
  after the round. Findings have moved to prose only (stop rule).
- Round 5 (user's call): snapshot `4d1952e4`. Reviewers: reader (fresh), grounding, security. Security clean; P10,
  P28 to P31 confirmed. 1 major (P32, grounding; reader as apply-note), fixed after the round.
- Round 6 (user's call): snapshot `975428e7`. Security and grounding clean; P32, P33 confirmed. Reader: 1 major (P34,
  a red edit no test could show; verification only, behaviour unchanged), fixed after the round, and 1 apply-note.
- Round 7 (user's call): snapshot `29f5df66`. Clean: security and grounding no findings, P34 confirmed; reader 2
  apply-notes (P36, P37), written under task 3.3.

## Paraphrases

Round 1, reader:

> **What this proposes.** In the PowerSync build, the inbox (newest 50 with each row's relation tree) and the unread
> count stop being app-server reads. They read the synced `notifications` rows on the device, through a new twin of
> `notification/resources.svelte.ts` built on `sqlResource` and a new `NOTIFICATION_ROW` node in `cardTree.ts`.
> `markRead` gains an optional `upTo` (the newest id the inbox held), honoured by the server handler, the Zero client
> mutator and a new queue entry; the inbox page sends nothing when it held no row. `markRead` and `markFeedSeen` join
> the offline queue with optimistic local writes, and the `user_counters` marker hook that re-asked the two server
> reads is deleted.
>
> **How the existing system works, per this plan.** On the feed branch the foundation's `inbox` stream already syncs
> every own notification that is not queue-only (member region, or a type that outlives membership), but nothing
> reads it. The PowerSync build answers `listNotifications` and `countUnreadNotifications` on the app server and
> re-asks them when `user_counters` moves. `markRead` marks every unread row, on the server and in the Zero client
> mutator; the inbox page marks once when the list is answered or arriving and caught up, else on destroy.
> `markFeedSeen` only moves forward (`greatest`). The device queue holds `ascents.create` and `reactions.toggle`, each
> with an `apply` optimistic write, and PowerSync applies no checkpoint while a queued write waits.

Matches the intent.

## Claims

Round 1, grounding: 29 claims; all hold except the `notifications` scan exception in `explain.server.test.ts`
(contradicted as a premise, #P3), the server def passing args (missing, #P4), N2's feed-mark half being new
(contradicted, #P5), and the decision references (missing in the change, #P9).

## Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P1 | security | design.md:80-83, 131; local-inbox spec; offline-writes ADDED | blocker | An id cursor marks a re-armed notification read: `notify` re-arms a read row in place, same id, `created_at = now()`, `read_at = null` | fixed | Holds: `notification.server.ts:160-177`, `:275-278`. `upTo` is now the newest held row's `created_at` in ms, compared at millisecond precision (`created_at` is microsecond, `schema.ts:56`); N2 gains a re-arm case |
| P2 | security | design.md:75 | apply-note | `upTo` unbounded; out-of-range value answers 500 and is resent | apply-note | Written under task 2.1 |
| P3 | grounding, reader | design.md:69-71; tasks.md:9-11 | major | No `notifications` exception exists: `LARGE` lacks it and `innerSteps` skips the driving step, so the red edit cannot go red | fixed | Holds: `explain.server.test.ts:11-12, 33-34`. Exception dropped; red edit names a related-table join off its index |
| P4 | grounding, reader | tasks.md:25-28; proposal Impact; x-paths | major | `mutators.server.ts:16-18` drops `args`; `upTo` never reaches the handler | fixed | Holds. Added to task 2.1, Impact and x-paths |
| P5 | grounding | tasks.md:41-42 | major | The feed-mark "only forward" test exists (`mutators.server.test.ts:95-107`) | fixed | Holds. Task 3.2 now sees the existing test red |
| P6 | grounding | local-inbox spec.md:14; tasks.md:13 | major | "SHALL match the server" contradicts the device tombstone for a deleted subject | fixed | Holds: `NotificationRow.svelte:94` draws `entity == null` as a tombstone; the server names it. Spec carve-out as the feed's; N1 compares around it and asserts the tombstone |
| P7 | grounding, reader | server-reads delta "Leaving before the inbox shows"; design.md:80-81 | major | The scenario promises a mark when leaving before the rows are drawn; the design sends nothing when nothing is held, and the first device read is empty for a moment | fixed | Holds. Scenario now states the plan's rule (nothing held, nothing marked; the count keeps them) |
| P8 | reader | design.md:80-81, :16 | major | `syncCaughtUp` is `() => true` in the PowerSync build (`source.powersync.svelte.ts:238`), so the page marks at `arriving` with last session's rows and never marks rows that land after | fixed | Holds. The page keeps marking while the newest held row moves, until the list is answered; a mark sent once answered is the last. Covered in N4 |
| P9 | reader, grounding | design.md:48, 132, 134, 136; tasks.md:60 | apply-note | Decision numbers point at an uncommitted file | fixed | Holds (AGENTS.md `*-PLAN.md` rule). References removed, reasoning inlined |
| P10 | reader | design.md:86-95, 135-136 | major | Every offline feed mount and inbox visit is counted as an unsent change in the sign-out prompt ("3 changes ... haven't uploaded") | fixed | User (2026-12-02): marks stay out of the count. `READ_STATE` in `queueable.ts`, filtered in `queuedWrites`; offline-writes "Signing out does not silently drop queued writes" modified; task 3.3, N3 |
| P11 | reader | design.md:92-94, 119-120 | apply-note | `markFeedSeen.apply` writes a value nothing on the device reads | holds partly | AGENTS.md requires a queued entry to write its optimistic row, so `apply` stays; N3's watermark half is dropped (no point of use) |
| P12 | reader | proposal.md:12-13; local-inbox spec | nit | "until the `inbox` stream lands" vs the twin waiting for five streams | fixed | Wording names the inbox and the streams its rows draw from |
| P13 | grounding | tasks.md:29-31 | apply-note | Existing test "marks on leaving when no row was shown" must be rewritten, not extended | apply-note | Written under task 2.2 |
| P14 | grounding, reader | design.md:115 | apply-note | N2 runs through `zeroClient` push, not `/api/sync/mutate` | fixed | Wording corrected |
| P15 | grounding, reader | design.md:61-62 | apply-note | EVENT_CARD's `file` node is inline; reuse means extracting it | apply-note | Written under task 1.1 |
| P16 | grounding | .openspec.yaml x-paths | apply-note | `resources.powersync.svelte.test.ts` listed, no task creates it | fixed | Removed from x-paths |
| P17 | grounding, reader | design.md:86-91, 101; tasks 2.1, 2.2 | blocker | Zero hands `created_at` as fractional ms, so the Zero build's cursor fails `z.int()` and never marks | fixed | Holds: `timestampToFpMillis` (zero-cache `types/pg.js`); `feed.svelte.ts:111` rounds for the same reason. Cursor floored; Zero mutator compares `Math.floor(createdAt)`; N4 sends a fractional fixture |
| P18 | reader | design.md:101-104; tasks 2.2 | major | The visit closes only on a send made while answered, which needs a newer cursor; the usual warm path never closes, so later rows get marked | fixed | Holds. The first answered state closes the visit, sending first if due |
| P19 | reader | design.md:103-104 | major | Destroy after close marks rows that landed while the inbox was open | fixed | Holds. Destroy sends only while the visit is open; N4 asserts it |
| P20 | security, reader | design.md Risks | apply-note | The cursor window is transaction length plus app/DB clock skew, not a millisecond | apply-note | Under task 2.1 |
| P21 | reader | local-inbox "A notification that comes back"; design Context | apply-note | A repeat onto a still-unread row collapses unchanged, so a queued offline mark reads it | apply-note | Under task 2.1, an accepted risk |
| P22 | reader | design.md:100-104 | apply-note | Every visit sends a mark even with nothing unread | fixed | Holds; cheap to apply: sends need an unread held row (design 4), which also shrinks P10 |
| P23 | grounding | tasks 1.2 | apply-note | N1 must normalise `createdAt` (device floors, Zero keeps the fraction) | apply-note | Under task 1.2 |
| P24 | reader | design.md:106-108, 114; tasks 2.2 | blocker | The visit closes on the first answered state without `syncCaughtUp()`; Zero reports a reconnect `complete` at once with last session's rows, so the Zero build marks last session's cursor, or nothing, and closes | fixed | Holds: `z.svelte.ts:255-259`. "Ready" now requires `syncCaughtUp()` for sends and the close; N4 adds "answered, not caught up" |
| P25 | reader | design.md:106-110; tasks 2.2 | major | The send rule drops today's user-row gate, pinned by `page.svelte.test.ts:105-114` | fixed | Holds. "Ready" requires the user row; task 2.2 keeps that test |
| P26 | reader | proposal.md:57 | nit | "sends the newest shown id" left over from the id cursor | fixed | Wording corrected |
| P27 | grounding | design.md:109, 112 | apply-note | An unread row older than all held rows sends no mark; the bell keeps it until a newer visit | apply-note | Under task 2.1, accepted risk beside P20 |
| P28 | grounding, reader | design.md:115 | blocker | "`answered` already means this session's streams confirmed" is false offline: `resource.svelte.ts:262` settles on `everSynced` and latches | fixed | Holds; wording only, behaviour unchanged. Sentence now states online and offline separately |
| P29 | reader | local-inbox spec "A notification after the visit", "A notification that comes back" | major | Unscoped offline scenarios fail in the Zero build, whose offline visit settles only on reconnect | fixed | Holds. Both scenarios scoped to the PowerSync build; design 4 states the Zero behaviour |
| P30 | reader | server-reads spec "Opening the inbox ..." requirement text | major | "One that arrives while the inbox is open stays unread" vs marking rows that land while it settles | fixed | Ruled out of scope in round 4; fixed before round 5 anyway (one sentence): "after the inbox has settled" |
| P31 | reader | tasks 2.2 | apply-note | The red edit "closing without `syncCaughtUp()`" needs the test to flip caught-up and expect a send | apply-note | Under task 2.2 |
| P32 | grounding, reader | design.md:136-141; offline-writes "Signing out does not silently drop queued writes"; tasks 3.3 | major | Filtering the marks out of `queuedWrites` also stops `refreshQueued`'s online drain (`db.svelte.ts:376-384`) waiting for them, so an online sign-out right after a visit wipes a mark today's direct POST always delivered | fixed | Holds. New `queuedChanges` for the prompt (`noteQueued`); the drain keeps `queuedWrites`. Spec, design, risk, N3, task 3.3, drive 4.2, x-paths `db.svelte.ts` |
| P33 | grounding | tasks.md | nit | 3.3 listed before 3.2 | fixed | Reordered |
| P34 | reader | tasks.md 3.3, 4.2 | major | The red edit "drain on `queuedChanges`" cannot go red: N3 never runs `refreshQueued`, and the drive's mark is uploaded long before the sign-out tap | fixed | Holds. Task 3.3 adds a browser test in `db.svelte.test.ts` (its fake `get` answers the queued count, `:69`) asserting the drain keeps looping with only a mark queued |
| P35 | reader | tasks.md 3.3; design.md 5 | apply-note | Importing `READ_STATE` into `queue.ts` breaks its "no Svelte, SvelteKit or browser global" contract (`queue.ts:1`) via entity dtos | apply-note | Under task 3.3 |
| P36 | reader | tasks.md 3.3 apply note | apply-note | "or filter in `db.svelte.ts`" leaves N3 (server project) nothing to call | apply-note | Option dropped; names passed as a parameter |
| P37 | reader | tasks.md 3.3 | apply-note | The existing mirror test (`db.svelte.test.ts:550`) must set the `queuedChanges` answer | apply-note | Under task 3.3 |
