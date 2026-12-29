# Design

Paths are under `apps/native/src/route/page/`.

## Context

- `media/RouteLists.tsx` draws three parts below each other: `RouteAscents` (the ascents and "Grade opinions"), `RouteMedia` (photos
  and videos) and `RouteFoot` ("Referenced by" and the line about who last changed the route).
- `RouteAscents` and `RouteMedia` move with `spring` from `useLayoutMotion`, Reanimated's layout transition. It animates a view
  whose place inside its parent changes.
- `RouteFoot` gives `spring` to its two inner views. Their parents, a `SafeAreaView` and a `View` in `RouteLists`, are what
  moves, and they have no transition. So the foot jumps.
- Measured on an iPhone simulator, route without photos, an ascent closes: the line moves 40 pt in one frame, the heading "Grade
  opinions" takes 0.35 s for the same way.
- `RouteAscents` tells `RouteLists` with `onLoading` whether its placeholders stand. `RouteFoot` gets that as `settled` and has no
  transition before. Nothing tells it about the photos.
- Reads and writes: none change. No schema change.

## Decisions

### The foot moves as one view

`RouteLists` puts an `Animated.View` with `layout={spring}` around the whole foot, outside its `SafeAreaView`. With reduced motion
`spring` is missing, and the foot is in its new place at once, like everything else.

The transitions inside `RouteFoot` stay: they move the line when "Referenced by" comes or goes.

### The foot is drawn once the parts above it have loaded

With the wrapper alone, the line slides over the page while it loads, up to 215 pt on all three routes with photos that were
measured: the photos arrive a few milliseconds after the ascents. Three ways to prevent it were tried or weighed:

| Way                                                                 | Result                                                                                                                                                                                            |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No transition until the photos have loaded too                      | Slid on one of three routes: the photos and the new transition can reach the screen in the same frame                                                                                             |
| A new `key` once all is loaded, as `RouteAscents` does for its rows | Not built: the line, already faded in, would leave and fade in again                                                                                                                              |
| The foot is drawn only once all above it is loaded (chosen)         | On all three routes the line appears in its final place. It does not appear noticeably later (within 0.1 s of the other recordings), because its own reads are quick once the device has the data |

`RouteMedia` therefore gets `onLoading`, with the same meaning as in `RouteAscents`: true while its placeholders stand or while its
first read is still open. `RouteLists` keeps both answers, and `RouteFoot` loses `settled`.

What follows from it:

- On a device that has not received the ascents yet, the foot waits for them. Today it can stand below the placeholders.
- A failed or missing part counts as loaded, because its notice is in place. The foot stands below it.
- When a part goes back to loading, the foot goes away and comes back with the answer. That happens after "Try again" on a
  failed part, and when a device without the ascents or photos gets its connection back.
- The condition stands around the `Animated.View`. An empty one that is there from the start would slide when the photos arrive.

### No unit test

What changes is which view carries a transition, and when a view is drawn. The native app has no component runner, and a
new rule that joins two booleans has nothing to test apart from it. The proof is the recordings: the fault is recorded on `develop` first, then
the same steps with the fix, both measured frame by frame.

**Deviation from the guidelines and Expo UI:** none. Effort: small.

## State changes a person can see

| Change                                                     | Motion                                                                                                                                                              |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| An ascent opens, closes or is deleted                      | The foot slides with the parts above it: the same spring, 0.4 s, no bounce                                                                                          |
| The first photo comes or the last one goes on an open page | The photos fade where they stand (0.15 s, as today) and the foot slides over that place, as "Grade opinions" does when the first ascent comes. Today the foot jumps |
| The foot appears after the page has loaded                 | Fades in (0.15 s) in its final place, as today                                                                                                                      |
| "Referenced by" comes or goes on an open page              | Fades, and the line slides, as today                                                                                                                                |
| Reduced motion                                             | Everything at once                                                                                                                                                  |

## Risks

- The foot is the last part of the page, so its later drawing moves nothing else.
