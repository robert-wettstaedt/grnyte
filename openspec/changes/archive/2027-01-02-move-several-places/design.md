# Design

## Scope

In: selecting rows in the three lists where the PWA allows it (areas in an area, blocks in a sector, routes on a
block), moving the selection with the page of issue 1995, with Undo and offline, and removing `select-move` from
`ui/gaps.ts`, and "Select all" (the owner added it with the look). Out: every other action on a selection, other
lists, the PWA.

One pull request: the three new parts are used by this page only, the save code is a widening of what is there, and the
plan stays far below 40 files.

## Context

- PWA: `SelectToggle`, `Selectable`, `selection.svelte.ts` and `BulkMove.svelte`. "Select" at the heading's end for
  `canEditArea` (areas, blocks) or `canEditBlock` (routes), a checkbox before each row, a sticky button below the list,
  `MoveSheet` with `ids` and the parent they share. Select mode ends after the move and with the page.
- Native: all three lists are the one `map/place/list/PlaceList.tsx` (a FlashList of `CardRow`), filled by `insideOf`.
  Its heading gets only the count.
- `packages/shared/src/entities/device/moveBack.ts` (`areasMove`, `blocksMove`, `routesMove`) and
  `offBlockLinesOnDevice` take a list of ids already. Native `storeMove`, `useMove`, `rules.ts` and `READ_MOVING` take one.

## Options checked

1. The mark of a row: the systems' own, or a drawn one. "Native first" asks for Compose's `Checkbox` (in use in
   `forms/fields/tags/selectable.android.tsx`) and an SF Symbol through Expo UI (`selectable.tsx`). Both need a `Host`,
   here one per row of a FlashList, which the app has not done yet. Task 2.2 tries that on both systems in a list of 100
   rows. Taken: the native pair if the marks show at once while the list is flung; a drawn mark (a circle on iOS, a
   rounded square on Android, with the `check` icon) only with that trial as its reason, named in the hand-back.
   Seen (story `HundredTicked` of `ui/kind/LinkRow`, recorded and read frame by frame): on an iPhone simulator every
   frame of a fling shows its marks. On the Android phone the marks come with their rows; a row that FlashList takes
   over from a ticked to an unticked state, or back, plays Material's own tick for a moment. Taken: the native pair.
   On Android the `Checkbox` needs the app's colors (`tint`, `onTint`, `muted`), or it takes Material's default.
2. The button: `move/Destination.tsx` as it is, with a label for the selection and a text while nothing is ticked.
   Nothing new is drawn, and no second bar is built.
3. The word at the heading's end: a `PressableRow` link in the tint, as other links on a line of their own.
4. The way to the move page: a new route for several, or the three routes that are there with several ids in `id`
   ("7,9,12"). Taken: the second. `surface.ts` and `turn.ts` match `/…/move` and need no change; `start/links.test.ts`
   gets one case with commas.
5. Telling the list that the move is stored: a signal across routes, or the list itself. Taken: the list. The ticked
   rows leave it when they move, and select mode ends when rows were ticked and none of them is left in a list that has
   been read.
6. Where the selection lives: `PlacesProvider` (`map/place/places.tsx`), beside `scrolls` and `opened`, as
   `{ visit, ids }`. `PlacePage` cannot hold it: the iOS sheet leaves while the move page is open and unmounts it, and
   Android draws every visit in one `PlacePage`.
7. Android's back: a listener of the selection's own, or the one of `PlaceStack.android.tsx`. Taken: the second asks the
   selection first. React Native calls the newest listener first, and the stack adds its own again when the move page
   closes, so a second listener would lose to it. iOS has no back key; `onAccessibilityEscape` ends selecting first too.
8. Where the button stands in the sheet. On iOS the sheet's content is as high as what shows. On Android it is as high
   as the full sheet (`map/place/list/useBuildUp.ts`), so a button at its bottom is off the screen at half height.
   Task 2.1 tries, in this order: the button follows the visible bottom by the sheet's own position; else selecting
   raises the sheet to full and the button stands at its bottom, and leaves with the sheet when it is lowered. The
   first that holds the spec on the phone is taken and written here.
   Taken: on iOS the button stands at the bottom of the page, which ends where the sheet does (seen at half and full
   height). On Android the sheet reports no position while it moves, so the button is raised by what is below the
   screen at the height the sheet is on its way to (`aim`): seen on the phone at half and full height. While the sheet is
   dragged the button stays where it was and takes its place once the sheet rests. At the lowest height, where only
   the header shows, neither system draws it. Selecting starts with the sheet rising to full height: at half height
   the text or button covered the heading of a short page, with "Done" in it (seen in the review on an iPhone
   simulator). Pulled back to half by hand it stays there, with the text or button at its visible end.

