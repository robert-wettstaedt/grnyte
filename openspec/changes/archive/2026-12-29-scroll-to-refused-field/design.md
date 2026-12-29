# Design

Native paths are under `apps/native/src/` unless they start with `modules/`.

## Context

- `forms/useFormCheck.ts` makes a `Check` for each press with an empty required field and for each refusal. `fields/check/useCheck.ts` runs
  in every field; the first one that fails takes the check with `claim`, takes the focus after 300 ms, and after one second without the
  focus shows the dialog.
- React keeps every field mounted. Only SwiftUI drops the native row, so the field can still say that it failed.
- `forms/FormBody.tsx` is the one SwiftUI `Form`. `FormScreen` and `AuthPage` use it with a check, and the pages for tags and first
  ascensionists without one. `FormBody.android.tsx` is a React Native `ScrollView`, which scrolls to a focused field by itself.
- A conflict never reaches a field's check: `useQueuedSave` hands it to `onConflicts`, and a toast tells it. So today the server refuses a
  description, a grade, a rating or a location of a form only as a conflict. Their refusal is checked in a story.
- `modules/backup` is the app's one local native module so far, and the model for this one.

## Goals / Non-Goals

**Goals:** one place that scrolls, one line per kind of row, and no second path beside today's `claim`.

**Non-Goals:** scrolling to anything but a field. Scrolling on Android.

## What was checked before building by hand

| Option                                                                                 | Result                                                                                         |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| The focus alone, as today                                                              | Never reaches a dropped row (0 of 28)                                                          |
| Expo UI `scrollPosition`, with `id` on the row or the section, or `scrollTargetLayout` | Never moves a `Form`, in plain SwiftUI neither (0 of 32)                                       |
| A newer `@expo/ui`                                                                     | No `ScrollViewReader` in the source or the changelog up to 59.0.6                              |
| A library                                                                              | None for Expo UI. `swiftui-react-native` has a `ScrollViewReader`, for its own components only |
| SwiftUI `ScrollViewReader` in a modifier of our own                                    | Reaches every row (72 of 72)                                                                   |

## Guidelines

