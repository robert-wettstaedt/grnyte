# Proposal

## Why

On iPhone and iPad, leaving a changed form asks "Leave without saving your changes?" at the bottom edge of the screen,
while every other question with one action is an alert in the middle. The form asked for an action sheet on purpose
(`2026-12-23-native-toast-dialogs`), because Apple shows one for unsaved changes. Apple means a question with several
choices there. Ours has one action, Discard changes, and Cancel.

## What Changes

- `useLeaveGuard` asks with the plain alert (`Alert.alert`) on iOS, as `confirm` does for every question without a
  second action.
- The `sheet` option of `confirm` goes, because nothing else used it. `ChoiceDialog` stays for questions with a second
  action, and its place at the bottom edge stays for a control that cannot be measured.

## Non-goals

- Android, whose dialog is centered already.
- Any other dialog, and the texts of this one.
- Saving a draft.

## Known limits

As with every other alert of the app, the app cannot take an open one down. If the session ends by itself while the
question is open, it stays until it is answered, and the answer does nothing. Two attempts before the first alert is
up could show it twice in the same way. Two taps sent at the same time showed it once.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None of its own. `interface/confirmations` in `add-native-app` already asks for an alert on iOS and gets a scenario
for leaving a form.

## Impact

- `apps/native/src/forms/useLeaveGuard.ts` and `apps/native/src/ui/confirm/`, with its story and `README.md`.
- No entity module, route, table, remote function or message changes. Nothing is client-breaking.

## Motion

The system moves the alert in and out and follows the reduced motion setting by itself. The form behind it does not move, and closes with the
sheet's own animation after Discard. The app adds no motion.

## Guidelines read

| Page                                                                                                | Follows                                                                                                      | Differs                                                                                                          |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| [Apple, Action sheets](https://developer.apple.com/design/human-interface-guidelines/action-sheets) | "Although an alert can also help people confirm or cancel an action that has destructive consequences"       | Prefers an action sheet where there are choices. There is one action here, so there is nothing to choose between |
| [Apple, Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)               | A Cancel button titled "Cancel", and the destructive style for data loss the person did not directly ask for | none                                                                                                             |

There is no design document: the change removes an option and adds no decision beyond the ones above.
