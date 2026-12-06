# Design

## Context

See proposal.md, Why. Current state, on the foundation's branch (`feature/1214-add-r2-sync-foundation`):

- The `feed` stream (priority 3) syncs `events` and `changes` with `feed_recent = 1 OR latest = 1`, and root live emoji
  `reactions` with `feed_recent = 1`, for every region the account may read. `feed_recent` marks the newest 100
  feed-visible events per region and category; `latest` marks each area's, block's and route's newest event. For 5 to
  10 s after a write a device may hold one displaced row too (foundation design 3). The client schema
  (`src/lib/powersync/schema.ts`) has the tables, indexed on every foreign key.
- Every event read goes through `eventList` (`src/lib/entities/event/resources.svelte.ts`), which has no twin, so the
  PowerSync build sends it to `defaultSource`, a server read (`src/lib/zero/source.powersync.svelte.ts`). Callers:
  `eventFeed` (`feed.svelte.ts`, two windows either side of the seen mark, pages of 50), `EventMeta.svelte`
  (`limit 1, scope`), `EventLog.svelte` (scoped `eventFeed`, mounted on tap), and the event page (`ids: [id]`).
- The `listEvents` definition (`src/lib/entities/event/queries.ts`) is the contract: the `withObject` tree, category
  (`ascent` is `ascent_fk IS NOT NULL AND verb <> 'remove'`), the scope rule (object column, or a change naming it),
  the batch rule for unscoped lists, `(created_at, id)` descending, `upTo`/`after` cursors.
- Twins read through `psResource` (TanStack DB) or `sqlResource` (raw SQL from `src/lib/powersync/sql.ts`, held to its
  indexes by `explain.server.test.ts`). Both answer once their streams confirmed this session, and offline from disk.
- `reactions.toggle` flips on both sides (`reaction/mutators.ts`, `reaction/edit.server.ts:180`) and answers whether
  the reader now holds the emoji. The chips go through `createReactionToggle` (`components/Reactions/toggle.svelte.ts`).
  The queue (`src/lib/powersync/queue.ts`, `queueable.ts`) holds only `ascents.create`; a queued write answers
  `{ queued: true }` when no answer arrives within 10 s online, or at once offline (`zero/write.powersync.ts`).

## Goals / Non-Goals

**Goals:**
- One decision point per read: the twin's `eventList` picks the device or the server from the filter and what the
  device holds. No screen changes its read.
- Local answers equal to the server's for the same data, proven at one seam.
- A queued emoji tap that converges however often it is sent.

**Non-Goals:**
- No new stream, column, migration or index on the server.
- No change to the Zero build's reads. The Zero client mutator only learns `on`.

## Decisions

### 1. A twin of `event/resources.svelte.ts`

`event/resources.powersync.svelte.ts` exports `eventList` with the same signature, listed in `twins.ts`. Per filter:

| Filter | Read |
|---|---|
| `actorFk` set | server |
| `scope` with `limit > 1` (entity log) | server |
| `scope` with `limit 1` (`EventMeta`) | device, window plus latest rows |
| `ids` | device when every id is held with `feed_recent = 1`, else server |
| otherwise (feed, `category`, `regionFk`, `upTo`, `after`) | device up to the horizon (decision 2), else server |

The server branch is `createResource(() => queries.listEvents(filter()), ...)`, the call the Zero module makes, which
this build's source answers on the app server. The twin could import its sibling (the twin resolver leaves imports
made by PowerSync code alone), but then seam E2 could not route `eventFeed`'s import of the Zero module to the twin
without the twin reaching itself, so it repeats the three lines. Both branches map through `toEvent`.

The twin keeps both resources and enables one. It also holds the last rows it showed, because neither source carries
them across what the twin does:

- `sqlResource` starts empty whenever its parameters change (`powersync/resource.svelte.ts`, `restart(false)`), so a
  "load older" inside the window would blank the list;
- `defaultSource` carries rows only from another live server read of the same list, so a fresh server read after a
  switch from the device starts at `[]`.

So while the newly chosen read is not answered and the filter differs from the shown one only in `limit` or `upTo`
(the rule `defaultSource` applies, `WINDOW` in `source.powersync.svelte.ts`), the twin shows the previous rows as
arriving (`sync/server-reads`, "Loading older entries").

Offline, a list the server already answered keeps its rows: going offline never swaps it back to the device rows.
`cut` (decision 3) applies only to a list that has no server answer for its filter.

