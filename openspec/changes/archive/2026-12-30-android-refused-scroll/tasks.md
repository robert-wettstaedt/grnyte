# Tasks

Paths are under `apps/native/src/`.

## 1. The form scrolls

- [x] 1.1 Create `forms/fields/check/rows.test.ts`, first and seen red, for `distanceTo`: a row above, below and in view, one at either
      edge of the padding, one higher than the page. Then create `rows.android.ts` with it, `RowsContext` and `useRow`. Verify: the test is green.
- [x] 1.2 Modify `TextField.android.tsx`, `FieldRow.android.tsx`, `OpensField.android.tsx`, `AscentTypeField.android.tsx` and
      `LocationRow.android.tsx`: each puts `useRow` on its outermost view. Verify: typecheck.
- [x] 1.3 Modify `forms/story.harness.tsx`: the long form of the story `Refused` gets an `AscentTypeField`, the field of the report. Verify: it
      shows in the story. - Apply note: `type` is the name of the menu there, so the field gets a name and a button of its own.
- [x] 1.4 Modify `forms/FormBody.android.tsx`: it provides the map and scrolls to `target`. Correct the comment on `target` in
      `forms/actions/bar.ts`. Verify: in the story `Refused` of `forms/FormBody.stories.tsx` each kind of field comes into view on an Android phone.

## 2. No dialog for a field

- [x] 2.1 Modify `forms/fields/check/useCheck.ts` to announce the field itself, delete `tellRefusal.ts` and `tellRefusal.android.ts`, and take
      `field` out of `forms/showRefusal.ts` and `message` out of `notify` (`ui/confirm/confirm.ts`, `ConfirmDialog.android.tsx`). `forms/useFormCheck.test.ts` holds the behaviour already and stays green. Verify: with the
      announcement taken out, its tests go red.
- [x] 2.2 Add to `forms/useFormCheck.test.ts`, first and seen red: a press with an empty field without focus is said once on Android, with the
      field's name, and as before on the iPhone. The mock of `react-native` gets a `Platform`. Then modify `forms/useFormCheck.ts`. Verify: green.
- [x] 2.3 Modify `apps/native/AGENTS.md`: "Forms" no longer sends a field to a dialog on Android, and a new kind of row needs `useRow` there as it
      needs `id` on the iPhone. Texts: no new key.

## 3. Check it

- [x] 3.1 A recording of the empty ascent form saved on the Android phone, and of the story, shown to the maintainer before the review.
- [x] 3.2 Android phone, in the story: a field at the top, in the middle and at the end, and each kind without a keyboard. Keyboard open and
      closed before the press. Portrait and landscape. Reduced motion. Largest text. Refused twice. A row in view does not move. Another field
      tapped right after the refusal stays in view, one without a keyboard too. After scrolling away and closing the keyboard, the form stays. The
      ascent type in landscape with the largest text shows its error. Only the light theme and English: nothing is drawn anew. - Apply note: tap a field without a keyboard later than 500 ms after the refusal. Until then the form scrolls once more, as on the iPhone. A field that is typed in: 700 ms after it took the focus.
- [x] 3.3 Android phone, in the app: an empty ascent, saved from the top and from the end of the form, and a route with a value that is refused. A
      sign-in page with an empty field, whose action is pinned.
- [x] 3.4 TalkBack: the field and its error are said once, for a field without focus and for one with it.
- [x] 3.5 iPhone, in the story: a field with and one without a keyboard still come into view, without a dialog.
- [x] 3.6 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for
      both systems.

## Discovered

- [x] [blocks-PR] The location row on Android turned red without its error: a slot that `ListItem` gets later never shows. The row is drawn anew
      when its note comes.
- [x] [blocks-PR] On a phone on its side the keyboard covered the error of a field that is typed in. The form scrolls once more after it opened,
      and not for the keyboard of a page opened later.
