## Why

Every Android Release build crashes at launch, before any JavaScript runs. `expo-background-task` brings in
WorkManager, which starts with the app and creates its Room database by reflection. R8, which shrinks Release builds
only, removes the constructor that call needs: Room's own keep rule names the class and no constructor.

## What Changes

- `apps/native/app.config.ts` loads Expo's config plugin `expo-build-properties` with one more keep rule for R8.
  Prebuild appends it to the generated `proguard-rules.pro`.
- `app.config.test.ts` holds the rule.
- `apps/native/AGENTS.md` says to try a Release build after adding a native module, because a debug build is not
  shrunk and cannot show such a crash.

## Non-goals

- A Release build on pull requests.
- Turning the shrinking off, or keeping more than the constructor.

No URL, remote function or synced table changes, so open web tabs are not affected.

## Capabilities

### New Capabilities

### Modified Capabilities

## Impact

- One new dependency of the native app, `expo-build-properties`, used at prebuild only.
- The generated Android project changes: prebuild again before the next Release build.
