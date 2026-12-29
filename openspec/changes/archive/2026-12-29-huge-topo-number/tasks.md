# Tasks

## 1. Readers

- [x] 1.1 In `path.test.ts`, expect `[]` for a 39-digit number, a negative one and one that parses to `Infinity`, and just over the limit in x and in y, and the points of a line at exactly the limit; see the refused ones fail
- [x] 1.2 Limit the coordinates in `convertPathToPoints`; `path.test.ts` passes

## 2. Server

- [x] 2.1 In `mutators.server.test.ts`, push `topos.saveLines` with a 40-digit number, expect a refusal and no stored row; see it fail against a throwaway database
- [x] 2.2 Refine `topoLineSchema` with `convertPathToPoints`, blank text still accepted; the test and the suites that save lines pass

## 3. Checks

- [x] 3.1 The temporary stories with huge numbers show the other lines on the iPhone simulator and the Android phone; remove the stories
- [x] 3.2 A temporary web story of `Topo.svelte` with a huge number shows the other lines at 375x667 and 1280x800; remove it
- [x] 3.3 Run prettier, eslint, the touched tests, typecheck, `lint:unused`, `lint:duplication` and `lint:health`
