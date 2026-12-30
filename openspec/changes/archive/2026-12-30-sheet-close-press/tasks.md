# Tasks

## 1. Measure

- [x] 1.1 Reproduce the fault on an iPhone simulator and write the cause on #1884.

## 2. Fix

- [x] 2.1 `apps/native/src/ui/sheet/Sheet.tsx`: a touch in the sheet does not reach the list around it.

## 3. Check it

- [x] 3.1 iPhone, a sheet inside a scroll view: a press while a long list rolls is lost before 2.1 and closes the sheet after it.
- [x] 3.2 The tap on the status bar still scrolls the list to its top.
- [x] 3.3 Prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
