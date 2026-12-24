# Design

## Context

`useLocation` (#1290) reads the permission and, while the map is in view, the position. Only the Explore screen holds
it. A place shows in the sheet, a screen of its own, or in the panel beside the map.

## Decisions

### 1. One reader of the location, provided above the map and the sheet

`map/location/read/LocationProvider` calls `useLocation(mapInView(path))` once, and both the map and the line read it. A
context of its own, not the places': the compass changes it many times a second, and only its readers are to draw again.
Beside the position the map draws, `useLocation` answers the last one also while the map is out of view or the app in the
background, so that a return does not show "Show distance" for a moment. No synced stream, server read or write is involved.

### 2. The line's rule is one pure function

`map/location/line/line.ts`: `lineOf(access, last, spot)` answers `none`, `ask`, `here` or `away`:

| Permission  | Last position              | Line            |
| ----------- | -------------------------- | --------------- |
| never asked | any                        | "Show distance" |
| refused     | any                        | none            |
| approximate | any                        | none            |
| precise     | none, or older than 10 min | "Show distance" |
| precise     | within 50 m                | "You're here"   |
| precise     | further                    | "350 m away"    |

"Never asked" is the system's `undetermined`. On iOS an "allow once" that ended is that again. Android answers it like a
first refusal, so the line goes there too; the map's location button still asks. The app does not remember a grant to tell
the two apart. Until the system has answered at the app's start there is no line at all, and the place decides on its room
after that answer.

A tap on "Show distance" runs the location button's press without moving the map: it asks, or with location switched off
says so. With the permission granted the line then says "Locating…" until a position comes. After 15 seconds without one
it offers "Show distance" again and a toast says that it took too long. The 15 seconds run only while the map is in view
and the app in front, and start anew after a pause. The wait ends without a word once another place is in front, the
search covers the place or the place has closed.

The messages exist: `common_showDistance`, `areas_distanceAway`, `areas_youAreHere`, `blocks_add_locating`,
`map_locationTimeout`. `formatMetres` (shared) writes the number, in miles where the phone's region uses them.

### 3. How old a position is

A position carries the time the system took it: a watch starts with the last known one, which can be hours old. On Android
it is old 10 minutes later by the clock. A phone at rest gets no new position on iOS and has not moved, so there the time
that counts is when the watch last started: the app came back from the background, or the map back into view. A reader who
walks without any signal on iOS, with the map open all the time, keeps the last distance. Once the watch is lost, as when
location is switched off, the last position goes with it. Android then offers "Show distance". iOS reports the
permission as not granted while its location services are off, so the line goes as after a refusal, and the map's location
button says why.

### 4. Look

Above the action row, as in the web app: a pin and the words in the muted colour, the numbers in tabular figures. 15 pt
instead of the web's 11 px, the size of the facts in the app's sheet. "Show distance" is the same line in the tint colour on Android
and in the text colour on iOS, where the violet has about 1.2:1 on the dark glass of the sheet.
Every state is one box, 44 pt (48 dp) high as a finger needs, with the text at the same place, so nothing around it moves
when one becomes the other. The system's text size scales pin and text.

### 5. Motion

| Change                                                | How it moves                                                                       |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------- |
| "Show distance", "Locating…" and a distance           | the words cross-fade in place, 150 ms                                              |
| the distance changes while walking                    | no motion: a number that ticks                                                     |
| the line goes, after a refusal                        | it fades and keeps its room until the place closes, so the buttons below stay put  |
| a place opens                                         | none: the line is there with the first frame, and without one there is no gap      |
| location is allowed while a place without one is open | none: the line comes with the next place opened, or it would push the buttons down |

Nothing here changes position. With reduced motion the words change at once, in the same place. Checked before building:
Reanimated's `FadeIn`, `FadeOut` and `LayoutAnimationConfig` do all of it; React Native's `LayoutAnimation` animates the
whole screen.

## Guidelines read

| Page                                                                                  | What it says                                                                   | The design                                                                                                                  |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| [HIG: Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy) | Ask once a person uses the feature that needs it, not at launch                | Only the tap on "Show distance" asks                                                                                        |
| [M3: Buttons](https://m3.material.io/components/buttons/guidelines)                   | Text buttons are for the lowest priority, told from plain text by their colour | In the tint colour on Android. Differs: a pin before the label, and 15 pt, not 14, so that link and distance share one line |

## Compared with the web app's line

- Same: the place above the actions, the pin, the wording, "You're here" within 50 m, the muted colour.
- On purpose: no question on open but "Show distance"; no distance from an approximate or old position; larger text; no
  choice of the unit, which follows the phone's region.
- Left to other issues: the pin states of a block (#1330).

## Risks

- On Android the line goes once an "Only this time" ends, until the reader uses the map's location button.
