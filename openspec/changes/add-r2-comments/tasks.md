# Tasks

The work runs in vertical slices at the seams of design 8. Each test comes first and is seen red through the
production edit its task names, then only the code that turns it green is written.

- **Where it runs.** The worktree `1217-add-r2-comments` on `feature/1217-add-r2-comments`, cut from
  `feature/1215-add-r2-feed`. Server tests run on the throwaway stack (`ci/local.sh up`, `test`, `down`), which
  carries the foundation's `0156`. Never migrate the shared dev DB from a worktree.
- **Test files.** C1 in a new `src/lib/powersync/comments.server.test.ts`, built like `feed.server.test.ts` (the
  foundation's fixtures, `holdings` loaded into a Node PowerSync database). No assertion reads PowerSync's internal
  tables.
- **Stack.** The shared PowerSync service lacks the `thread` stream and the shared DB lacks `0156`: anything that
  syncs (1.1, 5, 6.1) runs on a private stack (throwaway Postgres plus own PowerSync service and app).

## 1. Setup

- [x] 1.1 Check on the local stack, with a headless client, that `syncStream('thread', { event_id }).unsubscribeAll()` on a closed subscription with a TTL removes its rows from the device at once, and how `SyncSubscriptionDescription` marks a closed one (`expiresAt`, `active`). Record the result in the PR and pick design 3's cap mechanism or its `localStorage` fallback. Verified by the recorded run
  - Apply note: the headless client is `@powersync/node` against the private stack, not the server tests' client. Also check whether a second `subscribe` of an open subscription sets `expiresAt`, and what `ttl: 0` does, since the cap reads both.
- [x] 1.2 `reaction/resources.powersync.svelte.ts` exporting `commentList` and `COMMENT_PAGE_SIZE` that still take the server branch (`createResource` over `queries.listComments`), listed in `twins.ts`. Verified by `twins.test.ts` and the PowerSync build's typecheck; behaviour unchanged
- [x] 1.3 C1 harness in `comments.server.test.ts`: the foundation's `holdings` helper with a `thread` subscription for one event, loaded into a Node PowerSync database, and a helper that runs `COMMENTS_SQL` there, slices and maps it as the twin does. Verified by a first test that a held comment's id reads back
  - Apply note: `reactions.created_at` has microsecond precision on the server and less on the device; normalise `createdAt` (and order ties) the same way on both sides before comparing.

## 2. The thread on the device (C1)

- [x] 2.1 Test: the first page of a thread with replies and emoji on comments and replies, read on the device, equals `listComments` through `zero.run`, order included. Green: `COMMENTS_SQL` (design 2), its tree a `CardNode` built by `cardSql` and read by `cardRow`, beside `sql.ts`'s other statements. Red: order children newest first
- [x] 2.2 Test: with 31 roots, the device's limit-30 slice and limit-60 slice equal the server's pages. Green: the twin's slice. Red: drop the `nid` tie-break
- [x] 2.3 Test: a deleted root with a live reply shows blanked with `removedBy`; a deleted root without one, a deleted reply and a withdrawn emoji do not show; an event's root emoji (synced by `feed`) never appears in the thread; an event held with no comments reads count 0 and no roots; an event not held reads count null. All equal to the server where it has an answer. Green: the root EXISTS rule, live filters and the one-row shape. Red: drop the EXISTS half, then separately drop `type = 'comment'` on roots
- [x] 2.4 In `explain.server.test.ts`, assert that `COMMENTS_SQL` reads `reactions` through a search using the `event_fk` index (the existing loop already fails a scan, but not a search through `parent_fk`). Verified by the new assertion, seen red with `+r.event_fk` forcing the `parent_fk` path
  - Apply note: match the plan line itself (`SEARCH ... reactions ... event_fk`), wherever it sits; in the one-row shape it is an inner step, not the first.

## 3. Holding threads (C2)

- [x] 3.1 Test (through `db.svelte.ts`'s public functions): a confirmed `thread` subscription for one event does not confirm another; a bare stream name confirms as before. Green: confirmation keyed by name and parameters, `streamConfirmed(name, parameters?)`, and stream descriptions accepted by `sqlResource`/`resourceOf` for `streamConfirmed` and `forStream` (design 3); a confirmation with parameters drops when its subscription leaves the status. Red: key by name only, then separately never drop
- [x] 3.2 Test (`threads.ts`, SDK faked at `syncStream`): holding subscribes with priority 1 and TTL 3600; releasing unsubscribes; with 20 closed threads, opening another evicts the one closed longest ago; open threads never count; another account starts with none closed. Green: `holdThread` and the `localStorage` cap (design 3, mechanism from 1.1). Red: skip the eviction, then separately count open threads
  - Apply note: test the boundary both ways: 20 closed evicts nothing, 21 evicts one. If 1.1 picks the `localStorage` fallback, key it per account and clear it at sign-out beside `queuedKey`/`deleteUnrefused`, with a test that a second account starts empty.
- [x] 3.3 The twin holds the thread from an effect while `enabled` and the database is open, and reads `COMMENTS_SQL` through `sqlResource` with the `thread` description and `members` (design 1, 4). Verified by 4.1 and the drive in 6.1
  - Apply note: no automated test sees the release on close; 6.1 checks it by closing a sheet and finding the thread in the account's closed-thread list.

## 4. The twin's phase (C3)

- [x] 4.1 Test (browser, `commentList` with the statement runner and status faked): online the phase is loading until both the thread subscription and `members` are confirmed (thread confirmed and `members` not yet included), then answered with rows; never answered empty before; growing the limit keeps the rows on screen. Green: decision 4 through 3.1, the limit sliced in `select`. Red: treat the bare `thread` name as confirmed, then separately pass the limit as a statement parameter
- [x] 4.2 Test (as 4.1, offline): a synced thread answers its rows; not synced with count 0 answers empty; count above 0 is `unavailable` and not excluded; no event row is `unavailable` and excluded. Green: design 5 in the twin. Red: answer empty whenever not synced
- [x] 4.3 Remove `'listComments'` from the `region_counters` marker line in `src/lib/state/engine.powersync.ts` (design 6), and drop the threads from CONTEXT.md's change marker entry. Verified by the PowerSync build's typecheck and the drive in 6.1 (no thread refetch on a marker move)

## 5. The measurement (C5)

- [x] 5.1 `scripts/measure-comment-latency.ts` and `measure:comments` in `package.json` (design 7): two Chromium contexts, answer-to-shown and tap-to-shown, median of three, its comments deleted afterwards. Verified by one run on the local stack
  - Apply note: refuse a base URL that is not local, delete in a `finally` (rows removed by their run tag through `DATABASE_URL`, nothing left behind). Deletion latency is only driven (6.1).
- [x] 5.2 Run it three times on the local stack against a production PowerSync build; median answer-to-shown under one second. Record both medians in the PR
  - Result (2026-12-02, private stack, production PowerSync build, Chromium): median answer-to-shown 56.5 ms, tap-to-shown 105.5 ms.

## 6. Before release

- [x] 6.1 Drive the PowerSync build (`PUBLIC_SYNC_ENGINE=powersync`) at 375x667 and 1280x800: a thread in the feed's sheet and on an event's page updating live from a second browser (comment, reply, delete with and without replies, a permalink to an old comment); airplane mode: a thread opened within the hour, a never-opened card with no comments and with comments, an old event's page. Record what was driven in the PR
  - Driven 2026-12-02 (production PowerSync build, Chromium, two isolated contexts): at 375x667 and 1280x800, the event page and the feed sheet updated live for a comment, a reply, a deleted root with a reply (removed placeholder kept) and a deleted reply (gone, count down); a permalink highlighted on a fresh load. Offline at 375x667 (network cut and service stopped): the thread opened within the hour answered from the device, a never-opened event with comments showed "Not downloaded", one with none "No comments yet", an event the device does not hold the offline notice.
- [x] 6.2 Drive the Zero build at 375x667 and 1280x800 over the same thread screens online: unchanged
  - Driven 2026-12-02 (Zero dev build on the private DB with its own zero-cache, Chromium, two isolated contexts): at 375x667 and 1280x800, the event page and the feed sheet updated live for a comment, a reply, a deleted root with a reply (placeholder kept) and a deleted root without (gone, count down); the permalink highlighted. Same thread as the PowerSync build showed.
- [x] 6.3 Verification sweep over the touched paths: `npx prettier --write`, `npx eslint`, `npx vitest run --project server` (on the throwaway stack) and `--project browser`, the typecheck (`svelte-check`), `npm run lint:unused`, `lint:duplication`, `lint:health`
- [ ] 6.4 `/review-loop` with `+security`; PR opened stacked on the feed package's PR
- [ ] 6.5 After release: one manual run of a comment from a second device into an open thread on production, recorded on the issue
