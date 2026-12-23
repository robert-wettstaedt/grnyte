# Tasks

Each moved test runs in the library first and fails there before its module exists. Subtraction found nothing
else to remove: every moved name has a caller, and no re-export stays behind in the PWA.

## 1. Library

- [x] 1.1 `packages/shared/src/entities/membership/region/permissions.ts`: the permission names, `RegionAccess`,
      `checkRegionPermission`, `canDeleteCreatedRow`, `canEditRegion` and `canReadRegion`, with their tests.
- [x] 1.2 A `permissions.ts` with its tests beside it for area, block, route, topo, file, ascent, moderation and
      report. `packages/shared/AGENTS.md` names the file.

## 2. PWA

- [x] 2.1 Every importer, server and mocks included, names the library; the definitions and their tests leave
      `apps/web`. `apps/web/AGENTS.md` says where the rules are.

## 3. Verification

- [x] 3.1 prettier, eslint, the `shared` and `browser` tests, typecheck of the web app, the library and the native
      app, `lint:duplication`, `lint:unused`, `lint:health`. The database schema generates no migration.
- [x] 3.2 The PWA at 375x667 and 1280x800, as a member, a maintainer and an admin: the actions of an area, a
      sector, a block, a route and a parking spot match decision 27's table.
