# Plan review

Status: clean (2026-12-21)

## Round 1

Snapshot: e82d8c3c44e58dd312654cc1778f368694e4266b. Reviewers: reader, grounding.

### Paraphrases (reader)

**What this proposes.** Every map gets one family of circular markers. Area and sector markers keep the
grade donut around the route count. Block markers are smaller solid dark circles with a white count, a "?"
when the location is estimated, and a plain dot when the block has no routes. Parking is a blue circle with
a "P". Areas and sectors are drawn as padded convex hulls instead of bounding rectangles. When you zoom in,
a parent's tint and marker fade out but its outline stays, and the next level down appears one level early,
faint and not tappable. Labels become halo text below the marker and hide by a fixed priority when they
collide. A selected marker gets larger with a ring, and every marker has a 44 pt tap area. The tier zooms,
the donut, the hull, the zoom stop table and the marker look move to `@grnyte/shared/map`. A MapLibre React
Native spike must pass before any web work starts, and it amends decision 3 of add-native-app.

**How the existing system works, per this plan.** `Map.svelte` builds four tier layers from `TIERS` with
`createTierLayer(min, max)`, each with a hard minZoom and maxZoom. Their features are padded bounding-box
rectangles from `buildTierFeatures`, each carrying a donut icon from `buildGradeDonutSvg`. Blocks, parking
and approach paths each have their own layer factory in `layers.svelte.ts`. Nothing declutters. Taps go
through `forEachFeatureAtPixel`, only the parking layer has a hit circle, and the only selection is
`selectedBlockId`. `StaticMap` draws HTML spans, `ReorderMap` draws its own numbered markers, and
`packages/shared` has no map code yet.

Ruling on the paraphrases: both match the intent.

### Findings

