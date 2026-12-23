# Native overlays

## Why

Every screen of the native app needs three things that float over it: a toast that reports or offers Undo, a
confirm step, and the pill that says the screen is loading or has something to offer. They come before the
screens, together with the rule for where a platform difference lives.

## What changes

- `apps/native/src/ui/README.md` states the platform wrapper convention; the app's `AGENTS.md` links it.
- A toast: `toaster.create`, and `notifyUndo` for an Undo. At the bottom, at most 3 at once, 5 s, a failure 8 s,
  an Undo until it is closed unless the caller gives a time. These are the web toast's values.
- `confirm(…)`: the system's own dialog, answered as a promise. With a second action it is an action sheet
  on iOS, anchored to its control on an iPad.
- A status pill per screen, with the web's 250 ms show delay and 200 ms linger. Screens offer an action, a
  status or a state to clear, or hold it while they load. An upload of 3 or more changes counts itself there.

The plan is `add-native-app`, design decisions 11 and 16, with its `interface/native-look` and
`interface/confirmations` specs, reviewed there. This change adds no requirement of its own, so it carries no spec.

## Decisions left open by the plan

- **The toast is drawn in React Native on both platforms.** Compose's `SnackbarHost`, as `@expo/ui` wraps it, knows
  only 4 s, 10 s or no limit, shows one at a time, cannot be closed from code and cannot show an Undo as pending.
  The Android toast therefore follows Material's snackbar (inverse surface, 4 dp corners, one action, a close
  icon) and the iOS one is Liquid Glass.
- **The confirm step is React Native's `Alert` for now**, the system's dialog. On Android it has no destructive colour
  and is not the Material 3 one, and an iPhone centres a choice between two actions instead of anchoring it. `@expo/ui`'s
  `AlertDialog` and `ConfirmationDialog` do both, and `@expo/ui` 58.2, which the router asks for, is not installed yet (#1447).
- **One pill per screen, not per depth.** The web ranks nested surfaces by depth. Here a screen under another one
  has lost the focus, so the upload count goes on the focused screen.
- **Colours** sit in `src/ui/colors.ts` until the theme (#1265) lands.

## Out of scope

The refusal notice (#1429), the update notices, the feed's and the map's own offers (they come with their
screens), German copy (#1301), error reporting from a toast (#1307).