Rejected: a twin of `feed.svelte.ts` plus a separate `EventMeta` path (two decision points over one query).

### 2. The horizon

The device holds the newest 100 flagged rows per `(region, category)`. A list over several pairs is exact down to the
horizon: the newest of the 100th-row cursors among the pairs in the filter that hold 100 flagged rows. A pair with
fewer holds its whole history and sets no horizon. Rows past the 100th of a pair are ignored, which also hides the
displaced row the worker has not unflagged yet.

One statement per list answers both: a CTE ranks flagged rows per pair (`row_number() over (partition by region_fk,
<category> order by created_at desc, nid desc)`, where `<category>` is the `event_category` CASE of `drizzle/0156`,
since the device has no category column, and `nid` because the device's `id` is text), keeps `rn <= 100`, takes the
horizon from the `rn = 100` rows, and returns the filtered rows at or newer than it (with `upTo`/`after` applied),
newest first, `limit` + 1 rows to tell whether more exist. The twin reads the device when any of these holds:

- it found `limit` rows;
- there is no horizon;
- the list has an `after` cursor at or newer than the horizon: every row newer than the cursor is held, so the "N
  new" list is complete on the device however few rows it finds.

Otherwise:

- online, it reads the server;
- offline, it answers the device rows with `cut: true`.

`latest`-only rows never enter the feed: the statement filters `feed_recent = 1`, which also applies the batch rule,
since batch tails are never flagged.

### 3. `cut` on the resource

`eventList`'s return type gains an optional `readonly cut?: boolean`, declared in the Zero module and never set there,
so the twin fits. `eventFeed` exposes `cut` and keeps `hasMore` false while it is set. Offline past an answered server
list the twin keeps those rows, puts newer device rows above them (a moved mark), and sets `cut` below them.
`EventFeed.svelte` takes a `cut` prop and draws one muted line, `feed_olderNeedConnection`, where "Load older" would
be, and `feed/+page.svelte` passes `cut={feed.cut}` as it passes `hasMore`. The swap is an `{#if}` a press can
toggle, so it fades (`motion(base)`, AGENTS.md transitions rule). Back online, `isOnline()` changes the twin's
choice and the list asks the server again; `hasMore` returns with it.

Rejected: an offline end computed in `feed.svelte.ts` from `isOnline()` alone (it cannot tell a cut list from a short
region).

### 4. Card rows in raw SQL

The `withObject` tree is declared once, in `src/lib/powersync/cardTree.ts`: `sql.ts` builds the card from it, and `toEventRow` walks the same declaration back to Zero's rows. The statement holds the tree as `json_object`/`json_group_array` correlated
subqueries (actor, changes, area with parent, ascent with files, bunny stream, author and the route tree, block with
area, geolocation and topos with file, the file tree, root live emoji with user, route tree, subject). It is joined
to the window and scope statements as a select over the chosen event ids. Nested objects keep PowerSync's column
names, and the twin runs `toZeroRow` on each nested row by its table (as `file/resources.powersync.svelte.ts` does),
which turns text ids, microsecond timestamps and integer booleans into Zero's row, so the existing `toEvent` mapper
runs unchanged. The route subtree reuses `sql.ts`'s existing route statement parts rather than a second copy.

The tree mirrors the server's: a relation missing here zeroes a card field silently, so the agreement seam (decision
7) covers one card of every object type.

One difference is deliberate. The guidebook and activity streams sync areas, blocks, routes and ascents only while
`deleted_at IS NULL`, but the server's tree still finds a soft-deleted subject, and the mapper relies on that
(`event/mapper.ts`, `entity`: "never a tombstone"). On the device such a row is simply absent, and the card already
has a path for that: `entityOf` answers `undefined`, `cardView.ts` sets the row's `state: 'tombstone'`, and
`HydratedRow.svelte` draws it with the existing `common_area`/`common_block`/`common_route`/`common_ascent` labels, a
trash icon and no link, under the unnamed headline (CONTEXT.md "tombstone"). The twin adds nothing for it; only the
mapper's "never a tombstone" comment is narrowed to the server's answer.

The absent row reaches further than the card's own subject, and that is accepted with it:

- an event about a deleted route, block or area also loses the parent `parentOf` reads through that row, so it may
  group into a different burst than on the server;
- a live subject under a deleted parent (an ascent or a file on a deleted route) maps to an entity with
  `row: 'none'` (`event/mapper.ts`, ascent and file branches), which `HydratedRow.svelte` does not draw: the card
  keeps its unnamed headline, the ascent strip, note, media and emoji, but shows no route row (no grade, tags, topo
  thumb or link) and no tombstone.

