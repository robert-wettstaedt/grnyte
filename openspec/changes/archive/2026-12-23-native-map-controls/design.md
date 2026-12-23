# Design

Paths are under `apps/native/src/` unless they start with `packages/` or `apps/`. "New" marks files that do not exist.
No reads or writes change: the map keeps `usePlaces`, `useMatches` and `useRegionLayers`, which watch the local synced
database, and nothing here is a mutator, a remote function or a schema change.

## 1. The Explore tab

`app/(tabs)/explore/index.tsx` becomes the map screen: it takes over what `temp/map/MapScreen.tsx` does (places, matches,
region layers, which place is open, `EXPO_PUBLIC_MAP_AT`) and puts `MarkerMap`, the row and the status pill together. A
route may import the stand-in place sheet, which moves to `temp/map/PlaceSheet.tsx` (new) until #1272 and sits above the
tab bar. `app/map.tsx` and `temp/map/MapScreen.tsx` are deleted. `(tabs)/explore/place.tsx` stays for #1272 without a
link: `shell/tabs.ts` and its test use its path. The temporary photos page (`/media`) is opened from the debug page.

`?place=` is a request, not a state: the screen opens that place, as asked from outside the map, and clears the
parameter with `router.setParams`. The tab stays mounted, so the same link works again after the place was closed, and
another link moves the camera instead of building the map anew. Each request counts `asked` up, so a link to the place that
is already open frames it again. `key={place}` goes.

The page draws under the header, which is transparent and has no title, so the map does not move when the row leaves.
`MarkerMap` and `CreditCorner` measure from `insets.bottom` today, which on Android is below the floating tab bar: both take the bottom inset as a prop, `CreditCorner` through `BaseMap`, `useBarInset()` on Android and the safe area on iOS.

## 2. The row

`map/explore/search/rowShown.ts` (new) is the one rule: no place is open, or the field has the focus, or trimmed search
text or a filter is active. `SearchRow.tsx` (new, iOS) and `SearchRow.android.tsx` (new) share one contract:

```ts
interface Props {
  filtered: boolean
  onFilter: () => void
  onFocus: (focused: boolean) => void
  onSearch: (text: string) => void
  search: string
  shown: boolean
}
interface SearchRowRef {
  blur: () => void
}
```

- **iOS**: `headerSearchBarOptions` with `placement: 'integrated'`, `allowToolbarIntegration: false`, `hideNavigationBar: false`
  and `hideWhenScrolling: false`, and an empty title. That combination is what gives an always visible field in one row on
  an iPhone. The placement is set before the header mounts: changed later, it lags. The filter is one of
  `unstable_headerLeftItems`, drawn filled while a filter is on. All of it is one `Stack.Screen options`, with `headerShown`:
  `Stack.SearchBar` and `Stack.Toolbar` each show the header again, whatever `headerShown` says. So built, it slides out and
  back by itself. `react-native-screens` always asks UIKit to animate this, and UIKit slides under reduced motion too (recorded on
  iOS 27.2), so the patch in `patches/` asks for the animation only while reduced motion is off. Light and dark come from the app's theme, which
  the router's header takes by itself. While a search is active, also after a blur that keeps its text, iOS puts its X in
  place of the filter button. The spec allows that: the search field is the platform's own, a filter that is on keeps
  narrowing, and the marked button is back once the search is cleared. The system decides the field's
  width, so its placeholder is a short "Search"; `common_search` names three things and is cut off. The system's field keeps its own text: `search` seeds it through
  `setText`, and only when the two differ.
- **Android**: Compose's `BasicTextField` in a pill of our own (`PillField.android`), on Material's search bar colours: the
  search icon leading, then an X once there is text, and the filter's icon button. It has Google Maps' measures: 48 high, text of 20, 12 from the
  screen's edges. Material's `TextField` is 56 high and cuts its text when made lower. Back closes the keyboard and
  leaves the field focused, which would keep the row, so the field gives up the focus with the keyboard. Not `DockedSearchBar` or `SearchBar`:
  neither has a trailing slot, and neither can be blurred or given a text. `SlideAway` moves it with a `transform`, by the app's own `useSpring`, which jumps under reduced motion. Its text is seeded through the ref, as on iOS: nothing here changes the text while the reader types.

The story test exempts `SearchRow` and `ClimberSearch`: the router's stack draws them, and Storybook has none. `develop` has
a list for that, `NO_LOOK` in `stories.test.ts`; until the rebase this branch adds the same list.

Selecting a place calls `blur`, and the field keeps its text. `Keyboard.dismiss()` does not reach Apple's search field.

