# Tasks

## 1. Read the numbers

- [x] 1.1 Create `src/profile/numbers.ts`, test first on `deviceDatabase`: `OWN_NUMBERS_SQL` counts a route once,
      leaves out attempts, other people's ascents and ascents whose route is not on the device, counts a send without
      a grade and a pending one, and answers 0 and null without rows.
- [x] 1.2 In the same module, test first: `stateOf(status)` answers `known`, `arriving` or `unavailable`, with a case
      for a first start without a failed download, for a retry offline, and for one stream of the two missing.
- [x] 1.3 Create `src/profile/contributions.ts`, test first over a fake `api`: it sends `users.nid` (not the
      account's id) with the session's token, and answers `undefined` without a session or on a refusal. Wire it in
      `src/sync/native.ts`.
- [x] 1.4 Create `src/profile/useNumbers.ts`: each number as a value, `arriving` or `unavailable`, by decisions 3 and 4. - Apply note: it also asks when `users.nid` becomes known, since a new account can open the tab before its row
      has synced. Without an id contributions are arriving.
- [x] 1.5 The debug line. The note on the `users/contribution-count` entry in `v1.ts` that no released build calls it
      yet and the first one with a profile page is its first, as the push routes have it.
- [x] 1.6 On a simulator: the line equals the web profile of the same account.
- [x] 1.7 On a simulator: offline after a sync, the first two stay and contributions are unavailable after a restart.
      When the connection returns, contributions appear without a touch. During a first sync no 0 shows before the
      number.
- [x] 1.8 `src/profile/` in the layout of `apps/native/AGENTS.md`. Prettier, eslint, vitest, the typecheck,
      `lint:unused`, `lint:duplication`, `lint:health`.
