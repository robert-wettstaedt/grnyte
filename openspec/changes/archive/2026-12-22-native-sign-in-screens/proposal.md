## Why

The native app signs in with a temporary screen and sends anyone without a profile to the web app. Issue 1274
brings the real password flows of `openspec/changes/add-native-app/` (design decision 7): create account, code
entry, the profile step, sign-in and forgot password, against the existing `/api/app/v1` contract.

## What Changes

- An app API client: JSON calls with `X-App-Version`, the one error shape as a message, and the update notice
  on `app_update_required`.
- The proof-of-work solve on the device, with native PBKDF2.
- Full-page screens for sign-in, create account, the mailed code, a new password, forgot password and the
  profile step. They replace each other; nothing is stacked.
- An account without a profile gets the profile step in the app instead of being signed out.
- The temporary sign-in screen goes; the temporary sign-out button stays until settings bring the real one.

Not in this change: Apple and Google (#1275), re-auth, app links and the real sign-out (#1276), the welcome
choice, German copy and plural formatting (#1301), the theme (#1265), stories (Storybook is not merged).

## Capabilities

### Modified Capabilities

None. The requirements are the client contracts of `auth/native-sign-in` and the flows of
`auth/sign-in-screens`, `auth/email-codes` and `auth/profile-completion`; this change proves them in the app.

## Impact

- `apps/native`: `src/auth/` (client, proof-of-work, flows, screens), `src/app/_layout.tsx`, `src/sync/native.ts`,
  `src/temp/signin/` removed.
- Dependencies: `react-native-quick-crypto` with `react-native-nitro-modules` and `react-native-quick-base64`
  (native modules, so a new native build); `altcha-lib` as a dev dependency for the solver's test.
- `packages/shared/messages`: `auth_finishInWebApp` removed.
