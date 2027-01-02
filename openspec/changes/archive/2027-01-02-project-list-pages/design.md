# Design

Native paths are under `apps/native/src/`. The pages read synced tables on the device and write nothing. No schema change.

## 1. What exists and is used

| Piece                                               | Use here                                                                       |
| --------------------------------------------------- | ------------------------------------------------------------------------------ |
| `RouteListPage` (`profile/routes/list/`)            | The whole page: title, count, rows, placeholders, notices, motion. Not changed |
| `useLogbook`                                        | The days, and why a list derived from all of them is not there yet (see 3)     |
| `projectsOf`, `useProjectOrder`, `ProjectOrderMenu` | The list in its order, the one order of the app, its control                   |
| `sessionsLine`, `useOwnTypes`                       | The second line and the type icon, as in the section                           |
| Expo Router's native stack of the profile tab       | The way in and back                                                            |

Nothing is built by hand that a library has: the page adds no component that draws.

## 2. The parts

- `profile/projects/ProjectListPage.tsx`: takes `list` (`open` or `completed`), reads the logbook and the order, and draws `RouteListPage`.
- `app/(tabs)/profile/list/open-projects.tsx` and `completed-projects.tsx`: one line each.
- `app/(tabs)/profile/index.tsx`: `onAll` pushes `/profile/list/<list>-projects`. `profile-route-list` goes from `ui/gaps.ts`.
- `profile/projects/` has seven modules, the limit of a folder. `order.ts`, `orderMenu.ts`, `ProjectOrderMenu` and `useProjectOrder` move into
  `profile/projects/order/` without a change of content. The titles of the lists move from `useProjectSections` to `sections.ts`, for both users.

## 3. States

`rowsState` shows rows that are there whatever else is missing. That is wrong for a list derived from the whole logbook: with a part of it, a sent
route still looks like an open project. So `sync/read/missing.ts` gets `derivedState`, which answers `rows` or `empty` only once nothing is missing
any more, and `rowsState` uses it for its own second half. `useLogbook` offers it as `derived(count)`, beside `state`, which
stays the state of the days themselves.

| The logbook                                      | The page shows                                                     |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| Whole, with projects                             | The count, the order's menu and the rows                           |
| Whole, without projects                          | "No open projects" or "No completed projects" with one sentence    |
| On its way, with or without some days            | Placeholder rows for a screen; the order's menu is there           |
| Offline and never whole                          | "Not downloaded"                                                   |
| Cannot be read                                   | The error with "Retry", which reads the logbook and the rows again |
| Whole, but the rows of the routes cannot be read | The same notices, from `RouteListPage`                             |

The notice fills the page below the title "Open projects" or "Completed projects", which says what failed.

A list that becomes empty while its page is open shows its notice, as the other lists do: the page does not close by itself.

## 4. Look

The look in a sentence: the page of #1863 as the owner approved it, with the order's menu of #1849 at the end of the count's line.

- Effort: small. Deviation from the guidelines and Expo UI: none.
- Built at once ("Look first": a small fix with no deviation). New are only the notices' words and icons: `circle-dashed`, the icon of an attempt,
  for no open projects, and `check`, the icon of a send, for no completed ones.
- Alternatives: closing the page when the list becomes empty (small, some deviation: a page that leaves without a press); a footnote that the logbook
  is still loading beside a part of the list (medium, none, but shows routes as open that were sent).

## 5. Motion

| Change                                       | Motion                                                                                  |
| -------------------------------------------- | --------------------------------------------------------------------------------------- |
| The page opens and closes                    | The system's stack                                                                      |
| Another order                                | Rows on screen slide to their places (`RouteList`), the menu says the new order at once |
| Placeholders become rows                     | At once, as on the other lists                                                          |
| A project joins or leaves, the list is empty | `RouteList` and `ContentNotice`, as in #1863                                            |
| A row's sessions or type change              | The text at once, without counting up; the icon fades in place (`RouteMarks`)           |
| A press on a row or the menu                 | The row darkens; the menu is the system's                                               |

With reduced motion the rows jump.

## 6. Layouts

One column, as the other lists. No layout of its own for a tablet or landscape.

## 7. Differences from the web

| Web                                      | Native                                | Why                                |
| ---------------------------------------- | ------------------------------------- | ---------------------------------- |
| "Show more" adds the rest to the profile | A page of its own                     | The owner's choice (#1847)         |
| No number of routes                      | "9 routes" above the rows             | The owner's choice (#1863)         |
| The order as two words in the title      | A menu at the end of the count's line | The owner's choice (#1849, #1863)  |
| A list without projects is not there     | An open page says that there are none | The owner's choice (#2092)         |
| While the logbook loads there is nothing | Placeholder rows                      | On purpose: the page was asked for |

## 8. Guidelines

The list and the menu are settled; the table of #1863 covers them. Opened again for what is new, the states without rows:

| Page                                                                                                  | It says                                                                        | The pages                                                                                |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| [Apple, Writing](https://developer.apple.com/design/human-interface-guidelines/writing)               | Say on an empty screen what to do next; errors near the problem, without blame | Follow: one sentence says how a project gets there. No button, as no one page starts one |
| [Apple, Pop-up buttons](https://developer.apple.com/design/human-interface-guidelines/pop-up-buttons) | For a flat list of exclusive options; shows the one in effect                  | Follow                                                                                   |
| Material 3                                                                                            | Nothing new was opened: lists, menus and loading are in the table of #1863     | As there                                                                                 |
| [NN/g, Empty states](https://www.nngroup.com/articles/empty-state-interface-design/)                  | Never say "no records" while records still load; say how content gets there    | Follow: "No open projects" only once the logbook is whole                                |
