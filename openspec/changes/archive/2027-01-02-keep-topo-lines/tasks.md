# Tasks

## 1. Steps after a refused save

- [x] 1.1 In `session.ts`, `rebase` lays the drawing, each undo and redo step and a running gesture's snapshot on the device's lines, pushes no step and drops the topo's `saved`. The tests for a line drawn meanwhile, for a line both redrew and for an added line without points are red before and pass after

## 2. A deleted and restored route

- [x] 2.1 After 1.1: in `session.ts`, `removeRouteEverywhere` takes the line out of `captured` and keeps it in `removed`, and `restoreRouteEverywhere` puts it back as design decision 2 says. The tests of its second and third item in design "Tests" are red before and pass after, one of them with the device caught up with a save before the restore; the existing route deletion tests pass unchanged
- [x] 2.2 In the edit page, the snackbar's Undo calls `restoreRouteEverywhere` after the restore succeeded. A test in `page.svelte.test.ts` is red before and passes after

## 3. Verification

- [x] 3.1 Drive the PWA's editor at 375x667 and 1280x800 as design "Verification" lists
- [x] 3.2 Prettier, eslint, the shared vitest, the web `browser` tests in `topos/edit/` and `topo/editor/`, the type checks of web, shared and native, `lint:unused`, `lint:duplication` and `lint:health` pass over the touched paths
