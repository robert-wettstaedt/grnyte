## 1. Remove first

- [x] 1.1 Delete `src/temp/signin/SignIn.tsx`, the `finishInWebApp` result of `signIn` and the layout's sign-out
      of an account without a profile. Move the sign-out button to `src/temp/signout/`. Remove
      `auth_finishInWebApp` from both message files once nothing reads it.

## 2. Rules, test first (vitest in Node, each seen red)

- [x] 2.1 `src/auth/api.ts`: every call carries `X-App-Version` and JSON; a refusal answers its code, field,
      params and message; `app_update_required` reports the minimum version; no answer is `offline`.
- [x] 2.2 `src/auth/message.ts`: an error code becomes the catalogue's line with its params filled in,
      `refused_for_security` shows the server's text, an unknown code the generic line.
- [x] 2.3 `src/auth/proofOfWork.ts`: solves a challenge that `altcha-lib` issued and `verifySolution` accepts.
- [x] 2.4 `src/auth/flows.ts`, sign-in: an unconfirmed account posts the password as entered to
      `signin/unconfirmed` and answers the code step; `alreadyConfirmed` signs in again.
- [x] 2.5 `src/auth/flows.ts`: sign-up and resend fetch and solve a challenge; a confirmed code stores its
      session for `profile`, holds it for `choosePassword` until the password is saved, and answers
      `forgotPassword` without one.

## 3. Screens

- [x] 3.1 Fields, buttons and the page frame in `src/auth/ui/`, light and dark.
- [x] 3.2 Sign-in and create account (one screen, two modes), code entry (one-time-code autofill, resend wait), new password, forgot
      password, as one signed-out flow.
- [x] 3.3 Profile step for a signed-in account without a profile, with sign-out as the way out.
- [x] 3.4 Layout: the signed-out flow and the profile step replace the temporary screen.

## 4. Verify

- [x] 4.1 Sweep over the touched paths: prettier, eslint, vitest, typecheck, `expo export` for both platforms,
      `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.2 Drive each check of the issue on the iOS Simulator and an Android device, light and dark.

## Discovered
