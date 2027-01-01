# Plan review

Status: clean (2027-01-01)

Round 1: snapshot 45195ccb53a7d55c3fd00877a860dac4fd4d77a9. Round 2: snapshot 11dd6a0145c4f5999bc823beb87721ef2ff26b93, closed by the convergence stop.

## Paraphrases, round 1

**What this proposes.** The native map should begin to change sooner after a filter, a reset or a save. Only markers inside the visible box (plus a margin) have to have their new pictures before the swap and take part in the fade; the rest change unseen. Each fade step reaches only the MapLibre layers of bands where something fades, through a memoised `StillLayer`, and the GeoJSON is kept as text. Area outlines are cached while their blocks' positions stay, and name layout runs ahead in the 300 ms wait after a batch of pictures, if measurement shows that is worth 100 ms. Look and fade length stay, and success is a fade that starts a third (z11) or a quarter (z6) sooner.

**How the existing system works, per this plan.** A filter is matched on the JavaScript thread, `placesOf` turns rows into places with outlines, `changesOf` lists what comes, goes or changes its number, `layout` places names, and `pointFeatures` builds GeoJSON. `MarkerLayers` then commits six to nine times per filter, each time handing about 160 layers new props that MapLibre styles again. Marker pictures are drawn in a queue by rank; the swap waits for the first rank and 300 ms more after a batch, and `useSettled` has the tiles laid out again after later batches. Fades use separate fading layers, because MapLibre's own fade covers names only. `createView` holds centre, zoom and size, and during a move of its own already holds the end of the move.

## Paraphrases, round 2

**What this proposes.** After a filter, reset, search or save, the native map swaps its markers as soon as the pictures of the markers in view (plus a margin of 100 points) are ready. Markers out of view get their pictures later and change without a fade. Each step of a fade then touches only the layers of the bands in which something fades: a memoised `StillLayer` saves the JavaScript half, `fadingBands` the native half, and the re-layout after a batch of pictures goes to one layer. Outlines are kept per area while their blocks stay, and names may be laid out during the 300 ms picture wait if that saves 100 ms. The goal is a fade that starts a quarter sooner at z11 and a fifth sooner at z6.

**How the existing system works, per this plan.** Synced rows are matched and turned into places with outlines (`placesOf`), compared with the last set (`changesOf`), laid out (`layout`) and drawn by about 160 MapLibre layers, grouped in bands that share zooms. A change waits until the pictures of all markers that show at this zoom are drawn and handed over, plus 300 ms for the map to read them. Then two alternating sets of fading layers ("turns") fade old and new markers for 200 ms. Each stage renders all of `MarkerLayers` again, and changes the filter or opacity of many native layers, after which MapLibre lays out its tiles again.

## Claims, round 1

34 claims about existing code checked. Contradicted: "the native side styles each layer anew" (#P1). Not provable from the repository: one changed layer lays out all of a source's tiles; the plan names it as a risk. All others hold.

## Findings

| #   | raised by         | where                       | severity   | claim                                                                            | status     | reason                                                                                                       |
| --- | ----------------- | --------------------------- | ---------- | -------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------ |
| P1  | grounding         | proposal, design "Measured" | blocker    | React Native drops equal values, so unchanged layers never reach the native side | fixed      | cause split into the JavaScript and the native half, `StillLayer` and `fadingBands` named for their own half |
| P2  | grounding, reader | tasks 2.1                   | major      | `StillLayer.tsx` fails the stories test                                          | fixed      | a `.ts` module without JSX                                                                                   |
| P3  | grounding, reader | design D1, tasks 1.2        | major      | `layout/` is full, `isOnScreen` not named                                        | fixed      | `places/seen.ts`, and why `isOnScreen` does not fit                                                          |
| P4  | grounding, reader | design "Goal"               | major      | the trial misses the goal                                                        | fixed      | the goal follows the trial, and a miss has a rule                                                            |
| P5  | grounding, reader | design D3, tasks 3.1        | major      | the key misses `holdsAreas`                                                      | fixed      | in the key and the test                                                                                      |
| P6  | grounding         | tasks                       | major      | new files not marked as created, 2.3 names no test file                          | fixed      | marked, and `again` is a task of its own                                                                     |
| P7  | reader            | design D1                   | major      | the box is read at two moments                                                   | fixed      | pictures are put in order again at the swap, task 1.5                                                        |
| P8  | grounding, reader | design D4                   | apply-note | the kept layout depends on the scheme                                            | fixed      | kept per mount                                                                                               |
| P9  | grounding         | tasks 2.4                   | apply-note | the check proves nothing                                                         | fixed      | now 2.5 with another check                                                                                   |
| P10 | grounding, reader | proposal                    | apply-note | "1 to 2 s" against the table                                                     | fixed      | about a second                                                                                               |
| P11 | reader            | design D2                   | apply-note | `sure` not kept as text                                                          | fixed      | added                                                                                                        |
| P12 | reader            | design                      | apply-note | tier, band and turn undefined                                                    | fixed      | defined at first use                                                                                         |
| P13 | reader, round 2   | design D1, tasks 1.5        | major      | the order at the swap uses the zoom of the last rest                             | apply-note | box and zoom are read together, note under 1.5                                                               |
| P14 | reader, round 2   | design D1, tasks 1.5        | major      | a picture that was sent is not yet read                                          | apply-note | the time is kept per picture, note under 1.5                                                                 |
| P15 | both, round 2     | tasks 2.5                   | apply-note | `hulls` becomes text twice per fade                                              | fixed      | the check names the counts                                                                                   |

Round 2 confirmed P1 to P12.
