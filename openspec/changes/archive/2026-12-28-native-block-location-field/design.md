# Design

Native paths are under `apps/native/src/`.

## Context

`forms/edit/` (#1713) is the form for a name and a description, shared by areas and blocks. `EditSteps` holds the changes
and the save for all its pages, `EditScreen` is the first page, `EditFields` its fields. `LocationPicker` (#1655) is the
map with the pin in its middle; it takes `start` once, and tells `onMoved` when the reader picked a spot. `blockMenu` already has the entry `move-on-map`, which answers "not built yet".

On the device a block names its location by `geolocation_fk`; the row in `geolocations` holds `lat`, `long` and
`estimated`. Both come in the sync stream `map`. `blocks.update` writes a location only when `was` names `pin`, and then
whole: no coordinates mean "remove". The server compares `was.pin` with its own to 7 decimals and refuses with the
conflict field `pin`. `blockQueue` does the same on the device through `writePin`. None of this changes.

## Goals / Non-Goals

**Goals:** the location in the block's form, with the area's form unchanged. **Non-Goals:** a generic location field. Areas and
parking get theirs when they are built.

## Guidelines

Pages opened on 2026-12-28.

| Page                                                                                                    | What it says                                                                     | Here                                                                                  |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| [HIG, Modality](https://developer.apple.com/design/human-interface-guidelines/modality)                 | Full screen suits a complex task; close one modal before the next                | **Deviation, chosen by the maintainer:** the map opens over the form                  |
| [HIG, Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)                     | Sparingly, mainly for what cannot be undone                                      | One question, only when a save removes a location                                     |
| [HIG, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Prefer text in rows, grouped under headers                                       | **Deviation:** one row is a picture of the map                                        |
| [HIG, Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)                   | Ask for the location only when a feature needs it                                | Only after "Use current location" or the map's own button is the permission asked for |
| [Material 3, Dialogs](https://m3.material.io/components/dialogs/guidelines)                             | At most two actions; other dialogs may open over a full-screen one; avoid "Done" | **Deviation:** "Done", as on the description's page                                   |
| [Material 3, Lists](https://m3.material.io/components/lists/guidelines)                                 | Pictures stand at the start of a row                                             | **Deviation:** the map takes the full width                                           |

**Effort: medium to large with "Move on the map". Deviation: some.** Without the picture there would be none beyond the map page; a wrong spot would then go unseen before the save.

## Decisions

### The location is one more value of the form, `pin`

`Edited` gets `pin?: null | Spot` with `Spot = { estimated: boolean; lat: number; long: number }`. `null` is "no location".
`undefined` is "not known": an area, or a block whose `geolocations` row is missing. The name is the server's conflict
field, so `useConflicts` needs no mapping. Copy, comments and tests say "location".

- **What was replaced.** `wasOf` compares by `String(value)`, which makes every two locations equal. `replaced` therefore compares
  `pin` with `isTheirs`, which compares by content, and names it only when it is known. A `Spot` always has its keys in this order: `spotAt(lat, long, estimated)` in `edited.ts` builds every one.
- **Reading.** `blockQuery` reads `geolocation_fk`, and `lat`, `long` and `estimated` by a subselect each: both tables have `id` and `nid`, which `rowWhere` names bare.
  `pinOf(row)` in `blocks/form/device/editedBlock.ts` makes the value. `EditSteps` gets an optional `valuesOf(row)`, used for the row it opened with and for the live one.
- **Saving.** `saveBlock` sends `lat`, `long` (as text) and `estimated` ("true" or absent) only when `was` names `pin`, and never the `pin` value itself.
- **Conflict.** `useConflicts` works on it once `seed` and `stored` carry it. `arrived` waits for a field that is `undefined`, or it
  would hold "not known" as their version; a conflict at the name goes on meanwhile. `ConflictField` stands below the location's rows.
  As on the web the picture shows the chosen version; the web also draws the other one beside it, this form does not.

Alternative: a state of its own beside `Edited`. It would need its own leave question, conflict and save: rejected.

### The form's section

`EditFields` and `EditScreen` take an optional `location`, shown below name and description, which stay one group (the web has
it between them; decided on the first look). It is a function that gets `open` of the screen's own `useOpenStep`, so that
"Save" pressed together with "Choose on map" waits as it does for the description. `blocks/form/location/section/LocationField.tsx`
draws it from props, and `BlockScreen` fills them from `useEdit()`:

- no location: "Use current location", "Choose on map";
- a location: the still map, "Adjust", the switch "I'm not sure about the exact spot", and "Remove location" in red.

The location is one field of several rows, as a date with its cross is one: so it is one card, alone in its group, and without a location its last line is "Optional". With one that word says nothing, so it is left out.
The switch's label may take two lines (German): on iOS `ToggleField` keeps its full height, or the system cuts it off.
The rows are Expo UI's `Button` in a SwiftUI `Section` and Material's `ListItem`: `LocationRow(.android).tsx`, used by this page only.
The still map is the feed's `BlockMap`, imported from where it is.

### The current location, without a page

As on the web the press sets the location in the form, and the picture shows it. `useCurrentSpot` in `blocks/form/location/section/` calls
`locate()` of `useMapLocation()`, which asks for permission or offers the settings. Then it asks the system once for a position, as the web does:
`getPosition` of `expo-location/next`, which the app has, with a wait of 15 seconds and the watch's profile (`OTHER_NAVIGATION`): without one Android may answer with a coarse network position. So the form itself reads no position while it is open.
The call falls back to the last known position, however old. `spotOf(position, approximate, now)` in `spot.ts` therefore refuses one taken more than a minute ago,
or more than ten minutes ago (`isOld`) where only an approximate one is allowed: Android renews those once in ten minutes. An approximate one becomes a rough guess.
`maxCachedAge` gets the same limit, in seconds: a phone at rest gets no new position on iOS and would wait in vain.
Whether access is approximate is read from the system again after `locate()`, because the press that asks for it still holds the value from before. A call that throws, as with location switched off, counts as no position.
Until the answer the row says "Locating…" with the system's spinner and takes no press. Without a position it says `blocks_add_locateError`.
Another way to set the location, or leaving, ends the wait. "Save" pressed during it saves nothing and says "Locating…": the position would otherwise arrive in a form that has closed.

### The form's map is a page of the form's own stack

`location`, `layers` and `credits` are routes under `app/(modals)/blocks/[id]/edit/`, the last two folders with `SheetStack` as their layout, as Explore's are: it draws Android's handle. They so share the form's context,
`isForm` already keeps an open place's sheet as it is, and `+native-intent.ts` already sends links to later pages to the first one.
`location` is presented as `fullScreenModal`, the other two as `formSheet`. `EditSteps` takes `children`: the `Stack.Screen`s with these options.

Explore's `/map-layers` and `/map-credits` cannot be used: they make `sheetUp` drop the place's sheet on iOS. Their page bodies move to
`map/layers/LayersPage.tsx` and `map/layers/credits/CreditsPage.tsx`, and their sheet options from `AppStack` to `map/sheet/useMapSheet.ts`. Every such route uses these.
`SheetPage` gets an optional `onClose`: from the form it is `router.back()`, because `closeSheet` waits for the root stack's transition, which a nested one never tells.

**Tried on an iPhone simulator, and it holds:** page over form, layers and credits over page, opened and closed quickly and by a swipe, the position followed below the open layers, and the place's sheet back at its height
([react-native-screens 4446](https://github.com/software-mansion/react-native-screens/issues/4446) is open and did not show).

### The map page

`blocks/form/location/LocationMap.tsx` is the bar and the map: `FormBar` ("Set location", Done) over `LocationPicker`, with `busy`, `onCancel`, `onDone(at)` and `onMoved`.
`LocationStep.tsx` is the form's page: it adds the leave guard, as `TextStep` does, and hands the spot to the form.

- **Start.** With a location in the form: its spot at zoom 17. Without: `startOf` in `start.ts` walks from the block's area upwards and frames the
  first area that has located blocks at any depth, with `contentExtent`, turned from its metres into the degrees that `MapFocus` takes; else all located blocks; else what the parking has; else the globe. A pure function, tested.
  It needs each block's whole chain of areas, which `Place` lacks: `usePlaces` also returns the `Located[]` it holds. The block's own area comes from `blockQuery`.
- **Waiting.** `start` is read once and a late region layer loads the style again, so the map waits for the places and the region layers, as Explore does. The bar is there from the start, below it `FormWaiting`'s sign.
- **Places.** `usePlaces` takes `Omit<Narrowing, 'open'>` instead of `Matches`, so the page passes a constant that narrows nothing. All places show, as on the web.
- **Done.** Not moved: nothing changes. Moved: `view().center` becomes `lat` and `long`; `estimated` stays, and is false for a first location.
  Without a location and not moved it is incomplete: greyed out on iOS; on Android the press says `parking_mapHint` as a message.
- **Drawn inside the page on Android.** MapLibre's own surface leaves its hole in the window when the page goes: the form then had a black strip at the bottom. The picker's map therefore uses `androidView="texture"`.
- **Order of the images.** A second map was handed every image that Explore's had drawn at once, and Android took seconds to read them. `nextPictures` hands over those that show now first.
- **Reading the position.** `locating` also names the map pages, `/blocks/<id>/edit/location` and `/blocks/<id>/location`, and the layers and credits of both: without them the
  watch would stop below the sheet and the map would no longer follow. The compass turns on the map pages and their sheets only, by a rule of its own in `surface.ts` that `LocationProvider` asks. `mapInView` stays: Explore's map must not load below a form.

### "Move on the map"

`/blocks/<id>/location` is a folder `app/blocks/[id]/location/` with a stack of its own: `index`, `layers`, `credits`. In `AppStack` it is a `fullScreenModal`, and `SIGNED_IN_ROUTES` lists it. It is not in
`(modals)`, which iOS shows as a sheet: dragging the map would pull that down. `isForm` and `+native-intent.ts` learn this path, so the place's sheet leaves and comes back and a link to its layers opens the map.
`PlaceMenu` opens it with `openForm`, whose type `FormPath` gets the path, and `move-on-map` leaves `ui/gaps.ts`.

`blocks/form/BlockMove.tsx` is the page. It does not use `EditSteps`: with one value and no choice between versions, most of that would be in the way.

- **Who may.** `useEditable(read, id, canEdit)` in `forms/row/` is taken out of `EditSteps`: the row, and `denied`, `missing`, `ready` or `waiting`. `EditNotice` beside it is taken out of `EditScreen`. A location that is not known counts as waiting: this page's `read` answers `undefined` for it, so that `useFormRow` reads again after the next sync.
- **Saving.** `useQueuedSave` with `saveBlock` and `was: { pin }`, so with the leave guard, the wait at Done and the messages that every form has. A refusal goes through `useFormCheck`, which shows it in a dialog as no field has its name.
  Not moved, Done only closes the page.
- **Rough guess.** The web's `blocks.setGeolocation` compares the coordinates only and leaves the mark alone. It would have to move to the shared package first. `blocks.update` compares and writes the mark too, so this page sends the mark of the location it replaces.
- **Conflict.** A dialog says `queued_conflictSomeoneEditing` (`notify`), and the map stays. The next Done takes the location the device has by then as the replaced one, its mark included, and writes the picked spot over it.
  If the server's copy is not there yet, the save is refused once more and says so again. There is no choice between both on this page: the map shows the block at their spot as soon as it is there.

### The question

`EditScreen` takes `confirmSave?: () => Promise<boolean>`. `BlockScreen` asks through `confirm` when the form's location is null and the one the save replaces (`conflicts.seed.pin`, put into the context) is not: title `blocks_edit_confirmTitle`, text `blocks_add_confirmBody`, action `blocks_edit_saveWithoutLocation`, or Cancel. While it is open the form is not busy.

### Texts

All exist: `blocks_add_locateError`, `_locating`, `queued_conflictSomeoneEditing`, `blocks_add_chooseOnMap`, `_estimatedHint`, `_estimatedLabel`, `_locationSet` (read out for the still map), `_removeLocation`, `_setLocationTitle`, `_useCurrentLocation`,
`common_adjust`, `common_location`, `parking_mapHint`. No new key.

## State changes the reader sees

| Change                                                           | How it moves                                                                                                                                                                       |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The map page comes and goes                                      | The system's full-screen modal from below on iOS, the stack's own page transition on Android                                                                                       |
| The layers and credits come and go                               | The system's sheet                                                                                                                                                                 |
| The map moves, the pin lifts, the hint goes                      | The picker's own                                                                                                                                                                   |
| The map goes to the current position                             | The camera's own move                                                                                                                                                              |
| Done becomes available on iOS                                    | The bar button's own                                                                                                                                                               |
| "Use current location" waits                                     | The row's text and the spinner swap at once: the wait is mostly too short to see one                                                                                               |
| The current location arrives: two rows go, picture and rows come | The group's height springs. On iOS the rows cross-fade (`FormBody` animates on a value the form gives it, beside its line); on Android the new ones fade in and the old go at once |
| A location is picked on the map: the rows, the picture           | No motion: it happens behind the map page and is there when that slides away. A new picture replaces the old one when it is ready                                                  |
| The map appears after its wait                                   | The base map's own: its ground first, then the tiles                                                                                                                               |
| "Remove location": picture and rows go, two rows come            | The same way back; the picture itself goes at once                                                                                                                                 |
| The switch                                                       | The system's own                                                                                                                                                                   |
| The marker turns into "?" and back                               | A short cross-fade (`SWAP`), started by the switch                                                                                                                                 |
| The question comes and goes                                      | The system's dialog                                                                                                                                                                |
| A conflict arrives, a version is chosen                          | As for the name: the control comes with the line above the fields; the rows change as above where one version has no location                                                      |
| "Move on the map" is saved                                       | Done shows its wait, then the page leaves as the system does it. The marker stands at the new spot: the map redraws without motion                                                 |

With reduced motion each follows the system or the component it comes from; `SWAP` is a fade already, and the group's height then jumps.

## Layouts

The form keeps `FormBody`'s width limit. The map fills the window in all four layouts, with its buttons side by side in a low window as on Explore. No layout of its own.

## Differences to the web, on purpose

- Only a save that removes a location asks (see Non-goals).
- No coordinates as text (#1731).
- "Optional" as in every native form, not the badge "Recommended". No picture, title and texts in the empty state: two rows say the same.
- The question offers no "Set location now": the form behind it has the rows for that.
- On a conflict only the chosen version is on the picture.
- An approximate location is marked as a rough guess. The web takes it as exact.
- Without a location the map never starts at the device's position: pressing the map's location button would then move nothing and pick nothing.

## Options checked

`getPosition` of `expo-location/next` for one position, against the running watch of `useLocation`: the watch hides how old its first position is. Expo Router's `fullScreenModal` and `formSheet`; `@expo/ui`'s `Button`, `Toggle`, `ListItem` and `Section`; MapLibre's snapshot, used by the feed's still map.
Expo UI has no map preview and no location picker. `expo-maps` draws other base maps than the app's. No package is added.

## Risks / Trade-offs

- [Two modals and a sheet over each other on iOS] → tried first, before the page is built on it.
- [An older location is written back by an edit of the name] → only `was` decides, with tests on both the call and the device's row.
- [The still map loads while the row grows on iOS: hosted React Native rows start narrow] → the picture is keyed by its size; watch for a second load on the device.
- [`usePlaces` lays out a large region a second time while Explore holds its own] → measured on a mid-range Android phone without development mode, 1843 blocks and 1220 areas: about 1.2 s from the press to the map, 0.4 to 0.6 s of it `placesOf`. The other blocks' circles came after about 6.5 s, and after about 3 s with the images in the new order.

## Removed first

Before each group adds anything: the page bodies in `app/map-layers` and `app/map-credits` and the sheet options in `AppStack` (moved, not copied); the row and access states in `EditSteps` and the notices in `EditScreen` (moved to `forms/row/`);
the entry `move-on-map` in `ui/gaps.ts`; the comment in `saveBlock` that it never names the location. Nothing else in the touched modules is without a use.

## Tests

Tests are written at these places, each one red before its code: `replaced`, `readEditedBlock`, `saveBlock`, `spotOf`, `startOf`, the path rules in `surface.ts`, `turn.ts` and the links. They run in Node, reading and saving against `deviceDatabase()`. Stories show the section in each state. Page, sheets and question are checked in the app on both systems.
