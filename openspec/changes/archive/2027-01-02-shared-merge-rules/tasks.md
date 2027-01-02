# Tasks

## 1. Move the rules

- [x] 1.1 Move the fields, types and `mergeArgs` with `sides.test.ts`; verify the test is red with `was` left out of `mergeArgs`
- [x] 1.2 Add `nameBeside` with a test, red when equal names get no place; use it in `MergeSheet.svelte`
- [x] 1.3 Move `devicePreview` and `MergePreview`; verify `preview.device.server.test.ts` on a throwaway database

## 2. Check

- [x] 2.1 Run prettier, eslint, the tests and type checks of both packages, `lint:unused`, `lint:duplication` and `lint:health`
- [x] 2.2 Drive a merge of two routes in the PWA at 375x667 and 1280x800, with equal names in different places and one field that differs