The Zero build and every server read keep the real names and grouping; switching them to tombstones too is out of
scope.

Rejected for this case: fetching those cards from the server online (a second read path for a deleted subject);
storing the name on the remove event with a backfill (covers only the delete card, and touches four writers and past
data); syncing deleted rows (every guidebook read on the device would need a `deleted_at` filter).

`explain.server.test.ts` holds each new statement to indexes. Its scan check names only `areas`, `ascents`, `blocks`
and `routes` today, so it is widened to every table these statements read (`events`, `changes`, `reactions`,
`users`, `files`, `topos` and the rest) and seen red first. The generator (`scripts/generate-powersync-schema.ts`)
emits one index per `nid` and `*_fk` column and has no per-table list; if a plan still scans `events` for the
ordering, a composite index needs a small extra-index list added to the generator. Only then.

Rejected: TanStack DB `toArray` joins (the scope rule needs EXISTS; joins through PowerSync's views scan, per the note
in `sql.ts`).

### 5. `EventMeta` and the event page

`EventMeta` keeps calling `eventList({ limit: 1, scope })` inside `quietly`. The twin runs the scope statement over
rows with `feed_recent = 1 OR latest = 1`: `<column> = ? OR EXISTS (select 1 from changes c where c.event_fk = e.nid
and c.<column> = ?)`, newest first, limit 1. It streams `feed`, so on a cold device it reads arriving until `feed`
confirms once, and the line stays hidden (it waits for `answered` already). Offline after a sync it answers from disk.
The newest held row is the latest, because a new event flags itself on insert.

The event page's `ids: [id]` reads the device when the row is held with `feed_recent = 1` (its emoji are on the
device), otherwise the server. A probe of the held flag decides; offline and not held, the server read stays
unanswered, which the page shows as needing a connection.

### 6. `reactions.toggle` with `on`, queued

- `toggleReactionSchema` gains `on: z.optional(z.boolean())`.
- Server (`toggleReactionRow`): `on === true` clears a different held emoji and inserts this one unless it is already
  held, in which case it writes nothing and notifies nobody. `on === false` clears this emoji if held, with the same
  notification drop as today; if not held, nothing. `on` absent keeps the flip. It still answers whether the reader
  holds the emoji.
- Zero client mutator: applies `on` only. Its one caller, `createReactionToggle`, always sends `on`, so its current
  flip branch is dead from this release and is removed; without `on` it writes no optimistic row and the server
  decides.
- Queue: `reaction/queue.ts` exports `reactionQueue`, listed in `queueable.ts` as `'reactions.toggle'`. `apply`
  reads the target's local event (`select region_fk from events where nid = ?`); with none, it writes nothing. With
  one, it soft-clears the reader's live emoji on that target (`deleted_at`) and, for `on`, writes the emoji with a
  negative local `nid` (the client mutator's id scheme, `-2 * eventId` or `-2 * commentId - 1`) and
  `feed_recent = 1`, deleting any row at that id first (on, off, on again meets the cleared row), as `ascentQueue`
  does. The server's row replaces it at the next checkpoint. `reopen` answers `undefined`.
- `createReactionToggle` decides `on` at the tap (not holding this emoji means `on`) and sends it. It sets its
  overlay from `on` once, at the tap, and no longer reads the server's `held` back; the server keeps answering `held`
  for tabs loaded before the release. A refusal inside the 10 s wait reverts silently, as `sync/mutations`
  requires; a later refusal shows in the queue's refusal notice, dismiss only.

The set-state is the deduplication key the queue rule asks for: a resend lands on the same state. Its name and args
stay accepted for as long as a device may hold a queued tap.

Rejected: coalescing a queued `on` with a later `off` (the SDK's upload queue only appends and completes, and the
uploader may be sending the entry being edited).

### 7. Tests at agreed seams

Each test sits at one of these seams; fakes stand only at the outer boundaries named, never inside the twin.

- **E1, agreement with the server** (server project, throwaway DB). Real writes, the foundation's `holdings` for an
  account, those rows loaded into a Node PowerSync database with the client schema (as `explain.server.test.ts`
  opens one), then the twin's statements run and mapped through `toEvent`, against `listEvents` through `zero.run`
  over the same data:
  - first page, `category`, `regionFk`, `upTo`/`after`, and an `after` list with few rows in a region past 100,
    which the device answers itself;
  - a region with more than 100 events per category: the device answers exactly down to the horizon and reports
    that it cannot go further;
  - `limit 1, scope` for an area, a block and a route, including a reorder naming a block;
  - an event by id, held and not held;
  - one card of each object type, so a missing relation shows.
- **E2, the feed's public result** (browser project). What `eventFeed` returns (`views`, `hasMore`, `cut`, the rows
  kept on screen), with the twin and `eventFeed` real and fakes only at the two outer boundaries: the device
  statement runner (canned rows) and the server read (`readQuery`, canned answers). A "load older" inside the window
  and a switch to the server both keep the rows on screen; an answered server list keeps its rows when the device
  goes offline; `cut` hides "Load older" and shows the line only for a list without a server answer.
