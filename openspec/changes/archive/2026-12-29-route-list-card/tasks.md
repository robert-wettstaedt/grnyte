# Tasks

Each new test runs first and is seen red. Components have no runner: rules get Node tests, as `LinkCard.test.ts` does with stand-ins for its parts, and the look is
checked in Storybook.

Seams: `routeLink` as a function, `CardRow` by what it hands `LinkRow`, `insideOf` by its links.

Removed on the way: the route part of `insideOf`.

A first draft of the code exists on the branch, made for the first look. Each task takes it over only once its test is there.

## 1. The rows

- [x] 1.1 Modify `CardRow` and `LinkRow`: `detail`, `photoComing`, a name that may be missing (design 2). Create `ui/kind/CardRow.test.ts`: without `detail` the kind and place are shown, or
      only said when `alike`; with it only it is shown and said; `null` stays a line that loads. Add a loading story.
- [x] 1.2 Modify `LinkCard`: `foot`. Move `SeeAllRow` to `route/section/` and give it its words. Story: a card with a last row. Verify: the story of `AscentsPreview` as before.
- [x] 1.3 Move `RouteMarks` to `route/row/` and modify it: `type`. Add its story.
- [x] 1.4 Create `route/row/routeLink.tsx` and use it in `insideOf`. Test: what is said with everything, without a type, without a grade, before the grades
      arrive, and without stars ("Not rated yet"); a photo that may still come only when the caller says so.
      Test of `insideOf`: a route that is drawn on none waits for no photo. Verify the block page's stories against `develop`.

## 2. The profile

- [x] 2.1 Modify `ProfileSection`: `children`, below the title above 1.2. That limit moves from `SectionHeading` to `ui/a11y/textScale.ts`, for both. Stories: with a control, and the long
      German title with one.
- [x] 2.2 Create `profile/routes/RouteCard.tsx` with stories: places, projects, sparse (a short list, a route without its place yet), loading, the routes arrive, a photo that turns out not to exist,
      another order with the same, some other and only other routes, and a row that leaves with the last row. It takes the `RouteRow` of #1846. Test of `cardLink`: the place or the caller's line, a place that is on its way, a photo that may still come against none.
- [x] 2.3 Name the card and `routeLink` in `apps/native/AGENTS.md`, and where `SeeAllRow` is.
- [x] 2.4 i18n: no new key. Read "Show all 24" and the types in both languages in the stories.

## 3. Check

- [x] 3.1 The matrix of `/grnyte-verify-native` on the stories: iPhone and Android, light and dark, English and German, smallest and largest text and 1.4, a wide window.
- [x] 3.2 The card with its last row is as high while it loads as with its rows, at the normal and the largest text size, by measured frames.
- [x] 3.3 Recordings of the routes that arrive, another order and a row that leaves on both platforms, with and without reduced motion.
- [x] 3.4 Screen readers: the accessibility tree on iOS and Android, no stop at loading rows. TalkBack itself was not run: the rows get their label as before.
- [x] 3.5 The stories of the place list, `LinkCard`, `ReferencedBy` and `AscentsPreview` as on `develop`.
- [x] 3.6 Prettier, eslint, the native tests, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
