# Tasks

The work runs in vertical slices at the seams of design 7. Each test comes first and is seen red through the
production edit its task names, then only the code that turns it green is written.

- **Where it runs.** A worktree on a branch cut from `feature/1214-add-r2-sync-foundation`. Server tests run on the
  throwaway stack (`ci/local.sh up`, `test`, `down`), which carries the foundation's `0156`. Never migrate the shared
  dev DB from a worktree.
- **Test files.** E1 tests go in a new `src/lib/powersync/feed.server.test.ts`, which writes through the foundation's
  fixtures (`syncFlags.fixture.ts`), calls `process_sync_flag_queue()` through its helper before asserting, and reads
  the device side through `holdings` loaded into a Node PowerSync database. It joins `SERIAL_TESTS` if it counts rows
  across a table. No assertion reads `sync_internal` or the upload queue tables.

## 1. Setup

- [x] 1.1 E1 harness in `feed.server.test.ts`: an account's `holdings` loaded into a Node PowerSync database with the client schema, and a helper that runs a `sql.ts` statement there and maps rows through `toZeroRow` and `toEvent`. Verified by a first test that a held event's id reads back
  - Apply note: load every table a card reads into the holdings world (areas, blocks, routes, ascents, files, topos, users and the rest), not only events, changes and reactions as `syncFlags`' `holdingsOf` does. `event/testContext.ts` already seeds one event of every shape (grounding #25, reader #7).
- [x] 1.2 `event/resources.powersync.svelte.ts` exporting `eventList` that always takes the server branch (`createResource` over `queries.listEvents`, design 1), listed in `twins.ts`. Verified by `twins.test.ts` and the PowerSync build's typecheck; behaviour unchanged

## 2. The feed window on the device (E1)

- [x] 2.1 Test: the first page (limit 50) of an unfiltered feed read on the device equals `listEvents` through `zero.run` over the same data, cards and order. Green: `EVENT_CARD_SQL` and the window statement in `sql.ts` (design 2, 4). Red: drop `changes` from the tree
  - Apply note: order and cursor-compare by `created_at` then `nid`, never PowerSync's text `id`; partition by the `event_category` CASE from `drizzle/0156`, since the device has no category column (grounding #7, reader #6).
