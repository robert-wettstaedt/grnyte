# Plan review

Status: clean

## Rounds

- Round 1: snapshot `9f1d2087356b9cb8f8a4f3d2677ca7dbe0e326d4`
- Round 2: snapshot `911ca2f27398d7f45e3a8f346d8291c1c2580e11`. Both paraphrases match the intent; every row marked fixed was confirmed.
- Round 3: snapshot `5ce0b0c7fd93692b734f69c532110b110fca776f`. Both paraphrases match the intent; P17, P18 and P19 confirmed. Its one major sat on round 2's fix and changed no spec, approach or task: fixed, and the review is clean by the convergence stop.

### Round 1, reader: what this proposes

A member who may edit a sector can choose "Add parking" in its more menu in the native app and gets a full-screen form of two map pages. Page one picks the spot under a pin, as the block form's map does; page two draws an optional walking path by moving the map and pressing "Add point", with length, walking time, Undo and Clear. The checkmark sends `areas.addParking` straight to the server, online only, and the form stays open with everything kept if that fails. To avoid a second spot page, the block's `LocationMap` is split into a shared `map/picker/SpotPage` and a thin block wrapper. Editing, deleting, typed coordinates, offline saving and drawing stored paths on the map are out of scope.

### Round 1, reader: how the existing system works, per this plan

The PWA has a two-step wizard that sends the same mutator, waits for the server, encodes the path only from two points on, and does not queue the write. In the native app `LocationMap` reads a block and shows `FormBar` over `LocationPicker`, which is `MarkerMap` with `aim` and a `Pin`; it is a full-screen modal at the root because a map drag would pull a sheet down. `useSignedIn().write` and `useServerSave` from #1992 send a write directly, answer saved, refused or offline, hold the leave guard, and have no caller in a form yet. The sector's menu already offers "Add parking" but only announces that the screen is missing (`ui/gaps.ts`). The app draws no walking path on any map.

Both paraphrases match the intent.

## Claims

Round 1, grounding: every claim about existing code holds, except the four below (#P4, #P5, #P6, #P8).

## Findings

| #   | raised by         | file:line      | severity   | claim                                                                              | status     | reason/evidence                                                                                    |
| --- | ----------------- | -------------- | ---------- | ---------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------- |
| P1  | reader            | design.md:117  | major      | page 2 is a pushed map page, and iOS's swipe back takes a drag to the right        | fixed      | `path` has the gesture off on iOS; spec scenario "A drag to the right"; checked in 6.2             |
| P2  | reader            | design.md:31   | major      | where page 2 starts and a point on the last one are not said                       | fixed      | starts on the spot and the sector's blocks; a point within a metre is refused; spec scenarios, 3.1 |
| P3  | reader, grounding | design.md:37   | major      | page 2 leaves by a chevron and clears by an icon, against `forms.md`               | fixed      | "Clear" is in the bar and page 2 leaves by the X on iOS, as `forms.md` records (see P18)           |
| P4  | grounding         | design.md:103  | blocker    | the PWA's picker has layers and own position                                       | fixed      | row dropped, context corrected                                                                     |
| P5  | grounding         | design.md:102  | blocker    | the PWA already shows the reader's units                                           | fixed      | row dropped, context corrected                                                                     |
| P6  | grounding         | design.md:153  | major      | a notice in the layout has no bar                                                  | fixed      | `PlaceStep` shows them; 6.3 opens each                                                             |
| P7  | grounding         | tasks.md:25    | major      | `RouteActions.tsx` also calls `notYet` with a menu entry                           | fixed      | named in 4.4 and `x-paths`                                                                         |
| P8  | grounding         | tasks.md:24    | major      | the later page's link belongs in `routes.test.ts`                                  | fixed      | 4.3                                                                                                |
| P9  | reader, grounding | .openspec.yaml | apply-note | `stories.test.ts` and `turn.ts` are missing                                        | apply-note | in `x-paths`, 2.1, 4.2 and 4.4                                                                     |
| P10 | reader, grounding | tasks.md:43    | apply-note | `[later]` without a number                                                         | apply-note | #2034                                                                                              |
| P11 | reader            | .openspec.yaml | apply-note | the rules files do not load for the new folders                                    | apply-note | 2.3                                                                                                |
| P12 | reader, grounding | design.md:139  | apply-note | `SpotPage`'s props, `MAP_PAGE`, `bottom`, the help's end                           | apply-note | design and 2.1, 3.2                                                                                |
| P13 | reader            | design.md:146  | apply-note | the route differs from the PWA's                                                   | apply-note | the route is the PWA's `parking/edit`                                                              |
| P14 | reader            | spec.md:47     | apply-note | "no point depends on a gesture" claims too much                                    | apply-note | reworded                                                                                           |
| P15 | reader            | spec.md:47     | apply-note | which column holds the path                                                        | apply-note | `geo_paths`, named in 6.2                                                                          |
| P16 | grounding         | tasks.md:23    | apply-note | 4.2 cannot be seen in the app before 4.4; 4.5 has no check; no key for the minutes | apply-note | 4.2, 4.4, 4.5, 1.1                                                                                 |
| P17 | reader, grounding | design.md:160  | blocker    | `FormPath` already takes a path ending in `/edit`                                  | fixed      | claim, task part and `x-paths` entry dropped                                                       |
| P18 | reader            | design.md:58   | major      | building the back button before the owner approved an exception to `forms.md`      | fixed      | the recorded X is built, the back button is the alternative at the first look                      |
| P19 | grounding         | design.md:158  | blocker    | a PWA link does not open the app yet                                               | fixed      | reworded: once #1309 opens web links                                                               |
| P20 | reader, grounding | tasks.md:11    | apply-note | two importers of `MAP_PAGE` outside `x-paths`                                      | apply-note | 2.1 and `x-paths`                                                                                  |
| P21 | reader            | tasks.md:18    | apply-note | the card can cover what page 2 frames                                              | apply-note | note under 3.2                                                                                     |
| P22 | reader            | tasks.md:17    | apply-note | the framing exists in `start.ts`                                                   | apply-note | note under 2.1                                                                                     |
| P23 | reader, grounding | design.md:55   | major      | the fix for P18 deleted the options table and the reason A is built                | fixed      | restored as at the round 2 snapshot                                                                |
| P24 | grounding         | tasks.md:20    | apply-note | 6.2 did not name the spot south of the blocks                                      | apply-note | 6.2                                                                                                |

## Subtract and test first (2027-01-02)

- Removable code in what the tasks touch: `LocationMap`'s own block read and its two block route strings become props of the shared page instead of a second copy, and the `notYet('add-parking')` branch goes with the gap. Nothing else in those modules is dead.
- Seams tested first and seen red, one slice at a time: the path rules and the write's args (`areas/parking/path.ts`), `spotMap`, the link to the form (`links.test.ts`) and the later-page rule (`routes.test.ts`). Expected lengths and encoded paths are literals from a worked example, never computed the way the code does. The pages have no component runner and are checked on devices.

Marked clean on 2027-01-02.