## Decisions

### 1. Selection

- `select/selection.ts` (create), plain functions with a Node test: `toggled(ids, id)`, `pickedOf(ids, rows)` (the
  ticked ones that are still rows, in the order of the list) and `gone(ids, rows)` (some were ticked and none is left).
- `map/place/places.tsx` (modify) holds `selection?: { visit: number; ids: number[] }` with `select(next)`. It drops it
  when the visit in front is another one, in the same render, as it does for `rest`.
- `select/useSelection.ts` (create): for one visit and its rows, `active`, `picked`, `start(id?)`, `toggle(id)`,
  `done()`. `rows` is `undefined` until the place is read, and `gone` is only asked of rows that are there.
- `select/SelectToggle.tsx` (create): "Select" or "Done" (`moves_select`, `common_done`), with a story for each.
- `select/SelectMark.tsx` and `.android.tsx` (create): the mark, ticked or not, with stories.
- Ticks are the rows' numbers, as in the PWA. A place made on this device gets another number with its upload: its tick
  goes then, and the button counts one less. Known and left: it needs the upload to end while rows are being ticked.

### 2. Rows

- `CardLink` gets `selected?: boolean` (left out: not selecting) and `onLongPress`. `CardRow` passes them to `LinkRow`,
  which then shows the mark before the picture, no arrow, a tinted ground when ticked, the role `checkbox` and the
  state `checked`. `route/row/routeLink.tsx` passes both through its options.
- `insideOf` takes the selection: while active a row's `onPress` ticks it, and on Android `onLongPress` starts selecting
  (`process.env.EXPO_OS` inside `useSelection`, not in the screen).
- Who may select: `canEditArea(access, { regionFk, type })` for areas and blocks, `canEditBlock` for routes, from
  `details.owner`, as the PWA.
- `PlaceList` gets the heading's end from `PlacePage`, which also draws `Destination` over it and adds its height to
  the list's `end`. Before the marks come and go the list calls `prepareForLayoutAnimationRender`: ticking changes no
  key, so `useArrivals` does not call it.

### 3. Move page for several (`src/move/`)

- `Moving`: `id` becomes `ids: number[]`, `name` may be absent (several), `parentId` is the parent they share.
- `READ_MOVING[kind](db, key, online)`: `key` may hold several numbers. One key reads as today (a uuid too). Several
  read `where nid in (…)`: the rows that are there, in the order of the key, which is the order of the list. `null` if
  none is there, `undefined` if one awaits the server's copy.
- `rules.ts`: "itself or inside itself" asks every id (`ids.includes`). The rest is unchanged: one shared parent.
- `storeMove` passes the ids on. `useMove` reads again before it stores, counts the lines of all routes, and titles the
  question as the page: `moves_titleNamed` for one, `moves_titleMany` for several. `ui/refusals/refusedPlace.test.ts`
  calls `storeMove` and follows the new shape.
- `PlacePage` opens `/{areas|blocks|routes}/<ids>/move` with `openForm` for all three kinds, so that the iOS sheet
  leaves first.

### 4. Data

Reads: `areas`, `blocks`, `routes`, `topos`, `topo_routes`, `regions`, all synced. Writes: `areas.move`, `blocks.move`,
`routes.move` through the queue, one entry for all ids, and `undo_pins`, which is local. Schema: none. Nothing stays a
remote function.

## Look

A place's list that can be switched to ticking rows, with one button at the bottom that moves what is ticked.

| Option                                                                                                                                        | Effort | Deviation                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------ |
| A: "Select" at the heading's end, marks before the rows, the move page's button at the bottom; on Android also a long press (**recommended**) | medium | none: Apple asks for an edit mode, Material for checkboxes and a floating bar        |
| B: "Select" in the place's More menu, as Apple Files has it; the rest as A                                                                    | medium | none, but the way in is hidden and differs from the PWA                              |
| C: only a long press starts selecting, on both systems                                                                                        | medium | some on iPhone, where a long press opens a menu and Apple names an edit mode; hidden |