- [x] 2.2 Test: one card of each object type (area, block, route, ascent with files, file upload, user subject) equals the server's. Green: the rest of the tree. Red: drop the ascent's `files`
- [x] 2.3 Test: `category` and `regionFk`, and `upTo`/`after` cursors, equal the server's. Green: the filters in the window statement. Red: the category without `verb <> 'remove'`
- [x] 2.4 Test: in a region with 101 ascent events and 101 other events, the device answers exactly down to the horizon (the 100th row included), reports that it cannot answer a limit past it, and answers an `after` list newer than the horizon itself, however few rows it finds. Green: the horizon CTE and the `after` rule (design 2). Red: take the horizon from the oldest pair instead of the newest, then separately drop the `after` rule
- [x] 2.5 Test: a `latest`-only event (an old event that is some block's newest) never appears in the device feed. Green: `feed_recent = 1` in the window statement. Red: `feed_recent = 1 OR latest = 1`
- [x] 2.6 Widen `explain.server.test.ts`'s scan check from four tables to every table the new statements read, seen red on one new statement first, then hold the window, card and scope statements to it. If a plan still scans `events`, add an extra-index list to `scripts/generate-powersync-schema.ts` and rerun `generate:powersync` (design 4). Verified by the explain test
- [x] 2.7 Test: a held event about a route soft-deleted since (and one each for a block, an area and an ascent), and an ascent on a deleted route, map on the device to cards whose row has `state: 'tombstone'` and no href (the ascent: its entity has `row: 'none'`, so no row and no tombstone is drawn), and nothing throws; the server's cards for the same events keep the names. Green: the existing tombstone path (design 4) and the narrowed mapper comment. Red: make `entityOf` throw on an absent subject

## 3. The twin's choice (E2)

- [x] 3.1 Test (browser, seam E2: the real twin and `eventFeed`, faked only at the device statement runner and at `readQuery`): a "load older" inside the window keeps the rows on screen; a limit past the horizon online switches to the server and the rows stay; an answered server list keeps its rows when the device goes offline. Green: the twin's choice (design 1, 2) and its held rows. Red: drop the held rows, then separately swap back to the device offline
  - Apply note: the choice reads the device's answer (rows found, horizon, `after` rule), so the device read stays enabled and only the server read is gated; a disabled device read answers `[]` with no horizon and would flip the choice back each tick. Assert the switch holds over several ticks (reader round 2, R2-2).
- [x] 3.2 Test (browser, seam E2 as in 3.1): offline past the horizon with no server answer, `eventFeed` reports `cut`, `hasMore` is false, and `EventFeed` shows the end line instead of "Load older"; a short region shows neither. Green: `cut` declared on the Zero module's `eventList` type, set by the twin, exposed by `eventFeed`, passed by `src/routes/(app)/(shell)/feed/+page.svelte` and drawn by `EventFeed.svelte`. Red: never set `cut`, then separately ignore `cut` in `hasMore`
  - Apply note: the button-to-line swap is an `{#if}` a press toggles: `fade` with `motion(base)` (AGENTS.md transitions rule; reader #11).
- [x] 3.3 i18n: `feed_olderNeedConnection` in `messages/en.json` ("Older entries need a connection") and `messages/de.json` ("Ältere Einträge brauchen eine Verbindung"), sorted, no em-dash. Verified by `npm run check`

## 4. "Last edited" and the event page (E1)

- [x] 4.1 Test: `limit 1, scope` on the device equals `listEvents` for an area, a block and a route, including a block named only by a reorder's changes. Green: the scope statement (design 5) and its branch in the twin. Red: drop the EXISTS half
- [x] 4.2 Test: after an entity's newest event is deleted and the worker runs, the device answers its next newest, as the server does. Green: none expected beyond 4.1; red: read `feed_recent = 1` only
- [x] 4.3 Test: an event by id held with `feed_recent = 1` reads on the device with its emoji; a `latest`-only or unheld one takes the server branch. Green: the held-flag probe and `ids` branch. Red: read every held id on the device

## 5. The emoji tap (E3, E4, E5)

- [x] 5.1 Test (seam E3, `reaction.server.test.ts` or `mutators.server.test.ts`): `on: true` sent twice leaves one live emoji and one notification; `on: false` sent twice leaves none and drops the notification; `on` absent still flips. Green: `on` in `toggleReactionSchema` and `toggleReactionRow` (design 6). Red: treat `on: true` as a flip
- [x] 5.2 The Zero client mutator `reactions.toggle` applies `on` only and loses its flip branch (design 6; its one caller always sends `on`). No test over a hand-made `tx`: verified by the Zero build's drive in 6.2 (the chip flips before the server answers) and the typecheck
- [x] 5.3 Test (seam E4, a Node PowerSync database with no running service; do not copy `queue.local.server.test.ts`'s `POWERSYNC_QUEUE_LOCAL` gate, or it never runs on `ci/local.sh`): after a queued `reactions.toggle` with `on: true`, the card's chips read through E1's card statement show the emoji; a following `on: false` clears it, `on` again shows it, and an event not on the device changes nothing. Never asserted through the raw tables or the queue tables. Green: `reaction/queue.ts` and its entry in `queueable.ts`. Red: skip the soft-clear, then separately skip the delete before the write
- [x] 5.4 Test (seam E5, `toggle.svelte.test.ts`, `write()` faked to answer `{ queued: true }`): the chip shows held after the tap and the args sent carry `on` decided at the tap. Green: `createReactionToggle` sets its overlay from `on` at the tap and drops the readback of the server's `held` (design 6). Red: set the overlay from the answer's `data`
  - Apply note: keep the server answering `held`: tabs loaded before the release still read it (subtract pass).
  - Apply note: online, `queue()` waits up to 10 s for the answer while `busy` disables the bar, so a second tap is possible only offline or after that wait. Decide whether the toggle releases `busy` once the intent is queued, and say so in the PR (grounding #13, reader #12).

## 6. Before release

- [x] 6.1 Drive the PowerSync build (`PUBLIC_SYNC_ENGINE=powersync`) at 375x667 and 1280x800: the feed, a block page's "last edited" line and a recent event page and a card about a deleted route in airplane mode; the offline end line; "Load older" past the window online; an emoji tapped offline, the app closed, then online (one emoji, one notification). Record what was driven in the PR
  - Apply note: driven by the review loop on a private stack (Safari, 375x667 dark en, 1280x800 light de, 375 light de). Offline was a `window` offline event plus a paused PowerSync service, not real airplane mode; a cold offline app open was not driven (dev has no service worker).
- [x] 6.2 Drive the Zero build over the same screens online: the feed, the "last edited" line and an emoji toggle behave as before, the chip flipping before the server answers (verifies 5.2)
  - Apply note: driven at 375x667 dark en, then 1280x800 and 375x667 light de (Chrome, private zero-cache): the chip flipped before the server answered, one reaction and one notification, tapping off soft-deletes it and drops the notification; "Load older" to 300 rows without an end line; "last edited" lines match the newest event in the DB.
- [x] 6.3 On a preview with the foundation and this change, time a cold first sync on an iPhone (guidebook ready, feed ready, full sync), as the foundation's task 10.5 did in desktop Safari, and record the times in the PR
  - Apply note: measured 2026-12-02 on an iPhone in a fresh Private tab per run (cold), production builds served from a local private stack over Tailscale, generated data of region 32's size; medians of three, ms after connect. This change: guidebook 2262, feed first rows 4401, full sync 4254. The foundation alone: guidebook 2135, feed first rows 982 (server read), full sync 4150. The guidebook passes; on a never-synced device the feed shows 3.4 s later, as it waits for the `feed` stream (design 7, cold devices). Accepted by the user as a once-per-device wait. A production preview after the foundation's release can confirm.
- [x] 6.4 Verification sweep over the touched paths: `npx prettier --write`, `npx eslint`, `npx vitest run --project server` and `--project browser`, typecheck (`./node_modules/.bin/svelte-check --tsconfig ./tsconfig.json` beside a live server), `npm run lint:unused`, `lint:duplication`, `lint:health`
