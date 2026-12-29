# Tasks

Each new test runs first and is seen red. Reads are tested on a device database (`deviceDatabase`).

Seams: each statement on a device database, `favoritesOf` on its records. The hooks have none (no component runner): they only join tested
rules.

Removed on the way: nothing. Both reads are new files, and no code they touch becomes dead.

Paths are under `apps/native/src/`.

## 1. First ascents

- [x] 1.1 Create `profile/routes/firstAscents.ts` and `firstAscents.test.ts`. Verify by test: latest year first, the same year by id, no
      year last; two linked first ascensionists give one list and a shared route once; another person's routes and an unlinked name are
      left out; a route that is gone is left out; the same routes as the shared `ROUTE_LIST_SQL` gives the web for the same first ascensionists.
- [x] 1.2 Create `profile/routes/useFirstAscents.ts` with its `fallow-ignore-file unused-file`. Verify: typecheck and `lint:unused`.

## 2. Favorites

- [x] 2.1 Create `favorites/favorites.ts` and `favorites.test.ts`. Verify by test: three lists, each newest first; another person's are left
      out; the place of a block and of an area with two, one and no area above; a block without a name, a sector; the first photo of a
      block, one without a photo before and after the guidebook arrived; an object that is gone is in no list and in `all`; one set and one
      removed by `saveFavorite` offline; the same names of places as the shared `MAP_SQL` and `AREA_MAP_SQL` give the web.
- [x] 2.2 Create `favorites/useFavorites.ts` with its `fallow-ignore-file unused-file`. Verify: typecheck and `lint:unused`.

## 3. Finish

- [x] 3.1 Measure as in design 5 with a scratch script, and check there that a watch gives the rows again when only their order changed.
      Verify: 500 favorites take less than 50 ms.
- [x] 3.2 Name both reads in `apps/native/AGENTS.md`. Verify: no path in it is wrong.
- [x] 3.3 Prettier, eslint, the native tests, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

No new copy. There is no screen to drive.
