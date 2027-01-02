# Design

Native paths are under `apps/native/src/`. The page reads synced tables on the device and writes nothing. No schema change.

## 1. What exists, and what was checked before building

| Piece                                                                | Use here                                                                                                                           |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Expo Router's native stack, `backBar` of the profile tab             | The page, its title and the way back. A pushed page keeps its scroll place by itself                                               |
| `@shopify/flash-list` 2.3, as `map/place/list/PlaceList.tsx`         | The long list. `AGENTS.md` asks for it                                                                                             |
| `cellsOf`, `PlaceCell` and `CellsContext`, `useArrivals`, `useSlide` | A row's place in its card, the cell that is keyed by its row, and the motion of a change                                           |
| `CardRow`, `cardLink`, `routeLink`                                   | The row, the same as in the card                                                                                                   |
| `useRouteRows`                                                       | The rows of some ids. Measured in #1846: 3 ms for 50 routes, 23 ms for 500, in Node                                                |
| `useFirstAscents`                                                    | The ids of its list, in their order, with `state` and `retry`                                                                      |
| `useFavorites`                                                       | The ids of the favorite routes and `retry`. Its `state` counts blocks and areas too, so it gets `routesState` for the routes alone |
| `useOwnTypes`                                                        | How the reader did on each route                                                                                                   |
| `ContentNotice`, `readNotice`, in a scroll view as on the route page | What stands in for the rows                                                                                                        |
| `useBarInset`, `COLUMN`                                              | The room below the last row, and the column of a wide window                                                                       |

Checked and not taken:

- Expo UI's `List` (SwiftUI, Compose): it draws native rows and does not recycle React Native views. These rows hold a photo with a drawn line, badges
  and stars in React Native, as the card's do.
- `LinkCard`: it draws every row at once and warns above 20.
- `PlaceList` as it is: it belongs to a sheet (a kept scroll place per visit, a head above the rows, a list that exists without rows). The page takes
  its parts, not the whole.
- The header's search bar and a filter: the issue proposes none at first, see "Questions".

## 2. The parts

- `app/(tabs)/profile/list/first-ascents.tsx` and `favorites.tsx`: one route per list, because each list has its own hook. A route calls the hook of
  its list and `useOwnTypes`, and draws `RouteListPage`. #1849 adds `open-projects.tsx` and `completed-projects.tsx` the same way, with its control.
  The sections push `/profile/list/<name>`.
- `profile/routes/list/RouteListPage.tsx`: the page. Props: `title`, `ids` (all routes of the list, in its order), `state` and `retry` of the list's
  read, `empty` (title and sentence of the list without routes), `detailOf` and `types` as the card's `CardOptions` has them, and `control`, what
  stands at the end of the count's line (#1849 passes its menu; no list of this change has one). It sets the title, reads the rows of all ids in one go (`useRouteRows`, see 11), opens a route with `openPage`, and draws `RouteList` or
  the notice.
- `profile/routes/list/links.ts`: `listLinks(ids, rows, options)` answers one `CardLink` per id: `cardLink` of its row, or `waitingLink` with the
  same key while the row is not read. The key stays, so a row that arrives takes its placeholder's place without a fade.
- `profile/routes/list/waitingLink.tsx`: the placeholder row, taken out of `RouteCard`, which uses it too.
- `profile/routes/list/RouteList.tsx`: draws what it is given, without a read: the count's line with the control, then the rows as one card in a
  FlashList. Props: `links` (the line above counts them), `control`, `bottom`. Stories show it.
- `favorites/useFavorites.ts` also returns `routesState`: `rowsState` of the same read with only the routes counted. With blocks that arrived
  before the routes it is `loading`, and with blocks left after the last route it is `empty`.
- `profile/routes/list/notice.ts`: `listNotice` answers what stands in for the rows from the state of the list's read and of the rows' read.

`profile/routes/` then holds seven modules (`cardLink`, `firstAscents`, `RouteCard`, `routes`, `useFirstAscents`, `useRouteRows`, `list/`), and
`list/` six (`links`, `ListNotice`, `notice`, `RouteList`, `RouteListPage`, `waitingLink`). `ListNotice` is the notice in the page's frame, a
part of its own so that stories show the failed read, "not downloaded" and the empty list.

## 3. States

