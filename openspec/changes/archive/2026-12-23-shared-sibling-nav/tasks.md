# Tasks

Each moved test runs in the library first and fails there before its module exists. Subtraction found nothing
else to remove: every moved name has a caller, and no re-export stays behind in the PWA.

## 1. Library

- [x] 1.1 `packages/shared/src/navigation/siblings.ts` with `toSheetNav` and `SheetNav`, and its tests.
- [x] 1.2 `packages/shared/src/sync/phase.ts` with `QueryPhase`, `summaryOf` and `expectingMore`, and their tests.

## 2. PWA

- [x] 2.1 Every importer names the library; the definitions and their tests leave `apps/web`. The rule on
      collection summaries in `apps/web/AGENTS.md` points at the library.

## 3. Verification

- [x] 3.1 prettier, eslint, the `shared` and `browser` tests (no server module changes), typecheck of the web app,
      the library and the native app, `lint:duplication`, `lint:unused`, `lint:health`.
- [x] 3.2 The PWA at 375x667 and 1280x800: an area, a block, a route and a topo step to the next and previous
      sibling, wrap at both ends and show the position and the counts.
