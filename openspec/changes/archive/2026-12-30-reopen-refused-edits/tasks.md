# Tasks

Native paths are under `apps/native/src/`. Each new test is seen red first.

Tested through: the shared rules (`was.test.ts`), what a form starts with (`restored.test.ts`), and read, save and notice on a device database
(`refusedAscent.test.ts`, `withRefused.test.ts`, `openedRoute.test.ts`). The hook and the pages have no runner and are driven in 5.2.

Removed before anything is added: `refusedEdit` and the args loop in it, the saving and the reason in `AscentEditSteps`, and the copy of the fields at the
end of `readEditedArea`. Nothing else that these files hold is unused.

## 1. Shared rules

- [x] 1.1 Move `restoreList` from `apps/web/src/lib/components/forms/seed/was.ts` to `packages/shared/src/forms/was.ts`, and import it from there in `apps/web/src/lib/entities/guidebook/route/form/editSeed.ts`. Verify: new cases in `packages/shared/src/forms/was.test.ts` (an entry someone else added stays, an own removal is applied, two writes that add and take off the same entry), and the web's test of the route edit page (`apps/web/src/routes/(app)/routes/[id]/edit/page.svelte.test.ts`) passes unchanged.
- [x] 1.2 Modify `beforeWrites` there: build it on an exported `undone`, compare with an exported `differs`, and take back a field that is `undefined` on the device. Verify: `was.test.ts`, the existing cases unchanged, new ones for the unknown field and for a location that differs from the refused one, and one that lays `undone` on a list with `restoreList`.

## 2. What an edit form opens with

- [x] 2.1 Modify `forms/refused/restored.ts`: `lists`, the unknown field, and `differs`. Verify by test in `restored.test.ts`: a list with the server's copy there and on a `pending` row; an unknown field is seeded from the oldest write and its choice has no `theirs`; another location on a `pending` row stays the seed and is `theirs`.
- [x] 2.1b Modify `restored`: a choice for each field that changed since and that the refusal does not name (design 2b). Verify by test in `restored.test.ts` and, for two refused edits of an area, in `withRefused.test.ts`.
- [x] 2.2 Create `forms/refused/withRefused.ts`, and make `readAscentEdit` in `ascents/form/device/opened.ts` a call of it. Remove `refusedEdit` from `refusedAscent.ts`; its tests read through `readAscentEdit`. Verify: `opened.test.ts` unchanged, `refusedAscent.test.ts` with the same expectations.
- [x] 2.3 Modify `forms/edit/useEditForm.ts`: takes `refused` whole, saves through `saveAgain`, shows the reason. `ascents/form/AscentEditSteps.tsx` loses both. Verify: typecheck, and a refused ascent edit opened and saved in the app in 5.2.

## 3. The three forms

- [x] 3.1 Modify `forms/edit/edited.ts` (queued args as form values), `forms/edit/EditSteps.tsx` (the write's name, `restore`), `areas/form/AreaSteps.tsx`, `areas/form/device/editedArea.ts` with its test (the whole row) and `blocks/form/BlockSteps.tsx`. Verify by test in `edited.test.ts` for the args, and on a device database in a new `forms/refused/withRefused.test.ts`: an area's name and description from two refused edits; a block's location moved, removed, first set, and refused while the present one is not on the device; each saved again, with what is queued and the notice gone; none after Discard; a refused edit named by the uuid of a block that was made offline.
- [x] 3.2 Modify `route/form/device/values.ts` (the reverse of `texts`) and `route/form/RouteSteps.tsx`, and create `route/form/device/openedRoute.ts` for the read. Verify by test in `openedRoute.test.ts` on a device database: every field comes back; cleared ones come back cleared; somebody else's tag and first ascensionist that arrive after the refusal are kept by the save that follows; an own removal is sent; a save before the server's copy came sends the lists again; a conflict in the grade has its choice while the tags show the own change; an added tag that the region has removed is left out, with the server's copy there and on a `pending` row.

## 4. The way in

- [x] 4.1 Modify `ui/refusals/openHref.ts` and `openHref.test.ts`: the three writes, none without `href`, none for an edit refused with `form_noPermission`, bare or as `formError` wraps it, and still one for a new ascent refused so. `sync/refusal.ts` exports the code of a message for it. Add a story of a refused route edit with Open to `RefusalCard.stories.tsx`. Verify: the test, and the story on iOS.
- [x] 4.2 Modify `apps/native/AGENTS.md`: `withRefused` and what `useEditForm` does with it. No new text: every key exists. Verify: the paragraph on `src/forms/refused/` names both.

## 5. Check in the app

- [x] 5.1 A first look on iPhone and Android, with the list of differences to the web app, shown to the owner before the review.
- [x] 5.2 On a throwaway stack: a refused edit of an area, a block and a route, each opened from the notice and with "Edit", left without and with a change, corrected and saved, online and offline; a conflict with its choice; a deleted place; a taken name; another member's tag and first ascensionist kept in the database; a refused ascent edit as before. The web app only imports the moved function from its new place: its route page test covers that.
- [x] 5.3 A recording on both systems of the notice leaving, coming back, and gone after a save, with reduced motion too.
- [x] 5.4 Phone and tablet, portrait and landscape with a screenshot of each, dark, German, smallest and largest text, accessibility tree. Android: phone only, with TalkBack.
- [x] 5.5 Over the touched paths: prettier, eslint, vitest in `shared` and `native` (the web's `browser` project runs in CI), typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for both systems.

## Discovered

- [ ] [later] #1931 At the largest text size a toast with an action breaks its words.
