# Tasks

## 1. Limit

- [x] 1.1 In `path.test.ts`, expect `[]` for a line of 1,001 characters and the points of one with exactly 1,000; see the first fail before the change, and the second with `>=` in place of `>`
- [x] 1.2 In `mutators.server.test.ts`, push `topos.saveLines` with a readable line over the limit and with one of spaces, expect refusals and no stored row; see both fail against a throwaway database
- [x] 1.3 Limit the length in `convertPathToPoints`, and let only an empty text past it in `topoLineSchema`; the tests and the suites that save or read lines pass

## 2. Checks

- [x] 2.1 In a temporary native story, the densest zigzag and the most start holds that fit the limit open without blocking the app, drawn and dashed, and a longer line leaves the other lines shown, on the iPhone simulator and the Android phone; remove the story
- [x] 2.2 The same in a temporary web story of `Topo.svelte` at 375x667 and 1280x800; remove it
- [x] 2.3 Run prettier, eslint, the touched tests, typecheck, `lint:unused`, `lint:duplication` and `lint:health`

## Discovered

- [x] [you] Query the longest line in production, read-only; the longest has 154 characters
