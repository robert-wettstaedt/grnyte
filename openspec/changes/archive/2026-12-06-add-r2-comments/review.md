# Plan review: add-r2-comments

Status: stale

Stale since round 4: design 2 now builds the thread tree with `cardTree.ts`'s `cardSql`/`cardRow` instead of
hand-written subqueries (supersedes P12's export), with tasks 2.1, the proposal's Impact and x-paths to match.

## Rounds

### Round 1, snapshot `42fe4c133f5c8e40828215567f1837a5355f2bf2` (range `6c3b7039..42fe4c13`)

Reviewers: reader, grounding, security (all reported).

Reader's paraphrases:

> **What this proposes.** In the PowerSync build, a comment thread stops being a server read: while open, the device
> subscribes to the on-demand `thread` stream for that event and a twin of `reaction/resources.svelte.ts` reads the
> thread from local SQLite through a new `COMMENTS_SQL`, matching `listComments` page by page. Closed threads stay
> subscribed for an hour (TTL), capped at 20 closed per device by evicting the closest-to-expiry. Before first sync the
> thread reads arriving; offline it reads from disk if synced, else empty / "Not downloaded" / offline by the event's
> synced count. A latency script measures comment-to-shown under one second.
>
> **How the existing system works, per this plan.** `createThread` reads `commentList` over `listComments`; with no
> twin, the PowerSync build serves it as a server read refetched when the region's events marker moves
> (`onMarkerMove('region_counters', ...)`). PowerSync device reads go through `sqlResource`, which answers once its
> named streams are confirmed this session and offline once they ever synced, keyed by stream name only. The
> foundation's `thread` stream carries one event's comments and live emoji by `event_id` parameter; the `feed` stream
> puts root emoji and events into the same local tables. Comment writes wait for the device checkpoint.

Paraphrases checked against the decisions: they match, except "arriving", which the plan stated wrongly (#P1).

Grounding claim table (summary): every claim about existing files, symbols and streams `holds`, except design 4's
"arriving shows the skeleton" (`contradicted`, #P1) and design 2's "explain test holds it to the indexes" (#P3).

Security: no findings above apply-note.

Result: 1 blocker, 5 major (one shared), apply notes and nits; all fixed or written as apply notes, none rejected, no
decisions.

### Round 2, snapshot `614418cdc71652db668ea89ef88e72525449c521` (range `42fe4c13..614418cd`)

Reviewers: reader (fresh), grounding, security (all reported). Security clean; P15 and P16 confirmed. P1 to P6, P17
and P18 confirmed fixed by reader and grounding.

> **What this proposes.** In the PowerSync build, a comment thread becomes a read from the device instead of the
> server. A twin of `reaction/resources.svelte.ts` holds the event's on-demand `thread` subscription: priority 1, a TTL
> of one hour, at most 20 closed threads per device, and the one closest to expiry is evicted first. It reads one
> `COMMENTS_SQL` row (the event's comment count plus a JSON array of every root with its children and users) and cuts
> it to the page limit in `select`. Online, the thread shows loading until both the thread subscription and `members`
> are confirmed in this session. Offline, it answers from disk if the thread synced; otherwise it shows empty, "Not
> downloaded" or offline, decided by the event's comment count on the device. `listComments` leaves the marker rerun,
> and a script measures the time from a comment being posted to it showing.
>
> **How the existing system works, per this plan.** `createThread` reads `commentList` over `listComments`. In the
> PowerSync build that is a server read, fetched again when the region's events marker moves. `sqlResource` watches a
> `sql.ts` statement keyed by `[sql, parameters]` and empties its rows when that key changes. It answers once its named
> streams are confirmed this session (`streamConfirmed`, keyed by name only, lasting the session), and offline once
> `forStream({ name, parameters: null })` ever synced. The `thread` stream carries one event's comments and live emoji,
> the `feed` stream writes root emoji and events into the same local tables, and the `members` stream carries the
> users.

Paraphrases match the decisions.

Result: 2 blockers (both wording on lines changed in round 1), 1 apply-note; all fixed or noted, none rejected.

### Round 3, snapshot `c80c7dd2cbe49e3ada3cd441a52fc9ab52c67968` (range `614418cd..c80c7dd2`)

Reviewers: reader (fresh), grounding, security (all reported). Security and grounding clean; P19, P20 and P21
confirmed.

> **What this proposes.** In the PowerSync build, a comment thread is read from the device instead of the server. A twin
> of `reaction/resources.svelte.ts` holds the event's on-demand `thread` subscription: priority 1, a one-hour TTL, at
> most 20 closed threads per device, evicting the one closest to expiry. It reads one `COMMENTS_SQL` row (the comment
> count plus a JSON array of roots with their children and users) and cuts it to the page limit in `select`. Online it
> shows loading until the thread subscription and `members` are confirmed this session. Offline it answers from disk if
> the thread synced; otherwise it shows empty, "Not downloaded" or offline, decided by the event's comment count on the
> device. `listComments` leaves the marker rerun, and a script measures post-to-shown latency.
>
> **How the existing system works, per this plan.** `createThread` reads `commentList` over `listComments`, which in the
> PowerSync build is a server read fetched again when the region's events marker moves. `sqlResource` watches a
> `sql.ts` statement keyed by `[sql, parameters]`. It answers once its named streams are confirmed this session (keyed
> by name only), and offline once `forStream` ever synced. The `thread` stream carries one event's comments and live
> emoji, `feed` writes root emoji and events into the same tables, and `members` carries the users.
> `explain.server.test.ts` runs EXPLAIN on every `sql.ts` export and fails a scan of a large table.

Paraphrases match the decisions.

Result: 1 blocker (wording on a line changed in round 2), fixed after the snapshot. Round cap reached; the user asked
for one more round.

### Round 4, snapshot `b8820a1da44a7b90493ac27bb8dd410fec990059` (range `c80c7dd2..b8820a1d`)

Reviewers: reader (fresh), grounding, security (all reported). All clean; P22 confirmed (the reader ran EXPLAIN QUERY
PLAN on a stand-in schema of the one-row shape: `reactions` is an inner `SEARCH ... USING INDEX (event_fk=?)` step).

> **What this proposes.** In the PowerSync build, a comment thread is read from the device instead of the server. A twin
> of `reaction/resources.svelte.ts` holds the event's on-demand `thread` subscription: priority 1, a one-hour TTL, at
> most 20 closed threads, and the one closest to expiry is evicted. It reads one `COMMENTS_SQL` row (the comment count
> plus a JSON tree of roots) and cuts it to the page limit in `select`. Online, it shows loading until the thread
> subscription and `members` are confirmed this session. Offline, it answers from disk if the thread synced; otherwise
> it shows empty, "Not downloaded" or offline, decided by the comment count on the device. `listComments` comes off the
> marker line, and a script measures how long a posted comment takes to show.
>
> **How the existing system works, per this plan.** `createThread` reads `commentList` over `listComments`. In the
> PowerSync build that is a server read, fetched again when the region's events marker moves. `sqlResource` answers
> once its named streams are confirmed this session (keyed by name only), and offline once `forStream` has ever synced.
> `thread` carries one event's comments and live emoji, `feed` carries root emoji and events, and `members` carries the
> users. `explain.server.test.ts` runs EXPLAIN on every `sql.ts` export and fails a scan of a large table in any step
> after the first.

Paraphrases match the decisions. Result: clean.

User decision after round 4: a thread that never confirms while online shows its skeleton only, no syncing pill, as
every device read on a cold sync (design Risks, "A thread stream that never confirms"). No artifact change.

## Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P1 | grounding | design.md:86 | blocker | A never-synced empty thread reads `loading`, not arriving (`resource.svelte.ts:274`); `QueryState` shows the skeleton only for loading | fixed | Design 1, 4, the spec requirement "A thread before its first sync", proposal and 4.1 now say loading and skeleton |
| P2 | grounding, reader | design.md:55 | major | With no roots the statement returns no row, so `comment_count` cannot be read | fixed | Design 2: one row always (count plus a JSON array of roots), as `EVENT_WINDOW_SQL`; C1 and 2.3 add held-empty and not-held cases |
| P3 | grounding, reader | tasks.md:24 | major | `explain.server.test.ts` already runs every export and drops the first step, so 2.4 stays green | fixed | 2.4 asserts the driving step uses the `event_fk` index |
| P4 | reader | design.md:55 | major | The limit as a statement parameter changes the key, and `restart(false)` empties the list on "load earlier" | fixed | Limit sliced in `select`; spec scenario "Load earlier"; 4.1 case and red |
| P5 | reader | design.md:79 | major | `confirmed` only grows, so an evicted or expired thread reads confirmed and empty | fixed | Design 3 and 3.1: a confirmation with parameters drops when its subscription leaves the status |
| P6 | reader | design.md:86 | major | Gating only on `thread` lets comments draw before `members` (authors) syncs | fixed | Design 4 and 4.1: gate on the thread subscription and `members` |
| P7 | reader | design.md:72 | apply-note | Cap off by one, and no eviction on release | apply-note | Design 3 evicts on hold and release while more than 20; 3.2 note tests the boundary |
| P8 | reader | tasks.md:15 | apply-note | Needs a private stack; 1.1 needs `@powersync/node` | apply-note | Tasks preamble "Stack" and 1.1 note |
| P9 | reader | design.md:104 | apply-note | CONTEXT.md's change marker entry names `listComments` | apply-note | Design 6, 4.3, x-paths |
| P10 | reader | design.md:107 | apply-note | Deletion latency is driven, never measured | apply-note | Design 7 and 5.1 note say so |
| P11 | grounding | tasks.md:17 | apply-note | Server `created_at` has microsecond precision | apply-note | 1.3 note |
| P12 | grounding | design.md:58 | apply-note | `cardTree.ts`'s user node is private; x-paths miss `cardTree.ts` and two test files | apply-note | Design 2, 2.1, x-paths |
| P13 | grounding | tasks.md:15 | apply-note | `subscribe` may set `expiresAt` on an open subscription; check `ttl: 0` | apply-note | 1.1 note |
| P14 | grounding | tasks.md:30 | apply-note | 3.3's release is not checked automatically | apply-note | 3.3 note, checked in 6.1 |
| P15 | security | design.md:76 | apply-note | The `localStorage` fallback must be per account and cleared at sign-out | apply-note | Design 3 and 3.2 note |
| P16 | security | design.md:107 | apply-note | The script must refuse a non-local base URL and clean up in a `finally` | apply-note | Design 7 and 5.1 note |
| P17 | grounding | tasks.md:46 | nit | 6.2 names no viewports | nit | fixed in 6.2 |
| P19 | reader, grounding | design.md:56 | blocker | "Exactly one row, as `EVENT_WINDOW_SQL` does" is contradicted: that statement returns one row per picked event (`sql.ts:71-85`) | fixed | Design 2 names the shape itself (an aggregate over a `(select 1)` left join), no comparison |
| P20 | reader | design.md:160 | blocker | "The pill and status bar surface a stuck sync" is contradicted: the pill holds only while arriving (`zero/resource.svelte.ts:270`), the stall check only after a return from hidden (`db.svelte.ts:225`, `410-414`) | fixed | Risk reworded to say a stuck thread shows only its skeleton, as every device read on a cold sync |
| P21 | reader, grounding | tasks.md:28 | apply-note | In the one-row shape `reactions` is an inner step, which the existing loop already checks for a scan; the useful red is the `parent_fk` path | apply-note | 2.4 reworded, red `+r.event_fk`, note to match the plan line |
| P22 | reader | design.md:65 | blocker | "The explain test already fails any export on a `SCAN reactions`" is contradicted: `innerSteps` drops the first step (`explain.server.test.ts:33-35`) | fixed | Reworded to "in any step after the first", where `reactions` sits in the one-row shape; matches 2.4's apply note. Confirmed in round 4 |
| P23 | reader | review.md | nit | P2 and P3 evidence still names the round-1 wording | nit | History log of round 1; left as written |
| P18 | reader | design.md | nit | "F's holdings", "feed package decision 8", "R2 decision 5" cite nothing in the repo; ordering is by the comment's `created_at`, not the event time | nit | fixed |
