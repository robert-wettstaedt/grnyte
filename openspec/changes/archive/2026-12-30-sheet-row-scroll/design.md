# Design

Paths are under `apps/native/src/`.

## Context

- `forms/fields/tapped/sheet/useSheet.ts` holds the open state of the sheet of a grade, rating, number and optional date for both systems. A tap
  on the row calls `show`.
- `ui/sheet/Sheet.tsx` is the other sheet, over Expo UI's `community/bottom-sheet`. In a form only `route/form/RatingGuideSheet.tsx` uses it.
- `ui/confirm/confirm.ts` asks a question in a dialog (`confirm`) or shows a notice (`notify`). `forms/useLeaveGuard.ts` closes the keyboard
  itself before it asks, because iOS otherwise raises it again.
- The text fields of a form are Expo UI's, in Compose and SwiftUI. `forms/useFormCheck.ts` closes their keyboard with React Native's
  `Keyboard.dismiss()` when a form is saved.

## What was measured

On an Android phone and in an iPhone simulator, without a fix. A name has the focus, the keyboard is open, and the form is scrolled until the
name is out of view. Then a row is tapped, and what it opens is closed again.

| Opened                              | Android                                                 | iPhone                                               |
| ----------------------------------- | ------------------------------------------------------- | ---------------------------------------------------- |
| Sheet of a field                    | **Moves** while it opens, the keyboard comes back later | **Moves** when it closes, as the keyboard comes back |
| "How to rate"                       | **Moves**, to the top of the form                       | Not measured without a fix                           |
| Question dialog                     | **Moves**, the keyboard comes back                      | The keyboard comes back                              |
| Page of the form                    | Stays                                                   | **Moves** when it closes, see below                  |
| Menu of a choice                    | Stays: its field takes the focus                        | Stays                                                |
| Required date                       | Stays: its field takes the focus                        | **Moves** when it closes, as the keyboard comes back |
| System's question for the location  | **Moves**, the keyboard comes back                      | Stays, the keyboard stays open                       |
| Any, keyboard closed before the tap | Stays                                                   | Not measured                                         |

Where it was measured: grade, rating, "How to rate" and the pages in the form of a route, the location and the iPhone's question in the form of a
block, and the number, the menu and the required date in the story `Refused` of `forms/FormBody.stories.tsx`. Android's question was measured
there too, with a row that called `confirm`, added for the measurement and taken out again. The form of an ascent has all of its rows without a
text field on its page, and no form uses an optional date yet: it shares `show` with the others.

A page of the form on the iPhone: the keyboard comes back and the form scrolls to the field, after "Tags" with the name just out of view, and after
"First ascensionists" with the year just under the keyboard. With the field far out of view nothing moves, and the first measurement had only
that case. The description has a field of its own that takes the focus.

The cause on Android, from the call stack at the moment of the scroll: the sheet's window takes the window's focus, so the keyboard closes, but
the text field keeps its own focus. Compose lays the field out again, tells the system where it is (`notifyFocusedRect`), and that asks for it
to be on screen (`requestRectangleOnScreen`). React Native's scroll view follows (`requestChildRectangleOnScreen`). On both systems the field
that kept the focus gets the keyboard back when the sheet is gone.

## Goals / Non-Goals

**Goals:** no field of a form keeps the focus behind a sheet, a question of the app or a page of the form.

**Non-Goals:** restoring the keyboard afterwards.

## What was checked before building by hand

| Option                                        | Result                                                                                                                                  |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| React Native `Keyboard.dismiss()`             | Expo UI registers its text fields with React Native, so it takes their focus on both systems. Already used by the forms. Chosen         |
| `keyboardShouldPersistTaps` of the form       | Never reached: Expo UI's host takes the touch of a Compose row away from React Native. The iPhone's form is no React Native scroll view |
| Expo UI's `clearFocus` or a focus for the row | Expo UI 58.2 gives only text fields a `focus`, and a row would have to know which field has it                                          |
| `scrollEnabled={false}` while a sheet is open | Does not stop a scroll that the system asks for, and the keyboard would still come back                                                 |
| React Native's `scrollsChildToFocus={false}`  | Android only. Stops this scroll, and with it the wanted one to a field that takes the focus. The keyboard would still come back         |
| A native change to the scroll view or a patch | Not needed                                                                                                                              |
| A fix in Compose or React Native              | None found for this case                                                                                                                |

## Guidelines

| Page                                                                                                 | What it says                                                      | Here                                   |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------- |
| [Bottom sheets](https://m3.material.io/components/bottom-sheets/guidelines)                          | A modal sheet disables everything behind it until it is dismissed | Followed: no field stays active behind |
| [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)                       | People expect to return to the view they came from                | Followed: the form is where it was     |
| [Dialogs](https://m3.material.io/components/dialogs/guidelines)                                      | A dialog keeps the focus until it is dismissed                    | Followed: no field keeps it behind     |
| [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)                       | Nothing on a field behind                                         | Free to choose                         |
| [Virtual keyboards](https://developer.apple.com/design/human-interface-guidelines/virtual-keyboards) | Nothing on a sheet over a field                                   | Free to choose                         |

Nothing is drawn anew. Effort small, deviation none.

## Decisions

### Where it opens, not at each row

`Keyboard.dismiss()` goes into the places that every sheet of a field, every `Sheet`, every `confirm` and every page of a form passes through:

- `show` in `useSheet.ts`,
- the effect in `Sheet.tsx` that opens the sheet, before `snapToIndex`,
- `confirm` in `confirm.ts`. The same line leaves `useLeaveGuard.ts`, as `confirm` does it now,
- `open` in `forms/fields/page/useOpenStep.ts`, before `navigate`.

A new row that uses one of them needs nothing. The other uses of `Sheet` (reactions, changes, emoji) lie over the feed, where the call does nothing.
A sheet that is a route is not covered, see the proposal's non-goals.

### The system's windows for the location

"Use current location" of a block can open two windows of the system: the question for access and, on Android with the location switched off, the
one to switch it on. On the iPhone nothing moves behind the first. On Android the row went from 841 to 1672 px behind it and the keyboard came
back, so `find` in `blocks/form/location/section/useCurrentSpot.ts` has the same line before `locate`. The keyboard then closes on every press,
also when no window opens, which is fine: the press ends the typing, as a save does.

### The iPhone's own calendar stays as it is

A required date opens the system's calendar from the system's own control, which says nothing when it opens. Closing it brings the keyboard back
and moves the form a little, seen in the story `Refused`. No form of the app has a required date and a text field on one page, so it is
its own issue.

### Motion

| Change                                             | How it moves                                                     |
| -------------------------------------------------- | ---------------------------------------------------------------- |
| The keyboard closes as the sheet or question opens | The system's own animation, also with reduced motion             |
| The sheet or question opens and closes             | As today                                                         |
| The form behind                                    | Not at all, which is the fix. At its end it follows the keyboard |
| The keyboard after closing                         | Stays closed, where it came back before                          |

## Risks / Trade-offs

- [A person who opens a sheet in the middle of typing has to tap the field again] → The form stays at the row they came for, and the text is kept.
- [The keyboard's height leaves the form while the sheet opens, so the form gets a jump] → Checked in a recording on both systems.

## Migration Plan

Ships with the next app build. Going back is a revert.
