# Plan review

Status: clean (2026-12-24)

## Rounds

- Round 1: snapshot `eb90ecd48cd6a824dded44262915d2d3f1802e0d`. 2 blockers, 3 apply notes, all taken.
- Round 2: snapshot `0eb6b29522e67e56c537bde8f127c2d206e4855b`. Clean: P1 and P2 confirmed fixed by both reviewers;
  two apply notes (how to see the test red, and how to hit the fade with a tap), written under tasks 1.1 and 2.1.
- After the review, a recording of the unchanged app corrected the cause in the design's Context (the 0.3 s are
  MapLibre's fade of the new symbol, and a close blinks for one frame). The approach and the tasks are unchanged, so
  the review stays clean.
- Subtraction and test order: what goes is `open` in `markerLayers`, both of its filters on the open place, and the
  `dot` and `marker` bands of `Open` once nothing reads them (task 1.2). The test of 1.1 is written and seen red
  before 1.2.
- Code review, round 1: an area opened under a filter showed its ring beside its plain marker, which led to task 1.3
  (`asDrawn`). Round 2 was clean. The approach is unchanged.

## Paraphrases

### Round 1, reader

**What this proposes.** When a place is opened on the native map, its ordinary marker (or crowded-block dot) stays in
the general marker layers instead of being filtered out. The larger, ringed selected marker is drawn on top and hides
it once its image is ready, so neither opening nor closing leaves a frame without a marker. The filter of the steady
marker and dot layers becomes a pure function in `bands.ts`, tested in Node. The open place's name and outline still
leave their general layers, and so does the open place in the short-lived layers that fade a new set of places in or
out. The result is checked frame by frame in recordings on an iOS simulator and an Android phone.

**How the existing system works, per this plan.** All markers and dots come from one `points` source, in layers
grouped by band, and each of those layers filters out the open place. `SelectedMarker` draws the open place
separately, above all markers, about a third larger and on a ring. The ring image is new with each selection, and the
layer is laid out again 300 ms after the image is handed to the map. The general layer drops the marker at once, so
nothing shows in between. On close, the general layer has to lay out its tiles again before the marker is back.

## Claims

Round 1, grounding: 20 claims about existing code. 18 hold or are consistent with the code, two were contradicted
(#P1, #P2). None points at a missing file or symbol.

## Findings

| #   | raised by         | file:line    | severity   | claim                                                                                                                                                 | status     | reason/evidence                                                                                               |
| --- | ----------------- | ------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------- |
| P1  | reader, grounding | tasks.md:8   | blocker    | Task 1.2 removes `open` from `MarkerLook`, but the fading layers of the same function filter with it and the design kept that.                        | fixed      | The fading layers draw the open place too (design, Decisions), so `open` goes from `markerLayers` altogether. |
| P2  | reader, grounding | design.md:31 | blocker    | "The selected marker shows at full opacity through that" is false while its ring image loads: a marker tapped while it fades in is drawn by no layer. | fixed      | Same decision; a scenario in the spec delta and a check in task 2.1 cover the tap during a fade.              |
| P3  | reader, grounding | tasks.md:5   | apply-note | The tests call `othersIn` for all four properties and must switch to the new function for markers and dots; the fresh-turn branch has no test.        | apply-note | Apply note under task 1.1.                                                                                    |
| P4  | reader, grounding | tasks.md:7   | apply-note | Leftovers: `Open.bands.dot` and `.marker`, the comment "Every marker but the open one"; the proposal's Impact left out `MarkerLayers.tsx`.            | apply-note | Apply note under task 1.2; Impact names the file.                                                             |
| P5  | reader            | tasks.md:13  | apply-note | The tasks name neither `/grnyte-verify-native` nor dark mode, where markers have a shadow.                                                            | apply-note | Apply note under task 2.1.                                                                                    |