| #   | raised by         | file:line                       | severity   | claim                                                                                                                                                           | status             | reason/evidence                                                                                                                                       |
| --- | ----------------- | ------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | grounding         | design.md:78-80                 | blocker    | OpenLayers documents cross-layer declutter priority: higher in the stack wins (`ol/layer/BaseVector.d.ts:76-79`), and higher style `zIndex` wins within a layer | fixed              | design decision 2 rewritten on the documented order; task 3.1 dropped                                                                                 |
| P2  | grounding, reader | design.md:82-83, tasks.md:25    | blocker    | `TierEntry.bounds` has no camera reader; only `buildTierFeatures` reads it                                                                                      | fixed              | `bounds` and `withPadding` replaced by the hull ring                                                                                                  |
| P3  | grounding         | proposal.md:6                   | blocker    | the parking marker is a rounded-square badge, not a pin                                                                                                         | fixed              | proposal wording                                                                                                                                      |
| P4  | grounding, reader | design.md:96-99, spec markers   | major      | no rule for when a hull or a faded marker takes a tap; transparent polygons still hit in OpenLayers                                                             | fixed              | new requirement: an area or sector takes taps only while in full view; test in 5.5                                                                    |
| P5  | grounding, reader | design.md:111-112, tasks.md:44  | major      | `StaticMap` also draws parking; points have no kind                                                                                                             | fixed              | `kind` on `ChangeMapPoint` and `StaticMapPoint`, feed paths in x-paths, task 7.2                                                                      |
| P6  | grounding, reader | design.md:109-110, tasks.md:43  | major      | reorder markers are focusable button overlays; a canvas rewrite loses keyboard access and wiring                                                                | fixed              | buttons kept, styled from `look.ts`                                                                                                                   |
| P7  | grounding, reader | design.md:103-105, spec markers | major      | nothing selects a parking spot                                                                                                                                  | fixed              | `selectedParkingId` added                                                                                                                             |
| P8  | grounding, reader | design.md:42-44, .openspec.yaml | major      | shared exports only `./powersync/*`; the prototype is no workspace                                                                                              | fixed              | task 1.1 adds the exports; task 2.1 wires Metro; x-paths widened                                                                                      |
| P9  | grounding         | .openspec.yaml:9                | major      | `[[]id]` never matches the gate's literal prefix                                                                                                                | fixed              | literal `[id]`                                                                                                                                        |
| P10 | grounding, reader | tasks.md:6, 30, 32              | major      | verification cites donut and layers tests that do not exist                                                                                                     | fixed              | each task writes its test and sees it red                                                                                                             |
| P11 | grounding, reader | design.md:76, spec markers      | major      | `declutterMode: 'none'` images reserve no space, so labels still draw over markers                                                                              | fixed              | marker images are obstacles in a layer above the labels; spec requirement added                                                                       |
| P12 | reader            | design.md:51-52, 72, tasks.md:8 | major      | crowded regions have an extra tier, not a shifted table; a blanket block `minZoom` of 11 shows dots under crowded area donuts                                   | fixed              | fades are per entity, keyed by the zoom its children take over                                                                                        |
| P13 | reader            | design.md:123, tasks.md:16      | major      | MapLibre `symbol-sort-key` orders only within a layer; across layers the stack decides                                                                          | fixed              | spike check 2.4 restated                                                                                                                              |
| P14 | reader            | spec markers:79-82              | major      | a block added in the padding band widens a padded hull                                                                                                          | fixed              | scenario reworded to inside the hull of the blocks                                                                                                    |
| P15 | reader            | spec markers:84-101             | major      | blocks directly under an untyped area have no sector to hand over to                                                                                            | rejected (round 2) | does not hold: creating a block under an untyped area turns it into a sector (`block/write/save.server.ts:28`); the round 1 special rows were removed |
| P16 | grounding, reader | donut.ts:1,74                   | apply-note | `UNGRADED_COLOR` is imported too; the resolver must cover it                                                                                                    | apply-note         | task 1.2                                                                                                                                              |
| P17 | grounding         | layers.svelte.ts:177-189        | apply-note | count text shares the image's style; it needs `declutterMode: 'none'`                                                                                           | apply-note         | task 5.4                                                                                                                                              |
| P18 | grounding, reader | tasks.md:38                     | apply-note | no harness tests `+layout.svelte`; extract a pure helper like `cameraTarget.ts`                                                                                 | apply-note         | task 6.1                                                                                                                                              |
| P19 | grounding         | data.svelte.ts:86               | apply-note | a sector at a region's root sits in both the area and sector tiers                                                                                              | apply-note         | task 4.1                                                                                                                                              |
| P20 | grounding         | StepPath.svelte:45              | apply-note | the parking path editor's start dot is another parking marker                                                                                                   | apply-note         | task 7.3                                                                                                                                              |
| P21 | reader            | design.md:49-52                 | apply-note | the stop table needs area and sector label rows                                                                                                                 | apply-note         | task 1.4                                                                                                                                              |
| P22 | reader            | tasks.md:9                      | apply-note | task 1.5's test asserts a constant equals itself                                                                                                                | apply-note         | test dropped from 1.5                                                                                                                                 |
| P23 | reader            | tasks.md:14,16                  | apply-note | Android device checks need the user                                                                                                                             | apply-note         | marked `[you]`                                                                                                                                        |
| P24 | reader            | app.html:40-42                  | apply-note | OL styles must restyle on a theme change; `primaryColor()` caches once                                                                                          | apply-note         | task 5.4                                                                                                                                              |
| P25 | reader            | design.md:61,139,141            | apply-note | D-numbers and "#1261's A3.1" undefined; "pin" means any marker in CONTEXT.md                                                                                    | fixed              | D-numbers removed, A3.1 explained, spec says "never changes shape"                                                                                    |
| P26 | reader            | spec markers                    | apply-note | "level" means both a tier and a zoom level                                                                                                                      | fixed              | spec uses "tier"                                                                                                                                      |
| P27 | reader            | proposal.md, tasks.md:44, 38    | apply-note | pickers listed as changed though unchanged; `StaticMap` has no stories                                                                                          | fixed              | proposal corrected; 7.2 drives a feed card                                                                                                            |
| P28 | reader            | design.md:140                   | apply-note | a style cache keyed by continuous opacity grows every frame                                                                                                     | apply-note         | task 4.2                                                                                                                                              |

