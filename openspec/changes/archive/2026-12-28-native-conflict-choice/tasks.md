# Tasks

## 1. The parts

- [x] 1.1 Create `apps/native/src/forms/conflict/conflictWords.ts` with its test, written first and seen red: the
      line for a name, for the person themself and without a name (gone, and still on its way), with and without a time, and the label of the
      other version
- [x] 1.2 Modify `apps/native/src/profile/Avatar.tsx`: `name: null` shows the `user` icon. A story for it
- [x] 1.3 Modify `ChoiceField` (`apps/native/src/forms/fields/choice/`, both systems): `above`, `disabled`, one
      line for an option's label, and Android's
      box in a group with other fields. A story for off; the box shows in the stories of 1.4
- [x] 1.4 Create `apps/native/src/forms/conflict/ConflictField.tsx` and `ConflictAuthor.tsx` with its Android file, and
      stories below a text field: on Mine, on Theirs, not ready, by the person themself, without a time, without a name, with a name still on its
      way, a long name. The lines about fields, groups and `Avatar` in `apps/native/AGENTS.md` name it
- [x] 1.5 Modify `TextField` (both systems): `version`, whose change fades the text over to the new `value`, with `useVersion.ts`
      beside `useField.ts` in `fields/text/typing/`. The stories show two conflicts, each in its own group, and the form's line above them

## 2. Verification

- [x] 2.1 The stories on iPhone and Android: light and dark, large text, landscape, reduced motion, a recording of the switch. On
      iPhone also German and tablet width. Not checked: foldable widths, German on Android, and what VoiceOver and TalkBack
      say. The screen readers follow with the first form that shows the choice
- [x] 2.2 prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health` over the touched paths
- [x] 2.3 The review loop ends on a clean round
