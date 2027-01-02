# Design

## Context

- PWA: `MoveSheet.svelte` holds the rules and `moves.ts` the write with its Undo. A tap opens, one control confirms.
- Native has the picker (`src/picker/PlacePicker.tsx`, holds no data), the read of a region (`useRegionPlaces`) and the
  three queue entries (`nativeQueueable`).
- `useQueuedSave` waits for the server's answer and says "Saved". A move closes at once and offers Undo, so it does not fit.

## Options checked

1. Page: a modal route as every form, or a sheet over part of the screen as the PWA. Taken: the modal. Apple names a
   full-screen page for a longer flow, and the picker's list does not scroll in Android's sheet without more work.
2. Save: `useQueuedSave`, or `enqueue` with `notifyUndo`. Taken: the second, as the PWA. A refusal shows as the notice.
3. Undo: a second copy in the app, or the PWA's shared. Taken: shared. Both apps must send the same way back.
4. Routes of an opened block: a read of its own, or the place page's `detailsQuery`. Taken: the second, in the order of
   the topos.
5. Topo lines question: the app's `confirm`, which is the system's dialog on both systems. Nothing built by hand.

## Decisions

### 1. Rules (`move/rules.ts`, plain functions)

- `firstLevel`: among the siblings. An area's own parent, one level above a block's sector, the sector of a route's block.
- `itemsOf`: areas and blocks of the level, or the matches of a search, each with its reason: itself or inside itself,
  where it is now, no edit rights, a sector while an area is moved. Blocks in a sector only inform while a block is moved.
- `targetOf`: the destination with its label, or the hint. Top level only for an area. During a search always the hint.

### 2. Shared

| Piece                                        | From `apps/web/src/lib/`                          | To `packages/shared/src/entities/device/` |
| -------------------------------------------- | ------------------------------------------------- | ----------------------------------------- |
| `undoSnapshot`, `pinAnswer`, `releaseAnswer` | `sync/powersync/queue/undo.ts` (deleted)          | `undo.ts` (create), its test beside it    |
| the way back per kind                        | `entities/guidebook/merge/move/moves.ts` (modify) | `moveBack.ts` (create)                    |

- `areasBack`, `blocksBack` and `routesBack` take what the answer says was before, the destination and the write id, and
  answer the args of each inverse move. Plain functions.
- `device/` then holds 7 modules, which is the limit.

### 3. Save (`move/device/save.ts`)

- The lines are read once: the question counts the same rows whose fingerprint is sent (`offBlockLinesFingerprint`).
- `moveNames` runs before `enqueue`. An old parent that is gone (`gone`) gives a toast without Undo.
- The answer is pinned while the toast is open and released when it closes. Undo asks `undoSnapshot`: never sent, it
  goes back to what the device showed; sent, to what the server answers; refused, nothing.
- Lines that the server removed: no way back. Undo stays on the toast, as in the PWA, and a press says so with
  `moves_undoLinesGone`. The question before the move has said it already.
- The app's start empties `undo_pins` (`sync/start.ts`, as the PWA's): an app that is ended leaves a pin no toast releases.
- `move/offerUndo.ts` shows the toast. The page closes as soon as the move is stored. One that cannot be stored keeps the
  page, and a toast says that it failed, as where no form is open (`askDelete`).
- A second press while it stores does nothing (`busy`).

### 4. The page (`move/MoveScreen.tsx`)

- `useDestinations` holds the open level, the search and what a press would do; `useMove` asks, stores and offers Undo.
- `useEditable` for the row and its rights, `EditNotice` for a place that is gone or not editable.
- Loading shows the picker's skeleton, never a loading text. A failed read shows `readNotice('failed')` with Retry.
- Android's back: the picker answers first (search, then level), then the page closes. There is nothing to lose, so no
  leave question.

### 5. "Open" on a refused move or merge (`ui/refusals/refusedPlace.ts`, create)