Round 1: 0 decisions, 28 findings, 18 fixed, 0 rejected, 10 apply-notes.

## Round 2

Snapshot: 098a68dd6227bb1f3d9259886e843aba147096ef. Reviewers: reader (fresh), grounding (resumed).

### Paraphrases (reader)

**What this proposes.** Every map draws areas, sectors, blocks and parking as one family of circles with a
light outline: area and sector markers keep the grade donut around a count, blocks are smaller solid dark slate
circles with a white count ("?" when estimated, a dot without routes), parking is a blue circle with "P". Areas
and sectors become padded convex hulls with one neutral tint. Zooming in, a parent's tint and marker fade over
about one zoom level while its outline stays; the next tier appears one tier early, faint and not tappable.
Labels are halo text below the marker and give way by a fixed priority; markers never hide. Selection enlarges
the marker and adds a primary ring and outline; every marker gets a 44 pt tap area. Tier zooms, fades, the
hull, the donut and the look move to `@grnyte/shared/map`. A MapLibre RN spike gates the web work and amends
add-native-app decision 3.

**How the existing system works, per this plan.** `Map.svelte` builds four tier layers from `TIERS` with hard
min and max zooms, whose features are padded bounding-box rectangles from `TierEntry.bounds`, each with a donut
icon. A crowded region gets an extra top tier and later sectors. Blocks, parking and paths come from separate
factories in `layers.svelte.ts`. Nothing declutters, taps go through `forEachFeatureAtPixel`, and only blocks
can be selected. `ReorderMap` draws button overlays, `StaticMap` draws HTML spans for points that carry no
kind, and shared exports only `./powersync/*`.

Ruling on the paraphrases: both match the intent.

Round 1 `fixed` rows: confirmed by both reviewers, except P5 reopened in part (P31).

### Findings

