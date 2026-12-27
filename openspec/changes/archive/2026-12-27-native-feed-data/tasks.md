# Tasks

## 1. The shared rules

- [x] 1.1 Move `WindowRow`, `cardsOf`, `windowAnswer` and `windowParameters` to a new `packages/shared/src/entities/feed/event/read/window.ts` with a test (`window.test.ts`: whole without a horizon, whole when full, short at the horizon, `after` above it). `eventRows.ts` keeps `toEventRow`; its users import the rest from the shared package.
- [x] 1.2 Move `fileParent` and `FileParent` to a new `packages/shared/src/entities/guidebook/file/parent.ts`, and `eventParentRef` to a new `packages/shared/src/entities/feed/event/read/parent.ts`. Update the web's imports. The web's tests pass unchanged.

## 2. From a stored event to an entry

- [x] 2.1 Test first: create `apps/native/src/feed/data/person.test.ts` for `personName` (on its way, former member, deleted account). Then `person.ts`.
- [x] 2.2 Create the fixture `packages/shared/src/entities/feed/event/read/kinds.fixture.ts`: the stored rows of a small region as SQL, one event of each kind, and the English sentence each entry has. Kinds: an area, block and route added, edited (with its changes) and deleted; an ascent; a photo on an ascent and on a route, and one removed; a member who joined, left, was removed and got another role; an invitation sent and revoked; a batch.
      A web test reads it through the shared statement and the web's `toEvent`, and its sentences come from there, never typed by hand from the app's. It is a `*.server.test.ts` beside `feed.server.test.ts` and needs no Postgres.
  - Apply note: one actor and day per event, or `groupEvents` folds some kinds into others. The rows of the people stay in the fixture: without them the web says "Unnamed" and the app "Someone", which 2.4 tests for the app.
- [x] 2.3 Test first: create `apps/native/src/feed/data/event.test.ts`, which reads the same fixture through the app's mapper, `groupEvents`, `eventCard` and `sentenceOf` and expects the same sentences. Then `event.ts`.
- [x] 2.4 Tests in the same file: an edit of a former member's ascent before and after the members have synced; a member not there yet; a claim whose ascent is gone; a route and a block without a name; a video and a photo.

## 3. Saving

- [x] 3.1 Test first, on a device database: create `apps/native/src/feed/data/save.test.ts` for `saveReaction` (add, change, take back, take back without one, two saves in a row, offline) and `markFeedSeen` (moves forward, never back, queues nothing when it does not move). Then `save.ts`.

## 4. The feed

- [x] 4.1 Move the core of `answerOf` out of `apps/native/src/markdown/names/references.ts` into a new `apps/native/src/sync/read/answer.ts`, for a list of streams, with its tests.
- [x] 4.2 Test first: create `apps/native/src/feed/data/feed.test.ts` for the state, `hasMore`, `cut`, `arriving`, `newCount` and when the first mark is set, each also while a read holds older rows; for the wanted emoji (two quick taps, another one and back, a failed save while a newer one waits, a read that never agrees); and on a device database for a page, the next one, an event that arrives after the mark, and two regions, one with 100 events of one category and the other with an older event, so that the list ends at the horizon. Then `feed.ts`, and for the wanted emoji `wishes.ts` with `wishes.test.ts`.
  - Apply note: `withOwnEmoji` takes chips, so the wish is drawn on the bars of the finished view. The reader's name comes from `useOwnName`.
- [x] 4.3 Create `apps/native/src/feed/data/useFeed.ts`, which wires the reads, the mark and the saves. `useWishes.ts` beside it holds the wanted emoji and their saves. Nothing imports it before #1578, so both carry a `fallow-ignore-file` with that reason, which #1578 removes.
- [x] 4.4 `apps/native/AGENTS.md` names the folder, in the entry about `src/feed/`.

## 5. Checks

- [x] 5.1 On the Pixel with real data, through a temporary page that is not committed: `loadOlder` to the end, a start without a connection. On the same page measure the first read and the reads during a sync.
  - Measured in the development build, reads only: 50 events take 70 ms (250 ms right after the start), mapping them 5 ms. A page grows to the end of the device's events (`cut`), and a start without a connection shows the stored entries.
  - A sync drew the same entries 8 times. With `rowComparator` and the entries held by hand it is 2 times. Drawing the first screen takes 1.2 s in this build: #1578 measures it in one without development checks.
- [x] 5.2 Drive the web app at 375x667 and 1280x800: the feed, "Load older", and the page of a file (`/f/[id]`), because their imports change.
- [x] 5.3 File the follow-up with `npm run issues:followup`: read events below the horizon from the server (#1616).
- [x] 5.4 Prettier, eslint, the tests and typechecks of the three packages, `lint:unused`, `lint:duplication`, `lint:health`. The web's database tests that read these statements run through `ci/local.sh test`.

Test first, each seen red: `personName`, the mapper, `saveReaction`, `markFeedSeen`, the window's rules and `feed.ts`. The hook has no test, task 5.1 drives it. To remove first: nothing beyond what moves out of `eventRows.ts` and the web's `mapper.ts`.

## Discovered

- [x] `inbox.server.test.ts` and `reaction/write/mutators.server.test.ts` use the same seeded user, and the first one clears that user's inbox. The new test file shifted the order, so that they met. The inbox test now runs alone (`SERIAL_TESTS`).
- [ ] [later] #1578 The saving is tested, but not tried on a phone, because it writes to a shared database: the first mark, a new event, `acknowledge`, a double tap on a reaction and the read after it. #1578 tries them on the finished page.
