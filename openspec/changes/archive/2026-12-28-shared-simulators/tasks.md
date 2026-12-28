# Tasks

## 1. Cleanup, test first

- [x] 1.1 `scripts/nativeCleanup.test.ts`: `all` leaves the shared simulators alone; seen red with the naming rule loosened

## 2. Rules

- [x] 2.1 Check on a wiped shared simulator that the permission is still there
- [x] 2.2 `grnyte-verify-native`: the section "The shared simulators", and "Build and run", "Ground rules" and "Cleaning up" fitted to it
- [x] 2.3 `AGENTS.md`: the naming line
- [x] 2.4 `review-loop`: the driving reviewer gets the UDIDs of the simulators its implementer holds

## 3. Verify

- [x] 3.1 The wipe commands of the new section run once on a shared simulator. Not run: installing an existing build on a second one, for lack of a build
- [x] 3.2 prettier, eslint and the root vitest project over the touched paths, `lint:unused`, `lint:duplication`, `lint:health`
