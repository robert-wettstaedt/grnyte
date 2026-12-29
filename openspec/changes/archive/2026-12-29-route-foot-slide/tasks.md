# Tasks

Paths are under `apps/native/src/route/page/`.

## 1. Reproduce

- [x] 1.1 Record an ascent that opens and closes on a route without photos, on `develop` on an iPhone simulator, and measure the
      heading "Grade opinions" and the "Created on" line per frame.

## 2. Fix

- [x] 2.1 `media/RouteMedia.tsx`: `onLoading`, told in an effect as in `ascents/RouteAscents.tsx`. `media/RouteLists.tsx`: draw the foot only
      once both parts have loaded, inside an `Animated.View` with `spring`. `foot/RouteFoot.tsx`: drop `settled`. Texts: no new key.
      Verify: the steps of 1.1 again, and the distance between heading and line is the same in every frame.
  - Apply note: the effect in `RouteMedia` stands before its early `return null`, and needs `quiet` as well as `state`.
  - Apply note: the outer view of `RouteLists` is `collapsable={false}`. Flattened, the foot also slid when the page above the lists
    changed its height.

## 3. Check it

- [x] 3.1 iPhone, recorded and measured: an ascent opens and closes on a route without photos, on one with photos and on one with
      "Referenced by". An ascent is deleted, once one that holds the only photos: these fade while
      the foot slides over their place, and nothing jumps. The same once with reduced motion: all at once.
  - Driven with stand-in data in the code: the reference, and the delete (a row and the photos taken out of what the page reads), so that
    no shared test data was deleted.
- [x] 3.2 iPhone, recorded: three pages with photos load, and the foot appears in its final place.
- [x] 3.3 Android phone: an ascent opens and closes on a route with and without photos, and with reduced motion.
- [x] 3.4 Over the touched paths: prettier, eslint, the native tests, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
  - Apply note: when archiving, widen the Purpose of `guidebook/native-route-page` to the whole page.
