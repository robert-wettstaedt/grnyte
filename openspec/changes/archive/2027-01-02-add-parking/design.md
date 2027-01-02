# Design

## Context

See proposal.md for the motivation. What is there, read on `develop`:

- **PWA** (`apps/web/src/routes/(app)/areas/[id]/parking/edit/`): a wizard of two steps. Step 1 is the shared
  `GeolocationPicker` (map under a pin, or typed coordinates). Step 2 (`StepPath.svelte`) adds a waypoint per tap on the
  map, starts the path at the parking spot, shows "Approach" with the length in the reader's units and minutes at 1.25 m/s once there are two
  points, and has Undo and Clear. The path is optional and is sent encoded (`encodePath`) only from two points on.
  `areas.addParking` validates and waits for the server (`waitForServer`): it is not in the PWA's queue, so it needs a
  connection. Leaving with a spot or a point asks `form_leaveConfirm`. A non-sector gets
  `areas_parkingNeedsSectorTitle`. Both steps have the map's layers and "show my location" buttons.
- **Native**: `blocks/form/location/LocationMap.tsx` is the page that picks a block's spot: `FormBar` over
  `map/picker/LocationPicker`, which is `MarkerMap` with `aim` and the `Pin`. It reads the block itself and names the
  block's routes for layers and credits. "Move on the map" (`BlockMove`) opens it as a full-screen modal at the root,
  outside `(modals)`, because a drag on the map would pull a sheet down. The direct write and `useServerSave` are merged
  (#1992) and have no form yet. The app draws no walking path on any map.
- The waiting fields of #1989 are not needed: the form adds something new and has no field that waits for a row.

## Goals / Non-Goals

**Goals:** the two pages on the parts that exist, one write, and no second copy of the spot page.

**Non-Goals:** a preview line from the last point to the map's middle while the map moves, dragging a point, points
that snap to trails, and a map layer for stored walking paths.

## Look

Two full-screen map pages. Page 1 is the block's spot page with the title "Place parking" and "Next" as its action.
Page 2 has the title "Draw path", the same pin in the middle, the path as a line in the app's tint with a dot per point,
"Clear" as a word before the checkmark while there is a path, as every page of a form has it, and a card at the bottom:
a line of help or the approach with Undo, and below it the button "Add point". Page 2 starts on the parking spot and
the sector's blocks together, as the PWA frames it.

```
 iPhone, page 2                      Android, page 2
┌──────────────────────────┐        ┌──────────────────────────┐
│ ✕     Draw path  Clear ✓ │        │ ←  Draw path    Clear ✓  │
│                          │        ├──────────────────────────┤
│        ●───●             │        │        ●───●             │
│             \            │        │             \            │
│              ●    📍     │        │              ●    📍     │
│                      (≡) │        │                      (≡) │
│                      (◎) │        │                      (◎) │
│ ┌──────────────────────┐ │        │ ┌──────────────────────┐ │
│ │ APPROACH          (↶)│ │        │ │ APPROACH          (↶)│ │
│ │ 350 m · ~5 min       │ │        │ │ 350 m · ~5 min       │ │
│ │ [     Add point     ]│ │        │ │ [     Add point     ]│ │
│ └──────────────────────┘ │        │ └──────────────────────┘ │
└──────────────────────────┘        └──────────────────────────┘
```

In a window that is not narrow (tablet, phone held sideways) the card is at the bottom left, 340 points wide or as wide as leaves the pin in the middle free, and the
map's buttons keep their corner. Where Android's bar has no room for the title beside "Clear" (`useTitleBelow`), the
card shows the title as its first line.

| Option     | What                                                                                                       | Effort | Deviation from HIG, Material and Expo UI                                                                                            |
| ---------- | ---------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| A (chosen) | The map moves under the pin, "Add point" adds its middle. A tap brings a spot to the middle, as on page 1. | medium | none                                                                                                                                |
| B          | A tap on the map adds a point, as in the PWA. No button.                                                   | medium | some: the only way to add is a gesture on the map, which a screen reader cannot make, and a tap means something else than on page 1 |
| C          | Both: a tap adds, and so does the button.                                                                  | medium | some: two meanings of a tap across the two pages, and a stray tap while panning adds a point                                        |

A is built, because the owner is away and it is the one within the guidelines. It differs from the PWA, so it is a
question at the first look. What would change it: the owner wants the PWA's tap. Then B replaces `aim` on page 2 by a
tap handler, and the card and the path rules stay.

**The way back from page 2.** `forms.md` records that a later page of a form is left by an X on iOS and the back arrow
on Android, and `LocationStep` already does so on a map page. Page 2 follows it: the X on iOS and the arrow on Android
go back to page 1 and keep the points, since they live in the layout. The decision was made for a page that drops its
draft on the X, and here an X may read as closing the whole form, so the first look offers the system's back button on
iOS as the alternative, a change of one prop. iOS's swipe back is switched off on page 2: a drag to the right has to
move the map.

### Guidelines

| Page                                                                                                      | What it says on this                                                                                         | The design                                                                                                                              |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| [Apple, Maps](https://developer.apple.com/design/human-interface-guidelines/maps)                         | People expect to pan and zoom. Nothing on adding points.                                                     | follows: the map stays free to move                                                                                                     |
| [Apple, Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures)                 | More than one way to interact; a custom gesture is never the only way to an important action.                | follows: a button adds the point                                                                                                        |
| [Apple, Undo and redo](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo)       | Undo several times, no needless limit; an undo button only where needed.                                     | follows: Undo back to the start. No redo: differs, as in the PWA                                                                        |
| [Apple, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)       | Controls of 44 by 44 points; on-screen ways to the same result.                                              | follows                                                                                                                                 |
| [Material 3, Gestures](https://m3.material.io/foundations/interaction/gestures)                           | Names pan and pinch on a map. Nothing on adding points.                                                      | follows                                                                                                                                 |
| [Material 3, Extended FAB](https://m3.material.io/components/extended-fab/guidelines)                     | One prominent action with a label, above the content, never one option among several.                        | differs in form: "Add point" is the filled button of a card with Undo beside it, so a filled button, which the page asks for in a group |
| [Android, Accessibility](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility) | Targets of 48 dp; do not rely on gestures for every action.                                                  | follows                                                                                                                                 |
| [NN/g, Touch targets](https://www.nngroup.com/articles/touch-target-size/)                                | Maps often cause touch errors; while walking, precise controls are hard to use and targets should be bigger. | follows: the point is the pin's tip, not where a finger covers the map                                                                  |
| [NN/g, User control and freedom](https://www.nngroup.com/articles/user-control-and-freedom/)              | Support undo, and make it easy to find.                                                                      | follows: Undo stays visible beside the length                                                                                           |
| [W3C, WCAG2Mobile](https://www.w3.org/TR/wcag2mobile-22/)                                                 | 2.5.1: what a path-based gesture does also works without one.                                                | follows                                                                                                                                 |

### How other apps do it

Three of five sources were of use. AllTrails' and Komoot's help pages refused the request. None was tried on a device:
Google Maps is worth a look there.

- [Google Maps, measure distance](https://support.google.com/maps/answer/1628031) on Android and iPhone, read in its
  help: the map moves under a black circle, "Add point" at the bottom right adds it, the distance stands at the bottom,
  Undo removes the last point and Clear is in a menu. This is option A.
- Gaia GPS, read in its help centre: a tap plots the next point, an undo arrow takes the last step back. This is B.
- [Strava's route builder](https://support.strava.com/hc/en-us/articles/216918387) on the web, read in its help: a click
  adds a waypoint, with undo, redo and a bin on a floating panel. This is B with a mouse.

No dark pattern: nothing is preselected, the path is optional and said to be, and every step can be taken back.

### Differences from the PWA

|                             | PWA                                           | App                                           |                                                |
| --------------------------- | --------------------------------------------- | --------------------------------------------- | ---------------------------------------------- |
| Adding a point              | a tap on the map                              | the button "Add point" at the pin             | on purpose: question                           |
| The help on page 2          | "Tap to trace the trail"                      | "Move the map and add points along the trail" | follows from the first                         |
| Typed coordinates on page 1 | a second mode                                 | none                                          | on purpose, decided for the block's map: #1731 |
| Steps                       | a wizard with both step names in one bar      | two pages of a stack, "Next" and a checkmark  | fixed: how the app's forms step                |
| Clear                       | an icon button beside Undo                    | the word "Clear" in the bar                   | fixed: how the app's forms clear a page        |
| A point on the last one     | added, a path of 0 m                          | not added, the help says to move the map      | on purpose: question                           |
| Where it is offered         | the sector's menu and a long press on the map | the sector's menu                             | open: #1292                                    |
| The saved path on the map   | drawn                                         | not drawn, the app draws none yet             | open: #2034                                    |
| No connection               | the save fails                                | "no connection" at once                       | fixed: #1992                                   |

### What changes on screen, and how it moves

| Change                                                                                              | Motion                                                                                                                                            |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| The help pill at the top leaves with the first move of the map (page 1) or the first point (page 2) | fades out (`SWAP.exiting`), with reduced motion too, as on the block's map                                                                        |
| The pin rises while the map moves                                                                   | the spring of `Pin`, still with reduced motion (exists)                                                                                           |
| A point and its line appear, or go with Undo and Clear. "Clear" comes and goes in the bar           | at once: it appears under the pin, where the eye is, and a map layer has no transition of its own. "Clear" as the bar moves it on every form page |
| The card's first line turns from the help into the approach with Undo, and back                     | the two fade over each other (`SWAP`), the card keeps its height: both lines have the same room                                                   |
| The length and the minutes change                                                                   | at once: a number that answers the person's own press                                                                                             |
| "Next" pushes page 2, back pops it                                                                  | the system's stack                                                                                                                                |
| The checkmark turns into a spinner while saving, and the map takes no touch                         | the bar's own (exists)                                                                                                                            |
| Saved: the toast, and the form closes                                                               | the toast's and the system's own                                                                                                                  |
| Refused or no connection: a dialog                                                                  | the system's own                                                                                                                                  |
| The map's buttons stand above the card in a narrow window                                           | placed once, no change while the page shows                                                                                                       |

## Decisions

### Options checked before building

- **The map and its pin**: `LocationPicker` over `MarkerMap` with `aim`. Kept for both pages.
- **The line**: MapLibre's `GeoJSONSource` with a `line` and a `circle` layer, as `LocationLayers` draws the position. No
  library for drawing on a map is added.
- **Length and encoding**: `haversineMetres`, `encodePath` and `formatMetres` of `@grnyte/shared`. None is written anew.
- **The card's buttons**: Expo UI through `ActionButton` for "Add point", which brings its `Host`. Undo is `RoundButton`
  with `flat`, the app's icon button over content. "Clear" is `FormBar`'s `onClear`.
- **The save**: `useServerSave` with `useSignedIn().write`. Its refusal has no field, so `useFormCheck(undefined,
refusal)` shows it as a dialog, as `BlockMove` does.

### One spot page for a block and a parking spot

`LocationMap` splits. `map/picker/SpotPage.tsx` keeps every prop `LocationMap` has (`at`, `busy`, `moved`, `onCancel`,
`onDone`, `onMoved`) and takes four in place of what it read itself: the area whose surroundings the map starts on, the
title, the action (its label and whether it saves), and the base path of its layers and credits. `start.ts` with its
test and `page.ts` (`MAP_PAGE`) move beside it. `blocks/form/location/LocationMap.tsx` keeps reading the block and
passes those four, so `BlockMove` and `LocationStep` do not change. What both pages of the parking form share with it
(the bar, the read of the places and region layers, the wait, the layers and credits, the picker) is
`map/picker/PickerPage.tsx`: `SpotPage` adds picking the spot, `PathStep` the path's layers and its card. Alternative: a copy for
parking, refused as a parallel copy of 90 lines.

### A root stack, not a page of `(modals)`

`app/areas/[id]/parking/edit/` is a stack of its own at the root, presented as `fullScreenModal` like
`blocks/[id]/location`: both pages are maps. The path is the PWA's, so a link to the PWA's form will open the app's once the app opens web links (#1309); its own scheme does already. Its
pages are `index`, `path`, `layers` and `credits`. The path contains `edit`, so `isForm` and the intent filter's
later-page rule cover it. `spotMap` learns the new paths, or no position arrives. `FormPath` (`map/place/turn.ts`) already takes any path that ends in `/edit`. `path` has `gestureEnabled: false` on iOS.

### The form's values live in the layout

`areas/parking/ParkingSteps.tsx` is the stack's layout. It reads the area with `useEditable(readEditedArea, id,
canAddParking)`, holds the spot and the points, calls `useServerSave`, and hands them down by context, the row's state
included. The notices need a page's bar, so `PlaceStep` shows them, as `EditScreen` does: `denied` with a row that is
not a sector shows the sector notice, otherwise `EditNotice`. The leave guard in `useServerSave` thus covers
both pages, and `changed` is "the map was moved or a point was added".

The points are kept as the PWA keeps them: `[lat, long]` pairs starting at the spot. Going on from page 1 replaces the
first one. A point within a metre of the last one is not added: the press brings the help at the top back instead and reads it out. A
toast would cover the button that was pressed. `areas/parking/path.ts` holds these rules and the numbers, with tests.

### What is sent

`write('areas.addParking', { areaId, lat, long, path })` with `areaId` the row's synced id, `lat` and `long` as strings
as the schema's form fields take them, and `path` the encoded points from two on, else left out. The mutator takes no
key of its own: a second press within a minute is the same write through the kept id (#1992), a later one could add a
second spot. That limit is the PWA's too and stays.

### Reads and writes

The area is read from the synced `areas` table on the device. The write is the mutator `areas.addParking`, sent
directly. No remote function, no schema change, no backfill.

## Risks / Trade-offs

- [A second spot after an unanswered save and a press more than a minute later] → as in the PWA; noted on #1999.
- [The path cannot be seen in the app after the save] → checked in the PWA and in the area's `geo_paths` for this
  change; the layer is #2034.
- [The card covers the map's lower part on a small phone] → the map's buttons and credit stand above it, and the pin
  stays in the middle of the whole map, clear of the card. Checked on the smallest simulator.
- [`SpotPage` changes the block's map page] → the block form and "Move on the map" are driven again.
