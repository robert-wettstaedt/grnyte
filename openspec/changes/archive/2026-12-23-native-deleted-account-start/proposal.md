## Why

A device can still hold the sign-in of an account that was deleted elsewhere. Its access token stays valid for
up to an hour, so the sync stream connects, finds no profile row, and the app shows the profile step as if the
account were new. Only submitting that step tells the person. Issue 1420.

When the token has already expired the auth client drops the session by itself and the app returns to the first
screen, but it says nothing about why.

## What Changes

- Before the profile step shows for an account that was not confirmed just now, the app renews its session
  with the auth service. A definitive refusal signs the device out and clears it, as every ended session does.
  Offline, or any answer that proves nothing, shows the profile step as today.
- When a device is cleared because its session ended, and not because the person signed out, the first screen
  says so once: `auth_sessionEnded`. The line goes with the next sign-in or app start.

Decisions taken without the owner, each easy to change:

- The check sits on the device and reuses `checkSession`, which already tells a definitive refusal from an
  outage. No new endpoint.
- The line is `auth_sessionEnded`, not `auth_accountDeleted`. A refused renewal proves the session is gone, not
  why: a session revoked from another device looks the same. Saying "deleted" for certain needs an answer from
  the server, which is a contract change of its own.

Not in this change: a server answer that names the deletion, German copy (#1301), the theme (#1265).

## Capabilities

### Modified Capabilities

None. `auth/profile-completion` and `auth/native-sign-in` already ask for this; the change proves it in the
app.

## Impact

- `apps/native`: `src/sync/start.ts` (the check, and why a device was cleared), `src/sync/native.ts`,
  `src/app/_layout.tsx`, `src/auth/screens/SignedOut.tsx`, `src/auth/screens/WelcomeScreen.tsx` and its story.
- No new dependency, no new message key, no native build.
