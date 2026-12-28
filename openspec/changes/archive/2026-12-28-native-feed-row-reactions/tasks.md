# Tasks

## 1. The rule

- [x] 1.1 Test first: create `packages/shared/src/entities/feed/event/card/joinBars.test.ts` (one set from two events of a row, a person who gave the same emoji twice, people without an account any more, comments added up, the reader's own on the second event, a row of its own beside it, a card without rows). Then create `joinBars.ts`.
- [x] 1.2 Test first: in `apps/native/src/feed/card/view.test.ts`, a route that was added and edited has one set. Then modify `view.ts`.

## 2. Saving

- [x] 2.1 Test first: in `apps/native/src/feed/data/save.test.ts`, an emoji held on the row's second event is cleared when another one is chosen and when it is taken back. Then modify `save.ts`, `useWishes.ts` and `useFeed.ts`.

## 3. The rows

- [x] 3.1 Remove `RowBars.tsx` with its story, and `others` from `RowsEntry.tsx`, `Climb.tsx` and `PlaceItem.tsx`. The stories use `viewOf`, so `ReactionsBehind` shows one set.

## 4. Verification

- [x] 4.1 Prettier, eslint, shared and native tests and typecheck, the web's feed tests, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.2 `/grnyte-verify-native`: the stories with a second event on iPhone and Android, reacting, changing and taking back, recorded, with reduced motion too.

## Discovered
