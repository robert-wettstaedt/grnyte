# Plan review

Status: clean (2027-01-01)

## Rounds

- Round 1: snapshot `fbd7ac32498d27ca1f92fe1f75622ba528467f45`.
- Round 2: snapshot `6314f8db50ca910395b187eaf17bbc1b069744da`. The reader's paraphrases match the intent again: they add the 40 of the first tile that does not fit, the height by size class, `StripTile`, `fill` with `coverBox`, and that a video's shape is known once its poster has loaded.
- Round 3: snapshot `10ce9a6063c073c01f5ff075d685bd52737162a7`. Grounding: no blocker, no major. Reader: two majors on round 2's fixes (P19, P25), written into the plan under the convergence stop. The paraphrases match the intent.
- After the review (step 7 of the issue's start): nothing more to remove than the strip's own padding, gap and height, and the tests that come first are named in the design.

### Round 1, reader's paraphrases

**What this proposes.** In the native feed, the photos and videos at the top of an entry run from edge to edge of the card,
without corners and with gaps of 3. One file takes the full width, two share it, and three or more form a strip that scrolls
sideways. The strip is 236 high, and higher on a tablet. The map of a new block also fills the card's width. Tested size rules go
into `feed/rows/photos/sizes.ts`, `PhotoStrip` moves beside them, and `MediaTile` gains `width` and `square`. Photos that arrive
or leave move with the app's spring, and the edge-to-edge rule is written into the guidebook rules.

**How the existing system works, per this plan.** `EntryCard` clips its content with round corners and has no padding, so each
part brings its own. `PhotoStrip` draws `MediaTile`s 150 high in a padded sideways `ScrollView`, each as wide as its shape and
loaded as the 256 derivative. `RowsEntry` shows the strip for a single row, or when the rows don't show their own photos;
`PlainEntry` always does. `PlaceItem` draws `BlockMap` indented above the block's name, and `StillMap` measures its own width and
requests a picture of that size.

Both match the intent.

## Claims about existing code (grounding, round 1)

Held: the strip's measures, the tile's shape and corners, who shows the strip, the two derivatives, the map's place and margins,
`StillMap` measuring itself, the card's corners and width of 640, seven modules in `feed/rows/`, what `useLayoutMotion()` has, the
other users of `MediaTile`, the middle crop, a video's shape not stored, the other users of the maps, the named stories, the
exception named by #1918, Expo UI's carousels, and the PWA's strip and map. Contradicted: P1, P2, P3, P4, P6, P10 below.

## Findings

| id  | raised by         | file:line                       | severity   | claim                                                                                       | status     | reason                                                                                                                            |
| --- | ----------------- | ------------------------------- | ---------- | ------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------- |
| P1  | reader, grounding | design.md:47                    | blocker    | `useWindowSize()` answers size classes, no height                                           | fixed      | `stripHeight(card, low)` takes the compact height class                                                                           |
| P2  | reader, grounding | design.md:73, spec.md:9         | blocker    | The viewer pages through the files of every loaded entry, not of one                        | fixed      | Spec and design say what is: a press opens the viewer                                                                             |
| P3  | reader, grounding | design.md:43, :103              | blocker    | An upright video's preview shows its bars in a tile that lost the poster's shape            | fixed      | `coverBox` in `media/grid/cover.ts`, a spec scenario, and a check on the devices                                                  |
| P4  | grounding         | design.md:60, :124              | blocker    | The feed is a `FlatList` and reuses no rows                                                 | fixed      | The risk names an entry mounted again                                                                                             |
| P5  | reader, grounding | design.md:30, spec.md:24        | major      | Three 3:4 photos end at the card's edge: no part of the third shows                         | fixed      | The first tile that does not fit shows at least 40, with a test and a scenario                                                    |
| P6  | grounding         | proposal.md:16                  | major      | The 1024 derivative does not keep an upright photo sharp                                    | fixed      | The promise is reworded and the enlargement is an accepted risk                                                                   |
| P7  | reader, grounding | design.md:47-49, :60            | major      | `skipEntering` ends with the config's mount, before the tiles come                          | fixed      | It mounts with the first tiles, and the first photo of an entry does not fade                                                     |
| P8  | reader            | design.md:52, :59               | major      | A layout transition moves the wrapper, not the tile of a fixed width inside                 | fixed      | Reopened in round 2 as P17. `StripTile` springs to its width itself, and `MediaTile` gets `fill`                                  |
| P9  | reader, grounding | design.md:53, :122              | major      | Every tile is wider than 256 pixels, and the `ScrollView` mounts all                        | fixed      | Holds partly: the condition goes. The `ScrollView` stays, measured with twenty photos (6.6), with `FlatList` named as the way out |
| P10 | grounding         | design.md:121                   | nit        | `contentPosition` is not one line                                                           | fixed      | Reworded                                                                                                                          |
| P11 | reader            | design.md:107                   | apply-note | "Sizes at once" on a turn contradicts the spring                                            | fixed      | The row says the spring                                                                                                           |
| P12 | reader            | design.md:126                   | apply-note | The comment on #1893 has no task                                                            | fixed      | Task 5.2                                                                                                                          |
| P13 | reader            | design.md:44                    | apply-note | Whole-number widths against a fractional card width                                         | fixed      | No rounding                                                                                                                       |
| P14 | grounding         | design.md:61, :98               | apply-note | The strip cannot open in the spring while it returns nothing without files                  | fixed      | Its frame stays                                                                                                                   |
| P15 | grounding         | design.md:60                    | apply-note | No `skipExiting` when the whole strip goes                                                  | fixed      | Tiles no longer use `exiting`                                                                                                     |
| P16 | grounding         | tasks.md:39                     | nit        | Task 6.1 asks the owner without a `[you]` mark                                              | fixed      | Marked                                                                                                                            |
| P17 | reader, grounding | design.md:68-71, :111, :113     | major      | Only the width springs: a tile that joins or leaves lets its neighbours jump                | fixed      | A tile's width springs from and to nothing, a leaving file is kept until then (`tiles.ts`), no `entering` or `exiting`            |
| P18 | grounding         | design.md:135                   | blocker    | The viewer shows the 1024 too, the original only while zoomed in                            | fixed      | Reworded, with 1.4 to 1.9 times                                                                                                   |
| P19 | grounding         | spec.md:8-9, :23-24             | major      | Three photos that fit are stretched and do not scroll, against the spec                     | fixed      | The spec says fill, or scroll when they do not fit, with a scenario                                                               |
| P20 | reader, grounding | design.md:43-45                 | apply-note | The 40 and the least width can conflict                                                     | fixed      | The 40 wins, with a test case in 1.1                                                                                              |
| P21 | reader, grounding | design.md:53-60                 | apply-note | `fill` gives `MediaTile` no numbers for `coverBox`                                          | fixed      | `fill` is the size it rests at                                                                                                    |
| P22 | reader            | tasks.md:30                     | apply-note | `coverBox` of the target width leaves bars while a tile shrinks                             | apply-note | Under task 3.4                                                                                                                    |
| P23 | grounding         | design.md:119                   | apply-note | On a turn the height changes at once                                                        | fixed      | The row says so                                                                                                                   |
| P24 | grounding         | design.md:53-55                 | apply-note | The viewer's first layer is the 256, which the feed would no longer load                    | fixed      | A filled tile draws the 256 and the 1024 over it, and task 6.4 opens a photo offline                                              |
| P19 | reader            | spec.md:23-24                   | major      | Reopened in round 3: the scenario "Many photos" still demands scrolling for photos that fit | apply-note | Its WHEN names photos that do not fit                                                                                             |
| P25 | reader            | design.md:72-73, tasks.md:26-28 | major      | `tiles.ts` rebuilds `ui/motion/usePresence.ts`                                              | apply-note | `usePresence` is extended in place of a new module (task 3.3)                                                                     |
| P26 | reader            | design.md:71                    | apply-note | A gap per tile leaves 3 at the edge                                                         | apply-note | Under task 3.4                                                                                                                    |
| P27 | reader            | tasks.md:29-33                  | apply-note | A leaving tile still takes presses                                                          | apply-note | Under task 3.4                                                                                                                    |
| P28 | reader, grounding | design.md:54-55, :117           | apply-note | The 1024's fade, and a 1024 that fails over a loaded 256                                    | apply-note | Under task 2.1                                                                                                                    |
| P29 | reader, grounding | design.md:116                   | apply-note | The room has to close while the last tile narrows                                           | apply-note | Under task 3.4                                                                                                                    |
| P30 | reader, grounding | proposal.md:45                  | nit        | Both derivatives are loaded                                                                 | fixed      | Reworded                                                                                                                          |
