# Plan review

Status: clean (2026-12-23, by the convergence stop)

Round 1: snapshot d219cd8e9. Reviewers: reader, grounding. Not clean.

Round 2: snapshot 554fed072. Grounding clean; reader one major on the fix of P4, an implementation detail, so it became an
apply note. A simulation of 60,000 random outlines on four sides found no hung name crossed by its outline.

## Paraphrases

**What this proposes.** The marker rules that still exist in both apps move into `packages/shared/src/map/markers/`: where
a name starts, which names always show, the selection box, the plate and the donut's number. Each app keeps only its
drawing code. In the native app, a name pushed past its outline is anchored to a point that moves with the outline, so
the outline no longer crosses it during a pinch. `layers.tsx` is split by what it draws. Name placement gets faster, and a
few small fixes ride along. There is no spec change.

**How the existing system works, per this plan.** Both apps already share `placeNames`, `startPast` and the fades. Each has
its own `nameStart`, `isCovered` and plate arithmetic. The web redraws at every zoom step. MapLibre evaluates a name's
offset once per whole zoom, while the outline doubles in size before the next one.

## Findings

| #   | Raised by         | Where     | Severity   | Claim                                                                                                                      | Status     | Reason                                                       |
| --- | ----------------- | --------- | ---------- | -------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------ |
| P1  | reader, grounding | design 3  | blocker    | Hung from where the outline crosses the straight line, a name is still crossed when the farthest corner is off to one side | fixed      | Hangs level with the farthest reach over the name            |
| P2  | reader, grounding | design 3  | blocker    | `has` is not among the expression forms in use                                                                             | fixed      | `!=` against a literal instead                               |
| P3  | reader, grounding | design 1  | blocker    | A filter does replace the `hull` arrays                                                                                    | fixed      | Sentence corrected                                           |
| P4  | reader, grounding | design 3  | major      | A layer of their own for hung names breaks the order by routes                                                             | fixed      | One layer for both kinds                                     |
| P5  | reader, grounding | design 3  | major      | A narrow name to the side can be jumped between z and z + 1                                                                | fixed      | The whole range is asked at once (`grow`)                    |
| P6  | reader, grounding | tasks     | apply-note | Tests of `n12` and `countSvg` change                                                                                       | fixed      | Task 3.3 names the first; `countSvg` keeps its signature     |
| P7  | reader            | design 2  | apply-note | A missing hull is never covered nor a speck on the web                                                                     | fixed      | Said in design 2                                             |
| P8  | reader            | tasks 6.1 | apply-note | The line on `symbol-spacing` goes stale                                                                                    | fixed      | Task 6.1                                                     |
| P9  | grounding         | tasks 5.1 | apply-note | "Before" has to be captured before group 1                                                                                 | fixed      | Said above group 1                                           |
| P10 | grounding         | tasks 6.2 | apply-note | No drive in a browser                                                                                                      | rejected   | Under Discovered with its reason: the local database is down |
| P11 | reader            | design 3  | major      | Just before full view the filter sees the zoom before, and a hung name falls back into its outline                         | apply-note | Task 3.3                                                     |
| P12 | reader, grounding | design 3  | apply-note | `==` on `zoom`, a boolean, the open place, a negative rest for a thin outline                                              | apply-note | Task 3.3                                                     |
