## 1. Remove first

- [x] 1.1 Nothing to delete: the profile step, `checkSession` and the wipe stay as they are. Add no second
      sign-out path and no new message key.

## 2. Rules, test first (vitest in Node, each seen red)

- [x] 2.1 `src/sync/start.ts`, `sessionEnded()`: with a stored session whose renewal is definitively refused it
      answers `true`, clears the device and calls `signedOut(true)`; with a renewal that goes through, or one
      that is never answered, it answers `false` and clears nothing.
- [x] 2.2 `src/sync/start.ts`, `signedOut(ended)`: `false` after the person's own `signOut`, `true` when an
      open account's session ended by itself, `false` when no account was open.

## 3. Screens

- [x] 3.1 `src/app/_layout.tsx`: an account without a profile row that was not confirmed just now asks
      `sessionEnded()` before the profile step shows; the layout keeps why the device was cleared until the
      next sign-in.
- [x] 3.2 `WelcomeScreen` shows the line above its buttons as an alert, with a story; `SignedOut` hands it on.

## 4. Checks

- [x] 4.1 prettier, eslint, `tsc`, vitest in `apps/native`, `lint:unused`.
- [x] 4.2 Review loop on the code.