| Page                                                                                       | What it says                                                                                   | Here                                        |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------- |
| [Scroll views](https://developer.apple.com/design/human-interface-guidelines/scroll-views) | Scroll automatically when relevant content is no longer in view, and only as much as necessary | Followed: no anchor, so the smallest scroll |
| [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)             | No alert that only informs. Tell it within the context                                         | Followed on iOS from now on                 |
| [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)             | Make motion optional                                                                           | Followed: a jump with reduced motion        |
| [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)   | Validate when it makes sense                                                                   | Unchanged                                   |

Material has no page here, because Android changes in one place only: a refused location looks like every other refused field there.

**Deviation:** native code of our own, instead of Expo UI only. Effort medium, deviation some. The maintainer chose it on 2026-12-29. It is
Expo UI's documented way to [add a modifier](https://docs.expo.dev/versions/latest/sdk/ui/swift-ui/extending/). [One other app](https://github.com/workspace-sh/table-file-format/pull/975)
does the same for the same reason.

## Decisions

### `modules/scroll-to-row/`

`ScrollToRowModule.swift` registers the modifier `scrollToRow` in `OnCreate`, and `ScrollToRowModifier.swift` is it. The pod depends on
`ExpoModulesCore` and `ExpoUI`. Expo creates every module when the app starts, so no JavaScript has to require it.

It is not unregistered in `OnDestroy`, which Expo's page suggests: on a reload the old module can go after the new one came, and would
take the new registration along. The modifier holds nothing of the module.

Its parameters are `row` (the field's name), `ask` (a count), `focused` and `animated`.

- **When `ask` changes** it calls `scrollTo(row)`. The count lets the same field be asked for again.
- **When the row's own field has got the focus** (`focused`), within three seconds of an ask, it calls `scrollTo(row)` again. iOS keeps only
  the text field itself clear of the keyboard, not the error below it. Measured for the last field: without it the error was covered in every
  try (2 of 2, on the smallest iPhone). It does so twice:
  - When `focused` changes, so the form moves while the keyboard does.
  - 0.15 s after `keyboardDidShowNotification`. When the keyboard was open before the save, it closes and opens again, and the first of the
    two does nothing: in the app the error stayed covered 10 of 10 times. Without the 0.15 s it was still covered in 10 of 37 tries, as the form
    is a few points short of its final height at that moment. With them it was clear in 42 of 42 tries, 16 of these at the largest text.
    Nothing moves when the row is in place already.
  - A keyboard alone is not enough of a reason: with that, a field tapped right after a refusal was scrolled out of view in 7 of 8 tries.
- **No anchor**, so SwiftUI scrolls as little as needed. A row that is in view should stay where it is, which task 3.2 checks.

### The target goes through `Check`

`Check` gets `show?: (name: string) => void`. `useCheck` calls it with the field's name right after its `claim`. `useFormCheck` keeps the
target (`row`, `ask` and `focused`) as state and returns it, and `FormScreen` and `AuthPage` hand it to `FormBody` as `target`. The prop is optional in `Body`,
because some pages have no check.
`FormBody.android.tsx` does not take it.

`forms/fields/check/scrollToRow.ts` makes the modifier. It is always in the form's list, with `ask` 0 until a field failed: a modifier that comes
and goes makes SwiftUI build the form anew.

The order stays: scroll first, focus after 300 ms. In the app that is not always enough. A far row can still be missing then, and Expo UI's field
loses the request: it only acts on a change it sees, and keeps the focus as already given. So `keepFocusing.ts` tries again until the field has the
focus, three times at most, and takes the last request back with `blur` before the next. The 500 ms between two tries count from the native
answer: on a busy machine, a try that came too early closed the keyboard that was just opening. With 300 ms it still did so
on the first refusal after a start (4 of 4 in a dev build), with 500 ms in 1 of 4. 50 ms lie between the `blur` and the next
`focus`: SwiftUI sees no change when both fall into one of its updates. The field is told as one without the focus only after the last try. A
field that is tapped meanwhile ends the tries (`take` and `taker` of `Check`), or they would take its focus away. That makes the `missed` counter, which made a new
native field for the same reason, unnecessary, and it is gone.

If no field has the focus 500 ms after the claim, `useCheck` calls `show` once more: a touch stops a scroll that is under way, and without
this the refused field stayed out of view (a swipe within 0.35 s, 4 of 4).

### Every kind of row carries its name as `id`

| Row                                                       | Where the `id` stands                                                  |
| --------------------------------------------------------- | ---------------------------------------------------------------------- |
| Text                                                      | `TextField.tsx`, on the outer `VStack`                                 |
| Number, grade, ascent type, menu, date, rating, on or off | `FieldRow.tsx`, on the outer `VStack`                                  |
| Description                                               | `PageField.tsx`, on the button                                         |
| Location of a block, several rows with the name `pin`     | `LocationRow.tsx`, on the button of the one row that carries the error |

The location's row takes the name as a prop of its own (`field`), because its `name` is a test id. The section would be the wrong place: it scrolls
to its start, and the map above the row could leave the error below the screen.

The description's row is a button around a `FieldRow`. An `id` inside a button's label is not found once the row is dropped (0 of 2), one on
the button is (4 of 4), also with the second one inside. `ChoiceField`, tags and first ascensionists have no `useCheck`, so nothing refuses them.

### The location shows its error

`LocationField` ignores that it failed: its note is a muted hint, and only while no location is set. Without the dialog nobody would see
why it was refused.
So `LocationRow` gets `failed`: on iOS it draws the note in the error color, on Android the row also gets the look of every other failed field
(`useFieldLook(failed)`). The row "Adjust" carries the note too when the location failed.

The error goes once the location is changed. For that `LocationField` gives `useCheck` the spot itself as the value and says separately whether it is
empty. So far it only says whether there is one, and a corrected spot would stay red.

### What stands in for the dialog

`tell` in `useCheck` stays: a second after the claim, or after the last try of a field that is typed in, it acts if the field did not get the focus. What it does moves into a pair,
`fields/check/tellRefusal.ts` for iOS and `tellRefusal.android.ts`:

- **Android:** the dialog, as today, through `showRefusal`.
- **iOS:** an announcement of the label and the error for VoiceOver. Sighted people see the field in red, and feel the vibration that
  `useFormCheck` gives.

`Check.shut` stays: iOS does not report that a row scrolled away lost its focus to the closed keyboard, so `useCheck` would think that the field still has
it, and would not ask again.

### What goes first

Nothing can be removed before the scroll works. After it, the dialog for a field goes on iOS (task 2.3), and the `missed` counter (task 3.3).

### Motion

| Change                               | How it moves                                                                        |
| ------------------------------------ | ----------------------------------------------------------------------------------- |
| The form scrolls to the field        | SwiftUI's default animation (`withAnimation`), as a system list scrolls             |
| With reduced motion                  | It jumps, by the app's own `useReducedMotion`                                       |
| The second scroll, for the keyboard  | The same, along with the keyboard. Small, and only where the error would be covered |
| The field turns red, its error comes | As today, unchanged                                                                 |
| The dialog                           | Gone on iOS                                                                         |

## Risks / Trade-offs

- [`id` does not reach the list through Expo UI's own wrapping of a row] → Task 1.3 checks it in the app before anything else is built. If a row
  is not found, its `id` goes on the section, which was measured to work, and a group with several fields scrolls to its start.
- [An Expo UI update changes how modifiers register] → `ViewModifierRegistry.register` is public and documented. The build fails, not the user's form.
- [iOS changes what `scrollTo` does to a dropped row, as reported for lazy stacks in iOS 27] → Measured on iOS 27.3. If it fails, the form
  behaves as today without the dialog: the field is red and VoiceOver says so.
- [iOS 26 was not measured] → Task 3.5 checks it if one of the shared simulators can run it, and says so otherwise.

## Migration Plan

Ships with the next app build. Going back is a revert and a build.
