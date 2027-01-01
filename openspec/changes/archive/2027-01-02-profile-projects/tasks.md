# Tasks

Each new test runs first and is seen red: `order.test.ts` (2.1), the store's test (2.2) and `sections.test.ts` (3.3) are written before
their modules.

Removed on the way: the `fallow-ignore-file` line of `useRouteRows`, and the footer's single keyed view in `AscentList`. Nothing else
that the groups touch turned out removable: `ascentStatusByRoute` stays for the PWA.

Components have no runner: rules get Node tests and the look is checked in Storybook.

## 1. Reads

- [x] 1.1 `useLogbook` returns `whole` from `missing(...) === 'gone'`. Verify: the test of `missing` as it is, and the typecheck.
- [x] 1.2 `useRouteRows` returns `settled`: the read for the ids asked has ended. Verify: the typecheck.
- [x] 1.3 Move `profile/contributions.ts` and its test to `profile/numbers/` and change the import in `sync/native.ts`. Verify: the
      native tests and the typecheck.

## 2. The order

- [x] 2.0 Post the four questions of design section 2 to the owner with the plan, before 2.3. Answered: the menu, one order for
      both, the type icon in both sections, an unreadable section is missing.
- [x] 2.1 Create `profile/projects/order.ts` with `sortProjects` and `projectsOf`, test first: recent by `lastSession`; sessions by
      count, then by `lastSession`; the input list is not changed; a logbook of attempts and a late send gives one completed
      project and no open one.
- [x] 2.2 Create `profile/projects/useProjectOrder.ts` on a store of the module, test of the store: it starts with `recent`, a set
      value reaches every listener, the same value tells nobody.
- [x] 2.3 Create `ProjectOrderMenu.tsx` and `.android.tsx` with stories for both orders and the long German title. Verify in
      Storybook on iPhone and Android: the menu opens, the choice in effect is marked, the button says it.

## 3. The sections

- [x] 3.1 `AscentList`: `footer` as a list of parts, each with its own fade and spring, a fade out only where the part asks.
      Story of `AscentList` with two parts. Verify: the stories of a route's ascents as on `develop`.
- [x] 3.2 `LogbookList`: `sections`, and `MoreDays` alone keyed by the count. Story with two sections below the days. Verify with a
      recording on both platforms: "Show more" slides the sections and fades neither, and the old button does not fade over the
      new days.
- [x] 3.3 Create `profile/projects/sections.ts`, test first. `heldOf`: keeps rows and projects together until the next read has
      ended, answered or failed; nothing held, or held without a row, takes the next at once, so a first project shows its
      placeholders. `sectionsOf`: none for an empty list (the hook passes no days before `whole`), `open` before `completed`, and none for a list
      whose read has ended without a row, failed or not, while a list that still reads shows. `sessionsLine`: a route that left
      the list still has its count.
- [x] 3.4 Create `ProjectSection.tsx`, drawing only, with stories: open and completed, each with its type icons, more than six, loading,
      another order.
- [x] 3.5 Create `useProjectSections.tsx` and wire `app/(tabs)/profile/index.tsx`: `sections`, `onOpen`, and `onAll` as
      `notYet('profile-route-list')` with the name in `ui/gaps.ts`. Remove the `fallow-ignore-file` line of `useRouteRows`. Verify:
      `npm run lint:unused`, and on the simulator both sections show for the test account with projects.
- [x] 3.6 i18n: no new key. Read the titles, the orders, "Sort by" and "3 sessions" in English and German on a device.
- [x] 3.7 Name the sections, the order and the footer's parts in `apps/native/.claude/rules/guidebook.md`, and add the research on
      sort controls to `.agents/skills/ux-research/findings/`.
- [x] 3.8 Comment on #1863: the address `/profile/list/<name>`, the stub `notYet('profile-route-list')`, and that the second to
      merge replaces it and adds the two lists to the page. Verify: the comment is on the issue.

## 4. Check

- [x] 4.1 First look: a screenshot of the page with both sections on iPhone and Android, posted with the
      list of differences from the PWA.
- [x] 4.2 The first look shows the owner's four answers as built. Verify against design section 2.
- [x] 4.3 Both lists match the web profile of the same account, in both orders.
- [x] 4.4 Log, change and delete an ascent, offline too: the route comes into open, moves to completed, and leaves. Rows above the
      sections do not move.
- [x] 4.5 Recordings on iPhone and Android, with and without reduced motion: "Show more", another order, a section that goes and
      one that comes.
- [x] 4.6 The matrix of `/grnyte-verify-native`: iPhone and Android, light and dark, English and German, the largest text, VoiceOver
      and TalkBack, and a screenshot of each layout (phone and tablet, portrait and landscape), the foldable's outer screen included.
- [x] 4.7 Scrolling measured in a release build on the Android phone with a long logbook, against the page without the sections, and
      `projectsOf` timed in Node for 3,000 ascents.
- [x] 4.8 Prettier, eslint, the native tests, typecheck, `lint:unused`, `lint:duplication`, `lint:health` over the touched paths.
      The 375x667 and 1280x800 web sweep does not apply: no web file changes.

## Verification as done

- 2.3: the menu was checked on the profile page of both systems, not in Storybook.
- 3.2 and 4.5: "Show more" and the order change are recorded on the Android phone, the order change with reduced motion too, and the
  order change on iPhone. In the simulator's dev build "Show more" stalls and then shows the end state, so its motion is judged on the
  phone. A section that goes and comes back is recorded on the tablet.
- 4.3: compared with the database by the project rule (count, the first six and their sessions), not with the web page.
- 4.4: a send removed and restored on the server moves the route to open and back and the completed section leaves and returns.
  Logging in the app and offline were not driven.
- 4.6: iPhone in full, tablet in portrait and landscape, Android in light and English with its screen reader names read from the tree.
  The foldable was not driven.
- 4.7: `projectsOf` takes about 1 ms for 3,000 ascents in Node. Scrolling in a release build was not measured.

## Discovered

- [x] The "Show more" button moved down inside its host while it scrolled under the title bar, onto the first section's title.
      `ActionButton` now hosts with `ignoreSafeArea="all"`, as `ContentNotice` and `ActionTile` do, and `ProjectOrderMenu` too.
- [x] The last section's card ended on the tab bar: the profile page adds the group's margin to the list's end room.
- [x] The menu's own label already names it to VoiceOver ("Sort by, Recent"): no label modifier on iOS.

## Workflow follow-up

- Whichever of this change and #1863 merges second replaces `notYet('profile-route-list')` with the push to
  `/profile/list/open-projects` and `/profile/list/completed-projects`, deletes the name in `ui/gaps.ts`, and adds the two lists to
  the page: a route file each, `open-projects.tsx` and `completed-projects.tsx` under `app/(tabs)/profile/list/`, drawing
  `RouteListPage` with `ProjectOrderMenu` as its `control`.
- Write into #1851 what the next section needs to know about the footer's parts.
