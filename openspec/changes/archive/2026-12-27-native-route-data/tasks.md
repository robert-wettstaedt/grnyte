# Tasks

## 1. The data

- [x] 1.1 Create `packages/shared/src/topo/best.ts` with its test, remove `selectTopoForRoute` from the web's `mapper.ts` and import the
      shared rule in its three pages.
- [x] 1.2 Create `apps/native/src/route/data/routePage.ts` with its test: the query, the row and previous and next.
- [x] 1.3 The line on `src/route/` in `apps/native/AGENTS.md`.

## 2. Check it

- [x] 2.1 The web's three pages use the shared rule: its tests moved with it, and the web's typecheck is clean.
- [x] 2.2 Prettier, eslint, the tests and typecheck of the three packages, `lint:unused`, `lint:duplication`, `lint:health`.
