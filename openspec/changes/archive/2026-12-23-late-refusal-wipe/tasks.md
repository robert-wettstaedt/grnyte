## 1. Fix

- [x] 1.1 Show the fault in `start.test.ts`: a renewal that hangs, a sign-out, its refusal, and a sign-in while the second wipe runs. Red on the old code, which leaves nothing stored
- [x] 1.2 Ignore a `SIGNED_OUT` while the device is cleared and no account has signed in or opened since
- [x] 1.3 Cover what must still clear the device: the next account's session refused, ended before its database opened, or its database opened during the wipe

## 2. Verify

- [x] 2.1 See each new test red without the line it covers
- [x] 2.2 Prettier, eslint, the native vitest file, typecheck, and the fallow lints
