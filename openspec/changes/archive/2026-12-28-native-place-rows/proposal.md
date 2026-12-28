# Native place sheets, the shared row for the parent and the places inside

## Why

#1709 gave the route's page one row for "a place you can open" (`LinkRow`): an icon on a tinted tile, the name, and below it what it
is. The sheets of places on the map still draw plain lines of text, without a word for what a line leads to, and a block's routes
cannot be opened although a route has a page now.

## What Changes

- The parent of an area, a sector, a block and a parking spot is a `LinkRow` under "Belongs to". It says "Area" or "Sector", and to a
  reader of several regions which one.
- The areas or blocks inside, and a block's routes, are one card of the same rows under their heading. A row says
  "Area" or "Sector", which can stand side by side; blocks and routes say nothing their heading says, except to a screen reader.
- A block's route opens its page. Its row has the grade as the badge and the stars, as in the search results.
- `LinkCard` (new, `ui/kind/`) draws such a card: rows that fade and slide, on iOS with one backdrop behind them. It is the list
  "Referenced by" on the route's page draws today, which now uses it too.
- `BelongsTo` (new, `route/section/`) is that heading with its row, taken out of the route's page, which uses it too.
- `RouteMarks` (new, `route/`) is the grade above the stars, taken out of the search results' row, which uses it too.
- On an iPhone without Apple's glass (before iOS 26) the sheet's ground becomes the grey of a grouped page: the cards are white there
  and could not be seen on white.
- On Apple's glass that ground fades in at the sheet's full height, where the system makes the glass solid in the color of the cards.
  Not under the search results, whose rows have no card.
- Below that height, and in the panel beside the map, the cards on the glass are a light tint, not white: Apple's Maps does the same, and white where the glass is
  solid.
- The search results say what they are without bold type, as every such row, and in large text their marks stand below the words too,
  which are no longer cut off.
- A place's list is where the reader left it once they come back from a page, on iOS too: the positions outlive the sheet.
- The text of these rows and the grade badge stop at twice their size, as elsewhere in the app.
- `PlaceRow` goes. The temporary topos page and the stories of `DetailsSheet` take `LinkRow`.

## Checked before building by hand

| Page                                                                                                    | What it says, and where this differs                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [HIG, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Groups with headers; a small image at the start of a row; the disclosure indicator for a row that leads on. No difference.                                              |
| [HIG, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)                     | One sheet at a time, and the first may come back after the second. The place's sheet leaves for a route's page and comes back after it, as it does for a search result. |
| [Material 3, Lists](https://m3.material.io/components/lists/guidelines)                                 | Filled items with gaps, corners of 16 and 4. Trailing icons show a status there, the arrow is the app's own habit on every such row (decided with #1709).               |
| [Material 3, Bottom sheets](https://m3.material.io/components/bottom-sheets/guidelines)                 | Lists are among what a sheet holds. No difference.                                                                                                                      |

Expo UI's list draws rows like these but scrolls by itself, and the sheet's own list has to be the only one: Android's sheet drags with
the first list it finds. The parts are the app's: `LinkRow`, `groupRow`, `SEPARATOR`, `SectionHeading`, `GradeTag`, `Stars`,
`useLayoutMotion`. No message is new.

## What moves

| Change                                                   | Motion                                                                                           |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| A place opens                                            | With the page, as before: its rows do not fade in on their own                                   |
| A place or route inside comes or goes while it is open   | Its row fades, the others slide; on iOS the card closes up as one piece                          |
| Its name, grade or kind changes                          | At once, as in the other lists of the app                                                        |
| The first one comes, or the last one goes                | The heading and the card come or go at once: nothing stands below them                           |
| Something above the card grows while a place loads       | The card moves with it at once, and its rows stay in place                                       |
| Another place opens, or the reader goes back             | The rows go with their page. On Android the whole last page can flash (#1754)                    |
| The sheet reaches its full height or leaves it, on glass | The page's ground fades in or out behind the rows, and the cards fade between the tint and white |
| A row is pressed                                         | It takes the pressed color, on the glass over its tint                                           |
| A route opens                                            | The sheet leaves, the page comes in from the side, and the sheet is back afterwards              |

With reduced motion the rows change at once (`useLayoutMotion`). The ground and the cards still fade: nothing moves.

## Differences from the web

- The web has pages for areas and blocks; the app's sheets stay a short version of them until those are built.
- The web's route rows also have a photo, the description and the reader's own ascent. They belong to the block's page.
- The routes stay in the order of their names, as the sheet has it today. The web takes the order of the topos.

## Capabilities

### New Capabilities

- `guidebook/native-place-rows`: what the rows of a place on the app's map say and open.

### Modified Capabilities

None.

## Non-goals

- The header, the buttons, the distance and the coordinates of the sheet.
- Pages of their own for areas and blocks.
- The order of a block's routes by its topos.
- A photo in place of the icon: #1328.

## Impact

`apps/native/src/map/place/`, `ui/kind/`, `route/` and `map/explore/results/ResultRow.tsx`. Tables read: `areas`, `blocks`, `routes`,
`regions`, all synced already. No mutator, message or URL is new, and nothing on the server changes.
