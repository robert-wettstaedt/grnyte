# Review

Status: clean (2027-01-02)

## Snapshots

- Round 1: `00a5a583f3e8b5574fe2fb3589878eafeb636b26`
- Round 2: `38f75c30b4649896c059ff646460b9350677426d`
- Round 3: `9b0a5bb14b7c5c8594bb3b8e5b89e5d431529e97`, its fixes confirmed at `3563a4b8c3fa4d5b4a3176dda84aaef47054abd8`

## Paraphrases

Round 1, **What this proposes**: The topo editor's drawing session, the class `TopoEditor`, moves with its tests from the web app to `packages/shared/src/topo/editor/`, split into `line`, `snap`, `marks` and `session`. It no longer holds framework state: it reads and writes one immutable `EditorState` through a `get`/`set` store that each app supplies, which on the web is a `$state.raw` behind `createTopoEditor`. Three rules inside the web stage (where a + stands, which holds are shared, how far a press reaches) move too. Nothing visible changes, and a new spec `topo/line-editing` writes down the rules as they are. The native stage and page follow in two later pull requests.

Round 1, **How the existing system works, per this plan**: `TopoEditor` keeps per topo the drawn lines, the lines captured at the first edit, undo and redo stacks and the last saved signature, and per session the chosen topo, route, point, point kind and snap distance, in `$state` and `SvelteMap`. It asks `committedFor(topoId)` for the device's lines, which is `undefined` while they are unknown. The edit page, route card, toolbar, key handler and stage use the class; the stage computes the + signs, shared rings and snap reach itself. A save sends only changed lines, each with the line captured earlier, through the queued mutator `topos.saveLines`.

Round 2, **What this proposes**: The drawing session of the topo editor (`TopoEditor`) moves with its tests out of the web app into `packages/shared/src/topo/editor/`, as `line`, `snap`, `marks` and `session`, so that the native app can later edit by the same rules. The class keeps its method names but holds no state: it reads and writes one immutable `EditorState`, a drag's snapshot included, through a `get`/`set` store each app supplies. On the web that is `createTopoEditor` over `$state.raw`. Three rules in the web stage move too: where a + stands, which places hold more than one point, and how far a press reaches on the photo. Nothing visible changes, faults found on the way are kept and get an issue, and a new spec `topo/line-editing` records the rules. The native stage and page are later pull requests.

Round 2, **How the existing system works, per this plan**: `TopoEditor` keeps the drawn lines, undo and redo stacks and last saved signature per topo, and the chosen topo, route, point, point kind and snap distance per session, in Svelte state. The captured lines and a drag's snapshot are plain fields. It gets the device's lines from `committedFor(topoId)`, which is `undefined` while they are unknown, and then nothing can be edited. The page, route card, toolbar, key handler and stage call it, and the stage works out the + signs, shared rings and snap reach itself. A save sends only changed lines through the queued mutator `topos.saveLines`, each with the earlier line: the one at the first edit, the one last saved, or after a refusal the device's present one.

Round 3, **What this proposes**: The topo editor's drawing session, the class `TopoEditor`, moves with its tests from the web app to `packages/shared/src/topo/editor/`, split into `line`, `snap`, `marks` and `session`, so that the native app can later edit by the same rules. The class keeps its method names but holds no state: it reads and writes one immutable `EditorState` through a `get`/`set` store that each app supplies, on the web `createTopoEditor` over `$state.raw`. Three rules inside the web stage move too: where a + stands, which places hold more than one point, and how far a press reaches. Nothing visible changes. Two faults found on the way are kept and have issues (2043, 2044), and a new spec `topo/line-editing` records today's rules. The native stage and page are two later pull requests.

Round 3, **How the existing system works, per this plan**: `TopoEditor` keeps per topo the drawn lines, the lines captured at the first edit, the undo and redo stacks and the last saved signature, and per session the chosen topo, route, point, point kind and snap distance. Most of it is Svelte state; the captured lines and a drag's snapshot are plain fields. It asks `committedFor(topoId)` for the device's lines; while that is `undefined`, nothing can be edited. The page, route card, toolbar, key handler and stage use it, and the stage works out the + signs, shared rings and snap reach itself. A save sends only changed lines through the queued mutator `topos.saveLines`, each with its earlier line. The page drops the drawing once the saved lines are back on the device, and after a refusal over a changed line it has the session lay the changes on the device's present lines.

