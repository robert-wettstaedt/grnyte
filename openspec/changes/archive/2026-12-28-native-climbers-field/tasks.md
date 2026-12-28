# Tasks

Paths are under `apps/native/src/`.

## 1. The rules

- [x] 1.1 Create `forms/fields/firstAscensionists/rows.test.ts`, then `rows.ts`: `rowsOf` and `toggled`. Verify: `npx vitest run`
      in `apps/native`, each test seen red first: the groups and their order, the reader by account and by "Me", names and
      usernames with case ignored, the limit that keeps those chosen, two with one name shown once and the reader by account too, and when a name can be added and is called new.

## 2. The search

- [x] 2.1 Move `ClimberSearch.tsx`, `ClimberSearch.android.tsx` (as `NameSearch`), `PillField.android.tsx` and its ref's type from
      `map/explore/search/` to `ui/search/`, with capitals for a person's name, and modify their importers and
      `stories.test.ts`. Verify: the map's search and the filter's page of first ascensionists on both systems.

## 3. The field

- [x] 3.1 Create `forms/fields/firstAscensionists/FirstAscensionistsField.tsx` with stories: none, one, several. Verify: the
      stories on both systems.
- [x] 3.2 Create `FirstAscensionistsPage.tsx`, `FirstAscensionistsPage.android.tsx` and what they share there, with stories: none,
      several, many, a name to add, a new name chosen, no match, loading, no answer. Verify: the stories on both systems.
- [x] 3.3 Modify `apps/native/AGENTS.md`: the field and its page, `ui/search/`, and what the form still brings. Verify: read.

## 4. Check

- [x] 4.1 A first version for the maintainer to try, on iPhone and Android, before the full review.
- [x] 4.2 On a temporary route with `FormScreen`: search, add, take off and leave, on both, with the keyboard open.
- [x] 4.3 iPhone: light, dark, German, landscape, smallest and largest text, a tablet, a foldable, the accessibility tree.
- [x] 4.4 Android: the same on the phone, and TalkBack reaches choosing, adding and taking off.
- [x] 4.5 A recording of choosing, adding and taking off on both, with reduced motion too.
- [x] 4.6 Comment on #1734 what its form brings: the read of the first ascensionists, the bar, the title and the line above the
      list. Verify: the comment.
- [x] 4.7 Prettier, eslint, vitest, the typecheck, `lint:unused`, `lint:duplication`, `lint:health`. Verify: all pass.
