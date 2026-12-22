## Why

The server can push to app installations, but the app never registers one. Issue 1282 brings the app's side of
`openspec/changes/add-native-app/` (design decision 4): the ask, the registration, the phone without a push
service, and the unregister on sign-out.

## What Changes

- A soft ask card before the system prompt, with the PWA's texts. Declining the card or the prompt stores
  nothing. A permission that is off shows a card with a button to the system settings.
- Registration through `push/register`: an installation id made on first launch, the device token, transport,
  platform, app version, app ID and, on iOS, the APNs environment of the build. It runs when the signed-in app
  shows, on every newly stored session, on a rotated token and on a return to the foreground with a
  permission granted meanwhile.
- A phone whose push service gives no token is not registered and shows a note.
- Sign-out and a session the server ended: the registered token is kept as a pending unregister, sent by token
  at once and again on later starts until the server took it. A registration never overtakes it.
- The debug screen's "Allow notifications" button goes.

Not in this change: Android channels and the test notification (#1283), the inbox, opening a notification, the
badge and notifications while the app is in front (#1284), the settings screens that will hold the card
(#1271), German copy at run time (#1301), the theme (#1265).

## Capabilities

### Modified Capabilities

None. The requirements are those of `notifications/native-push` in `add-native-app`; this change proves the
registration, no-push-service and sign-out ones in the app.

## Impact

- `apps/native`: new `src/push/` (rules, the card and its stories), `src/sync/native.ts`, `src/app/`,
  `app.config.ts` (`extra.apnsEnvironment`, the Firebase file path from the environment), `src/temp/debug/`.
- `packages/shared/messages`: `push_deniedBodyApp`, `push_openSettings`, `push_unavailable`.
- No new dependency and no server change.
