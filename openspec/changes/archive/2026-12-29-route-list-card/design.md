# Design

Native paths are under `apps/native/src/`. The card reads and writes nothing: its caller gives it rows from a live read of synced tables on the device
(`useRouteRows` of #1846, merged). No schema change, no new copy.

## 1. What exists

| Piece                                          | Use here                                                                                                              |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `LinkCard`, `CardRow`, `LinkRow` in `ui/kind/` | The card and its rows with their motion. They learn a second line of the caller's                                     |
| `RouteMarks` in `route/`                       | Grade above stars. The icon of an ascent joins the grade's line, before it. Moves to `route/row/`                     |
| `TypeBadge` in `ascents/row/`, `ASCENT_TYPES`  | That icon, and its word                                                                                               |
| `insideOf` in `map/place/list/inside.tsx`      | Turns a route into a `CardLink`. That part moves out, so both lists share it                                          |
| `SeeAllRow` in `route/page/ascents/`           | The last row of a card that shows only some: "See all 7 ascents". Takes its words, moves to `route/section/`          |
| `ProfileSection` in `profile/`                 | The title. Takes `children`, as `SectionHeading` in `route/section/` does, below it from the same text size on (1.2). |
| `LoadingText`, `RowPicture`                    | The placeholders of a name and of a photo                                                                             |
| `useLayoutMotion` in `ui/motion/`              | Every motion below                                                                                                    |

Expo UI's `List` was checked and not taken: its rows are native views, and these hold a photo with a drawn line, badges and an arrow in React Native.

## 2. The parts

- `CardLink` gets `detail` (the second line, in place of kind and place; `null` while it loads) and `photoComing`. Its `name` may be missing while it
  loads. Without `detail` a `CardRow` shows and says what it does today. With it, `alike` no longer matters, and the kind is not said.
- `LinkRow` takes both on: `detail: null` draws a `LoadingText` in the line's style, `photoComing` the placeholder that a missing name brings today.
- `route/row/routeLink.tsx`, new: `routeLink(route, options)` gives the `CardLink` of a route: marks at the end, the type, grade and stars as `spoken`, no stars as "Not rated yet" like today.
  `insideOf` and the card use it, and #1848 can use it for its sheet.
- `LinkCard` gets `foot`, its last row, which comes, goes and moves like the others.
- `profile/routes/RouteCard.tsx`, new: `routes` (the first six of the list, `SHOWN`), `count` (how many it has), `onAll`, `onOpen`, `detailOf` (else the places joined by a comma, as
  in the logbook's row), `types` (a map by route id, as the shared `ascentStatusByRoute` gives), `gradeOf`, `loading`, `testID` (of the last row). It leaves 12 above itself for the
  title.
- `profile/routes/cardLink.ts`, new: turns a `RouteRow` into the link of the card, apart from the component so that Node can test it.
- With more than six, the last row says "Show all 24" (`search_showAll`, in both languages already) and `onAll` opens a page with all of them. The page is #1863. The owner chose this
  over a list that grows in place.
- The ids are known before the routes are read. While `loading` is set and there is no route yet, as many placeholders stand there as rows will come, and the last row too. A list
  without routes draws nothing. Leaving out the whole section is the section's task.
- Without `detailOf`, a route whose block is not on the device yet has `detail: null`: every route lies in a block, so its place is on its way.
- A placeholder row keeps the room of a badge, an icon and stars with a `RouteMarks` nobody sees. In large text they stand below the words and make the row higher.
  The whole card is hidden from a screen reader while it loads (`UNSPOKEN`), as other parts are that a label already says.
- A route is a `RouteRow` of `profile/routes/routes.ts`: its `topo` is `null` when it is drawn on none, `undefined` while a photo may still come. In the links of a place
  (`RouteLink`) a missing `topo` means drawn on none. `routeLink` therefore never guesses: `photoComing` is an option that only `RouteCard` sets.
- Folders: `route/` is over the limit already: `RouteMarks` moves to `route/row/` with `routeLink`, so it does not grow. `profile/` stays at seven.

## 3. How many rows

Six, as on the web. So the card never draws many rows at once, and `LinkCard` keeps its warning above 20 (#1827). The page with all of them is a FlashList (#1863).

## 4. What the person sees move

"Spring" is the house spring: 0.4 s, no bounce. With reduced motion everything below is at once, except the fade of a photo or an icon: that one stays, as in every row of the app.

| Change                                            | Motion                                                                                                                               |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| A row leaves                                      | It fades out, those below close up with the spring, the next route fades in at the end                                               |
| The list no longer has more than six              | The last row fades out and the card closes up                                                                                        |
| A row comes in between                            | It fades in, those below make room with the spring                                                                                   |
| Another order                                     | Each row moves to its place with the spring. A route that was not there fades in at its place, one that is no longer there fades out |
| A row becomes the first or last                   | Corners and line change at once, under the row that moves                                                                            |
| How a route was climbed, grade or stars change    | At once: they change after a visit to another page                                                                                   |
| Placeholders become rows                          | At once, like the logbook's list: a fade would show both. The card gets another `key`, as `AscentList` does                          |
| A photo or the icon takes its placeholder's place | It fades in (`RowPicture`)                                                                                                           |
| A press on a row                                  | The row darkens while pressed (`LinkRow`)                                                                                            |
| The control of a title                            | Its own motion, by the section that brings it                                                                                        |

On iOS the rows have no ground of their own, the card stands behind them. A recording of the draft with the order turned around, the most rows that can cross, showed names on top of
each other for about 60 ms at the fastest part. That stays: rows with a ground of their own would cover the card's round corners while they move.

What a list shows between two orders is up to its section (#1849): it keeps the earlier rows until the new ones are read, or the card would be empty for a moment.

## 5. Layouts

The card fills the width it is given. The page gives it the centered column of at most 672 points (`COLUMN`), in portrait and landscape, on a phone and a tablet.

## 6. Differences from the web

| Web                                                                  | Native                                         | Why                                                            |
| -------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------- |
| A tap opens the row in place, with tags, "Show on map" and "Details" | A tap opens the route's page                   | As in every native list of routes. The page has all of it      |
| The row shows the description                                        | It does not                                    | As the other native lists                                      |
| "Show more" adds the rest to the page                                | A last row "Show all 24" opens a page with all | The owner's choice. As on a route's page ("See all 7 ascents") |
| Section titles stay at the top                                       | The same, with #1864                           | The owner's choice                                             |
| The second line above the name, places with a dot                    | Below the name, with a comma                   | As the other native rows                                       |
| Cards of their own                                                   | One card with an arrow in each row             | The systems' grouped lists                                     |
| A name is cut off                                                    | It wraps                                       | As the rows of the place pages                                 |
| "Not uploaded" on a route                                            | Nothing yet                                    | #1865 adds it to all native rows of routes                     |

## 7. Guidelines

| Page                                                                                                      | It says                                                               | The card                                                                                    |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Short text, a small image at the start, an arrow for a page behind it | Follows                                                                                     |
| [Apple, Layout](https://developer.apple.com/design/human-interface-guidelines/layout)                     | Show the start of a lot of content; stack in large text               | Follows                                                                                     |
| [Material, Lists](https://m3.material.io/components/lists/guidelines)                                     | Edge to edge on phones                                                | Differs: 16 at the sides, as all cards of the app. The owner was shown it in the first look |
