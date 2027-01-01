# Design

## Measured

Android phone, release build, sector zoom (z11) and the whole region (z6), single runs. "Tier" is a level of the map's hierarchy (`map/markers`), a "band" the places that show at the same zooms and share their layers (`layout/bands.ts`), and a "turn" which of two alternating sets of fading layers is in use (`fading/stages.ts`). Milliseconds from the press until
the fade starts / until the map has settled. Both filters have new pictures, a reset has none.

| step          | z11 now     | z11 trial   | z6 now      | z6 trial    |
| ------------- | ----------- | ----------- | ----------- | ----------- |
| first filter  | 2402 / 3328 | 1530 / 2482 | 1828 / 2687 | 1392 / 2248 |
| reset         | 1473 / 2550 | 939 / 1984  | 1399 / 2243 | 1010 / 1825 |
| second filter | 2365 / 3423 | 1699 / 2683 | 1970 / 2879 | 1521 / 2365 |
| second reset  | 1433 / 2575 | 999 / 1809  | 1406 / 2291 | 1016 / 1847 |

The trial at z11 has all of D1 to D3, at z6 all but the kept text of D2. D4 is not in it.

Where the time goes today, on the JavaScript thread: the match 16 to 32 ms (about 100 on a first filter), `placesOf` 195 to
267 ms, most of it outlines, `changesOf` 84 to 224, `layout` 216 to 331, `pointFeatures` 36 to 52, and six to nine commits of
`MarkerLayers` per filter at 60 to 550 ms each. A commit is slow for two reasons. In JavaScript every layer (about 160) renders and converts its style again, and React Native compares the result with the one before. On the native side come those whose values differ: every marker and dot layer when the fade starts or ends (`steadyIn`), the fading outline layers of every band, and every marker layer after a batch of pictures (`again`). After them MapLibre lays its tiles out again on all its worker threads. A profile of the trial shows those
workers as the largest user of the processor.

**Goal:** the fade starts at least a quarter sooner than today at z11, and at least a fifth sooner at z6, for each of the four steps, on the same phone. Nothing that fades today stops fading in view. The trial gives 28 to 36 % and 23 to 28 %. A step that misses the goal is measured again once, and then reported on the issue and to the owner with its number.

## Look

No visible change but the earlier start. Effort small, deviation none. Each state the reader sees change, and how:

| state                                              | motion                                     |
| -------------------------------------------------- | ------------------------------------------ |
| a marker in view comes, goes or changes its number | fades for 200 ms, as today                 |
| an outline in view comes or goes                   | fades with its marker, as today            |
| a marker or outline out of view                    | changes at once, not seen                  |
| reduced motion                                     | as today: the fade has no travel and stays |

## Options checked before building by hand

- MapLibre's own fade for symbols: it fades names only, and icons that ignore placement are swapped at once. This is why the
  fading layers exist.
- Feature state instead of filters: `setFeatureState` reaches paint values only, and the library has no batch call.
- MapLibre React Native's `Layer` and `GeoJSONSource`: `GeoJSONSource` is memoised but gets new children each time, and `Layer`
  is not memoised. React's `memo` with a comparison is the smallest way in from outside.
- Less work per tile with a cluster or a tile source: another look, or a server.

## Decisions

### D1: The view decides what waits and what fades

`createView` (`camera/view.ts`) already holds the centre, zoom and size. It gets `sight()`, the zoom and a box: what the map shows with a margin
of 100 points, in degrees as `[west, south, east, north]`. It answers nothing before the map is framed, and nothing while
the map moves by itself: the view then holds the end of the move, not what shows. Without a box every place counts as seen.

`isSeen(place, box)` in a new `places/seen.ts` tests the place's outline box, or its point without an outline. `isOnScreen` in `layout/selection.ts` does not fit: it projects a marker's point to the screen and knows no outline, and this runs for thousands of places.
`picturesFor` (`images/imageQueue.ts`) gives a picture rank 0 only when its marker shows at this zoom and is seen. One that
shows at this zoom out of view comes next, before the other tiers. `changesOf` (`fading/changes.ts`) leaves unseen places
out of all four of its lists.

The box counts at the moment of the swap. The map can have moved since the pictures were put in order, by a hand or by a search that frames its matches. So right before the swap `useMarkerImages` puts them in order again with the box and the zoom of that moment. When a picture in view is missing it first draws and hands over those, and asks again. When the map has had one for less than 300 ms it waits for the rest of that time, and not for batches that hold nothing in view: the time is kept for each picture. `changesOf` reads the same box and zoom in the same call. The loop ends, because each round hands over pictures and their number is fixed.

After the swap the rest of the queue is put in order again at every hand-over, so a marker that a move brings into view
does not wait behind those it left.

A marker out of view may be laid out before its picture is there. That is already so for every other tier: `useSettled`
lays the tiles out again 300 ms after each batch of pictures.

### D2: A step touches only the layers it changes

- `StillLayer` in a new `layers/StillLayer.ts`: `memo(Layer, same)`, where `same` compares both sets of props as text. It saves the JavaScript half: an unchanged layer neither renders nor converts its style. Without JSX it needs no story of its own, and it draws nothing of its own. The
  layers of points, names and outlines use it. About 160 comparisons take 3 to 20 ms.
