# Design

Paths are under `apps/native/src/`.

## Context

- `forms/useFormCheck.ts` makes a `Check` for each press with an empty required field and for each refusal. `forms/fields/check/useCheck.ts` runs
  in every field; the first one that fails takes the check with `claim` and calls `check.show(name)`. That sets `target` (`ask`, `focused`,
  `row`), which `FormScreen` and `AuthPage` hand to `FormBody`. After 500 ms without a focus `useCheck` calls `show` once more.
- A field with a `ref` then takes the focus (`keepFocusing.ts`). On Android these are the text fields and `OpensField`, the read-only field of a
  menu and of a required date. Every other one calls `tellRefusal` a second after the claim. Its iOS file announces the field, its Android
  file opens the dialog, or announces it when the refusal was read before (`known`).
- `FormBody.android.tsx` is a React Native `ScrollView` around React Native views, each holding its field's Compose part. It ignores `target`.
  React Native scrolls to a view that takes the focus by itself, in one jump, and Android's scroll view does so again when it gets lower, as
  for the keyboard. That view is the whole Compose part of a field, its error included.
- On Android every field stays mounted and laid out, so its place can be read at any time. The iPhone's reason for native code does not apply.

## Goals / Non-Goals

**Goals:** Android answers the same `target` as the iPhone, so that `useCheck` has one path for both.

**Non-Goals:** a scroll for a conflict (#1928), and any change to the iPhone.

## What was checked before building by hand

| Option                                                          | Result                                                                                                                           |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| The focus alone                                                 | A Compose row that is a button takes none from outside: Expo UI 58.2 gives only its text fields `focus`                          |
| Expo UI for Compose                                             | No `bringIntoView` modifier, and the form is no Compose list                                                                     |
| React Native `scrollResponderScrollNativeHandleToKeyboard`      | Places a field above the keyboard only                                                                                           |
| React Native `scrollTo` with `getBoundingClientRect` of the row | Core API, works for any view. Chosen                                                                                             |
| `ascents/list/useBringIntoView.ts`                              | Measures the same way, but for a `FlatList`: it waits for rows that are not built, jumps, and puts the row a fifth below the bar |
| `modules/scroll-to-row`                                         | SwiftUI only                                                                                                                     |

## Guidelines

| Page                                                                    | What it says                                                                          | Here                                        |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------- |
| [Dialogs](https://m3.material.io/components/dialogs/guidelines)         | Purposefully interruptive, to be used sparingly, for critical information or a choice | Followed from now on: no dialog for a field |
| [Text fields](https://m3.material.io/components/text-fields/guidelines) | Error text replaces the supporting text, below the field it concerns                  | Unchanged                                   |

Effort small, deviation none.

## Decisions

### The rows are kept by name

A new module, `forms/fields/check/rows.android.ts`, holds what scrolling to a row needs on Android:

- `RowsContext`, a `Map` of the form's rows by the name of their field, made by `FormBody.android.tsx`.
- `useRow(name)`, the ref a row puts on its outermost view. It adds the view and takes it away again. A row without a name, such as the other
  rows of a block's location, is not added.
- `distanceTo`, a pure function: how far the form has to scroll for the row to be seen, 0 when it is in view.
- `useScrollToRow(target, animated, padding)`, which `FormBody.android.tsx` calls: it makes the map and scrolls.

It is the counterpart of the iPhone's `id(name)`, and stands at the same rows:

| Row                                                           | Where                                                                   |
| ------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Text, and a number that is typed                              | `TextField.android.tsx`                                                 |
| Grade, rating, number, optional date, on or off, a page's row | `FieldRow.android.tsx`                                                  |
| Menu, required date                                           | `OpensField.android.tsx`                                                |
| Ascent type                                                   | `AscentTypeField.android.tsx`                                           |
| Location of a block                                           | `LocationRow.android.tsx`, under its `field`, on the row with the error |

`FieldGroup.android.tsx` has a view around each field, but does not know the field's name, and a location is one field of several rows.
`ChoiceField` has no check, so nothing refuses it.

### When the form scrolls

The form scrolls to the row of `target` when `target.ask` changes, and once more 700 ms after the row took the focus (`target.focused`).
Android brings a focused field up itself, but from its top: on a phone on its side less than one field is left above the keyboard, and the
error was cut off there (review of the code, round 1). This second scroll goes without the padding, so it does nothing where the whole row is
clear already. It waits for Android's own scroll, which starts only after the keyboard is open and would replace an earlier one. It does not
follow the keyboard itself: a page opened from the form, such as the description's, opens one too, while the row still counts as focused.
Another field that takes the focus within that time ends it, so nothing pulls the form back from it. A scroll by hand in
that time can still be pulled back once, as with the repeat after 500 ms.

It reads three places at that moment with `getBoundingClientRect`: the scroll view, its content and the row. Their differences give the
offset, the height and the row's place, so nothing has to listen to the scrolling.

It scrolls as little as needed. A row in view with the form's own padding around it stays where it is. That padding is what
`contentContainerStyle` has already: above it is 24, plus the status bar without a header; below it 24, plus the navigation bar without a
pinned button. A row higher than the page goes to its end, where the error stands.

The error makes the row higher a moment after the form measured it, since Compose reports its height late. The second `show` of `useCheck`,
or the focus, corrects that.

### One way to tell a screen reader

`tellRefusal.ts` and `tellRefusal.android.ts` would be the same, so both go and `useCheck` announces the field and its error itself. With them
go the `known` argument and the `field` of `showRefusal`, whose only other caller names no field, and the `message` of `notify` (`ui/confirm/`), which only held a field's
error. `Refusal.known` stays: `useFormCheck` leaves
out the vibration for it.

`useFormCheck` also says "This field is required" at the press, without the field's name. On the iPhone that stays, as its forms behave as
before. On Android it goes (`Platform.OS`), or TalkBack says the same sentence twice: a field without focus is announced with its name and
error, and a field that takes the focus is read out with its error by TalkBack itself. So far the dialog was read out as well.

### Motion

| Change                                       | How it moves                                        |
| -------------------------------------------- | --------------------------------------------------- |
| The form scrolls to the field                | The system's animated scroll of a `ScrollView`      |
| The error comes clear of the keyboard        | The same, and only where the row does not fit       |
| With reduced motion                          | It jumps, by the app's `useReducedMotion`           |
| The second scroll, for a row that got higher | The same, and only where something would be covered |
| The field turns red, its error comes         | As today, unchanged                                 |
| The dialog                                   | Gone                                                |

## Risks / Trade-offs

- [React Native's jump to a focused view cuts the animated scroll short] → The focus comes 300 ms after the claim, by when the scroll should
  be over. Checked in a recording.
- [Two pages of a stack have fields of the same name] → The map belongs to one `FormBody`, never to the app.
- [A touch stops the scroll] → `useCheck` asks again after 500 ms, as on the iPhone.

## Migration Plan

Ships with the next app build. Going back is a revert.
