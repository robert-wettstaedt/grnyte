# Tasks

Native paths are under `apps/native/src/`. Each test is seen red first.

## 1. Shared form parts

- [x] 1.1 Modify `forms/actions/bar.ts`, `forms/FormBody.tsx`, `forms/FormBody.android.tsx` and `forms/FormScreen.tsx`: `about` is the card, `subtitle` a text. Modify
      `FormBody.stories.tsx` (the card alone, and the card with the line arriving at the press of a button), and move the two callers with a card,
      `ascents/form/AscentForm.tsx` and `AscentFields.stories.tsx`, to `about`. Verify: typecheck, and the stories on both systems.
- [x] 1.2 Create `forms/fields/group/FieldCards.tsx` from `route/form/FieldPair.tsx`, with `FieldCards.stories.tsx` (together, apart, three fields). Delete
      `FieldPair.tsx` and modify `RouteFields.tsx`. Verify:
      `stories.test.ts`, and the route form's stories look as before.
- [x] 1.3 Modify `forms/row/useEditable.ts` (the reader's id for `canEdit`) and `forms/row/EditNotice.tsx` (the text for `denied`). Verify: typecheck.

## 2. One shape of values

- [x] 2.1 Modify `ascents/form/device/logAscent.ts` and `refusedAscent.ts` with their tests: `AscentValues` by the server's names, `null` for nothing. Verify: the
      tests of both, whose queued args are the same as before. The fields and `AscentSteps` follow in 3.1 and 3.2, and the typecheck passes after those.
- [x] 2.2 Modify `ascents/form/device/editedAscent.ts`, test first: it answers the route, `null` for one that is not there, and `editedQuery` and `toEditedAscent` are exported for the watched row. Verify: its test.

## 3. The page

- [x] 3.1 Modify `ascents/form/AscentFields.tsx` and its stories: `conflicts`, a story with a choice at each field and one at the grade alone. Verify: the stories on both systems.
- [x] 3.2 Modify `AscentContext.ts`, `AscentSteps.tsx` and `AscentScreen.tsx`, delete `AscentForm.tsx`, and modify `stories.test.ts`. Verify: an ascent is logged as before, and an unknown route is told.
- [x] 3.3 Create `ascents/form/AscentEditSteps.tsx` and the routes `app/(modals)/ascents/[id]/edit/{_layout,index,notes}.tsx`. Modify `start/links.test.ts` and `start/routes.test.ts`, first, and `stories.test.ts`.
      Verify by link: the form, an unknown ascent, somebody else's.
- [x] 3.4 Modify `ascents/row/useAscentRow.tsx`: "Edit" opens the form. Modify `ui/gaps.ts`. Verify: typecheck, and in the app.
- [x] 3.5 Texts: every key exists in both languages. Verify: no new key in `packages/shared/messages/`.
- [x] 3.6 Modify the comment in `apps/web/src/lib/entities/logbook/ascent/write/mutators.ts`. Verify: it names `update`.
- [x] 3.7 Modify `apps/native/AGENTS.md`: `FieldCards`, `about`, and who edits an ascent. Verify: it names `FieldCards` and `about`, and says that `ascents/form/` edits an ascent too.

## 4. Check the page

- [x] 4.1 A first look on iPhone and Android, shown to the maintainer before the review.
- [x] 4.2 On a throwaway stack: an edit made offline shows at once and reaches the server; every field changed on two devices brings the choice, and a save after it succeeds; temperature,
      humidity and photos stay; an ascent deleted meanwhile.
- [x] 4.3 Both systems: phone and tablet, portrait and landscape with a screenshot of each, dark, German, smallest and largest text, accessibility tree and TalkBack. Android: phone only.
- [x] 4.4 A recording of a conflict and the save on both systems, with reduced motion too; row, form and notes on Android.
- [x] 4.5 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for both systems.