On iOS 27 the X beside the field empties it without telling JavaScript, and after a blur it sends no event at all, so the
map would stay narrowed by a text nobody sees. `react-native-screens` has an open fix (issue 5075, pull request 5128).
`patches/` carries it until a release has it, `patch-package` applies it, and `expo.autolinking.ios.buildFromSource` keeps
Expo from linking a prebuilt copy without it.

The part of the map that is covered at the top counts the row only while it is shown, for the state after the tap: a
place opened with nothing narrowing gets the row's space too.

## 3. Zoom without buttons

`MarkerMap` loses its two zoom buttons. A `View` over the map that takes no touches carries the map's label, the
`adjustable` role and the actions, and calls `camera.zoomBy`: the camera moves only through the shared rules, and a zoom
does not make the reader its owner. On iOS MapLibre's own view shows no element of its own beside it. The view starts below the row: over the whole
screen, a screen reader found the map where the row's buttons are. The credit and the buttons stay reachable either way.
Below 480 pt of height the layers button stands beside the credit instead of above it, or it would reach the row.

## 4. The round button

`button/RoundButton.tsx` (new, iOS) is an icon button on `GlassView` from `expo-glass-effect`; `RoundButton.android.tsx`
(new) is Compose's filled icon button in the surface colours: Material keeps its floating button for a screen's main action. It takes the place of `map/MapButton.tsx` and
has its own folder because the photo viewer needs the same one. Its touch area is at least 48 points on both, and it
exports that size: `MarkerMap` keeps it free beside an open place.

## 5. The sheets

All controls come from `@expo/ui`'s universal components, one file for both platforms, inside one `Host` per page:
`FieldGroup.Section`, `Switch`, `ListItem`. What scrolls them is a pair, `SheetForm`: `FieldGroup` on iOS, a React Native
`ScrollView` around a `Column` on Android, where the sheet does not notice that a Compose list scrolls and takes every drag. The shared `Picker` shows no label and hides its value from VoiceOver, so
`PickerRow` is a pair: SwiftUI's own picker with its label on iOS, a row with Material's `DropdownMenu` on Android, where the
shared one is a text field of a fixed width. A row that leads
to a page is one too (`leading`): value and arrow at the end on iOS, the value below the name on Android. A
`ListItem` has no checked state, so the checkmark comes with a modifier that says "selected" to a screen reader: `accessibilityAddTraits` on iOS, and
`selectable` in place of `onPress` on Android.

The layers and filter routes become folders with a nested `Stack`, which gives them a native title bar and the filter its
pages. All these route files are new, and `app/map-layers.tsx` and `app/map-filter.tsx` are deleted:

| Route                          | Title bar                   | Content                                                |
| ------------------------------ | --------------------------- | ------------------------------------------------------ |
| `map-layers/_layout`, `index`  | Close                       | a switch per layer, in view apart from the others      |
| `map-filter/_layout`, `index`  | Close, then Reset and Apply | grade range, two pickers, three `ToggleRow`s, two rows |
| `map-filter/tags`              | back                        | a row per tag with a checkmark                         |
| `map-filter/climbers`          | back                        | a search, the reader once the list is long, climbers   |
| `map-credits/_layout`, `index` | Close                       | everybody's credits                                    |

- Close leaves the filter as it was. Reset is always there, or Apply would move under the finger, and answers only while a
  filter is on or the draft has one.
- `SheetStack` is a pair too: on Android the title bar and the pages have Material's surface colour, and the title bar leaves out the
  status bar's height, which a sheet does not reach.
- `ToggleRow` is a pair: a switch on iOS, a checkbox on Android, where a switch is for what takes effect at once and the filter
  waits for Apply. The layers keep switches on both: they do act at once.
- Android's form sheet draws no handle, so `SheetStack.android.tsx` does, with Material's measures. It is only a sign: the sheet takes the drag anywhere on its title bar.
- From iOS 26 the pages have no background of their own (`SHEET_LOOK`; before, a sheet has no glass and keeps it): at half height the system draws the sheet as glass, and
  the router's own background covered it.
- The count of matching routes, in a live region, stands under the grade range: the title bar has no subtitle. It counts the
  draft, not the applied filter, so it answers each choice at once. `useMatches` reads the draft without its grade range, and
  `routesLeft` of `edit.ts` counts inside the range: a drag then reads nothing, and the bars outside the range stay. That
  filter without a range must stay the same object while only the range moves, or everything is counted again for each grade.
  While a read runs, the last number and bars stay, and the live region speaks only the new number. While the
  streams that the draft needs are still on their way to the device (`streamsOf`) there is no number and there are no bars, as
  today. With no choice, or only a grade range, the block summaries are enough, so the number does not wait for the routes. `useMatches` says
  only whether the streams have arrived (`synced`): a read on the device is short and keeps the last answer, and a "Loading…"
  for it flashed, and was spoken, on every search.
