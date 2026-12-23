# Tasks

Paths are under `apps/native/` unless they start with `packages/` or `apps/web/`. "Decision 25" is
`add-native-app`'s design decision 25.

Every task that names a test writes it first and sees it fail before the code exists. Removed first: the Android
bar's own symbol component and the autolinking exclusion of `react-native-svg` (3.1).

## 1. Shared list

- [x] 1.1 `packages/shared/src/theme/icons.ts`: the list, with the types of names that have both symbols and of
      names with an active state. The entry type refuses `filled` without both symbols.
- [x] 1.2 `apps/web/.../Icon/icons.ts` typed against the list, with the three names the app adds. Test first:
      each name draws the Lucide icon the list gives it. Verify: removing a name from the map fails the type
      check.

## 2. App

- [x] 2.1 `src/icons/generate.ts` writes the Lucide map, the Material paths and the drawables. Test first: the
      written files are what the list generates; a drawable with two paths is refused. Verify: removing a name
      from the written map fails the type check.
- [x] 2.2 `src/icons/Icon.tsx` with stories for a symbol, a fallback, an active state and the whole list.
      Verify: an SF Symbol name or a `.fill` variant that does not exist fails the type check.
- [x] 2.3 `src/icons/nativeIcon.ts` and its Android file.

## 3. Subtraction

- [x] 3.1 Delete `src/shell/BarSymbol.tsx` and its story; the tabs name icons from the list; drop the
      autolinking exclusion.

## 4. Verification

- [x] 4.1 The PWA sweep over the touched paths. No page is driven: the PWA draws the same components from the same
      map, which only gained three names it does not draw yet.
- [x] 4.2 `/grnyte-verify-native` on an iOS simulator and an Android phone: a symbol, a fallback and an active
      state, in light and dark.
- [x] 4.3 `AGENTS.md` icon lines name both maps as the only lucide importers.
