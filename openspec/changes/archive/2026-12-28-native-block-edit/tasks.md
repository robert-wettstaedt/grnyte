# Tasks

Native paths are under `apps/native/src/`.

## 1. The shared parts

- [x] 1.1 Create `forms/edit/edited.ts`, `EditContext.ts`, `EditSteps.tsx`, `EditFields.tsx`, `EditScreen.tsx` and `EditDescription.tsx`
      from the area's modules, and move `AreaFields.stories.tsx` to `EditFields.stories.tsx` with a story for an optional, empty name.
  - Apply note: one step with 1.2, or `stories.test.ts` is red in between. One more story: a conflict of which one name is empty.
- [x] 1.2 Modify `areas/form/` to use them: `AreaSteps` and `AreaScreen` fill them in, `AreaContext`, `AreaForm`, `AreaFields` and
      `AreaDescription` go, `device/saveArea.ts` takes `replaced` from `edited.ts`. Modify its description route and `stories.test.ts`. Verify:
      `editedArea.test.ts` and `saveArea.test.ts` stay green with changed imports only, and typecheck.

## 2. The block's form

- [x] 2.1 Create `blocks/form/device/editedBlock.ts`, test first and seen red: found by number and by uuid, without a name, unknown,
      waiting for the server's copy, and not waiting while an edit is queued or the device is offline.
- [x] 2.2 Create `blocks/form/device/saveBlock.ts`, test first and seen red: only the changed field in `was`, no pin named and the device's
      pin unchanged, a block without a name that keeps none, a name emptied, nothing changed, a block not uploaded yet, a block that is gone.
  - Apply note: the spec gets the scenarios the area's has beside these: description removed, opened again right after a refusal, page left
    without confirming, block gone while the form is open. In comments and test names it is the "location"; `pin` is only the key in `was`.
- [x] 2.3 Create `blocks/form/BlockSteps.tsx`, `BlockScreen.tsx` and `app/(modals)/blocks/[id]/edit/`, and modify `stories.test.ts` and
      `start/links.test.ts`, the latter seen red. Verify by link: the form, an unknown block, a reader without the right.
- [x] 2.4 Modify `map/place/body/data/details.ts` (the query's test first and seen red) and `PlaceMenu.tsx`: the menu for blocks. Verify: with and
      without edit rights, what the menu offers; "Edit" opens the form, another entry says "not built yet".
- [x] 2.5 Texts: every key exists in both languages. Verify: no new key in `packages/shared/messages/`.
- [x] 2.6 Modify `apps/native/AGENTS.md`: `src/forms/edit/`, `src/areas/form/` and `src/blocks/form/`.
  - Apply note: also the line on edit forms that points to the area's, and the comments on `PlaceMenu` and `Details.owner`.
- [x] 2.7 Record on the block mutators that native builds call `update`. Verify: worded as the area's note, and `blocks` in
      `schema.ts` already says that they read every column.

## 3. Check the page

- [x] 3.1 A first look at the form and the menu on iPhone and Android, shown to the maintainer before the review.
- [x] 3.2 On a throwaway stack: an edit made offline shows at once and reaches the server, the block's pin is unchanged, a block without a
      name keeps none after a new description, and another member's change of the same name brings the choice.
- [x] 3.3 The place's sheet: on iPhone it leaves, the form comes, and after Cancel, Save and a swipe the block is back at its height. The
      area's form opens, saves and closes as before.
- [x] 3.4 Both systems: phone and tablet, portrait and landscape with a screenshot of each, dark, German, smallest and largest text,
      accessibility tree and TalkBack. Android: phone only.
- [x] 3.5 A recording of menu, form, description page and save on both systems, with reduced motion too.
- [x] 3.6 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for both systems.
