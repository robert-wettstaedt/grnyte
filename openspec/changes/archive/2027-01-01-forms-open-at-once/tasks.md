# Tasks

## 1. Measure before

- [x] 1.1 Run the scratch harness of design "Measurement" in a release build on the iOS Simulator; the module and its results go into a comment on the issue, without addresses, and the numbers into `design.md`, "Measured"

## 2. Remember refusals (`packages/shared`)

- [x] 2.1 Red: tests in `src/queue/queue.refused.server.test.ts` for a refused edit, one refused unsent behind it, a refused move and a refused create naming their rows, an accepted one naming none, and the names still there after `reopen()`
- [x] 2.2 Add `refused_rows` to `src/powersync/localTables.ts` and write it in `end()`; 2.1 is green
- [x] 2.3 Red, then build: `writeEdit` of a row that is no longer pending clears both spellings, of a pending row keeps them; `enqueue` of a create clears every spelling of its uuid

## 3. Open after an accepted save (`apps/native`)

- [x] 3.1 Red: `serverCopy.test.ts` and the `edited*.test.ts` of area, block, route and ascent open after an accepted save and an accepted create, wait after a refused one, and after an accepted one behind it
- [x] 3.2 `awaitsServer` asks the queue, then `refused_rows`; 3.1 is green
- [x] 3.3 The native half of design D3: saving the same field twice replaces what the server stored from the first save, per kind of value
  - Apply note: the expected value is the stored one as the form reads it. An emptied text is NULL on the server and `''` in the form, which the server's compare treats alike.
- [x] 3.4 The server half of design D3 in the save tests of `apps/web`, where no existing test saves that kind of value twice

## 4. Forms without invented values (`apps/native`)

- [x] 4.1 Red (except "Move on the map", which waits already): the test of design D4 that opens each form before its row is there: no values, no save, then the row's values
- [x] 4.2 `useEditForm` and the three contexts: values only with `ready`; remove `NOTHING` and the empty strings; adapt "opens before its row is read" in `useEditForm.test.ts`; 4.1 is green
- [x] 4.3 The later pages and the block's map page draw nothing without values; `npm run check` passes

## 5. Verify

- [x] 5.1 Update the intent entry in `CONTEXT.md` and the form rules in `apps/native/.claude/rules/forms.md`
- [x] 5.2 Measure again in a release build with the same harness, write the numbers under "Measured", then revert `app.config.ts`, `metro.config.js` and `src/app/_layout.tsx` and delete `src/measure.ts`
- [x] 5.3 Prettier, eslint, vitest for `shared`, `native` and the web server tests touched, typecheck of all three, `lint:unused`, `lint:duplication`, `lint:health`
- [x] 5.4 Drive on iPhone and the Android phone: save and edit again for each form, a refused edit, offline
