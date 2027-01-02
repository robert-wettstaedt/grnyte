# Tasks

Native paths are under `apps/native/src/`.

## 1. The fingerprint in shared

- [x] 1.1 Create `packages/shared/src/entities/device/fingerprint.ts` from the web's `components/forms/seed/fingerprint.ts`, delete that file and point its importers and `apps/web/.claude/rules/form-seeding.md` at shared; verify the web type check passes and no file outside `openspec/` names the old path
- [x] 1.2 Create `packages/shared/src/entities/device/offBlockLines.ts` from the web's `topo/editor/fingerprint.ts` and `route/model/offBlockLines.ts`, move the test beside it, delete both files and point the importers and the mock in `moves.test.ts` at shared; verify the moved test is seen red once with the sort removed, then green, and the web tests of moves, merges, block order and topo order pass
  - Apply note: the mock in `moves.test.ts` keeps the other exports with `importOriginal`.
  - Apply note: the test pins one literal hash each of `orderFingerprint` and `offBlockLinesFingerprint`, taken before the move.

## 2. The read

- [x] 2.1 Create `picker/region/places.ts` with `places.test.ts` written first over a device database: only the region asked for, a row made offline, an untyped area, the chain above three areas deep and in a circle, a nameless block, the order of a level, a search; verify red, then green
  - Apply note: `matching` uses the shared `matchesText`.
- [x] 2.2 Create `picker/region/useRegionPlaces.ts` (`places`, `settled`, `failed`, `retry`) and modify `temp/picker/PickerDemo.tsx` to take its rows, path and search from it; verify on an iPhone simulator with the throwaway stack: a sector opens with its blocks, the path leads back, a search result opens its place, a block renamed offline changes without reopening the region (the app has no form yet that adds one; `places.test.ts` holds a row made offline), and with the `map` stream left out of that stack's sync config the page loads instead of saying that there is nothing
  - Apply note: `comparing` is keyed by uuid; a test holds an area and a block of the same number.
  - Apply note: the check without the `map` stream runs on a fresh install, in an untracked copy of the sync config.
  - Apply note: break the SQL for one run and log that the hook answers `failed` and not `settled`.
- [x] 2.3 Measure the read and `regionPlaces` over 3,000 blocks in the test database; verify the numbers stand in the pull request and both together stay under 100 ms on the development machine

## 3. Hand-over

- [x] 3.1 Modify `apps/native/AGENTS.md` ("Layout"): `src/picker/region/`; verify with prettier
- [x] 3.2 Comment on issues 1995 and 2002 what the read answers and where the fingerprint is; verify by the links in the pull request
- [x] 3.3 The sweep over the touched paths: prettier, eslint, shared and native vitest, the touched web tests in `server` and `browser`, the type checks of web, shared and native, `lint:unused`, `lint:duplication`, `lint:health`; the web viewports do not apply, no web screen changes; verify every command exits 0

## Discovered

- [ ] [later] #2081 A region joined after the first sync reads as empty until its places arrive
