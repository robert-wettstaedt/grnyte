# Tasks

Native paths are under `apps/native/src/`. Each new test is seen red first.

## 1. The fault

- [x] 1.1 Reproduce it on a throwaway stack with two people, before any change: a route with the grade in conflict, and the description, a tag and a first ascensionist changed by the other. Verify: a screenshot of the form after the refusal, with the old values.

## 2. The rule

- [x] 2.1 Create `packages/shared/src/forms/takeOver.ts` with `takeOver` and the type `Lists`, which `forms/refused/restored.ts` and `withRefused.ts` then import. Verify by test in `takeOver.test.ts`: an unchanged field; one with a space typed at its end; a changed one; one changed by both; a field that stays; an unknown field; a list with additions and removals on both sides; first ascensionists by `climberKey`; applied twice.

## 3. Fields

- [x] 3.1 Modify `forms/fields/check/fieldProps.ts`, `text/field.ts`, `text/TextField.tsx`, `text/TextField.android.tsx`, `page/page.ts`, `page/usePageField.ts`, `number/number.ts`: `conflicting` says "None", `version` only fades. The field lists `forms/edit/EditFields.tsx`, `route/form/RouteFields.tsx` and `ascents/form/AscentFields.tsx` pass `conflicting`. Verify: `usePageField.test.ts` with an empty new version that is no conflict, and typecheck. The stories with an empty version get `conflicting`.
- [x] 3.2 Modify `forms/fields/tags/TagsField.tsx` and `forms/fields/firstAscensionists/FirstAscensionistsField.tsx`: take a `version` and pass it on. Verify: typecheck, and the fade in 5.2.
- [x] 3.3 Move `forms/edit/useEditForm.ts` to `forms/edit/state/` and create `forms/edit/state/entering.ts`: `EnteringContext`, `useEntering` and the one name with the focus. Verify by test in `entering.test.ts`: reported while on, taken back when off and when the field goes, nothing without a form; a name cleared only by its own field, in both orders; cleared as the keyboard closes on iOS, not on Android.
- [x] 3.4 Call `useEntering` in `forms/fields/page/TextStep.tsx`, `route/form/steps/RouteTags.tsx`, `route/form/steps/RouteFirstAscensionists.tsx`, `blocks/form/location/LocationStep.tsx`, `forms/fields/tapped/sheet/useSheet.ts`, `forms/fields/tapped/date/RequiredDate.android.tsx` and `blocks/form/location/section/useCurrentSpot.ts`, there from the press on. `forms/fields/text/typing/useField.ts` tells its focus, from `onFocusChange` and when the field goes. Verify by test for `useField` and `useSheet` in their existing tests; the others in 5.3.
- [x] 3.5 Modify `forms/fields/number/useNumber.ts`: a number that is left reports nothing once the form holds another one than it was last told, by typing or by minus and plus. Verify by test in `useNumber.test.ts`: the form's number changes while the sheet closes, and stays, untouched and typed back; a last key left out by iOS is still told.

## 4. The forms

- [x] 4.1 Create `forms/edit/state/taken.ts`: the next opened values, seed, counts and values, or nothing. Verify by test in `taken.test.ts`: a count goes up only for a field that moves, an order alone moves nothing, the opened values move along.
- [x] 4.2 Modify `forms/edit/state/useEditForm.ts`: apply it, answer `versions` and the context's value. `FieldConflict.version` goes first, with its test. `forms/conflict/choices.ts` loses `version` and `useConflicts.ts` answers the picks. `EditFields.tsx`, `EditScreen.tsx`, `RouteFields.tsx`, `RouteScreen.tsx`, `AscentFields.tsx`, `AscentScreen.tsx` and `AscentContext.ts` hand `versions` over; the story harness of `forms/conflict/` answers them too; `EditSteps.tsx`, `RouteSteps.tsx` and `AscentEditSteps.tsx` give the context. `RouteSteps.tsx` names its lists, shared with `route/form/device/openedRoute.ts`. Verify by test in a new `useEditForm.test.ts` (jsdom, device and save mocked): opens without a row and gets it; nothing without a conflict; taken over after one; not a field that is being entered, but the others; such a list merged with what its page hands over; no question on leaving a reopened edit.
- [x] 4.3 Modify `forms/edit/EditFields.tsx`: `moves` for any conflict, the location's too. Verify: a block with its location in conflict and a new description, on Android in 5.3.
- [x] 4.4 Test on a device database in `route/form/device/openedRoute.test.ts`: after a conflict in the grade the save that follows sends lists and seeds that keep the other member's tag, first ascensionist and description, for adding and for removing.
- [x] 4.5 Modify `apps/native/AGENTS.md`: what `useEditForm` takes over, `useEntering`, and `version` against `conflicting`. No new text: no key changes.

## 5. Check in the app

- [x] 5.1 The case of 1.1 with the fix, on iPhone and Android, and an area with its name in conflict and its description changed by the other. Each saved and checked in the database (the area on iPhone; on Android it was seen but not saved).
- [x] 5.2 A recording on both systems of the values being taken over, with reduced motion too.
- [x] 5.3 While the copy arrives: the tags page and the description page open; the name tapped again right after the refusal; a name scrolled out of view with the focus and the keyboard dragged closed, on iPhone, before the save and after the refusal; the humidity's sheet open and closed again; Android's calendar open; a position asked for, with the question for access. And a block with its location in conflict and a new description.
- [x] 5.4 Over the touched paths: prettier, eslint, vitest in `shared` and `native`, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for both systems. No web screen changes, so the browser sizes do not apply.

## Discovered

- [x] iPhone's list gives a row no new height for its text while the choice slides in, so a longer text was cut off. `forms/edit/state/useRested.ts`: the values are taken over 0.8 seconds after the choice, once the rows stand still, at the largest text size too. Verify: `useEditForm.test.ts`, and the recording on iPhone.
- [x] A shorter text slid in over its label on iPhone. `geometryGroup` in `forms/fields/page/PageField.tsx`. Verify: the recording on iPhone.
- [x] A page's text was taken over without a fade on Android: the hidden texts that hold the height came before it, and Compose knows a child by its place. They come after it in `forms/fields/page/PageField.android.tsx`. Verify: the recording on Android.
