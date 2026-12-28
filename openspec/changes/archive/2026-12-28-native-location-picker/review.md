# Plan review

Status: clean (2026-12-28)

Round 1: `fdf3ed33c`. Reader: 4 majors, 4 apply notes, 1 nit. Grounding: 1 blocker, 2 majors, 4 apply notes.
Round 2: `55b7392e7`. Reader: 1 blocker, 1 major, 1 apply note, 1 nit. Grounding: 1 blocker, 3 apply notes, 2 nits.
Round 3: `141b59c0d`. Reader: 2 apply notes. Grounding: 1 apply note. Subtraction (`at` goes) and test-first order are in the tasks.

## Paraphrases, round 1

**What this proposes.** A new native component, `LocationPicker`: the app's map moves under a pin that stays in the middle, and
the spot under the pin's tip is the chosen location. One picks by moving the map, tapping a spot, or pressing the location
button. It is built on `MarkerMap`, which gets an optional `aim` mode, a `start` focus in place of `at`, and optional layers,
credit and select callbacks. No screen uses it yet; it is seen in stories, and the block form takes it in #1727.

**How the existing system works.** `MarkerMap` is the Explore tab's map: markers, camera, location button, layers button and a
tappable credit, drawn on `BaseMap`. All camera moves go through the shared `createCamera`, which knows whether the reader or
their location controls the camera. A `MapHandle` answers where the map looks now, and holds a move's target while the move is
still running. Today a tap opens a place, and `at` sets a start for the stories and `EXPO_PUBLIC_MAP_AT`.

## Paraphrases, round 2

**What this proposes.** A new native component, `LocationPicker`, shows the guidebook map moving under a pin fixed in the middle.
The reader picks a spot by moving the map, tapping, or pressing the location button. It reuses the Explore tab's `MarkerMap`,
which gets an optional `aim` mode (a tap centres instead of opening), a `start` focus in place of `at`, and optional `onLayers`
and `onSelect`. `onCredits` stays required. Everything comes in as props and nothing is saved. No screen uses it yet; it is seen
in stories, and the block form takes it in #1727.

**How the existing system works.** `MarkerMap` draws the markers, location button, layers button and credit, and moves only
through the shared `createCamera`. That camera knows whether the reader, their location or the content owns it, and frames the
content once if nothing has framed the map yet. `MapHandle.view()` answers the centre, and already gives the target while a move
is running. Positions reach the map only on paths that `locating` names, about every two seconds on Android.

## Findings

| #   | Raised by         | Where                     | Severity   | Claim                                                                           | Status     | What was done                                                                                            |
| --- | ----------------- | ------------------------- | ---------- | ------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------- |
| P1  | reader            | design, decisions         | major      | Without `onCredits` a region layer's credit is nowhere                          | fixed      | `onCredits` stays required; `BaseMap` and `CreditCorner` are not touched                                 |
| P2  | reader            | design, decisions         | major      | Places that arrive after a drag make the map jump, and the wrong spot is saved  | fixed      | "Without a start", task 2.4 and a story                                                                  |
| P3  | reader, grounding | tasks 3.2, 4.4            | major      | No story has a position, so two lines of the table cannot be recorded           | fixed      | A story of a reader who walks; the inputs are named as props                                             |
| P4  | reader            | tasks 4                   | major      | No foldable                                                                     | fixed      | Task 4.3                                                                                                 |
| P5  | reader, grounding | tasks 3.3                 | apply-note | No position arrives on a form's path                                            | fixed      | Task 3.3, and #1727 names it                                                                             |
| P6  | reader            | design                    | apply-note | Differences to the web app are incomplete                                       | fixed      | Table added                                                                                              |
| P7  | reader, grounding | design, `onMoved`         | apply-note | Nothing tells `MarkerMap` that a position moved the map                         | fixed      | It is derived in `MarkerMap`                                                                             |
| P8  | reader            | design, `onMoved`         | apply-note | An approximate position is not mentioned                                        | fixed      | Decision added                                                                                           |
| P9  | reader, grounding | design, `start`           | nit        | A state called `start` exists, "rough guess" is not explained                   | fixed      | Both named                                                                                               |
| P10 | grounding         | design, states            | blocker    | A position does not arrive about every second                                   | fixed      | Two seconds on Android                                                                                   |
| P11 | grounding         | tasks 2.3                 | major      | No check of when `onMoved` fires                                                | fixed      | Verification added                                                                                       |
| P12 | grounding         | design                    | apply-note | The design does not say where the data comes from                               | fixed      | "Everything comes in as a prop"                                                                          |
| P13 | reader, grounding | design, "Without a start" | blocker    | The map frames blocks only, and only once, not "all places" and every later one | fixed      | The sentence is gone: a start is required                                                                |
| P14 | reader            | design, "Without a start" | major      | Framing the content in a picker contradicts `map/camera-ownership`              | fixed      | A start is required, so it never runs. P2 is settled by the same change, and its task and story are gone |
| P15 | reader, grounding | tasks 2.3                 | apply-note | Verified with stories that come later                                           | fixed      | The checks moved to 3.3                                                                                  |
| P16 | grounding         | tasks 3.2                 | apply-note | No story for a press without a position yet                                     | fixed      | The first position comes late                                                                            |
| P17 | grounding         | proposal                  | apply-note | #1727 says there is no tappable credit                                          | fixed      | The issue's text is changed                                                                              |
| P18 | reader, grounding | design                    | nit        | Where the props come from; web differences left out                             | fixed      | Both completed                                                                                           |
| P19 | reader, grounding | tasks 2.1                 | apply-note | Nothing checks that late places leave the start alone                           | apply-note | Written into 2.1                                                                                         |
| P20 | reader            | tasks 3.4                 | apply-note | A start that changes later is ignored                                           | apply-note | Written into 3.4                                                                                         |
