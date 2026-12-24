# Design

## Context

`openspec/changes/add-native-app/design.md` decision 3 settles the source: `expo-location`, while-in-use only, heading
from the compass, drawn as GeoJSON layers and not as MapLibre's own location component. The camera rules for a location
(`locatePressed`, `followFix`, `followEnded`) are already in `@grnyte/shared/map/camera` and specified in
`map/camera-ownership`; the web map uses them.

## Decisions

### 1. Two APIs of one library

- Position: `watchPosition` from `expo-location/next` with the `otherNavigation` profile (on foot). Its default
  provider is `Fallback: GMS -> Android`, so nothing selects a provider.
- Permission: `getForegroundPermissions` and `requestForegroundPermissions` from the same API. They answer `accuracy`
  (`full` or `reduced`) and `canAskAgain`.
- Heading: `watchHeadingAsync` from the library's older API. The new API's `heading` is the course over ground, which
  is empty while standing. `trueHeading` is -1 until the library knows a location, so the app takes `magHeading` then.
- The config plugin gets the while-in-use purpose string, in German through `locales`, and `motionUsagePermission:
false`. The always strings stay out, and so does the full-accuracy one: with it iOS asks a second time once the
  reader chose an approximate location.
- Alternative tried and rejected: MapLibre's `NativeUserLocation`. On iOS its annotation takes the first tap on a
  place under it, and it asks for the permission by itself once the system would ask again.

### 2. The heading comes from a compass package

`react-native-compass-heading` reads the heading: on Android the system's rotation vector sensor, which fuses compass,
gyroscope and accelerometer, and on iOS the system's heading. It answers for the top of the screen in every screen
orientation and needs no Play services. Magnetic north for now: its true north starts a location request of its own.

- Alternative tried and rejected: `expo-location`'s heading. On Android it reads two raw sensors five times a second,
  in steps of two degrees, knows nothing of the screen's rotation, and flips by half a turn on an upright phone.

### 3. Where the pieces live

`apps/native/src/map/location/`:

- `press.ts`: what a press does, from the permission and whether location is switched on: ask, follow, offer the
  settings, or say that location is off. Plain rules with a Node test.
- `heading.ts`: the heading to draw, from the library's heading and the screen's rotation, and whether it turned
  enough to draw again. Plain rules with a Node test.
- `features.ts`: the position as GeoJSON: the point, and the fix's uncertainty as a ring of that many metres. Plain
  rules with a Node test.
- `useLocation.ts`: the one module that touches the device. It reads the permission when the app comes to the front,
  watches position and heading while `active`, granted and not in the background (there iOS would ask by itself once
  an "allow once" has ended), and answers `{ position, locate, shown }`. `locate()` runs
  the press and answers whether a position will come.
- `useFollow.ts`: the camera's location rules for a map. An allowed press claims the camera (`locatePressed`), `shown`
  turning false releases it (`followEnded`), every new position goes to `followFix`. Beside an open place the reader
  lands in the middle of the part it leaves free (`camera/free.ts`), also when that part changes. With an approximate
  location every follow move goes to the zoom at which the whole circle fills that part.
- `coneImage.ts`: the cone as a Skia image, as the marker images are drawn.
- `LocationLayers.tsx`: the source and its three layers, above every marker layer.

The button's active look comes from the camera's owner, through `createCamera`'s `onOwnerChange`. The Explore screen
owns `useLocation` and passes `active` from `mapInView`: the map's tab, a place open over it and the map's own sheets,
not a full page over it.

### 4. The look

- The dot and cone follow what map apps show: a 20 point dot in the web map's `#3b82f6` with a white edge, large
  enough to show on a marker, and a beam of 70 degrees that is strongest at the dot and gone 44 points out. The
  colours stand in `map/style.ts`, with the map's other literals.
- The uncertainty circle is the same blue at low opacity, with an edge line so it shows on any map. With `reduced`
  accuracy the dot and cone are left out.
- A position is old once none came for twenty seconds: the dot and circle turn grey and the cone goes. Android only,
  where one comes every two seconds. iOS stops reporting while the phone rests, and the library does not pass that on.
- The last position is kept while the app is off the screen or the position is switched off, and drawn as old
  until the next one comes, on both platforms.
- An approximate position is never drawn as old: Android hands those out once in ten minutes.
- The heading is eased toward each compass reading on a frame timer and drawn again per degree, so the cone glides.
  `MarkerLayers` is memoised: without that every position and every step of the cone drew all markers again.
- The button is `RoundButton` with a new `active` prop: on iOS the filled symbol in the tint colour on glass, on
  Android Material's filled icon toggle button (primary colours and the filled icon once selected).
- Icon `locate` gets `filled: true`: `location.fill` on iOS, the filled `my_location` on Android.
- In a low window the group lays its buttons in a row beside the credit.

### 5. Refusals

- Never asked, or refused once on Android: the system's prompt.
- Refused and `canAskAgain` is false: the confirm dialog with "Open Settings", which opens the app's settings page.
- Location switched off: Android shows the system's own dialog to switch it on (`enableLocationServices`); iOS gets
  the toast that location is unavailable.

## Guidelines read

| Page                                                                                             | What the design takes from it                                                                  |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| [HIG: Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)            | Ask when the feature is used, never at launch; no screen before the prompt; a purpose sentence |
| [HIG: Maps](https://developer.apple.com/design/human-interface-guidelines/maps)                  | Controls need contrast against the map and leave the credit visible                            |
| [M3: Icon buttons, overview](https://m3.material.io/components/icon-buttons/overview)            | Toggle variant: outlined icon unselected, filled icon selected                                 |
| [M3: Icon buttons, specs](https://m3.material.io/components/icon-buttons/specs)                  | Filled toggle: surface container unselected, primary selected; 48 dp target                    |
| [M3: Icon buttons, guidelines](https://m3.material.io/components/icon-buttons/guidelines)        | Selection shows in two properties, colour and fill; buttons of equal weight are equal in size  |
| [Play: location button](https://support.google.com/googleplay/android-developer/answer/17033915) | The system button is for one-time actions; other uses declare precise location                 |

Where the design differs:

- HIG offers Core Location's own location button for a one-time fix. The app uses its own button and the while-in-use
  permission, because the position stays on the map and moves; the library has no such button either.
- M3 Expressive turns a selected toggle button square. The button stays round, as `RoundButton` is everywhere.
- Android 17's system location button is not used, for the reason HIG's is not. A release that targets Android 17
  declares precise location in the Play Console.

## Compared with the web map

- Same: the camera rules, the dot's look, the button's label, no prompt on open, the position shown without moving the
  map when the permission is already granted.
- On purpose: the cone shows the compass heading also while standing (the web shows the course, only while moving);
  the uncertainty circle and the approximate state are new; a final refusal offers the settings in place of a toast
  that names a browser; no error colour on the button.

## Risks

- The compass package takes the direction from the screen's top edge: a phone tipped back past upright shows the
  opposite direction.
