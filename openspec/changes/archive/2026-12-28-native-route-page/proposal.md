# Native route page, upper half

## Why

A route has no page in the app (#1333): a search result and a link to a route lead nowhere. This is the fourth of six pull requests for
that page. The topo picture (#1657) and the data (#1662) come before it.

## What Changes

- A route screen in each tab's stack, opened by `/routes/:id` links and by a route in the search results.
- The system's header holds the route's name with "Route" and its icon below, and the grade badge over the stars at its right end. A long name is cut off there; a screen
  reader hears all of it with the grade and the rating.
- From top to bottom: the row of the block, with "Block" and its icon below the name, and the region there too for a reader in more than one; the topo picture; the
  distance; the action row with the more menu; the tags; the description; the first ascent.
- The sibling bar with previous, next and "Log", which opens the ascent form. In a wide window it is as wide as what is in it.
- The reader's position is read while the page shows, for the distance, as it is for the map. Only where they allowed it.
- What is still loading, gone, not downloaded or failed shows as on the ascents page.

Checked before building by hand: the header is the native stack's own (`headerRight` on Android, `Stack.Toolbar.View` without its shared
background on iOS). The buttons, the menu, the bar, the notices, the distance and the text are parts the app has (`ActionRow`, `MoreMenu`,
`SiblingPill`, `ContentNotice`, `DistanceLine`, `Markdown`).

## What moves

| Change                                | Motion                                                                                                                                                                                                                                    |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The page opens and closes             | The system's push and back                                                                                                                                                                                                                |
| The route arrives after the page      | The content takes the placeholders' place at once, as on the ascents page                                                                                                                                                                 |
| The topo picture arrives              | Its own fade, and the line draws itself once (#1657)                                                                                                                                                                                      |
| Previous or next                      | The page stays and starts at its top. The new route's line draws itself on the photo as the last one fades, the position rolls in the bar, and words change at once: what the routes share does not move. All at once with reduced motion |
| Siblings arrive late                  | The bar's own fade                                                                                                                                                                                                                        |
| Saved or not saved                    | The action tile's own change                                                                                                                                                                                                              |
| The distance arrives                  | The distance line's own change                                                                                                                                                                                                            |
| Grade or rating change while it shows | None: they change behind the form that logs an ascent, or from another device                                                                                                                                                             |

## Differences from the web

- The name stands in the system's header, and so does the grade. The web writes both into the page.
- Only the block is named, not the whole path, with the region below it.
- "Log" is in the sibling bar at the bottom left of the page, not in a footer.
- What an editor can do leads to a note that it is not there yet, until the editors are built (#1319).

## Capabilities

### New Capabilities

- `guidebook/native-route-page`: a route's page in the app.

### Modified Capabilities

None.

## Non-goals

- The ascents, grade opinions, photos, "last edited" and "referenced by": the fifth pull request.
- Ways in from the block on the map and from the topo viewer: the sixth.
- The region on the area, block and parking pages (#1663), the weather (#1493), the bar attached to the tab bar (#1338).
- A second column on a tablet or in landscape: the content keeps a readable width there.

## Impact

`apps/native/src/route/`, the route files of the three tabs and the search results. No table, mutator or URL is new, and one message is: `regions_named`.