| #   | raised by         | file:line                            | severity   | claim                                                                                                                                 | status     | reason/evidence                                                                                                                                                     |
| --- | ----------------- | ------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P29 | reader, grounding | design.md:85-86, spec markers:88,120 | major      | rows for blocks without a sector contradict "blocks never show while their area is in full view" and "tiers show where they do today" | fixed      | the rows rested on P15, which does not hold (every block's parent is a sector, `block/write/save.server.ts:28`); rows and the per-area handover requirement removed |
| P30 | grounding         | design.md:31-32                      | blocker    | the picker pin is fixed at the map centre, not dragged (`GeolocationPicker.svelte:214`)                                               | fixed      | wording                                                                                                                                                             |
| P31 | grounding         | design.md:151-152                    | major      | `EventCard.svelte:308-311` builds a `StaticMap` point too, outside x-paths                                                            | fixed      | task 6.2 and x-paths include it; design names it                                                                                                                    |
| P32 | grounding         | design.md:15-16                      | apply-note | crowded also needs thinning to reduce the count                                                                                       | fixed      | Context wording                                                                                                                                                     |
| P33 | grounding         | design.md:108-112                    | apply-note | an obstacle marker hides its own label unless the offset clears it                                                                    | apply-note | task 4.2                                                                                                                                                            |
| P34 | grounding         | design.md:133-134                    | apply-note | no parking row in the fade table                                                                                                      | fixed      | parking row added (14, as today)                                                                                                                                    |
| P35 | reader            | design.md:129                        | apply-note | an invisible image is still an obstacle; previews would hide labels                                                                   | apply-note | task 4.1                                                                                                                                                            |
| P36 | reader            | spec markers:93-97                   | apply-note | area names are lowest priority yet "SHALL" show at block zoom; no anchor once the marker is gone                                      | fixed      | scenario reworded; anchor apply note on task 1.4                                                                                                                    |
| P37 | reader            | tasks.md:25,43,45,46                 | apply-note | drives name one or no viewport                                                                                                        | fixed      | both viewports named                                                                                                                                                |
| P38 | reader            | design.md:96, 151-153                | apply-note | `TierLook` constants left behind; feed card block marker has no count                                                                 | apply-note | task 3.2 note; design says the feed marker carries no count                                                                                                         |
| P39 | reader            | design.md:81-82                      | apply-note | `at()` clamps short chains, giving one area two rows                                                                                  | apply-note | task 1.4                                                                                                                                                            |

Round 2: 0 decisions, 11 findings, 7 fixed (one by rejecting P15), 0 rejected, 4 apply-notes.

## Round 3

Snapshot: 2454fd1a7273dd7064d79cd113b456752a7a80b7. Reviewers: reader (fresh), grounding (resumed). Both
confirmed every round 2 `fixed` row; neither disputed the P15 rejection. Paraphrases matched the intent.

| #   | raised by         | file:line                             | severity   | claim                                                                                              | status            | reason/evidence                                                                             |
| --- | ----------------- | ------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------- |
| P40 | grounding, reader | design.md:79-91, spec markers:108-109 | major      | no fade row for a sector at a region's root; it would vanish below 11 or leave 11 to 14 untappable | fixed, unreviewed | root-sector row (0 / 14), blocks preview never below 11, spec and tasks 1.4 and 3.1 updated |
| P41 | reader            | tasks.md:10                           | apply-note | no pole-of-inaccessibility helper; the hull contains its centroid                                  | apply-note        | task 1.4 note uses the centroid                                                             |
| P42 | reader            | tasks.md:32                           | apply-note | the reorder map keeps parking at every zoom                                                        | apply-note        | task 4.1                                                                                    |
| P43 | reader            | tasks.md:34, spec markers:138         | apply-note | is a preview "another marker" for the label rule                                                   | fixed, unreviewed | spec: a faint preview is not a marker for this rule                                         |

Round 3: 0 decisions, 4 findings, 2 fixed (unreviewed), 2 apply-notes. Round cap reached: the user decides
whether to accept, run another round, or go back to the plan.

## Round 4

Snapshot: 3345b89630ce5b8170baa0310b4f77dfb80298be, after the rebase and the spike's later decisions. Reviewers: reader
(fresh), grounding (fresh). Both confirmed P40 and P43. Paraphrases matched the intent.

| #   | raised by           | where                              | severity   | claim                                                                                                                                                                                     | status     | reason/evidence                                                                       |
| --- | ------------------- | ---------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------- |
| P44 | reader, grounding   | spec markers, tap camera           | blocker    | contradicts `map/camera-ownership`: selecting a marker moves and zooms in                                                                                                                 | fixed      | `map/camera-ownership` delta; proposal lists it                                       |
| P45 | grounding           | design.md:18-19                    | blocker    | `blockBounds` frames only the pickers; `framing()` in `cameraTarget.ts` frames the explore map                                                                                            | fixed      | Context corrected, route claim described                                              |
| P46 | grounding           | design.md:39                       | blocker    | the prototype has MapLibre and Skia now                                                                                                                                                   | fixed      | wording                                                                               |
| P47 | reader, implementer | design decision 1, `fade.ts`       | major      | the web rests on whole zooms, so a swap that starts at its zoom shows dots, and every tier, a whole level late                                                                            | fixed      | wider than reported: blocks would first show at 15. Swaps end at their zoom; task 3.0 |
| P48 | reader              | design decision 4                  | major      | a fractional zoom out snaps back on the web                                                                                                                                               | fixed      | whole levels, then the slide; test named                                              |
| P49 | reader, grounding   | design decision 2, 4.1, Discovered | major      | a count in the marker's style still draws after all images of its `zIndex`                                                                                                                | fixed      | count is part of the image; notes corrected                                           |
| P50 | grounding, reader   | Discovered, tap camera             | major      | the route's focus would override `reveal`                                                                                                                                                 | fixed      | focus withheld for a tap's claim; files and tests named                               |
| P51 | grounding           | spec markers, closing              | major      | closing the sheet restores the camera from before the tap                                                                                                                                 | fixed      | own task and scenarios; the user decided that going back leaves the map too           |
| P52 | grounding           | tasks 4.2, 4.3                     | major      | collision and hit tests need a canvas, the web tests have none                                                                                                                            | fixed      | style tests, a pure tap helper, collisions driven                                     |
| P53 | reader              | tasks, Discovered                  | major      | block names from 15 stood only in a ticked decision                                                                                                                                       | fixed      | spec, design decision 1, task 4.2                                                     |
| P54 | reader              | spec, crowded blocks               | major      | a selected block at every zoom contradicts the tiers                                                                                                                                      | fixed      | only where blocks are in full view                                                    |
| P55 | reader              | design decision 4, spec            | major      | unclear whether block and parking names take taps                                                                                                                                         | fixed      | every kind's name does, as in the spike                                               |
| P56 | reader              | tasks 8.2                          | major      | dots, name taps and the tap camera are never driven                                                                                                                                       | fixed      | 8.2 and the tap camera task                                                           |
| P57 | reader              | `room.ts`                          | apply-note | a negative offline id wins ties until upload                                                                                                                                              | apply-note | task 3.0                                                                              |
| P58 | reader, grounding   | several                            | apply-note | parking label text, dot scope, task 7.1, proposal, drifted lines, missing table row, dots at room zoom 14, no zoom out for markers, hits on hidden names, bundled dots task, shared check | fixed      | each corrected or noted at its task                                                   |

Round 4: 1 decision (going back leaves the map, settled), 15 rows, 14 fixed (unreviewed), 0 rejected, 1 apply-note.

## Round 5

Snapshot: 24afa8106a75ba98dc96bf17ff252581c901b026. Reviewers: reader (fresh), grounding (resumed). Paraphrases matched
the intent. Every round 4 row was confirmed except P44, P45, P51 and P53, reopened in part below.

| #   | raised by         | where                           | severity   | claim                                                                                                                                    | status     | reason/evidence                                                               |
| --- | ----------------- | ------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------- |
| P59 | grounding, reader | design.md Context               | blocker    | `applyFocus` fits an area to its extent at 15 at most, it does not centre it at 16                                                       | fixed      | wording (reopened P45)                                                        |
| P60 | reader, grounding | design decision 4, tasks        | major      | skipping the restore leaves the camera from before the tap saved on the map's entry                                                      | fixed      | the skip saves the current view; scenario and test added (reopened P51)       |
| P61 | reader            | spec markers, design decision 1 | major      | no block name before 15 contradicts the selected block's name always showing                                                             | fixed      | a selected block's name shows wherever blocks are in full view (reopened P53) |
| P62 | grounding         | spec camera-ownership           | major      | the remembered scale scenario contradicts going back from a detail                                                                       | fixed      | excluded in the sentence and the scenario (reopened P44)                      |
| P63 | reader, grounding | tasks, tap camera, closing, 3.0 | apply-note | `effectiveFocus`, the lifetime of the tap mark, order of `reveal` and claim, `entityOf` matching substrings, test file and Android check | apply-note | noted at each task                                                            |

Round 5: 0 decisions, 5 findings, 4 fixed, 0 rejected, 1 apply-note.

## Round 6

Snapshot: 6ae2027860d966cdb5254b9cd1c3042e7d47e4a2. Reviewer: grounding (resumed), confirming the round 5 fixes only.
P59 to P62 confirmed, the P63 notes accurate, no new findings.

Round 6: 0 decisions, 0 findings. Clean.
