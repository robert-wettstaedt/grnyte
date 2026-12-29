# Tasks

Paths are under `apps/native/src/`.

## 1. Reproduce

- [x] 1.1 Record both flaws on an iPhone simulator and write the measured time into the design.

## 2. Fix

- [x] 2.1 `markdown/names/watchOnce.test.ts`, first and seen red: a second reader of the same statement and parameters gets the
      same watch with its answer already in it, other parameters get their own, and a changed row reaches the kept watch.
- [x] 2.2 Create `markdown/names/watchOnce.ts` from the lines in `grades.ts`, and use it there and in `settings/useGradeScale.ts`.
      Verify: 2.1 is green. - Apply note: after that break the module twice (the watch is not stored, the parameters are not in the key): 2.1 is red.
- [x] 2.3 `ResultList.tsx`: the limit on `note`. Verify: 3.2. Texts: no new key.
- [x] 2.4 `apps/native/AGENTS.md`: the line on `useGradeScale()` says that it is kept, and how.

## 3. Check it

- [x] 3.1 iPhone, with 1.1's steps and recording: no frame shows rows without grades. Then another scale in the settings and back
      to the results: they read in the new one. The first scale is put back.
- [x] 3.2 iPhone at the largest text size, light and dark, German once: the line at the end is not larger than the names.
- [x] 3.3 Android phone: 3.1's recording and 3.2, and the settings of the phone put back.
- [x] 3.4 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