## Claims

Round 1 checked 38 claims: 30 hold, 2 are imprecise (#P3, #P5), 6 are contradicted (#P1, #P2, #P4, #P6, #P7).

Round 2 checked 25 claims of the diff: 22 hold, 1 is incomplete (#P16), 2 are contradicted (#P1, #P15).

Round 3 checked 16 claims of the diff: 15 hold, 1 held only while nothing is being placed (#P1).

## Findings

| #   | raised by         | file:line       | severity   | claim                                                                                       | status | reason/evidence                                                                               |
| --- | ----------------- | --------------- | ---------- | ------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------- |
| P1  | reader, grounding | spec.md:61      | blocker    | A touch that changes nothing is a step today: a third start hold, the finish already chosen | fixed  | reopened in rounds 2 and 3; spec names a press without movement while nothing is being placed |
| P2  | reader, grounding | spec.md:77      | blocker    | The earlier line moves on after a save and after a refusal                                  | fixed  | requirement and a scenario name both                                                          |
| P3  | reader, grounding | spec.md:36, :51 | blocker    | A point added with + snaps too, to all but its two neighbours                               | fixed  | spec says so                                                                                  |
| P4  | reader, grounding | design.md:8     | blocker    | `lineAccess` returns a type of the web                                                      | fixed  | design: return type by its shape                                                              |
| P5  | reader, grounding | design.md:40    | blocker    | The stage counts points, not lines, for its rings                                           | fixed  | design and proposal say so                                                                    |
| P6  | grounding         | design.md:93    | blocker    | The route card has no test                                                                  | fixed  | the browser run covers its actions                                                            |
| P7  | reader, grounding | tasks.md:15     | major      | The duplication baseline names the moved files, and CI takes a re-keyed entry for growth    | fixed  | entries dropped, both files in `x-paths`, web test renamed                                    |
| P8  | reader, grounding | tasks.md:6      | apply-note | The moved test uses a path fixture of the web                                               | fixed  | the test holds it itself                                                                      |
| P9  | reader            | design.md:5     | apply-note | The snapshot of a drag has to be in the state                                               | fixed  | design and task 1.3                                                                           |
| P10 | reader            | design.md:65    | apply-note | `get` has to answer the last `set`, not a render's state                                    | fixed  | in the store's contract                                                                       |
| P11 | reader            | design.md:36    | apply-note | `TopType` and the change schema exist in shared                                             | fixed  | `TopType` is used, `LineChange` explained                                                     |
| P12 | reader            | spec.md:61      | apply-note | Undo history has an end                                                                     | fixed  | spec says when                                                                                |
| P13 | reader            | spec.md         | apply-note | "Hold", "finish" and "stage" are not defined                                                | fixed  | defined in the spec's purpose and the design's context                                        |
| P14 | grounding         | tasks.md:12     | apply-note | Tasks without a check of their own; the sweep is not last                                   | fixed  | checks named, verification moved to the end                                                   |
| P15 | grounding, reader | spec.md:89      | blocker    | Only a refusal over a changed line lays the changes on the device's lines                   | fixed  | spec names that refusal; task 3.1 says who decides                                            |
| P16 | grounding, reader | design.md:107   | apply-note | More presses than two cost an empty step                                                    | fixed  | all are listed                                                                                |
| P17 | reader            | spec.md:74      | blocker    | A change after a save is lost when the saved lines come back                                | fixed  | spec leaves it out, design lists it, own issue                                                |
| P18 | reader            | tasks.md:14     | major      | No test renders the stage, so its check could not fail                                      | fixed  | a second line with a shared hold in the browser run                                           |
| P19 | grounding, reader | design.md:112   | apply-note | The moved test's baseline entries can move with it                                          | fixed  | design and task 2.4                                                                           |
| P20 | reader            | spec.md:87      | major      | A save can remove a line nobody removed: undo after a refusal, a route deleted and restored | fixed  | an older fault, kept: spec leaves it out, design lists it, issue 2045                         |
