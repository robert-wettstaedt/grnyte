# Tasks

## 1. The rules and the hook

- [x] 1.1 Create `apps/native/src/forms/conflict/choices.ts` with `choices.test.ts`, one rule at a time, each seen red: a refusal starts on the
      own version, there and back keeps the own text, typing over theirs, typing exactly theirs and then "Mine", a change before
      theirs arrived, a third save in between is not what `seedPast` names, theirs chosen sends nothing (through
      `replaced`), a second refusal keeps `picks` and drops `theirs`, typing leaves `picks` alone
  - Apply note: `arrived` takes no version equal to the value the refused save named as replaced: that is the row from before the save, which the watched query can still hold.
- [x] 1.2 Modify `apps/native/src/forms/actions/useQueuedSave.ts`: `onConflicts`, with the haptics. Seen in 3.1; the ascent form, which passes
      none, still shows a refusal at its field (`saveQueued.test.ts` stays green)
  - Apply note: `onConflicts` and the haptics only while the form is open (`open.current`). A closed form leaves both to `RefusalNotices`.
- [x] 1.3 Create `apps/native/src/forms/conflict/useConflicts.ts`: state, names, `subtitle`, the spoken count. Typecheck; its behaviour is seen in 3.1
  - Apply note: `AreaValues` becomes a `type`: an interface does not fit `Record<string, unknown>`.

## 2. The area form

- [x] 2.1 Try the motion: a story of `AreaFields` that goes from no conflict to two at a press, with `FormBody` and `FieldGroup` modified on both
      systems. Recordings on iPhone and Android; other forms open and turn as before
  - Apply note: The cards of `AreaFields` (2.3) come first, the story needs them. On iPhone the animation follows the number of conflicts, so that a second one moves too, and is left out with reduced motion.
- [x] 2.2 Modify `PageField` (both systems), `usePageField.ts`: `version`, with a story that switches. Create the module
      with the two durations and modify `useVersion.ts` to use it. Seen in a recording, `useField.test.ts` stays green
- [x] 2.3 Modify `AreaFields.tsx`: the cards and the choices, with stories for one and for two conflicts
- [x] 2.4 Modify `AreaSteps.tsx`, `AreaContext.ts`, `AreaForm.tsx`, `device/editedArea.ts`: the live row, the save past a conflict, the line above
      the fields. Seen in 3.1
- [x] 2.5 Modify `apps/native/AGENTS.md`: one line that names `useConflicts` for an edit form, and the motion of `FormBody` and `FieldGroup`

## 3. Verification

- [x] 3.1 With two people on a throwaway stack: the name changed by both, saved with "Mine" and with the other version; the
      description likewise; both at once; and a third save between the choice and the save, for both sides
  - Seen on iPhone: the name alone with a third save in between, and both at once (the other name kept, the own description). A third save with the other version chosen is covered by `choices.test.ts` only.
- [x] 3.2 The stories on iPhone and Android: light and dark, German, large text, all four layouts, reduced motion, a recording of each row
      of the motion table, VoiceOver and TalkBack
  - Seen on iPhone, iPad and an Android phone. No Android tablet was at hand. VoiceOver: the tree was read, speech was not heard.
- [x] 3.3 prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`
- [x] 3.4 The review loop ends on a clean round

## Discovered

- [x] With one field the line said "for each": both languages, both apps, and the web test that names it
- [x] On Android the fade covered a hint of two lines, and the row got lower for a moment: `AnimatedVisibility`, and both versions keep their height
- [ ] [later] #1690 Text typed right before Done is lost on the page for long texts
- [ ] [later] #1692 A conflict can name the wrong person when a change was taken back
