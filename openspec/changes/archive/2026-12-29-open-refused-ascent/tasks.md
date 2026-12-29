# Tasks

Native paths are under `apps/native/src/`. Each test is seen red first.

## 1. The notice

- [x] 1.1 Create `ui/refusals/openHref.ts` with `openHref.test.ts`: the address of a refused new ascent and of a refused edit with `restore`, and none for another kind of write or without `href`. Verify: the test.
- [x] 1.2 Modify `ui/refusals/RefusalCard.tsx` and its stories: `onOpen`, the order of the buttons, and when Share shows. Stories for a new ascent, one with a write behind it, an edit, and an ascent whose route is gone. Verify: the stories on iOS, the same states in the app on Android.
- [x] 1.3 Modify `ui/refusals/refusals.tsx`: Open, and the slide out when a form opens. Verify: in the app, in 4.3.

## 2. What a form opens with

- [x] 2.1 Create `forms/refused/discarded.ts` with `discarded.test.ts`, and modify `ui/refusals/refusals.tsx` to use it in place of its state. Verify: the test, and Discard with Undo in the app in 4.2.
- [x] 2.2 Create `forms/refused/reason.ts` with `reason.test.ts`: conflicts, a field of the form, another field, no field. Verify: the test.
- [x] 2.3 Modify `forms/refused/keptRefusal.ts`: `keptEdit`, and `saveAgain` without a refusal. Verify: in `ascents/form/device/opened.test.ts`, an edit is found by its ascent and by its id among two, none of another ascent, and none that is discarded until its Undo; also once the route is gone.
- [x] 2.4 Create `ascents/form/device/opened.ts` with `opened.test.ts`: a route alone, with a refused ascent, with an unknown id; an ascent alone, with a refused edit by id and without; missing rows; `undefined` while the server's copy is on its way. The comment in `forms/row/useFormRow.ts` allows a read made once in state. Verify: the test.
- [x] 2.5 Create `forms/refused/useReopened.ts`: the reason at a field until the first save, always the same object. Verify: typecheck, and in the app in 4.2.
- [x] 2.6 Modify `auth/api.ts`, `forms/useFormCheck.ts`, `forms/fields/check/useCheck.ts` and `tellRefusal.android.ts` beside it: a `known` refusal is marked without a vibration or a dialog, and a screen reader reads it out on both systems. Verify: `useFormCheck.test.ts` where it can say so, and in the app in 4.2 on Android.

## 3. The two forms

- [x] 3.1 Modify `forms/edit/useEditForm.ts`: with `refused`, leaving asks only after a change. Verify: typecheck, and in the app in 4.2.
- [x] 3.2 Modify `ascents/form/AscentSteps.tsx`: opens with the refused ascent, saves under its uuid through `saveAgain`. Verify: typecheck, and in the app in 4.2.
- [x] 3.3 Modify `ascents/form/AscentEditSteps.tsx`: opens with the refused edit, saves through `saveAgain`. Verify: typecheck, and in the app in 4.2.
- [x] 3.4 Modify `apps/native/AGENTS.md` and `ui/README.md`: Open on the notice, and what a form does to take a refusal. Verify: both name `openHref`.
- [x] 3.5 Texts: every key exists in both languages. Verify: no new key in `packages/shared/messages/`.

## 4. Check in the app

- [x] 4.1 A first look on iPhone and Android with the list of differences to the web app, shown to the maintainer before the review.
- [x] 4.2 On a throwaway stack: a refused new ascent and a refused edit, each opened, left without and with a change, and saved, online and offline; an edit waiting behind a refused ascent; a conflict with its choice; "Edit" on the row; a normal new ascent beside a kept one; a route that is gone; a refusal that names a field, on Android without a dialog; Discard and then "Edit" while Undo is open; Open while a place is open on the iPhone. The database has each ascent once.
- [x] 4.3 A recording of Open, leaving and saving on both systems, with reduced motion too: the notice slides out, and does not show for an instant after a save.
- [x] 4.4 Both systems: phone and tablet, portrait and landscape with a screenshot of each, dark, German, smallest and largest text, accessibility tree and TalkBack. Android: phone only.
- [x] 4.5 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for both systems.
