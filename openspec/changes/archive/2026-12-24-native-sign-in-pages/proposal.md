# Proposal

## Why

The native app's signed-out pages were built before its forms. They replace each other without a system bar, back
gesture or transition, and their fields and buttons are drawn by hand, so they look and behave unlike every form
that came after them.

## What Changes

- Each signed-out page (welcome, sign in, create account, reset password, code, new password) becomes a page of a
  system stack with the system's back button, back gesture and transition. The profile step stays a page without back.
- Fields, buttons and the grade scale control are drawn by SwiftUI on iOS and Material 3 on Android, with the fields
  of `src/forms/fields/`. The hand-made field, button and radio buttons go.
- The password fields get a control that shows and hides the password.
- A username or a new password that breaks its rules says so when the person leaves the field, from the same rules as
  the web, before any request.
- A failure no field can fix is a small dialog, as in every other form of the app.
- The action follows the form rule in `apps/native/AGENTS.md`: greyed out on iOS until the required fields are filled, never disabled on
  Android, where an empty field says it is required.
- The profile step preselects FB in German and V in English, as `auth/profile-completion` already requires. It always
  preselects V today.
- The username and password rules move to `packages/shared`, where the web's schemas read them too.

Non-goals:

- Apple and Google sign-in (#1275), app links and saved passwords shared with the website (#1276), passkeys.
- Any change to the server, the app API, the synced schema or the web's pages.
- The other form inputs (#1499).
- Keeping a link that was opened signed out and following it after sign-in (`navigation/content-links`, #1276).
- An email check when leaving the field. The server's answer stays the only one.

Client-breaking: none. No web route, remote, mutator, synced table or manifest changes. The new routes exist
only inside the native app.

## Capabilities

### New Capabilities

- `auth/native-sign-in-pages`: how the native app's signed-out pages follow each other, what back does on each, and
  when a field reports a mistake.

### Modified Capabilities

None. `auth/sign-in-screens` and `auth/profile-completion` keep their wording and rules.

## Impact

- `apps/native`: `src/app/_layout.tsx`, new routes in `src/app/signed-out/`, `src/start/AppStack.tsx`,
  `src/start/Screens.tsx`, `src/auth/screens/`, `src/auth/ui/`, `src/forms/`, and `src/push/PushActions.tsx`, whose
  buttons are the same component.
- `packages/shared/src/forms/`: the username and password rules. `packages/shared/messages/`: two labels for a
  screen reader.
- `apps/web/src/lib/components/forms/validation/schemas.ts`: imports those rules, same behaviour.
- `openspec/changes/add-native-app/design.md`, decision 15: the signed-out pages are stacked, not replaced,
  and its `navigation/back-navigation`: leaving them does not ask.
