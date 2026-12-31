# Review — loading-placeholders (#1926)

## Plan review (2026-12-31)

Plan rewritten after the owner chose the edit-form look; three plan rounds (reader + grounding each); round 3
clean apart from nits, all applied: see tasks.md history. Skeleton-form rounds were dropped with that approach.

## Implementation review round 1 (commit 841de7b50, code quality + security/accessibility)

Applied:

- iOS waiting form hidden from VoiceOver (`accessibilityHidden(waiting)` on the SwiftUI Form); doc note that the
  in-form title is silent too while waiting.
- Waiting and ready now render the same `FormScreen` instead of `EditNotice`/`FormWaiting`: no remount of the
  form and its fields when the row arrives. `EditNotice` only handles `missing`/`denied`; `FormWaiting` was
  removed and AGENTS.md updated.
- Waiting field trees get no-op `onChange`/open/guide handlers (guards against custom gestures).
- `pinned` footer also follows `waiting` (`pointerEvents` and dim).
- `WaitingIndicator` checks `!visible` first, labels the spinner with `common_syncing`, and has a `Hidden` story;
  `useDelayedTrue.test.ts` covers unmount timer cleanup.
- `SettingsForm` split into `SettingsRows` to get the function below the fallow health threshold (CI `check`).

Open low items left as documented trade-offs: slow note may wrap in the Android header at very large text;
Android header title below the bar is hidden with the form during waiting/busy (pre-existing busy behaviour);
the slow swap is not announced separately.

## Checks

- `npm run check -w @grnyte/native`: 0 errors; eslint/prettier clean on touched paths.
- `npm run test:run -w @grnyte/native`: 255 files / 1871 tests passed.
- `lint:duplication` clean; `lint:health` 155 above threshold = baseline (CI `check` green on 40ccc80d).
- Device: shared iPhone simulator + shared Android phone — `SettingsForm/Waiting` dimmed blank rows, indicator
  Visible/Hidden and Slow note verified on both.
- Not captured live: a >500 ms wait inside a real edit form on device (needs a signed-in account whose row is
  absent); covered by `useDelayedTrue` unit tests, the indicator stories, and the shared `FormScreen waiting`
  path (same `busy` disabling path as existing saves).
