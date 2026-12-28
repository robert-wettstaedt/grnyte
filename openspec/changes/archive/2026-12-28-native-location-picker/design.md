# Design

## Checked before building

| Option                                                                                    | Result                                                                                                                         |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Expo UI                                                                                   | No map and no location picker                                                                                                  |
| MapLibre React Native                                                                     | Markers that can be dragged, but no picker. A finger hides the marker it drags                                                 |
| [Apple, Maps](https://developer.apple.com/design/human-interface-guidelines/maps)         | Keep the map interactive, do not cover it, draw an annotation in the app's color, keep the credit visible. No rule for picking |
| [Apple, Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures) | More than one way to do a thing: a tap and the location button beside dragging                                                 |
| [Material, Accessibility](https://m3.material.io/foundations/designing/structure)         | Touch targets of 48 dp, which the map's round buttons have                                                                     |
| The web app's `GeolocationPicker.svelte`                                                  | A fixed pin over a moving map, with the same hint                                                                              |
| The native `MarkerMap`                                                                    | Taken: markers, start, camera, location button and credit are there                                                            |

Effort medium, deviation some: there is no system control for this, so the pin and the hint are drawn by the app.

## Differences to the web app

| The web app                                                              | Here                                                |
| ------------------------------------------------------------------------ | --------------------------------------------------- |
| A second tab to type coordinates                                         | Open: an issue of its own after #1727               |
| The spot's coordinates at the bottom left                                | Open, with typed coordinates                        |
| Starts at the device's position when that is allowed and nothing is near | The caller's `start` decides it (#1727)             |
| A tap does nothing                                                       | On purpose: a tap picks, so that nobody has to drag |
| The hint stays                                                           | On purpose: it goes after the first move            |
| A layers button                                                          | The caller decides with `onLayers` (#1727)          |
| Buttons to zoom in and out                                               | On purpose: no map of the native app has them       |
| A press on the location button counts as a choice at once                | On purpose: only once the map has moved             |
| Leaves out the areas' markers                                            | On purpose: the caller decides with `places`        |

## Decisions

- **Everything comes in as a prop:** `LocationPicker` takes `places`, `location`, `regionLayers` and `hidden` as `MarkerMap` does,
  and reads nothing itself. The caller has them from the hooks the Explore tab uses: places and region layers from the
  synced tables on the device, the position from the phone, the switches from memory. Nothing is written.
- **`MarkerMap` gets an optional `aim`** instead of a second map: `{ onMoved, onMoving }`. With it a tap picks and nothing
  opens. `onLayers` and `onSelect` become optional, and without `onLayers` there is no layers button. `onCredits` stays
  required: a region layer on the map is credited on the page behind it.
- **The start is a `MapFocus`** of the shared camera (`start`), in place of `at`, which had its own shape in MapLibre's zoom.
  `at` had two users, the Explore tab's `EXPO_PUBLIC_MAP_AT` and the stories, and both change. The state of that name in
  `MarkerMap` stays, so the prop is renamed inside.
- **`LocationPicker` always needs a start**, a point or an extent: without a saved location the caller names what to look at.
  So nothing else frames the map, as `map/camera-ownership` asks of a location picker, and places that arrive later cannot
  move the spot. The start goes in under a reader's claim, as `at` does today, which is what keeps the framing of the
  content away. No code of its own.
- **The spot is read from the camera:** the existing `MapHandle` of `MarkerMap` answers `view().center`, `[lat, long]`.
  While a tap's move is on its way it already answers the tapped spot, so "Done" pressed early saves what was tapped.
- **A tap goes through the shared camera** (`createCamera`), in the new `map/camera/aim.ts`: the reader takes the camera with
  `readerMoved`, which also ends following the location, then `applyFocus` centres the spot. Its `minZoom` of 0 keeps the
  zoom the reader has.
- **`onMoved` tells a choice from a start:** it fires when a hand moves the map, on a tap, and when the map moves while it
  follows a position it has. `MarkerMap` knows all three, so `useFollow` stays as it is. Pressing the location button alone is
  not a choice: without a position the map has not moved. `LocationPicker` passes on the first one only. The caller decides
  with it whether there is anything to save.
- **An old position is no choice:** back in the app without a signal the map goes to the last one, and the hint stays.
- **A move without an end:** MapLibre reports none when a finger stops a move, so the camera would keep the spot it was going
  to. `map/camera/rest.ts` notices when the reports stop, and the camera then reads where the map stands.
- **A new display density** makes a new map, which starts where the one before looked and not at `start`.
- **An approximate position counts as a choice too.** The map then shows its whole circle, as on the Explore tab, so the
  reader sees how rough it is.
- **The pin is no marker of the map:** it lies above the map, which moves below it. It is hidden from screen readers, and
  touches go through it. Its color is the app's `tint`, with an outline in `onTint` for contrast on any map. It is a shape of
  its own and not the `map-pin` icon, because its tip has to stand on the middle exactly and the icon has no outline.
- **The hint is a `StatusPill`** with text alone, a new kind beside its spinner and its buttons, so that it looks like every
  other pill.
- **A screen reader** finds the map, the hint, the location button and the credit. The location button is the way to pick
  without seeing the map. A double-tap on the map picks what lies under the pin: passed on to the map, it would pick beside it.

## State changes the reader sees

| Change                                      | How it moves                                                                                                     |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| The map moves by hand                       | MapLibre's own drag, fling and pinch                                                                             |
| A tapped spot comes to the middle           | The camera's own move, 300 ms                                                                                    |
| The map goes to the reader's position       | The camera's own move, 200 ms                                                                                    |
| The pin while a hand or a tap moves the map | It rises 12 points on `useSpring`, so that the spot shows, and comes down when the map rests. Can be interrupted |
| The pin while the map follows the position  | It stays down: positions keep arriving, on Android every two seconds, and the pin would hop each time            |
| The hint after the first move               | It fades out in 150 ms (`SWAP`), and does not come back                                                          |
| The location button switches on             | As on the Explore tab                                                                                            |
| Light to dark                               | At once, with the rest of the app                                                                                |

With reduced motion the pin stays down, and the hint still fades. The map's own moves are the Explore tab's.