- **E3, the emoji write as the mutate endpoint runs it** (server project). The same args resent to the server
  mutator: `on`/`off` converge, notify once, and absent `on` still flips.
- **E4, a queued tap as a card shows it** (server project, a Node PowerSync database with no running service, so
  without `queue.local.server.test.ts`'s environment gate). Enqueue an intent, then read the card's chips through
  E1's card statement; never the raw tables or the queue tables.
- **E5, the chip bar** (browser project). `createReactionToggle`'s `chips` with `write()` faked to answer
  `{ queued: true }`: the chip shows held, and the args sent carry `on`, the contract crossing that boundary.
- **Not a test: the Zero client mutator.** With only `on` left, it is verified by the Zero build's drive, not by a
  test over a hand-made `tx`.
- **Drives** of both builds at 375x667 and 1280x800: the feed, a block page and a recent event page offline, an
  emoji tapped offline then online; in the Zero build, the chip flipping before the server answers.

Each test is seen red through the production edit its task names, then reverted.

## Risks / Trade-offs

- **[The SQL tree drifts from `withObject`]** → E1 covers every object type; a relation added to `withObject` later
  fails E1 until the statement follows.
- **[The window statement re-runs on every write to the tables a card reads]** → it is one watched statement over
  the whole card tree, so a first sync or a burst of guidebook writes re-ranks the flagged events and rebuilds up to
  `limit` cards each time (`changedRows` saves only the mapping). If the iPhone first-sync timing shows it, split it
  into a cheap watch of window ids plus horizon over `events` and a second watch of the cards for those ids.
- **[A latest set larger than the window]** → one row per area, block and route; the scope statement reads it by the
  object column index and the `changes` foreign-key indexes, never by a scan (`explain.server.test.ts`).
- **[Past the horizon costs what it costs today]** → the third page asks the server for 150 rows, as every page does
  in the PowerSync build now. Stitching a server page below the horizon is the follow-up if it shows.
- **[First sync]** → the guidebook is not delayed (iPhone, task 6.3). On a never-synced device the feed's first rows
  wait for the `feed` stream: about 4.4 s after connect on an iPhone with region 32's size, 3.4 s later than the
  server read it replaces. Accepted as a once-per-device wait; reading from the server until the first sync is the
  fallback if it shows in practice.
- **[A short window for a few seconds]** → after a windowed event is deleted, its pair holds 99 rows until the worker
  flags the next one (5 to 10 s), and the device reads that as the whole history: a reader who scrolls to that point
  in those seconds sees the feed end early. Accepted: the live read corrects it when the worker runs, and sending
  every short device answer to the server online would send every small region's first page there.
- **[A region and category with exactly 100 events]** → the device cannot tell 100 held rows from more, so such a
  pair sets a horizon: online, a "load older" past it asks the server, which answers nothing more; offline, the list
  ends with "Older entries need a connection" although nothing older exists. Accepted: it needs exactly 100, and
  the only cost is that line.
- **[A queued emoji on an event the device lost]** → the server refuses it (not found); the refusal notice says so
  once.

## Migration Plan

1. Implement on a branch cut from `feature/1214-add-r2-sync-foundation`; open its PR stacked on the foundation's.
2. Release with or after the foundation's deploy week: zero-cache, then the app. No migration and no stream change.
3. Before release, rerun the iPhone first-sync check on a preview.
4. Rollback: revert the twin and the queue entry only, never `on` in `toggleReactionSchema` and the handler. The
   server lives in the same app, so a full revert would strip `on` and flip a resent `on: true` back off, the failure
   `on` exists to prevent, for every tap still queued on a device.
5. One release later, the follow-up issue 1224 removes the server handler's flip branch (absent `on`): tabs loaded before
   this release are gone by then, and removed mutator paths stay one more release (AGENTS.md).