The owner picked A, every "on purpose" difference below as recommended, and added "Select all" to this change: while
selecting, the count at the heading's end makes room for "Select all" (then "Deselect all") before "Done". The
sources are in `.agents/skills/ux-research/findings/2009-select-in-a-list.md`.

### Guidelines

| Page                                                                                                      | What it says                                                         | The design                                            |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------- |
| [Apple: lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | enter an edit mode before selecting; a checkmark marks a chosen item | follows: "Select" and "Done", a mark per row          |
| [Material: lists](https://m3.material.io/components/lists/guidelines)                                     | checkboxes for several; the whole item shows the selected state      | follows: the mark, and a tinted row                   |
| [Material: checkbox](https://m3.material.io/components/checkbox/guidelines)                               | a parent checkbox selects all                                        | follows: "Select all" at the heading's end            |
| [Material: toolbars](https://m3.material.io/components/toolbars/guidelines)                               | a floating bar for actions on the page's content                     | follows, with one labelled button as on the move page |
| [NN/g: bulk actions](https://www.nngroup.com/videos/bulk-actions-design-guidelines/)                      | Select All, a bar that appears with the selection, Undo              | follows                                               |

Apple's toolbars page and Material's app bars page say nothing on a selection.

### Differences from the PWA

| The PWA                                            | The app                                                               |            |
| -------------------------------------------------- | --------------------------------------------------------------------- | ---------- |
| A checkbox before each row                         | a circle on iPhone, a checkbox on Android                             | on purpose |
| A ticked row looks as before, but for its checkbox | it is tinted as well                                                  | on purpose |
| No long press                                      | on Android a long press starts selecting                              | on purpose |
| The browser's back leaves the page                 | Android's back ends selecting first                                   | on purpose |
| The button stands below the list and sticks        | it floats over the list, as on the move page                          | on purpose |
| The move opens in a sheet                          | the move page of issue 1995                                           | decided    |
| With nothing ticked, "Move to…" is off             | a text in the button's room says to select first, as on the move page | on purpose |
| No "Select all"                                    | "Select all" beside "Done", "Deselect all" once all are ticked        | decided    |

The place of "Select", its words, who sees it, the button's words, the title for several, the rules, Undo and offline
are the same. Each "on purpose" line is a question to the owner with the first look.

### Motion

Every change a person can see, with the spring of `ui/motion/` and no bounce:

| Change                                         | How it moves                                                                | Reduced motion   |
| ---------------------------------------------- | --------------------------------------------------------------------------- | ---------------- |
| "Select" becomes "Done" and back               | the words cross-fade (`SWAP`)                                               | jump             |
| The marks appear or go                         | each row's content slides aside by the mark's width while the mark fades    | jump             |
| The arrows go or come                          | fade with the marks                                                         | jump             |
| A row is ticked or unticked                    | the mark's fill and the row's tint change color in 150 ms, with a short tap | color at once    |
| The text or button at the bottom comes or goes | fades where it stands (`SWAP`), the list's end grows at once                | the same         |
| The text becomes "Move 1 to…" and back         | text and button cross-fade (`SWAP`), as on the move page                    | jump             |
| "Move 1 to…" becomes "Move 2 to…"              | no motion: the number changes in place                                      | the same         |
| The moved rows leave the list                  | the list's own motion for rows that go (`useArrivals`), unchanged           | as the list does |
| Selecting starts below full height             | the sheet rises to full by the system's own motion, the button with it      | as the system    |
| Select mode ends after the move                | as "the marks go" and "the button goes"                                     | jump, fade       |

## Risks

- `LinkRow` is every place row of the app. A row without `selected` must draw exactly as before: its stories are
  compared before and after.
- The merge form (issue 2002) touches `move/` and `picker/` too. It is merged, and this change is built on it.
- `map/place/` holds more than 7 modules already. This change adds none there, nor in `move/`, `map/place/list/`,
  `map/place/body/` or `ui/kind/`, which are full.