- The native half: `fadingBands(places, changes)` in `layout/features.ts` names the bands in which a marker, dot or outline fades. Only
  their layers leave out the fading turn (`steadyIn`) or follow the fade's opacity. The fading layers of every other band keep
  their resting opacity (`RESTING`): 1 for what came, 0 for what left.
- The change that lays tiles out again after a batch of pictures (`again`) goes to one of the fading marker layers, which have
  no zoom range, and no longer to every marker layer. MapLibre lays out a source's tiles as a whole when one of its layers changes.
- `hulls`, `points` and `sure` are kept as text. `GeoJSONSource` otherwise turns 750 KB into text on each render.

### D3: An outline is kept while its blocks stay

`keptOutline` in a new `places/outlines.ts` wraps the shared `outlineOf`. It keeps the last three outlines for each area, type and `holdsAreas` (an area that holds others has a wider margin), and returns the same object while the blocks' positions are the same. Filter and reset take turns, and a save
changes at most the areas around one block. `ringOf` keeps its projection by the outline array, so it also finds it again,
and `sameOutline` compares arrays by reference first.

It lives for the session in the module, as the pictures do (`cache` in `useMarkerImages.ts`).

### D4: Names are laid out while the map reads pictures

After a batch of pictures the swap waits 300 ms. `MarkerLayers` uses it to run `layout` for the places that are about to show,
with a timer after the batch is handed over, and keeps the result by the array of places, in a `WeakMap` of its own per mount: the component is mounted afresh for another scheme. The swap then finds it.
Without new pictures nothing is waited for and nothing changes. It stays only if the measurement shows at least 100 ms.

### D5: A fade waits for the map's tiles, and each tile swaps by itself

MapLibre lays the tiles of a new set out on its worker threads, for 0.4 s (z6) to 1.5 s (z11) in the large region, and
draws the tiles before until then. A paint change in that time is not seen, so a fade timed from the hand-over is over
when the markers show. The tiles of one set also arrive one by one, up to 2 s apart. Three rules follow.

**`ready` ends when the map draws the new data.** `waitFor` (`fading/wait.ts`) asks every 50 ms, for at most 2 s, and
`isLaidOut` (`fading/laidOut.tsx`) is the question. Each of the two sources gets a probe with its data: one shape over the
whole world that carries the count of the set, drawn by a fill layer at opacity 0. Any tile on screen that was laid out
with the new data answers for it, wherever the map looks and whatever fades. The question wants both sources: the
outlines are few and come first. Not a marker layer: MapLibre leaves a symbol layer at opacity 0 out of its answers, and
what fades in starts there. Not the turn: it comes back with every second set.

**After the fade only the data changes.** The stages are `ready`, `moving` and `done`. At `done` the data marks nothing
any more, while the filters stay and the layer that faded in stays at opacity 1. A tile then draws a marker or outline
either in the fading layer (laid out with the marked data) or in its layer for good (laid out with the plain data),
never in both and never in neither, so the tiles need not arrive together and nothing has to be waited for. A step that
changed the filters at the end needed the map's word that every tile had followed, which it cannot give: a question for
"every marker" left old markers on the map for seconds after a zoom or a move during the fade.

**A set that comes while one waits takes its place.** A set at `ready` never showed, and its tiles look like the set
before. The next one fades from that set, on the same turn (`Fading.before`). Otherwise the third of three quick sets,
as in typing a search, takes the turn of the first and hides what that one brought for as long as its tiles show.
The tiles of the set it replaced can already be on screen, with marks in bands the new set does not change. So the new
set is `wide`: every band's layers take part in its fade, it waits for its own probe even with nothing to fade, and
the wait starts again for it (`set` is a dependency of the effect in `useFading`). Two changes of every band's filter
per burst of typing is the price.

`MarkerLayers` gets the map's ref and asks with `queryRenderedFeatures`: a function made in `MarkerMap` would be new with
every compass reading and break the `memo`.

Checked first: `onDidFinishRenderingFrameFully` arrives while tiles are still pending, so it is no sign. Waiting for the
same count twice, against a map that has only some of its tiles, cost 150 to 350 ms more and is left out: one of eight
swaps showed a part first. The wait itself costs about 0.3 s from the tiles to the first frame of the fade: the question,
the commit and the paint change.

## Data

No read, write, mutator or schema changes. The map's rows are synced streams, as before.

## Risks

- **A layer that should change does not.** `same` compares all props but functions, and no layer has one. `fadingBands` has
  Node tests, and the recordings on both phones show the fade frame by frame.
- **One layer does not lay out the whole source on one of the two systems.** Checked by eye on both with pictures that arrive late: a
  marker would stay a speck. Then `again` goes back to every marker layer, at the cost of a slower settling.
- **The map never answers.** Then the fade starts after 2 s. A failed question counts as a yes.
- **A turn comes back while its tiles still show.** A set that starts after the one before began to fade takes the other
  turn. If the set two before still has a tile on screen that was laid out with its marked data, what it brought is
  unseen there until the new tiles arrive. It needs three sets within the time one tile lags, each after the one before
  showed. The build before had this with every third quick set.
- **The data is written once more per fade.** The plain data at `done` replaces a change of the filters, and the map
  lays its tiles out once either way.
- **The goal is missed on the screen at z11.** The tile layout decides when the screen changes, see `tasks.md`.
- **Single runs.** The final numbers are the middle of three runs each.
