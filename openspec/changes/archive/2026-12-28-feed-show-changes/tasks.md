# Tasks

## 1. Shared

- [x] 1.1 Test first: `packages/shared/src/entities/feed/event/change/storedName.test.ts` (a plain name, no value, a nameless route, a nameless block with its place), seen red. Then create `storedName.ts`, and let the web's `storedName.ts` call it. The web's `storedName.test.ts` passes unchanged.
- [x] 1.2 Add `events_changesTitle` ("Changes", "Änderungen") and `events_changeSpoken` to `en.json` and `de.json`: "{field}: from {before} to {after}" and "{field}: von {before} zu {after}". The catalogue tests pass.

## 2. The rules in the app

- [x] 2.1 Test first: `apps/native/src/feed/change/changed.test.ts`: two edits of one route are one place; two routes are two with their names; one of two rows changed carries its name; a deleted place has its stored name; a description alone is none; an import is none; a new route is none. Then create `changed.ts`, and change `rows/entity.ts` (`FeedView`) and `card/view.ts` (`viewOf`). `wishes.test.ts` gets a case that a reaction keeps `changed`.
  - Apply note: a deleted place is tested with a rename (its name) and with only a grade change ("Unnamed", never the grade's id).
- [x] 2.2 Test first: `apps/native/src/feed/change/values.test.ts`: every kind this change draws, an empty side as "Not set", a value that no longer fits its format shown as stored, a grade that has not arrived as nothing and not as "Not set", and what is spoken for two sides and for one. Then create `values.ts`.
  - Apply note: an old grade that has not arrived is left out, and only the new one is said. Without the new one neither side shows, or the old grade would look like the new one.
  - Apply note: a role's label is a module of its own, `feed/change/role.ts`.

## 3. The look

- [x] 3.1 Create `feed/change/ChangeRow.tsx` (one change) and `ChangesSheet.tsx`, with stories: every kind, long names, several places, a source.
  - Apply note: the list pads its end by the safe area on iOS, as `Reactors` does.
- [x] 3.2 Create `feed/change/ChangesRow.tsx` (the button, which holds the sheet), with a story as the last row and as a box of its own.
  - Apply note: the button needs `layout` with `spring` of its own, and a `LayoutAnimationConfig skipEntering` that is always mounted around it, or it fades in each time a row of the feed is drawn.
- [x] 3.3 Change `RowsEntry`, `PlainEntry`, `MoreRow` (`last`), `PlaceEntry` and `AscentEntry` (hand on `gradeOf` and `imperial`). Their stories get: a quiet line, a whole entry, several places, more than four places, a member's role.
- [x] 3.4 Show the owner a first screenshot of iPhone and Android.
- [x] 3.5 Update the `src/feed/` paragraph in `apps/native/AGENTS.md`.

## 4. Verification

- [x] 4.1 Prettier, eslint, the shared, native and web feed tests, typecheck of all three, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.2 `/grnyte-verify-native` on iPhone and Android: both themes, both languages, landscape, tablet, foldable, smallest and largest text, screen reader. Recordings of the motion table in `design.md`, with reduced motion too. The PWA's list is compared once more.
  - Apply note: on Android the screen reader's labels were read from the accessibility tree, and TalkBack was not heard. German was checked on iPhone only.

## Discovered

- [later] #1728 Texts, topos and positions in the list.
