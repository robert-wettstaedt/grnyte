# Tasks

## 1. Read

- [x] 1.1 Modify `map/place/body/data/details.ts`: read `a.description`, and keep `description`, `grades` and `typed` in `Details`. Verify: new cases in `details.test.ts` first (description, grades summed over an area below, all routes ungraded, `typed`), each seen red, then green
  - Apply note: the fields are required, so `facts.test.ts`, `PlaceList.stories.tsx`, `PlaceBody.stories.tsx` and the exact `toEqual` for `area-1` in `details.test.ts` need them.
- [x] 1.2 Modify `route/page/foot/references.ts` and `updated.ts`: a subject of `areas` or `routes`. Verify: cases for an area in `references.test.ts` and `updated.test.ts` first, each seen red, then green
  - Apply note: an area passes 0 as the row to leave out, never `null`. In the test the mentioning route has the area's number (7 for both).

## 2. Parts

- [x] 2.1 Create `route/chart/ChartSection.tsx` and `ChartSection.stories.tsx` from the frame in `GradeVotes`, which then uses it. Verify: the `GradeVotes` stories on the simulator look as before, with and without the original grade's row and while loading
  - Apply note: after the code review `ChartSection` also holds the chosen bar and draws the count. Its props are `title`, `all`, `words`, `after` (what stands behind the count), `above`, `loading`, `note`, `columns` and `full`; without bars and a note it is the heading alone. Its group has the row ground, so it is not a white card on glass
  - Apply note: the frame needs `above` (it takes the group's top corners) and `loading`.
- [x] 2.2 Modify `route/votes/VoteCount.tsx`: its words as a prop; create `VoteCount.stories.tsx`, which `src/stories.test.ts` asks for once another folder imports it. Verify: the `GradeVotes` stories show the same count
- [x] 2.3 Create `areas/grades/RouteGrades.tsx` and `RouteGrades.stories.tsx`, a story per state: counts, ungraded, only ungraded, no routes, loading. Verify: each story on the simulator and the phone, a bar chosen in one, and the story with ungraded routes in German on the smallest iPhone: the title is whole
- [x] 2.4 Rename `route/page/foot/RouteFoot.tsx` to `PageFoot.tsx`, with `subject` and `onOpen`; the route page passes what it does today. Verify: `src/stories.test.ts` green (its line that names `RouteFoot.tsx` changes), and the route page shows its mentions and last change on the simulator
  - Apply note: after the code review `PageFoot` has no `onOpen`. It opens a mention through `LinkOpeners`, as a link in a text does, so the sheet and the route page state that rule once
- [x] 2.5 Modify `markdown/CollapsibleMarkdown.tsx`: `ground`. Verify: a story on another ground and one without a fade
- [x] 2.6 Create `markdown/LinkOpeners.ts`; modify `markdown/text/spans/openLink.ts`, `inline.tsx`, `markdown/text/look.ts` and what passes `Look` on (`Block.tsx`, `MarkdownText.tsx`): a link calls the openers it is given. Modify `map/place/places.tsx`: the default openers. Verify: `openLink.test.ts` cases first, seen red, then green; on the simulator a link to a sector in a route's description shows the sector on the map
  - Apply note: `markdown/text/spans/` has seven modules, so the context goes into `markdown/`. A link in a heading and in a footnote gets the openers too. A link to a person keeps today's push.
  - Apply note: `PlacesProvider` cannot call `useShowOnMap` in its own body (it reads the context the provider makes): build the default from its own `openWith`, `moveTo` and `router.dismissTo`, shared with the hook. The context's own default does nothing, so a story without the provider does not throw.
  - Apply note: the context's `page` gets `/routes/12`; the sheet puts `/explore` in front for `goTo`. In the sheet a link to a person does nothing until people have a page.

## 3. Page

- [x] 3.1 Modify `map/place/list/PlaceList.tsx` and `inside.tsx`: `foot` below the rows, and the count at the heading's end for areas and blocks. Verify: `inside.test.ts` case for the count first, seen red; a new `PlaceList` story with a foot and a count on the simulator
- [x] 3.2 Modify `map/place/body/PlaceBody.tsx`: the `description` and `grades` slots. Verify: `PlaceBody` stories for an area with all parts and one with none
- [x] 3.3 Modify `map/place/body/PlacePage.tsx`: fill the slots, the foot keyed by the place, the sheet's `LinkOpeners`, a `GestureHandlerRootView` around the list. Verify on the simulator and the phone: a sector with a long description, a mention and a link to another place; the rows do not move after they show; the link opens the place in the sheet and a route's link its page
  - Apply note: whether the description is open is kept per visit beside the scroll positions, so coming back from a route's page shows the text as it was left
  - Apply note: the text stands in a scroll view that cannot scroll, since a view with a largest height cuts one long paragraph to it. Before it opens or closes, the list is told by how much: it does not follow its rows then, and scrolls back by what goes away, so the pressed button stays in place
  - Apply note: on the phone the long text, its fade, "Show more" and "Show less" were driven; a link and a mention in a text only on the simulator
- [x] 3.4 Try the slide over the bars in the sheet on the simulator and the phone, at half and at full height. If the sheet moves, modify `route/chart/GradeBars.tsx` as the design says and try again. Verify in the sheet, with a recording per system: a sideways slide chooses, an up or down drag from the chart scrolls the list or moves the sheet and chooses no bar, a tap chooses; and the route page's chart behaves as before
- [x] 3.5 Remove "until its own page is built" from the comment on `Details`. Verify: the type check

## 4. Copy and plan texts

- [x] 4.1 i18n: no new key. The sections use `areas_grades`, `areas_gradedCount`, `areas_ungradedCount`, `areas_noRoutes`, `routes_routesCount`, `areas_count`, `blocks_count`, `routes_form_descriptionLabel`, `reference_referencedBy`, `common_showMore` and `common_showLess`. Verify: each is in `en.json` and `de.json`, and the German page is read on a device in 5.2
- [x] 4.2 Modify `openspec/changes/add-native-app`: the header requirement, its sector scenario and design "Header" read kind and route count only. Verify: `npx -y @fission-ai/openspec@1.17.0 validate add-native-app`
- [x] 4.3 Modify `.agents/skills/ux-research/findings.md`: the pages opened for the reading parts of a place. Verify: prettier
  - Apply note: the section moved to `.agents/skills/ux-research/findings/1329-place-reading-parts.md`, so that pull requests do not conflict in the shared file

## 5. Verification

- [x] 5.1 First look on an iPhone simulator and the Android phone, posted with the list of differences from the PWA
- [x] 5.2 `/grnyte-verify-native` in full: light and dark, English and German, phone and tablet in both orientations, large text, VoiceOver and TalkBack, reduced motion; recordings of the chosen bar and "Show more"
  - Apply note: VoiceOver does not run in the simulator, so its tree was read; TalkBack's speech was read on the phone for the headings, the count and a bar. Reduced motion was tried on the simulator only. The foldable and the smallest iPhone show the stories, since their accounts do not see the test region
- [x] 5.3 Prettier, eslint, native and shared vitest, the native type check, `lint:unused`, `lint:duplication`, `lint:health`
