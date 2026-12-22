## Why

No pull request runs the native app's unit tests or lints it, and nothing builds the app until someone builds it by
hand. A change to the app's native setup can so break the Android build without anyone seeing it before the merge.
This is decision 21 of `openspec/changes/add-native-app/` ("Pull requests").

## What Changes

- `ci.yml` gains an `app` job on `ubuntu-latest`: prettier and eslint over `apps/native`, then the package's vitest.
  It runs on every pull request and on every push to `main` and `develop`, like the other jobs.
- The app's typecheck is not repeated there. The `check` job already runs it through the root `npm run check`.
- A new workflow `app-android.yml` runs `expo prebuild --platform android` and `./gradlew app:assembleDebug` for one
  architecture. It starts only for a pull request that changes `apps/native/app.config.ts`, a file under
  `apps/native/assets/` (prebuild makes the launcher icons from it) or `apps/native/plugins/`, `apps/native/package.json`, the root `package.json` (it holds the overrides), the lockfile or
  the workflow itself.
- The path rule is GitHub's own `paths` filter, which is why the build is a workflow of its own: a job inside `ci.yml`
  would need a step that compares commits. The filter looks at the whole pull request, so a later commit that touches
  only a screen still builds while the pull request changes the native setup.
- The lockfile is on the list although it also changes with a web dependency. An app dependency can move in the
  lockfile alone, and a build too many costs minutes on a public repository's free runners.
- The app has no local config plugin yet. `apps/native/AGENTS.md` names `apps/native/plugins/` as the folder for one.
- iOS builds on no pull request.

## Capabilities

### New Capabilities

### Modified Capabilities

## Impact

- One more job on every pull request, about two minutes.
- The Android build holds no secret and no signing key: it builds the development app, and its output is thrown away.
- No ruleset requires the new checks. A required check on the Android build would hang on every pull request the
  filter skips.
