# Tasks

## 1. App job

- [x] 1.1 `app` job in `.github/workflows/ci.yml`: prettier, eslint and vitest of `apps/native`. Each command run
      first in a fresh install of the worktree

## 2. Android debug build on native changes

- [x] 2.1 `.github/workflows/app-android.yml` with the path filter. `expo prebuild --platform android` run first in
      the worktree without any environment
- [x] 2.2 `apps/native/AGENTS.md`: what runs on a pull request, and the folder for a local config plugin

## 3. Verify

- [x] 3.1 prettier, eslint, `lint:unused`, `lint:duplication`, `lint:health`, and both workflows parse as YAML

## Discovered

- [x] [blocks-PR] The first `app` run failed in `apps/native/src/sync/start.test.ts`: every auth client a test makes
      renews on a 30 s timer that outlived its test, and one logged an error into a later test that expects none. The
      teardown now stops each client's timer

- [x] [you] The checks can only be seen on the pull request: push the branch. Then, on the pull request: the `app` job is green, a commit that breaks one app test turns it red
      and is removed again, and the Android build runs (the pull request adds its workflow) and is green
- [ ] [you] A pull request that changes only a screen must not start the Android build. The next such pull request
      after the merge shows it: its checks list no "App Android build"
