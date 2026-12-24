# Tasks

## 1. Rules, test first

- [x] 1.1 `map/location/press.test.ts`, then `press.ts`: a press asks while the system still asks, follows when
      granted, offers the settings when refused for good, and says that location is off. Verify each test fails
      against a rule that always follows.
- [x] 1.2 `map/location/heading.test.ts`, then `heading.ts`: the true heading where the library has one, else the
      magnetic one; plus the screen's rotation, within 0 to 360; and a turn of two degrees before it is drawn again.
      Verify the sideways case fails without the rotation.
- [x] 1.3 `map/location/features.test.ts`, then `features.ts`: the position as a feature with its heading and whether
      it is approximate, and the fix's uncertainty as a ring of that many metres around it. Verify against a ring
      worked out by hand at the equator and at 60 degrees north.
  - Apply note: an area and not a map circle, which MapLibre cuts at its tile's edge once it is wide.
- [x] 1.4 `map/place/surface.test.ts`, then `mapInView`: the map's tab, an open place and the map's own sheets, not a
      full page over it.

## 2. The device

- [x] 2.1 Add `expo-location` in the version of `bundledNativeModules.json` and `react-native-compass-heading`; check
      `npm ls` for second copies. Configure the plugin in `app.config.ts`: the while-in-use sentence in English, no
      always strings, no motion string.
- [x] 2.2 `map/location/useLocation.ts`: read the permission, watch position and heading while `active` and
      granted, stop both otherwise; `locate()` runs the press of 1.1.
- [x] 2.3 Messages in `en.json` and `de.json`: the dialog of a final refusal and "Open Settings". Reuse
      `map_showMyLocation` and `map_locationUnavailable`.

## 3. On the map

- [x] 3.1 `locate` gets `filled: true` in the shared icon list; run the icon script and fetch the filled drawing.
- [x] 3.2 `RoundButton` takes `active` on both platforms, with a story for it.
- [x] 3.3 `map/location/coneImage.ts` and `LocationLayers.tsx`: circle, cone and dot above every marker layer, with
      stories for a heading, none and an approximate location.
  - Apply note: MapLibre's `NativeUserLocation` was tried in its place. On iOS it takes the first tap on a place under
    it and asks for the permission by itself, so the drawn layers stay.
- [x] 3.4 `MarkerMap`: `location`, `useFollow` with the reader in the free part beside an open place, the haptic tap
      of the save button on switching on, the camera's location rules, the active look from the camera's
      owner, and the group as a row in a low window with the credit clear of both buttons. The one-button
      arithmetic of the credit goes.
- [x] 3.5 The Explore screen owns `useLocation`, active while `mapInView`.
- [x] 3.6 `map/camera/free.test.ts`, then `free.ts`: a view whose moves end in the middle of the free part, at a
      given zoom. `features.ts` `circleZoom`: the zoom that shows an approximate position's whole circle.

## 4. Check it

- [x] 4.1 A first look for iPhone and Android goes to the owner before the look is final.
- [x] 4.2 Native build for the simulator; `/grnyte-verify-native` over the map: both themes, English and German,
      portrait and sideways, text sizes, VoiceOver. A simulated position and a simulated walk.
- [x] 4.3 Android: a Release build starts and shows the position (a missing keep rule shows only there); once on the
      phone after the review, TalkBack included.
- [x] 4.4 Prettier, eslint, vitest in `apps/native` and `packages/shared`, the typecheck, `lint:unused`,
      `lint:duplication` and `lint:health` over the touched paths.

## Discovered

- [you] Check position and cone on the phone without Google Play services.
- [later] #1524 The cone was a quarter turn off on Android devices whose natural orientation is landscape. The compass
  package reads the display's rotation itself: check on such a device whether that ended it.
- [later] One launch in several logs MapLibre warnings "Image ... is not present in style, cannot remove" for area
  images after a long move of the map. Not traced to this change.
- [you] A release that targets Android 17 needs the precise-location declaration in the Play Console
  (Policy and programs, App content, Location permissions).
