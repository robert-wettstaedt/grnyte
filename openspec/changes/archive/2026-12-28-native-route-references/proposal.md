# Native route page, "Referenced by" and "Updated"

## Why

The route's page (#1333) ends at the photos and videos. Two small parts are missing: which places mention the route in their
description, and who last changed it.

## What Changes

- "Referenced by" comes after the photos and videos: a card with a row for each area, block and route whose description names this
  route. Areas come first, then blocks, then routes, each by name. A row shows its icon on a tinted tile, the name, below it what it
  is and where it lies ("Block in Quarry", "Route in Moss Wall"), and an arrow. An area or block opens on the map, a route opens its page.
- "Updated 3 days ago by Mia" is one quiet line at the very end, "Created ..." where nobody changed the route since. After a week it
  names the date, as everywhere in both apps. It is text: the change log it opens on the web is not in the app yet (#1318).
- The same row, `LinkRow` in `ui/kind/`, opens the route's block at the top of the page. "Belongs to" stands above it: without it the row
  reads as a link to just any block. The sheets of places on the map take the row in a change of their own (#1732).
- `metaLine`, which picks the sentence, moves from the web app to the shared package.

Neither part has placeholders or a note of its own. "Referenced by" waits for the guidebook, and the line for the feed's events too: a
part of the rows would look like all of them, and the line would say "Created" first and "Updated" a moment later. Until then, and
after a failed read, there is nothing: neither part is missed by a reader who does not know that it exists.

Checked before building by hand: the row (`ParentRow`, which `LinkRow` replaces), the group (`groupRow`, `SEPARATOR`), the heading (`SectionHeading`), the kinds
(`kindOf`), the newest event of a route (`EVENT_LATEST_ROUTE_SQL`), its reader (`toEvent`), the time (`timeAgo`) and every message
are parts the app has. Expo UI's list draws rows like these, but it scrolls by itself and cannot stand in this page, which is why the
page's other cards are views too. New are the two reads and the two parts.

## What moves

| Change                                            | Motion                                                          |
| ------------------------------------------------- | --------------------------------------------------------------- |
| Both parts arrive                                 | They fade in where they are, together                           |
| The first mention comes, or the last one goes     | The section fades, the line below slides to its place           |
| A mention comes or goes beside others             | Its row fades, the others and the line slide                    |
| Somebody changes the route while its page is open | The new sentence fades in while the old one fades out           |
| A minute passes                                   | At once, as every time in the app                               |
| An ascent or the photos above change their height | Both slide along; while the page still loads, they move at once |
| A row of the card leaves on iOS                   | The card closes up as one piece behind its rows                 |
| A row is pressed                                  | It takes the pressed color, as every row of the page            |
| Previous or next route                            | With the rest of the page                                       |

With reduced motion all of it is at once (`useLayoutMotion`). At the very end of the page, what stands above moves at once when a part
leaves: the scroll view has less to scroll, as with every part of the page.

## Differences from the web

- The web's route page has no "Referenced by" (#1653). On the web a route in this list opens its block, here its own page.
- A route that mentions itself is not in its own list.
- The web says "Not uploaded yet" in the line while an edit of the route waits to be sent. The app has no form for a route yet; the
  form (#1319) brings that.

## Capabilities

### New Capabilities

- `guidebook/native-route-references`: which places mention a route, and who last changed it, on its page in the app.

### Modified Capabilities

None.

## Non-goals

- The change log, and "Referenced by" on the app's area and block pages.
- The web's route page (#1653).
- Mentions in the notes of ascents.

## Impact

`apps/native/src/route/`, `packages/shared/src/entities/feed/event/card/` and the web's `EventMeta.svelte`, which only imports from
another place. Tables read: `areas`, `blocks`, `routes`, `events`, `changes`, `users`, from the streams `guidebook`, `feed` and
`members`. No table, mutator, message or URL is new.
