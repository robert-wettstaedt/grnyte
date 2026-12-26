# Tasks

Each moved test runs in the library first and fails there before its module exists. "The library passes" means its tests
and `npm run check`: the tests alone do not see a missing type.

## 1. What an event is

- [x] 1.1 `i18n/messages.ts` and `media/word.ts`, the word with a test. The library passes.
- [x] 1.2 `item.ts` with `CardEntity`, and `grouping.ts` with its test and the event builder. The library passes.

## 2. What a card says

- [x] 2.1 `card/line.ts` with a first test (one line per change, the refined verbs, a stored text), `card/verbs.ts` with
      the part of its test that moves, `entity.ts` with its test, and the line builder without `group()`. The library
      passes.
- [x] 2.2 `card/cardView.ts` without the change views, with its test and the builder's `group()`. The library passes.
- [x] 2.3 `card/card.ts` with its test. The library passes.

## 3. The web on top

- [x] 3.1 The web's `card.ts` adds the changes and the name to the shared card, and `change/change.ts` names the
      library. Its test is seen red for each: the changes of an edit, none for an import whose newest event is a rename,
      and the name of an unnamed route.
- [x] 3.2 The feed's own files (`feed/event`) name the library and the moved ones are gone. The two tests of the
      catalogue that stay have a file on the web. The tests in `feed/event` pass with an unchanged snapshot.
- [x] 3.3 The digest, the notifications, the reactions, `edit.server.ts`, the entity row and the route name the library.
      The snapshot of all cases is unchanged and the web app's typecheck passes.
- [x] 3.4 `packages/shared/AGENTS.md` and `CONTEXT.md` (where the event vocabulary lives, change kind, entity ref) name
      the new places. The web's Stryker config loses its entry and the shared package gets one of its own. A search
      for the old paths of `line`, `verbs`, `cardView` and `grouping` finds nothing.
  - Apply note: if `lint:unused` reports the new Stryker config, list it under `entry` in `.fallowrc.jsonc` and add that
    file to `x-paths`.

## 4. Verification

- [x] 4.1 prettier, eslint, the shared and the web's browser tests, typecheck of the web app, the library and the native
      app, `lint:duplication`, `lint:unused`, `lint:health`.
- [x] 4.2 The server tests of the digest, the notifications, the event writers and the files pass on a throwaway
      database.
- [x] 4.3 The shared mutation run gets past its first test run with `--mutate` on `cardView.ts`.
- [x] 4.4 The native app's bundle builds with an import of the shared card, given an entity with the app's own media
      type. The import is then taken out again.
- [x] 4.5 Storybook's case wall and the web feed at 375x667 and 1280x800 look as before.
