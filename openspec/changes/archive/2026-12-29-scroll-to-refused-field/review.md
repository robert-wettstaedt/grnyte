# Plan review

Status: clean (2026-12-29)

## Rounds

### Round 1, snapshot 1bbe6435c: not clean

**What this proposes** (reader): When a save is refused, or a required field is empty, a native form on iPhone and iPad scrolls to the first field that failed, whatever its kind and however far away. A small local Expo module registers a SwiftUI modifier built on `ScrollViewReader`. Each kind of row carries its field name as `id`, and the failing field asks for the scroll through the existing `Check` right after its `claim`. A text field then takes the focus as today, and a second scroll after the keyboard comes up keeps its error visible. On iOS a VoiceOver announcement replaces the dialog that named the field. Android and refusals that belong to no field stay as they are.

**How the existing system works, per this plan** (reader): `useFormCheck` makes a new `Check` for each press with an empty required field and for each refusal. `useCheck` runs in every field. The first failing field claims the check, takes the focus after 300 ms, and shows a dialog if it has no focus after a second. React keeps all fields mounted, but SwiftUI drops rows that are far out of view, so on iOS the focus never reaches them and the dialog appears. `FormBody` is the single SwiftUI `Form` behind `FormScreen` and `AuthPage`. Android uses a React Native `ScrollView`, which scrolls to a focused field by itself.

**Claims** (grounding): 24 claims about existing code checked, 23 hold. Contradicted: that every refused field shows in red without the dialog, see #P1. Measurements from the test app are not claims about code.

### Round 2, snapshot 276c07889: not clean

**What this proposes** (reader): On iPhone and iPad, a native form that refuses a field, or is sent with a required field empty, scrolls to the first failing field of any kind, using a small local Expo module that wraps SwiftUI's `ScrollViewReader` as a modifier on the one `Form`. The failing field's `useCheck` passes its name through a new `Check.show`; `useFormCheck` holds it as a target with a count, and each kind of row carries its name as a SwiftUI `id`. A typed field then takes the focus and a second scroll keeps its error above the keyboard; a field without a keyboard is announced to VoiceOver, so the dialog disappears for fields on iOS and stays for refusals without a field and on Android. A block's location also starts to show its error in red on both systems.

**How the existing system works, per this plan** (reader): Each press with an empty required field, and each refusal, makes a `Check`; every mounted field runs `useCheck`, and the first that fails claims it, tries to focus after 300 ms and shows a dialog if it has no focus a second later. React keeps all fields mounted, but SwiftUI drops native rows far out of view, so focusing one of those does nothing and the dialog appears. Android's form is a React Native ScrollView that scrolls to a focused field by itself. Conflicts bypass the checks through `useQueuedSave` and `onConflicts`, and are told in a toast.

**Claims** (grounding): 9 claims in the diff checked, all hold.

### Round 3, snapshot a21d79202: clean

**What this proposes** (reader): On iPhone and iPad a form that is refused, or submitted with an empty required field, scrolls to the first failing field, however far away and whatever its kind. A small local native module wraps SwiftUI's `ScrollViewReader` in an Expo UI modifier. The field check passes it the failing field's name, and every kind of row carries that name as its `id`. A typed field then takes the focus, and a second scroll keeps its error above the keyboard. Other fields are announced to VoiceOver instead of raising a dialog. A block's location starts showing its error in red, on both systems. Android otherwise keeps its behaviour, and so do conflicts and refusals that belong to no field.

**How the existing system works, per this plan** (reader): `useFormCheck` makes a `Check` per press or refusal. `useCheck` in each field lets the first failing one `claim` it, focus after 300 ms, and show a dialog if it has no focus a second later. React keeps all fields mounted, but SwiftUI drops far-away native rows of the one `Form` in `FormBody.tsx`, so the focus never lands there and the dialog appears. Android uses a React Native `ScrollView` that follows the focus. Conflicts take another path (`useQueuedSave`, `onConflicts`, a toast), and `LocationField` shows no error today.

**Claims** (grounding): 5 claims in the diff checked, all hold. After the round `scrollToRow.ts` moved to `forms/fields/check/`, because `forms/` is full.

## Findings

| #    | Raised by         | Where                        | Severity   | Claim                                                                                | Status     | Reason                                                                                        |
| ---- | ----------------- | ---------------------------- | ---------- | ------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------------------------------------- |
| #P1  | grounding         | design.md:82                 | blocker    | A refused location shows no error of its own, so without the dialog nothing tells it | fixed      | New decision "The location shows its error", task 1.4                                         |
| #P2  | reader            | native-forms/spec.md:7       | major      | The requirement also covers conflicts, which the proposal excludes                   | fixed      | The requirement and the route form's scenario name the conflict                               |
| #P3  | reader, grounding | tasks.md 3.2, 3.4, 3.6       | major      | Refusals the app cannot produce on an iPhone                                         | fixed      | A story with the real check refuses each kind of field; the ascent form is checked on Android |
| #P4  | grounding, reader | .openspec.yaml, tasks.md 3.3 | major      | `StepNumber.tsx` is missing from the paths                                           | fixed      | Added to both                                                                                 |
| #P5  | grounding, reader | .openspec.yaml, tasks.md 2.2 | major      | `AuthPage.stories.tsx` builds the form by hand and stops typechecking                | fixed      | Added to both                                                                                 |
| #P6  | reader, grounding | tasks.md 2.4                 | apply-note | Two statements in the native AGENTS.md become false                                  | fixed      | The task names them                                                                           |
| #P7  | reader            | design.md:21                 | apply-note | No table of guideline pages                                                          | fixed      | Section "Guidelines"                                                                          |
| #P8  | reader, grounding | design.md:11                 | apply-note | `FormBody` has more users, so `target` must be optional                              | fixed      | Named, and optional                                                                           |
| #P9  | reader            | proposal.md:39               | nit        | Impact leaves out the location                                                       | fixed      | Added                                                                                         |
| #P10 | grounding         | native-forms/spec.md:7       | major      | #P2 reopened: the first requirement alone still covers conflicts                     | fixed      | Excluded in that requirement too                                                              |
| #P11 | grounding, reader | tasks.md 1.3                 | major      | The story needs the check that only 2.2 builds                                       | fixed      | 1.3 sets the target directly, 2.2 switches the harness to refusals                            |
| #P12 | reader            | design.md, `id` table        | major      | With the `id` on the section the location's error can stay below the screen          | fixed      | The `id` stands on the row with the error; `FieldGroup` stays as it is                        |
| #P13 | grounding, reader | design.md, location          | apply-note | A corrected location stays red                                                       | fixed      | The spot itself is the value                                                                  |
| #P14 | reader            | design.md, location          | apply-note | Android's failed location would look unlike other failed fields                      | fixed      | `useFieldLook(failed)`                                                                        |
| #P15 | grounding, reader | design.md, location          | apply-note | The spot as an object is compared by identity                                        | apply-note | Under task 1.4                                                                                |
| #P16 | grounding         | tasks.md 1.3                 | apply-note | Needs `row.ts` and `LocationField.tsx`                                               | apply-note | Under task 1.3                                                                                |