- The draft is a context of `map-filter/_layout.tsx`, so it lives as long as the sheet: closing drops it, going back from a
  list keeps it. `edit.ts` turns a picker's or a switch's value into the filter and back, and takes over `toggled`, `some`
  and `picked` from `FilterSheet`.
- Searching climbers is `ClimberSearch`, a pair of files that the route `map-filter/climbers` renders; `ClimberList` only takes the
  text. On iOS it is the header's search, there from the first render: iOS leaves out one that comes
  once a long list has loaded, so a short list has it too. Android's title bar in a sheet has no room for one, so there it is the row's pill
  field above the list, which scrolls by itself: results stay above the keyboard.
- `GradeRange` stays our own, inside `RNHostView`: SwiftUI has no slider with two handles. A handle stays under the finger,
  grows while held, and settles on the nearest grade when let go; before, it jumped from grade to grade. With
  React Native's own touches the sheet took over a slanting drag on iOS, inside `RNHostView` too. The handles therefore use a
  pan of `react-native-gesture-handler` that starts with the first movement, before the sheet's own: tried on iOS slanting
  down and up, the sheet and the form stay still. The package was there only through others and is now a direct dependency.
- The list of climbers shows its first 30, as today, and says how many more there are.
- `SheetPage` goes: the credits, its last caller, are a page of `SheetStack` like the other sheets. `map/` itself holds more than seven
  modules before and after this change; splitting the rest belongs to the branches that filled it.

The tree after the change, at most seven modules in a folder (a folder counts as one, tests and stories do not):

- `map/explore/`: `useOpenPlace` (new, the open place and links to
  one), `open`, `state`, `filter/`, `match/`, `search/`; `fixture`, for stories only, moves to `filter/`
- `map/explore/match/`: `matches`, `useMatches` (both moved)
- `map/explore/search/`: `rowShown`, `SearchRow`, `ClimberSearch`, `PillField.android`, `SlideAway.android` (all new)
- `map/explore/filter/`: `FilterForm` (new, from `FilterSheet`), `draft`, `edit` (both new), `useFilterOptions` (moved),
  `range/`, `rows/`, `lists/`
- `map/explore/filter/rows/`: `PickerRow`, `leading`, `selectable` (all new); `map/explore/filter/lists/`: `TagList`,
  `ClimberList` (both new)
- `map/sheet/`: `SheetBar`, `SheetForm`, `SheetStack` (all new)
- `map/explore/filter/range/`: `GradeRange` (moved), `GradeTrack`, `GradeThumb` (both new, from it)

`Chips`, `Section`, `Rating`, `FirstAscensionists`, `FilterSheet`, `SearchField`, `NarrowedNote`, `note.ts` and `MapButton` go, with
their stories and tests. `LayersSheet` keeps its place and holds the switches. The messages stay: the web app uses them.

## 6. Order, and what a build is needed for

Sections 1 to 3 and the iOS half of 4 run in the app that is installed, since `expo-glass-effect` is already in it.
`@expo/ui` 58.2 passes the package age rule on 2026-12-23 in the evening. It needs a new build on both platforms, and
everything after it waits for that build.

The branches below this one are being rebased onto a `develop` that has moved on, and this one follows when they are done
(task 4.1), so sections 1 to 3 are built on the old base. The rebase then brings: the providers in `start/SignedIn.tsx`, with
the `Stack` still in `app/_layout.tsx`; `icons/Icon` and `nativeIcon` in place of `shell/BarSymbol`; `NO_LOOK`;
`loading/reducedMotion.ts`, until then React Native's `AccessibilityInfo`; and, from `feature/1287-native-map-markers`,
subfolders in `map/markers/`. `develop` also makes one React
component per module a lint error; seven modules per folder is a rule of `AGENTS.md` that nothing checks. New files
follow both from the start.

## Checked against Apple's design principles

- Answer on touch-down: the glass button and the grade handles do; the bar buttons, switches and pickers are the system's.
- What is dragged follows the finger, and can be caught while it settles: the grade handles, above.
- Every choice shows its result: the layers switch the map at once; the filter's count follows the draft.
- One way in, one way out: the row leaves upwards and returns from there; sheets are the system's.
- Reduced motion: the row does not slide (task 2.8), and a handle takes its place without settling.
- Left out: a vibration for each grade passed. It needs one more native package, and nothing in the app vibrates yet.

## Risks

- **The iOS row does not animate away.** Task 1.1 tries the header's own hiding first. If it only jumps, the reader is
  asked before anything is drawn by hand.
- **`FieldGroup` in Android's sheet.** Tried in task 4.3: it does not scroll there, every drag moves the sheet. `SheetForm`
  is the way around it (section 5).
- **Wide windows.** #1272 moves an open place to a side panel. The row's rule does not depend on where the place is.
