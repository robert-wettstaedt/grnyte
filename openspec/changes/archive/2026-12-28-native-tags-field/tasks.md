# Tasks

Paths are under `apps/native/src/`.

## 1. The rules

- [x] 1.1 Create `forms/fields/tags/tags.test.ts`, then `tags.ts`: `toggled`. Verify: `npx vitest run` in `apps/native`,
      each test seen red first.

## 2. The list

- [x] 2.1 Move `map/explore/filter/rows/selectable.tsx` and `selectable.android.tsx` to `forms/fields/tags/`, with
      Material's checkbox on Android. Verify: the story of `ClimberList` on both systems.
- [x] 2.2 Create `forms/fields/tags/TagSection.tsx` with stories in Expo UI's own `Host` and `FieldGroup`, change
      `app/map-filter/tags.tsx` to show it in `SheetForm`, delete `TagList.tsx` and its stories. Verify on both systems: the
      filter's page of tags still chooses and keeps tags.

## 3. The field

- [x] 3.1 Create `forms/fields/tags/TagsField.tsx` with stories: none, some, many. Verify: the stories on both systems.
- [x] 3.2 Create `forms/fields/tags/TagsPage.tsx` and `TagsPage.android.tsx` with stories: none, some, many, a removed tag.
      Verify: the stories on both systems; the removed tag can be taken off and put back.
- [x] 3.3 Change `apps/native/AGENTS.md`: the field and its page in the list of fields, and what its form still brings. Verify: read.

## 4. Check

- [x] 4.1 First pictures on iPhone and Android for the maintainer.
- [x] 4.2 iPhone: light, dark, German, landscape, smallest and largest text, a tablet, the accessibility tree. Not on a
      foldable: the width is `FormBody`'s, which was checked there.
- [x] 4.3 Android: the same on the phone, and TalkBack says each tag and whether it is checked.
- [x] 4.4 A recording of choosing and taking off a tag on both, with reduced motion too.
- [x] 4.5 Prettier, eslint, vitest, the typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
