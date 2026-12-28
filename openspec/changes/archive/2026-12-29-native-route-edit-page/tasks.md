# Tasks

Native paths are under `apps/native/src/`.

## 1. Small additions to finished parts

- [x] 1.1 Modify `packages/shared/src/entities/guidebook/route/was.ts`: export `sameTags` and `sameFirstAscensionists`, and use them in
      `routeEditWas`. Verify: `was.test.ts` stays green, with a case for each.
- [x] 1.2 Create `forms/fields/page/StepBar.tsx` from `TextStep`, modify `TextStep` to use it, and `stories.test.ts`. Verify: that test, and
      the area's description page asks, drops and confirms as before.
- [x] 1.3 Modify `forms/fields/number/PlainNumber.tsx` to take `version`. Verify: a story in which a press puts another number into a field
      that was typed in.

## 2. Reading and saving

- [x] 2.1 Create `route/form/device/values.ts` and `editedRoute.ts`, test first and seen red: by number and by uuid, without a name, no lists,
      both lists, the region's tags, its defaults, unreadable settings, unknown, waiting for the server's copy, not waiting while an edit is
      queued or offline.
- [x] 2.2 Create `route/form/device/saveRoute.ts`, test first and seen red: only the changed field in `was`, every field emptied, lists in
      another order write nothing, a tag added elsewhere survives, a first ascensionist added elsewhere survives, a route without a name keeps
      none, a first year where there was none, a stored rating of 0 changed and unchanged, a stored year before 1900 kept when only the grade changes, a route not uploaded yet, a route that is gone.
- [x] 2.3 Create `route/form/device/people.ts`, test first and seen red: with and without an account, and nobody of another region.

## 3. The page (needs #1727)

- [x] 3.1 Modify `forms/row/useEditable.ts`: an optional stream. Verify: typecheck, and the area's and the block's form open.
- [x] 3.2 Create `route/form/RouteFields.tsx`, `RatingGuide.tsx`, `RatingGuide.android.tsx`, `RatingGuideSheet.tsx` and their stories: filled, empty, no tags, a
      conflict at each scalar. Verify: `stories.test.ts`, and each story opened on both systems.
- [x] 3.3 Create `forms/edit/useEditForm.ts` from `EditSteps`, `route/form/RouteContext.ts`, `RouteSteps.tsx`, `RouteScreen.tsx` and the routes `_layout.tsx` and `index.tsx`. Modify
      `stories.test.ts`, `start/links.test.ts` (seen red) and the comment in `start/routes.test.ts` that calls the address free. Verify by link:
      the form, an unknown route, a reader without the right.
- [x] 3.4 Create the three pages in `route/form/steps/` and their routes. Modify `stories.test.ts`. Verify in the app: confirmed, left without
      confirming, and two fast taps in each list.
- [x] 3.5 Modify `route/page/RouteActions.tsx`: "Edit" opens the form, every other entry says "not built yet". Modify `ui/gaps.ts`: `edit`
      leaves the list, as areas, blocks and routes all have their form. Verify: typecheck, and in the app.
- [x] 3.6 Texts: every key exists in both languages. Verify: no new key in `packages/shared/messages/`.
- [x] 3.7 Modify `route/write/mutators.ts` and `schema.ts` (web) with the notes, and `apps/native/AGENTS.md`. Verify: worded as the block's.

## 4. Check the page

- [x] 4.1 A first look on iPhone and Android, shown to the maintainer before the review.
- [x] 4.2 On a throwaway stack: an edit made offline shows at once and reaches the server; a tag and a first ascensionist that somebody else
      added survive; a route without a name keeps none; a name already taken shows at the field; a grade, a rating and a year changed by two
      people bring the choice.
- [x] 4.3 Both systems: phone and tablet, portrait and landscape with a screenshot of each, dark, German, smallest and largest text,
      accessibility tree and TalkBack. Android: phone only.
- [x] 4.4 A recording of menu, form, each page, "How to rate", a conflict and the save on both systems, with reduced motion too.
- [x] 4.5 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for both systems.

## Discovered

- [later] Once, a "Done" pressed right after a tag was chosen, while the app was busy, did nothing. Not seen again. Related: #1665.
- [later] #1665 The form opens empty for about a second on an Android phone, and a save takes about 3.5 seconds, in a development build. The block's form opens empty too, but for about half as long.