A move is queued by uuid, so the refusal's link names a uuid, which neither the map nor a route's page knows. The refusal's
`subject.page` has the number. `refusedPlace` answers `area-7`, `block-7` or `route-7` from it. `refusals.tsx` shows the
first two with `useShowOnMap`, which goes back to the map that is there, and a route with `openPage` on the tab that shows.
Without `?restore=`: there is no form to fill.

### 6. Data

Reads: `areas`, `blocks`, `routes`, `topos`, `topo_routes`, `regions`, all synced. Writes: the three mutators through the
queue, and `undo_pins`, which is local. Schema: none.

## Look

A page with the picker and, at the bottom, one button that names where the move goes.

| Option                                                               | Effort | Deviation                                                             |
| -------------------------------------------------------------------- | ------ | --------------------------------------------------------------------- |
| A: the form bar's checkmark, the destination as a line at the bottom | small  | none on iPhone; on Android the checkmark is never off, so it must ask |
| B: a button at the bottom that names the destination (**chosen**)    | medium | some: the app's other forms save in the top bar                       |
| C: a sheet over part of the screen, as the PWA                       | large  | some: Apple names a full page for a longer flow                       |

B is the owner's choice: the button says what the action does, which the checkmark of the other forms does not. Where
the move goes is the one thing to check before pressing, and `guidebook/moves` already asks for one confirm control at the
bottom that names the destination. The sources are on the issue.

### Answers of the owner

- A or B: B, as a known deviation from the checkmark in the top bar.
- The page opens as the forms do: a sheet at full height on iPhone, the whole screen on Android. It is no form in the sense
  of `interface/native-forms`: it has no fields, so neither its checkmark nor its rule for titles applies.
- The button floats over the list, which fades out below it and has room at its end. It stands above the keyboard and
  moves with it. Only in a window lower than 480 points,
  a phone on its side, does the keyboard cover it, since nothing would be left of the list.

Asked, and built by the default until an answer comes:

- The words "A sector can't hold areas": as they are.
- Undo for 10 seconds as in the PWA, or until it is closed: 10 seconds. One that stays covers the button of the next
  move. This adds "or where the toast would cover the next step" to `interface/native-toasts`.
- The title "Move “{name}”", which is cut for a long name: as in the PWA.

### Differences from the PWA

| The PWA                                                | The app                                          |            |
| ------------------------------------------------------ | ------------------------------------------------ | ---------- |
| A sheet over part of the screen                        | a page at full height                            | on purpose |
| The question about lines is a second step in the sheet | the system's dialog                              | on purpose |
| A sector is greyed out without a reason                | "A sector can't hold areas"                      | on purpose |
| "Nothing to move it to" for a search without a match   | "No results for …", as every search of the app   | on purpose |
| "Open a result first" under a search without a match   | no text, there is nothing to open                | on purpose |
| No state for a read that failed                        | a notice with Retry                              | on purpose |
| "Open" on a refused move leads to the place's page     | an area or block opens on the map, as everywhere | on purpose |
| A failed store comes after the sheet has closed        | the page stays with the chosen place             | on purpose |
| Several at once                                        | one                                              | issue 2009 |

The start, the rules, the order of the rows, the texts, Undo and offline are the same. All are with the owner.

### Motion

| Change                                   | How it moves                                              |
| ---------------------------------------- | --------------------------------------------------------- |
| The page opens and closes                | the system's modal                                        |
| The level changes                        | the picker's own step; a fade with reduced motion         |
| The button, its name or the hint changes | a short fade in place (`SWAP`), the room keeps its height |
| Skeleton to rows                         | the picker's own                                          |
| The failed notice appears                | the notice's own fade                                     |
| The question about lines                 | the system's dialog                                       |
| The toast and the notice of a refusal    | as everywhere                                             |
| The place shows under its new parent     | none: it happens behind the closing page                  |

## Verification

- Node: rules, the way back, the save with Undo over a device database, `refusedPlace`, the links.
- Devices: the matrix of `/grnyte-verify-native`, light and dark, English and German, large text, four layouts, VoiceOver
  and TalkBack, recordings with and without reduced motion.
- On a throwaway stack: each kind moved online and offline, Undo before and after the upload, a refused move and "Open".
