# Plan review

Status: clean (2027-01-02, convergence stop)

Round 1: `327ed4083eebeff0555986dc927a4813844e40f4`, 3 blockers, 7 majors.

Round 2: `b648a308a4389b1ca1497b43a45517bb23f72eaf`, 2 blockers, 1 major.

Round 3: `1ab62fcf29ccac4217bb582a649d11913b2e4e70`, grounding clean, reader 1 major on a fix of round 2, written as an apply note.

## Paraphrases, round 1

**What this proposes.** "Merge into…" in the More menu of an area, sector, block or route opens a modal form with up to three pages. The person picks the one that stays (the survivor), chooses between values that differ (this page is skipped if none do), then sees what moves over and presses a red Merge button. The merge goes through the device's queue, so it works offline. While online the form waits up to ten seconds, so a refusal can show on it. Afterwards the app shows the survivor in place of the source. There is no Undo, the server is unchanged, and the comparison rules and counts come from `packages/shared`.

**How the existing system works, per this plan.** The PWA's `MergeSheet` and `MergePanel` run the same three steps entirely from synced data, including the counts (`devicePreview`). The queue entries `areas.merge`, `blocks.merge` and `routes.merge` are already shared and in `nativeQueueable`. The native app already has a place picker (`PlacePicker`, `useRegionPlaces`), form parts, and a queued save that waits for the server (`useQueuedSave`, `saveQueued`). The map keeps a history of open places, and its sheet makes way for a form. A merge carries the survivor's old values (`was`) and, for a route, a fingerprint of the topo lines it removes, so the server can refuse stale merges.

## Paraphrases, round 2

**What this proposes.** "Merge into…" in the native More menu of an area, sector, block or route opens a modal form with up to three pages. The person picks the survivor, chooses between differing values, then confirms with a red button below the counts. It saves through the existing queued merge mutators, online or offline, and while online waits up to ten seconds so that a refusal can show on the form. Afterwards the survivor's page replaces the source's. There is no Undo, and the server and the PWA stay as they are.

**How the existing system works, per this plan.** The PWA's `MergeSheet` and `MergePanel` run pick, fields and confirm from synced streams, with the counts read on the device. The rules and counts live in `packages/shared`, and the three queue entries are already in `nativeQueueable`. The native app has a place picker, `useRegionPlaces`, `useQueuedSave` with `saveQueued`, form parts and a map `history`. Its merge menu entry only says "not built yet". Storing a merge removes the source from the device at once. After a refusal the source comes back only with the next checkpoint.

## Paraphrases, round 3

**What this proposes.** The native app gets a "Merge into…" form for areas, sectors, blocks and routes, opened from the More menu. It has up to three modal pages: pick the survivor, choose between differing values (skipped when none differ), and a last page with counts and a red Merge button. The merge saves through the existing queued mutators, so it works offline. A refusal shows on the open form, or later as a notice. Afterwards every page that showed the source shows the survivor, and there is no Undo.

**How the existing system works, per this plan.** The PWA's `MergeSheet` and `MergePanel` run the same three steps from synced streams, with the rules and counts now in `packages/shared`. The three mutators are already queueable natively. The server checks `was` and a fingerprint of the topo lines, and refuses on a mismatch. A stored merge removes the source from the device at once, and after a refusal it returns only with a later checkpoint. Places live in the map's own history, routes in the router's stacks. Forms wait up to ten seconds for the server through `useQueuedSave`.

## Claims, round 1

Contradicted: `setParams` as the sibling bar does (P2), `nameReferences` gives text (P1), `guidebook` has ascents (P3). Every other claim of the plan about existing code holds.

Round 2 contradicted: `busy` is not drawn disabled (P14), `useTitleBelow` reacts to a long title (P15). The rest of the diff holds.

## Findings

