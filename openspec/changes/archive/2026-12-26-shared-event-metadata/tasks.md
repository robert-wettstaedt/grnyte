# Tasks

Each moved test runs in the library first and fails there before its module exists.

## 1. Move the formats

- [x] 1.1 `packages/shared/src/geo/coords.ts`, with `Coords` that `geo/distance.ts` imports. It has no test yet: write one
      (round trip, estimated pin, unreadable text) and see it fail first. The shared tests pass.
- [x] 1.2 `packages/shared/src/entities/guidebook/topo/change.ts` with its test. The shared tests pass.
- [x] 1.3 `packages/shared/src/entities/feed/event/metadata.ts` with its test. The shared tests pass.
- [x] 1.4 Every importer in `apps/web` names the library and the three web files are gone. A search for the old paths finds
      nothing and the web app's typecheck passes.

## 2. Verification

- [x] 2.1 prettier, eslint, the shared tests, the web's feed and topo tests with an unchanged snapshot, typecheck of the
      web app, the library and the native app, `lint:duplication`, `lint:unused`, `lint:health`.
- [x] 2.2 The server tests of the touched writers pass on a throwaway database (`ci/local.sh`).
- [x] 2.3 `guidebook-import.ts` (it loads `guidebookApply.ts`) and `fix-topo-point-order.ts` still load their imports.
- [x] 2.4 The web feed at 375x667 and 1280x800 shows a moved pin, a topo edit and a deletion with its counts as before.
