# Native toast and confirm step on Expo UI

## Why

`native-overlays` drew the toast in React Native on both platforms and used React Native's `Alert` for the confirm
step, because `@expo/ui` 58.2 could not be installed. It can be now. The plan (`add-native-app`, design decisions 11
and 16, `interface/confirmations`, `interface/native-look`) asks for Material's snackbar and dialog on Android and for
a choice that opens at its control on iOS.

## What changes

- `@expo/ui` 58.2.0 becomes a dependency of the native app.
- One toast at a time, on both platforms. A new one replaces the one on screen. An Undo stays until it is
  used, closed or replaced by a newer Undo, and comes back after a toast that covered it.
- Android draws the toast as Material's snackbar, and the confirm step as Material's `AlertDialog` with a destructive
  action in the error colour.
- iOS keeps its own toast, which can now be swiped away. A choice between two actions opens at the control that asked.
  A question with one action stays the system's alert.
- Toasts and the status pill move with the shared spring in place of a fixed 220 ms.
- A light vibration when a destructive action is confirmed.

`toaster.create(…)`, `notifyUndo(…)` and `confirm(…)` keep their arguments and their answers. No entity module, route,
table or message key is touched, and nothing here reaches the web app.

The dialogs and the snackbar are already asked for by the two specs named above. The one-at-a-time rule is new and
gets its own capability, `interface/native-toasts`, because the specs for offline deletes assume several open Undo
toasts, which stays true for the web app. Decision 16 of `add-native-app` says "at most 3" and is corrected to one.

## Who calls it

- `confirm(…)`: leaving a form with input (#1269) is the first real caller. It reads `undefined` as Cancel, so without
  a mounted host a form with input could not be left.
- `notifyUndo(…)`: the refusal notice (#1429). It also draws its card on `toast/surface.tsx` and slides with `Slide`.

## Non-goals

- The status pill's look, and the refusal notice's card (#1429), which keeps the drawn surface on both platforms.
- The temporary sign-out button, which calls `Alert` itself.
- Reading the Android theme from `useMaterialColors`: open in `native-theme-material-hook`.
- A stack or a history of toasts.
