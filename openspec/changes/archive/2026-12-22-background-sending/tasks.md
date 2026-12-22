# Tasks

Paths are relative to `apps/native/`. "Tests" means `npx vitest run` there. Every new test is seen red once by breaking
the code it covers. Task numbers of the issue: groups 1 and 2 are A7.7, group 3 is A7.8.

## 1. Background sending

- [x] 1.1 Install `expo-notifications`, `expo-background-task` and `expo-task-manager` at the versions of `bundledNativeModules.json`, or one patch below where the package release-age rule refuses the newest, and add the first two to `plugins` in `app.config.ts` (modify). Verify `npm ls react react-native` shows one copy each and `npx expo export --platform ios` and `android` bundle.
- [x] 1.2 `src/sync/start.ts`: `drain` takes its limit; add `background(account)` (modify). Verify the two `background` tests of design 7.
- [x] 1.3 `src/sync/native.ts`: define the task at module scope and register it (modify). Verify with `triggerTaskWorkerForTestingAsync` on a dev build and `adb shell cmd jobscheduler run -f` on Android that a queued write is sent while the app is closed.

## 2. Refusal notification

- [x] 2.1 `src/sync/refusal.ts` with `subjectLine` and the rule of design 1, and its test (create). Verify the four cases of design 7.
- [x] 2.2 `start.ts` passes `refused` on with the database; `native.ts` raises the notification in the `uploads-sync` channel, created first on Android; add `push_channelUploadsSync` to both catalogues (modify). Verify the `refused` test of design 7.
- [x] 2.3 `src/temp/refusals/Refusals.tsx`, rendered by the root layout, and a permission button on the debug screen (create). Verify on both platforms that a write refused in the background raises one notification naming it, that opening it shows the notice, and that one refused in the foreground raises none.

## 3. Reminder

- [x] 3.1 `start.ts` tells `remind` the queued count on leaving and `0` after an upload that empties the queue (modify). Verify the two `remind` tests of design 7.
- [x] 3.2 `native.ts` schedules, replaces and cancels the one reminder; add `queued_reminderTitle` and `queued_reminderBody` to both catalogues; `EXPO_PUBLIC_REMINDER_SECONDS` shortens the day (modify). Verify on both platforms with the delay shortened: it fires when writes stay queued, and not after they are sent.

## 4. Hand back

- [x] 4.1 `apps/native/AGENTS.md`: the layout lines for the new files and any fact that cost time (modify).
- [x] 4.2 The verification sweep over the touched paths: prettier, eslint, tests, typecheck, `npm run lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.3 `/grnyte-verify-native` for the temporary notice: light and dark on an iPhone and an Android phone. German waits for #1301.

## Discovered