| The list's read           | The page shows                                                                                                   |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `rows` (there are ids)    | The count and the rows. A row that is not read yet is a placeholder, as high as a row whose texts fit a line     |
| `loading`                 | Placeholder rows for one screen, hidden from a screen reader. The ids are on the device, so this is short        |
| `notDownloaded`, `failed` | `readNotice`: "not downloaded" or the error with "Retry", which reads the list and the rows again                |
| `empty`                   | The list's notice: its title ("No favorite routes") and one sentence. The title bar stays, the way back is there |

With ids but rows that cannot be read (`notDownloaded` from `useRouteRows` while none is shown, or a failed read that leaves rows missing, also beside older rows it keeps), the page shows that notice in place of
placeholders that would never fill. Rows that are there show whatever else is missing, as everywhere.

A name or a second line that wraps makes its row higher than its placeholder was, and the rows below move by that line. The card promises the same
height only for texts that fit a line, and the names stay whole here too.

The favorites' notice says "No favorite routes", not the web's "No favorites yet": blocks or areas may still be favorites.

A list that becomes empty while the page is open changes to its notice. The page does not close by itself: a page that leaves without a press is
worse than one that says what happened.

Offline: everything comes from the device, so the page works as online. Only a list that never arrived says "not downloaded".

## 4. Look

The look in a sentence: a pushed page with the list's title in the bar, a muted line "24 routes" above one grouped card with all rows, and the list's
control at the end of that line.

- Effort: medium. Deviation from the guidelines and Expo UI: none that is new. The card's 16 at the sides, where Material asks for edge to edge on
  phones, is the app's own and was shown to the owner with the card.

| Option                                                             | For                                                                                  | Against                                                                                         | Effort, deviation      |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | ---------------------- |
| A. Count's line with the control at its end (recommended)          | The control is where the section has it, the same part on both systems, one to learn | It scrolls away with the line                                                                   | medium, none           |
| B. The control as a button with a menu in the title bar            | Always in reach. Apple names a sort menu as the example of a pull-down button        | Material asks to avoid a menu behind a bar's button; a second place to learn; a part per system | medium, some (Android) |
| C. A large title on iOS that shrinks on scroll, the count below it | Apple: a large title helps people stay oriented                                      | No other pushed page of the app has one; the long German titles break                           | small, none            |

Taken: A. The owner saw it in the first look and confirmed it.

## 5. Motion

Every change a person can see, and how it moves. With reduced motion each of them is at once, except the fade of a photo or an icon.

