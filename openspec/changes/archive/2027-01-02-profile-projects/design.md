# Design

Native paths are under `apps/native/src/`. Every read is a live read of synced tables on the device (`ascents`, `routes`, `blocks`,
`areas`, topos). There is no write, no mutator, no remote function, no schema change and no new copy.

## 1. What exists

| Piece                                                 | Use here                                                                                   |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `deriveProjects`, `ascentStatusByRoute` (shared)      | What a project is, and the type of each route. Unchanged                                   |
| `countedOf` in `ascents/logbook/logbook.ts`           | Turns the logbook's days into what the shared rules take                                   |
| `useLogbook` in `ascents/logbook/`                    | The days. It learns to say `whole`                                                         |
| `useRouteRows` in `profile/routes/`                   | The rows of the six ids that show. It learns to say `settled`                              |
| `RouteCard`, `cardLink` in `profile/routes/`          | The card, with `detailOf` for "3 sessions" and `types`                                     |
| `ProfileSection` in `profile/`                        | The title, with the control as its child                                                   |
| `AscentList`, `LogbookList`, `MoreDays`               | The page. The footer becomes a list of parts                                               |
| `Picker` with `pickerStyle('menu')` (Expo UI SwiftUI) | The control on iOS, as `MenuField` uses it                                                 |
| `DropdownMenu`, `menuOptions.android` (Expo UI)       | The control on Android, as `GradePicker.android` uses it, the choice in effect with a mark |
| `useLayoutMotion` in `ui/motion/`                     | Every motion below                                                                         |
| `notYet`, `GAPS` in `ui/`                             | "Show all" until the page of #1863 is merged                                               |
| `openPage` in `pages/onTab`                           | A row opens its route, as the logbook's rows do                                            |

Options checked before anything is built by hand: the system's pop-up button and Material's menu cover the control (section 2).
Expo UI's `List` and section headers were not taken: the card is the React Native `LinkCard` of #1847 and the page is the `FlatList`
of the logbook. Nothing here is drawn by hand.

## 2. Look

The look in a sentence: two titled cards below the sessions, each title ending in a small menu button that says the order in effect.

**Effort** small to medium, **deviation** none: both parts are the system's.

### Guidelines

