# Design

Native paths are under `apps/native/src/`.

## Context

`RefusalCard` (`ui/refusals/RefusalCard.tsx`) shows one refused write. Its `text`, which `readRefusals` in the shared package joins from the
root and the writes under it, goes to React Native's `Share.share` in `refusals.tsx`. iOS draws the share sheet below the notice, so the
list hides while it is open, and an open Undo is closed first.

`useCopy` (`handoff/useCopy.ts`) copies a text with `expo-clipboard`, gives the haptic tap, reads a sentence out on iOS, and answers `copied` for 1.5 s. The
coordinates of a parking spot use it. Development builds made since 2026-12-25 hold the module, so no native build is needed.

Everything here is a device read of `write_outcomes` and a write to the clipboard. No synced stream, server read, mutator or schema changes.

When the words are offered was decided in #1803 and stays: without Open, and beside Open when `dependents` is set. `readRefusals` sets
`dependents` for a refused create that keeps its followers, to 0 when nothing waits behind it, and never for an edit. So a refused new ascent with
notes always offers its words, and a refused edit only when it cannot be opened: its form holds the newest words.

## Goals / Non-Goals

**Goals:** one tap to copy, and less code in the notice than before.

**Non-Goals:** a Share button beside Copy. The issue asks for Copy in its place, and the web app has only Copy.

## Guidelines read

Effort small, deviation none. The button stays the toast's text button in the same place.

| Page                                                                                                                                        | What it says                                                                                | The design                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [Android: Copy and paste](https://developer.android.com/develop/ui/views/touch-and-input/copy-paste)                                        | From Android 13 the system confirms a copy; no toast or snackbar beside it                  | No toast. The button's own word changes. TalkBack says nothing by itself, so `useCopy` does                               |
| [M3: Snackbar, guidelines](https://m3.material.io/components/snackbar/guidelines)                                                           | Text buttons in the action color; feedback can be the button's own label, "Save" to "Saved" | "Copy" to "Copied". The card holds more than one action, as before: it is drawn like a snackbar, but stays until answered |
| M3: Snackbar, [overview](https://m3.material.io/components/snackbar/overview) and [specs](https://m3.material.io/components/snackbar/specs) | Color roles: inverse surface, inverse on surface, inverse primary                           | Unchanged                                                                                                                 |
| [HIG: Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)                                                     | Status near what it describes, in more than one way, such as text, haptics and VoiceOver    | The word on the button, a haptic tap and an announcement                                                                  |
| [HIG: Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)                                                       | A short verb as the label, at least 44 pt, a press state                                    | The button that is there                                                                                                  |

## Decisions

### The button confirms the copy

`CopyAction` (`ui/refusals/CopyAction.tsx`) is a `ToastAction` with `useCopy`. It is a component of its own because the state belongs to one card's button. `RefusalCard`
gives it the text and loses `onShare`.

`ToastAction` gets one optional property, `done`: `{ label, shown }`, the words that take the label's place for a moment. Both words are always in the button, one over the other, and only their opacity
changes, through `fade('opacity', still)` of `actions/tile/switching/fade.ts`. So the button is as wide as the longer word from the start, and no neighbour moves and no line wraps when "Copy" turns into "Copied". The button keeps the name "Copy" for a
screen reader; the confirmation is the announcement of `useCopy`, on both systems: on the phone TalkBack stayed silent when Android showed its own preview of the copy.

Considered: a toast "Copied" (against Android's guidance, and it would cover an open Undo); an icon as on the web (the toast's buttons have none).

### The sentence loses its second half

`queued_fieldChanged` becomes "Someone else changed it before you." and "Jemand anderes hat es vor dir geändert.". The server sends the key, so
both apps show the words they were built with. One text for all cases is smaller than a second key that the notice would have to choose, and it is also right in an open form.

### What goes

In `refusals.tsx`: `share`, `useSharing`, the list of open Undo toasts, and the imports of `Share`, `AppState` and `toaster`. In `RefusalCard`: `onShare` and the `shortcut:` comment.

## State changes the reader sees

| Change                               | How it moves                                                                                               |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| A press on Copy                      | The button's own press look, and the haptic tap of `useCopy`                                               |
| "Copy" turns into "Copied"           | The two words cross-fade in 150 ms, as the coordinates' icon does. With reduced motion they change at once |
| "Copied" turns back after 1.5 s      | The same                                                                                                   |
| A second press while "Copied" shows  | It copies again and the 1.5 s start anew; nothing moves                                                    |
| The notice while something is copied | It stays where it is. Before, it vanished under the share sheet and came back                              |

## Layouts

The card and its row of buttons are those of #1803, with a word of about the same length. The row wraps at large text as before.

## Options checked

`expo-clipboard` (in the app), React Native's `Clipboard` (deprecated), `@expo/ui` (has none). The fade is the app's own helper over Reanimated's transitions.

## Risks / Trade-offs

- [A build from before `expo-clipboard` fails at start] → it already does since the parking page.
- [Copying fails] → `useCopy` answers nothing and the button keeps "Copy", so the person sees that it was not copied.

## Tests

The clipboard and the button have no runner in this package: stories show both states, devices show the copy. The changed sentence is held by the web test of the notice.