| Change                                            | Motion                                                                                                     |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| The page opens and closes                         | The system's stack                                                                                         |
| Placeholders become the first rows                | At once, as in the card: a fade would show both                                                            |
| A row that scrolls into reach gets its content    | At once. Its photo fades in (`RowPicture`)                                                                 |
| A route leaves the list                           | Its row fades out fast, the rows below slide up (0.4 s, no bounce), the card's ground follows (`useSlide`) |
| A route joins the list                            | The rows make room, it fades in late                                                                       |
| Another order of the same routes                  | Rows on screen slide to their places. One that comes from beyond the screen is there at once               |
| The count changes                                 | At once: a number that counts                                                                              |
| The list becomes empty                            | The rows go at once, the notice fades in (`ContentNotice`)                                                 |
| Rows take the place of a notice, or the other way | At once, as on the other pages                                                                             |
| A press on a row                                  | The row darkens (`LinkRow`)                                                                                |
| The control                                       | Its own, by the list that brings it (#1849)                                                                |

Before rows change, the list calls `prepareForLayoutAnimationRender`, or FlashList scrolls to keep the visible ones in place (`useArrivals`).

## 6. Layouts

One column of at most 672 points (`COLUMN`), centered, in portrait and landscape, on a phone and a tablet. The page has no layout of its own for a wide
window. The last row keeps `useBarInset()` below it.

## 7. Read out

The count is text. A row says its name, its second line, how it was climbed, the grade and the stars, and is a button. Placeholders are hidden. A
notice is read out when it appears while the page shows.

## 8. Differences from the web

| Web                                              | Native                                            | Why                                                                              |
| ------------------------------------------------ | ------------------------------------------------- | -------------------------------------------------------------------------------- |
| "Show more" adds the rest to the profile         | A page of its own                                 | The owner's choice (#1847)                                                       |
| A tap opens the row in place                     | A tap opens the route's page                      | As the card, decided with #1847                                                  |
| No number of routes                              | "24 routes" above the rows                        | On purpose, confirmed by the owner                                               |
| The order's two words in the section's title     | The list's control at the end of the count's line | On purpose, confirmed by the owner                                               |
| "No favorites yet" alone                         | "No favorite routes" and one sentence             | On purpose: the system's notice takes a sentence, and the page lists routes only |
| Favorite routes under the small heading "Routes" | A page titled "Favorites" with routes only        | Confirmed by the owner until #1852                                               |
| An X removes a favorite                          | Nothing yet                                       | #1852                                                                            |
| The description in a row, "Not uploaded"         | Neither                                           | As the card; #1865                                                               |

## 9. Guidelines

| Page                                                                                                        | It says                                                                                                          | The page                                                          |
| ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)   | An arrow for a row that leads on, short text, a grouped style; nothing on "See all" for iOS                      | Follows                                                           |
| [Apple, Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)                   | A large title helps orientation; titles under 15 characters; the back symbol without a label                     | Follows, but with the small title of the app's other pushed pages |
| [Apple, Pull-down buttons](https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons) | A sort button may open a menu of attributes                                                                      | Follows: the control is such a menu (#1849)                       |
| [Apple, Loading](https://developer.apple.com/design/human-interface-guidelines/loading)                     | Show something at once, placeholders that content replaces                                                       | Follows                                                           |
| [Material, Lists](https://m3.material.io/components/lists/guidelines)                                       | Pictures at the start, meta text at the end, gaps in contained lists; edge to edge on phones; a row opens a page | Follows, except 16 at the sides as all cards of the app           |
| [Material, App bars](https://m3.material.io/components/app-bars/guidelines)                                 | One or two actions; avoid a button that opens a menu; do not cut the headline                                    | Follows: no action in the bar                                     |
| [Material, Menus](https://m3.material.io/components/menus/guidelines)                                       | A menu takes less room than chips or radio buttons                                                               | Follows (#1849)                                                   |
| [Material, Loading indicator](https://m3.material.io/components/loading-indicator/guidelines)               | Nothing under 200 ms, an indicator up to 5 s                                                                     | Differs: placeholders, as the app's other lists                   |
| [NN/g, Infinite scrolling](https://www.nngroup.com/articles/infinite-scrolling-tips/)                       | No way is best; endless lists suit alike items; "back" must return to the place in the list                      | Follows: one list with a known end, the stack keeps the place     |
| [NN/g, Skeleton screens](https://www.nngroup.com/articles/skeleton-screens/)                                | Nothing under 1 s; a skeleton for a whole page up to 10 s                                                        | Follows: the rows are on the device                               |
| [NN/g, Empty states](https://www.nngroup.com/articles/empty-state-interface-design/)                        | Never nothing; say that there is no content, and not while it loads; say how to fill it                          | Follows                                                           |

Apps: of ten help pages opened (Strava, Goodreads, Mountain Project, theCrag, Untappd, Apple Music, Apple Maps, Google Maps, AllTrails), only
[Google Maps' help](https://support.google.com/maps/answer/3184808?co=GENIE.Platform%3DAndroid) said something: "See all" under "You" opens the full
list on a page. The others did not open or were silent. What a tap does in Strava's "My Routes" or Apple Music's "See All" was not seen on a device.

Dark patterns: none. The page shows what the person saved and climbed, and nothing counts or nags.

## 10. Questions for the owner

Asked with the first look. The owner took every proposal (2027-01-01).

1. Search or filters on the page. Proposal: none at first.
2. The number of routes above the rows. Proposal: yes.
3. Where the order's control stands (Look). Proposal: A.
4. The title of the favorites' page, which lists routes only. Proposal: "Favorites" until #1852 decides what its blocks and areas lead to.
5. Whether the grade pyramid (#1848) shows the routes behind a bar on this page in place of a sheet. `RouteListPage` takes any ids and title, so it
   can. Proposal: yes, decided in #1848.

## 11. Measured, before it is called done

- Scrolling a list of several hundred routes in a Release build on an Android phone: late frames, and that no row stays a placeholder.
- The read per step of scrolling on that phone.

Measured with 600 synced routes in two Release builds on the Android phone. Reading in steps of 20 near the screen, as first built: ordinary swipes
had under 1% late frames, but after every hard fling the list was blank for about a second, because each step read gave the list new rows while it
scrolled. Reading all 600 in one go: the rows are drawn a quarter to half a second into the same fling, and the page opens at most 0.3 s later.
So the page reads all rows in one go, and `near.ts` and `useNearRows.ts` are gone. A list of thousands of routes would need the question again.