| Page                                                                                                                                                                              | What it says on this                                                                                                                                       | This design                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [Apple, Pop-up buttons](https://developer.apple.com/design/human-interface-guidelines/pop-up-buttons)                                                                             | For a flat list of mutually exclusive options; the button can show the selection; fits where space is limited; give a useful default                       | Follows: a menu-style picker that shows "Recent" or "Sessions" |
| [Apple, Pull-down buttons](https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons)                                                                       | Names a Sort button with a menu, but sends mutually exclusive choices that are no commands to a pop-up button, and finds a menu of under three items thin  | Follows by taking the pop-up button                            |
| [Apple, Menus](https://developer.apple.com/design/human-interface-guidelines/menus)                                                                                               | A checkmark shows the attribute in effect; its example sorts by date, score or time                                                                        | Follows                                                        |
| [Apple, Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)                                                                     | Two or more closely related choices that affect a view, where the selection has to be clear at a glance                                                    | Valid too, not taken: option B                                 |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)                                                                         | Nothing on a control in a header or on a value that repeats in every row                                                                                   | Nothing to follow                                              |
| [Material 3, Menus](https://m3.material.io/components/menus/guidelines)                                                                                                           | A menu takes less room than radio buttons or chips; single-select menus; the opening button keeps its look; on small screens a bottom sheet can replace it | Follows with a menu: two short items need no sheet             |
| Nielsen Norman Group: [filters and facets](https://www.nngroup.com/articles/filters-vs-facets/), [mobile faceted search](https://www.nngroup.com/articles/mobile-faceted-search/) | Nothing on sorting a short list                                                                                                                            | Nothing to follow                                              |

Not found: a page of a well-known app that says how it sorts a list on a profile. Baymard served no text, and the help pages tried for
Strava and Goodreads say nothing on it or are gone. The evidence for the control is Apple's and Material's pages alone.

### Options

| Option                                                  | For                                                                                                  | Against                                                                                                                                      | Effort | Deviation |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------- |
| **A. Menu button that says the order**, in both titles  | What Apple names for this; the order in effect is readable without opening; fits beside a long title | One tap more than two words side by side                                                                                                     | small  | none      |
| B. Segmented control (iOS), segmented buttons (Android) | Both choices visible, one tap                                                                        | Beside "Abgeschlossene Projekte" it does not fit a phone's line, so it would stand below every title and add a row of height to each section | small  | none      |
| C. Two words side by side, as in the PWA                | Same as the web                                                                                      | No system control; the chosen word differs by weight or color alone                                                                          | medium | some      |

**Taken: A.** The owner chose it, and answered the other questions of the plan:

1. The control: the menu (A).
2. One order for both sections, as in the PWA.
3. The icon of the ascent type in both sections, as in the PWA. The plan had proposed none in open projects.
4. A section whose routes cannot be read is missing, where the PWA shows an error in its place.

### Differences from the PWA

| PWA                                             | App                                       | Kind                                               |
| ----------------------------------------------- | ----------------------------------------- | -------------------------------------------------- |
| Two words "Recent · Sessions" in each title     | A menu button that says the order         | Chosen by the owner                                |
| The list grows in place with "Show more"        | Six rows, then "Show all 24" opens a page | Decided in #1847                                   |
| "3 sessions" as a crumb above the name          | Below the name, as the card's second line | Decided in #1847                                   |
| Titles stay at the top while scrolling          | Not yet                                   | #1864                                              |
| A list whose routes cannot be read says so      | The section is missing                    | Chosen by the owner                                |
| Waits for the answers on refused writes as well | Waits for the whole logbook only          | Fixed: the app's rows show a refusal by themselves |
| The order is forgotten when the page is left    | Kept until the app is closed              | On purpose: the page with all routes shares it     |

## 3. The parts

- `ascents/logbook/useLogbook.ts`: returns `whole`, which is `missing(...) === 'gone'` of `sync/read/missing.ts` for its read: the
  streams have synced, the read has answered since and has not failed. `useRead` reads again at the moment they sync, so
  `read.answered` is false in between, when the watch still holds the older rows. No new rule: the test of `missing` covers it.
- `profile/routes/useRouteRows.ts`: returns `settled`, whether the read for the ids asked has ended, answered or failed. Its
  file-level `fallow-ignore` line goes once the sections import it.
- `profile/projects/order.ts`, new, with a test: `ORDERS`, `sortProjects(list, order)` as the PWA sorts (`recent`: `lastSession`
  falling; `sessions`: sessions falling, then `lastSession`), and `projectsOf(days, order)`, which runs `deriveProjects` over
  `countedOf(days)` and sorts both lists.
- `profile/projects/useProjectOrder.ts`, new: `[order, setOrder]` from one store of the module (`useSyncExternalStore`), so both
  titles and the page of #1863 share it. It starts with `recent`.
- `profile/projects/ProjectOrderMenu.tsx` and `.android.tsx`, new, with stories: the control. iOS: a `Host` that matches its content
  around a `Picker` in the menu style, named "Sort by" with the order as its value. Android: a `Host` around a `DropdownMenu` whose trigger is Compose's `TextButton` with its own `onClick`, as `map/sheet/SheetBar.android.tsx` uses it, around the order and a drop-down arrow laid out as in `map/explore/filter/rows/usePickerRow.android.tsx`; the trigger slot adds no press of its own. Its items come from `menuOptions.android`; Compose has one description only, so it says "Sort by, Recent".
- `profile/projects/sections.ts`, new, with a test: the rules without a component. `heldOf(held, next, settled)` keeps what a
  section shows, its projects and its rows together, until the read for the next six has ended, so that a held row never loses
  its sessions; nothing held, or held without a row, takes the next at once. `sectionsOf(lists)` names the lists that show,
  `open` before `completed`: none that is empty (the hook derives the projects from no days before `whole`, so nothing partial is read or held), and none whose read has ended without a row to show, be it
  failed or because every route is gone. `sessionsLine` gives "3 sessions" for a route.
- `profile/projects/ProjectSection.tsx`, new, with stories: one list, drawing only, so that Storybook shows every state without a
  database. It takes `title`, `count`, `routes`, `loading`, `detailOf`, `gradeOf`, `types?`, `onAll`, `onOpen`, `testID`, and draws
  `ProfileSection` with the menu and `RouteCard`.
- `profile/projects/useProjectSections.tsx`, new: from the logbook (`days`, `whole`) it gives the sections that show as keyed
  elements. It derives the projects (held with `useMemo` by hand, since the compiler does not hold a value from a helper call with
  an object argument), asks `useRouteRows` for the first six ids of each list and applies `heldOf` and `sectionsOf`. The types of both lists come from `useOwnTypes()`, as the guidebook's rule for every list of routes says.
- `ascents/list/AscentList.tsx`: `footer` becomes a list of parts, each an element with its `key` and whether it fades out when it
  goes. Each gets its own animated view with `fadeIn` and the spring for its place, inside one plain view as `ListFooterComponent`.
  That view stays flattened (no style, `testID` or `collapsable={false}`), so a part's place is measured in the list. A route's
  ascents pass none, as today.
- `ascents/logbook/page/LogbookList.tsx`: takes `sections`, and gives `AscentList` "Show more" keyed by the count, without a fade
  out as today, then the sections, which fade out. So only the button is another one after a press.
- `app/(tabs)/profile/index.tsx`: calls `useProjectSections` with the logbook it already reads and passes `sections`. `onOpen` is
  `openPage('/routes/<id>')`; `onAll` is `notYet('profile-route-list')`.
- `ui/gaps.ts`: the name `profile-route-list`. #1863 builds the page at `/profile/list/<name>` with `open-projects` and
  `completed-projects` among its lists; a comment on that issue records the address, the stub and who removes it. Whichever of the two merges second replaces the call with the push and deletes the name. `scripts/ci/native-gaps.mjs` refuses a production release while the name is left, once the release workflow of #1304 runs it; until then the comment on #1863 is what keeps the stub from being forgotten.
- `profile/contributions.ts` and its test move to `profile/numbers/`, and `sync/native.ts` imports it from there: it is one of
  the header's numbers, and `profile/` stays at seven modules with `projects/`.

## 4. When a section shows

| State                                            | What shows                                                  |
| ------------------------------------------------ | ----------------------------------------------------------- |
| The logbook loads, or shows a notice             | No footer at all, as today                                  |
| Days show, the logbook is not whole yet          | "Show more" only                                            |
| Whole, a list has routes                         | Its section. Placeholder rows until the six routes are read |
| Whole, a list is empty                           | Nothing of it                                               |
| Offline, never whole                             | Nothing of either                                           |
| A later read of the logbook fails                | Nothing of either, until a read answers again               |
| The read of a section's routes fails, none shows | Nothing of that section: a title over nothing says nothing  |
| That read fails after another order was chosen   | The rows the read still has, in the new order               |

## 5. What the person sees move

"Spring" is the house spring: 0.4 s, no bounce. With reduced motion everything below happens at once.

| Change                                                  | Motion                                                                                                                                      |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| The logbook becomes whole and a section shows           | It fades in at the end of the page. Nothing is below it                                                                                     |
| A section gets its first route while the page is open   | It fades in, and what is below makes room with the spring                                                                                   |
| A section loses its last route                          | It fades out, and what is below closes up with the spring                                                                                   |
| "Show more" of the sessions                             | The new days come in as today, the sections slide down with the spring, only the button fades in anew                                       |
| Another order                                           | `LinkCard` slides each row to its place; a route new to the six fades in, one that left fades out                                           |
| The text of the control changes                         | At once: it is the system's control                                                                                                         |
| A route leaves a list (sent, or its ascents deleted)    | Its row fades out and the rows below close up, as the card does                                                                             |
| A route moves from open to completed                    | It fades out of one card and into the other. No flight between two cards: it would cross other rows, and the change is made on another page |
| Sessions of a row change ("2 sessions" to "3 sessions") | At once: the change is made on another page                                                                                                 |
| Placeholders become rows                                | At once, as the card does                                                                                                                   |
| The menu opens and closes                               | The system's                                                                                                                                |

The menu gives no vibration of ours: the system answers its own menus.

## 6. Risks

- [A footer of several animated parts behaves differently from one] → tried in the story of `LogbookList` on both platforms before
  the sections are wired, with a recording.
- [`deriveProjects` runs over the whole logbook on each change] → measured in Node for 3,000 ascents and in a release build on the
  Android phone with a long logbook, as the issue asks. It runs only when the days change.
- [#1863 changes the same stack and `profile/routes/`] → this change touches `useRouteRows` by one field and the profile route by a
  few lines; rebase when the other merges.
- [Picker in the menu style inside a React Native row] → the `Host` matches its content; checked at the largest text, where the
  control stands below the title.
