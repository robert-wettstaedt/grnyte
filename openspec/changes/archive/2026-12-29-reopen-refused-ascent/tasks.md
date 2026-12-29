# Tasks

Each new test is seen red first. Tests of `src/forms/refused/` and of the ascents run on a device database (`deviceDatabase`).

## 1. Shared rules

- [x] 1.1 Move `restoreFields` and `RefusedWrite` to `packages/shared/src/forms/was.ts` and import them from there in the web app; `restoreList` and `fieldEdit` stay. Verify: new tests in `was.test.ts` (the newest write wins, a field no write names keeps the device's value, a removed value comes back as removed), and the web's page tests of the four edit forms still pass.
- [x] 1.2 Add `beforeWrites` beside it. Verify by test: a field changed twice gets the value the oldest write replaced, other fields stay, and so does a field that no longer shows the refused value.

## 2. Native, every form

- [x] 2.1 Create `src/forms/refused/restored.ts`. Verify by test: with the server's copy there, a conflict knows both versions and the seed is the row; on a `pending` row, the seed is what the first write replaced, a choice's `was` is that value and the other version is not known.
- [x] 2.2 `useConflicts` and `useEditForm` take `choices` and `values`, also after the first render; `Choice` gets `offline`, which `lineOf` reads. Verify: `choices.test.ts` for the line, typecheck, and the existing forms pass nothing.
- [x] 2.3 Add `replaceRefusal` to `packages/shared/src/queue/queue.ts`. Verify by test: what waited on the old refusal stands under the new one, and the old one is gone.
- [x] 2.4 `onStored` in `saveQueued.ts` passes the id of the write. Verify by test.
- [x] 2.5 Create `src/forms/refused/keptRefusal.ts` with `keptRefusal` and `saveAgain`. Verify by test: each row of the table in design decision 3, for a create with an edit that waited on it and with the queue's own uploader for the refusals; a refusal of another mutator is not found.

## 3. Native, ascents

- [x] 3.1 Create `src/ascents/form/device/refusedAscent.ts`: `refusedAscent` and `refusedEdit`. Verify by test the issue's three points: a refused create saved again makes one ascent, its notice is gone and an edit that waited on it is queued after it; a refused edit saved again sends only what differs from the row; several refused edits of one ascent open as one. Also a removed grade, and a refused edit saved again offline before the server's copy came, also with a newer edit of another field queued, and with the other person's version already synced below that newer edit.

## 4. Wrap up

- [x] 4.1 Name the new modules in `apps/native/AGENTS.md`.
- [x] 4.2 Write the follow-up issue for the web app's gap (design decision 2) with `npm run issues:followup`. Comment on #1803: which functions to call, and that the form waits for the row and the refusal.
- [x] 4.3 Over the touched paths: prettier, eslint, vitest in `shared`, `native` and the web's `browser` project, typecheck, `lint:unused`, `lint:duplication`, `lint:health`. No screen changes, so nothing is driven.