| id   | raised by                 | file:line                   | severity   | claim                                                                  | status     | reason                                                                                         |
| ---- | ------------------------- | --------------------------- | ---------- | ---------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------- |
| P1   | reader 1, grounding 3     | design.md:107               | blocker    | `nameReferences` gives parser tokens, not readable text                | fixed      | `referencesAsText`                                                                             |
| P2   | grounding 1               | design.md:73,123            | blocker    | `setParams` on a page that is not in front needs `source` and `target` | fixed      | Options 4, Decision 5, task 1.8 runs the reducer                                               |
| P3   | grounding 2               | design.md:136               | blocker    | ascents come from `region_activity`                                    | fixed      | Decision 7                                                                                     |
| P4   | reader 2                  | design.md:121               | major      | leaving while the form waits is not covered                            | fixed      | Decision 5, spec scenario, 3.5                                                                 |
| P5   | reader 3                  | design.md:123               | major      | only the front route page changes                                      | fixed      | every page of the source, 1.8                                                                  |
| P6   | reader 4                  | design.md:124               | major      | no hook to push after closing                                          | fixed      | `submit()` answers after `finish()`, so no change to `useQueuedSave` (grounding's claim table) |
| P7   | reader 5                  | proposal.md                 | major      | contradicts `guidebook/merges` on two lines                            | fixed      | MODIFIED delta                                                                                 |
| P8   | reader 6                  | tasks.md:32                 | major      | 4.2 needs #1995                                                        | fixed      | 4.5 `[later] #1995`                                                                            |
| P9   | grounding 4, reader 8     | design.md:102               | major      | the source may be missing after a refusal                              | fixed      | Decision 3, test in 1.2                                                                        |
| P10  | grounding 5               | tasks.md:23                 | major      | 3.1 is not one edit and checks too early                               | fixed      | 3.1 to 3.3                                                                                     |
| P11  | reader 7, grounding 6     | design.md:114               | apply-note | a retry or a redraw in between gives a stale fingerprint               | fixed      | Decision 4, 1.5                                                                                |
| P12  | reader 9                  | design.md:82                | apply-note | links to later pages                                                   | fixed      | Decision 6, 3.4                                                                                |
| P13  | reader 10, grounding 7, 8 | design.md:125               | apply-note | `places.tsx` and a map out of sight                                    | fixed      | Decision 5, 1.7                                                                                |
| P14  | reader 11                 | design.md:116               | apply-note | a disabled button on Android                                           | fixed      | reopened in round 2; the sentence now says grey, and why the rule does not apply               |
| P15  | reader 12                 | design.md:30                | apply-note | a long title on Android                                                | fixed      | reopened in round 2; the cut is accepted, as on the move screen                                |
| P16  | reader 13, grounding 13   | design.md:29                | apply-note | back arrow on later pages on iOS                                       | fixed      | in the sketch of look B that the owner chose; named in Look                                    |
| P17  | reader 14, grounding 10   | design.md:90                | apply-note | the delete rules need an adapter                                       | fixed      | Decision 2                                                                                     |
| P18  | reader 15                 | design.md:106               | apply-note | `RatingStars`, `LocationPicture` exist                                 | apply-note | task 2.3                                                                                       |
| P19  | reader 16                 | design.md:16                | apply-note | no research table                                                      | fixed      | Look                                                                                           |
| P20  | grounding 9, 11, 12       | proposal.md:51, tasks.md    | apply-note | shared files, create or modify, copy task                              | fixed      |                                                                                                |
| P21  | reader (reopens P11)      | design.md:139               | major      | the read after a refusal sees the merged state                         | fixed      | Decision 4 waits for the source; 1.5, 3.3                                                      |
| P22  | reader 3, grounding 3     | design.md:150               | apply-note | a place with a visit that is not in front                              | fixed      | Decision 5                                                                                     |
| P23  | grounding 4, 5            | tasks.md:10, proposal.md:52 | apply-note | copy before its use, line length                                       | fixed      |                                                                                                |
| P21b | reader (reopens P21)      | design.md:140               | major      | a block returns before its routes, so the counts would be wrong        | apply-note | 1.5 waits for a whole checkpoint                                                               |
| P24  | reader                    | design.md:141               | apply-note | endless retry for a source that is gone                                | apply-note | 1.5                                                                                            |
| P25  | reader                    | design.md:175               | apply-note | the cut title needs the owner's word                                   | apply-note | 3.6                                                                                            |
