# Tasks

Each test runs in the library first and fails there before its module exists. "The library passes" means its tests and
`npm run check`: the tests alone do not see a missing type.

## 1. Move the parts

- [x] 1.1 `entities/feed/event/object.ts` with a new test (each of the six columns, an empty row, a send, a removal from
      an ascent). The library passes.
- [x] 1.2 `entities/feed/reaction/chips.ts` with the `withOwnEmoji` tests and a new one for `reactionChips` (order,
      count, own). The library passes.
- [x] 1.3 `entities/logbook/ascent/accolade.ts` with the `parseAccolade` half of `accolade.test.ts`. The library passes.
- [x] 1.4 The web app's typecheck is seen red with a verb taken out of the shared list, and with a column misspelled in
      it.
- [x] 1.5 Every importer in `apps/web` names the library, and the moved code is gone from the web. A search for the moved names in the old files finds
      nothing, the comment in `seed-volume.ts` names the new place, and the web app's typecheck passes.

## 2. Verification

- [x] 2.1 prettier, eslint, the shared tests, the web's browser tests with an unchanged case snapshot, typecheck of the
      web app, the library and the native app, `lint:duplication`, `lint:unused`, `lint:health`.
- [x] 2.2 The server tests of the reactions, the notifications, the digest, the event writers and the ascents pass on a
      throwaway database (`ci/local.sh`).
- [x] 2.3 `migrate-accolades.ts` still finds its imports. The typecheck shows it. It cannot start on its own: the failure
      logging of `accolade.server.ts` needs `$env`, before this change too. It ran once, and nothing calls it.
- [x] 2.4 The web feed at 375x667 and 1280x800: a reaction is added, changed and removed, and an ascent shows its claim.
