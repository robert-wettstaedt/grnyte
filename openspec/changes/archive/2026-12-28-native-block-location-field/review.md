# Plan review

Status: clean (2026-12-28)

## Rounds

- Round 1: c4bd463f59b56d97d9208bf1c826418cfbf25d01, reader and grounding. After it the maintainer ruled that the current location is taken in the form without a page, and that "Move on the map" is part of this change: both are new in round 2.

- Round 2: 36c56e1f2d85af0ada0de6917060350892550adb, reader and grounding. #P1 to #P20 confirmed. After it "Move on the map" no longer uses `EditSteps`, and the current location is one request instead of a watch.

- Round 3: 5e1a04caea147c1dacec3f8201f9183833a0cf00, reader and grounding. Clean: #P21 to #P34 confirmed, no blocker or major. The apply-notes #P35 to #P39 are worked in.

### Paraphrases, round 1

**What this proposes.** The native block edit form gets a location section between name and description. It shows a still map, "Adjust", a rough-guess switch and "Remove location", or two ways to set a location when there is none. Setting or moving opens the existing `LocationPicker` full screen over the form, with layers and credits as sheets, and the form takes the spot only on Done. The location becomes one more form value, `pin`. It is saved through the unchanged `blocks.update`, only when it changed, and conflicts are offered as for the name. A save that removes a saved location asks first.

**How the existing system works, per this plan.** `EditSteps` holds the changes, the save and the conflicts for all pages of a form shared by areas and blocks. `EditScreen` and `EditFields` draw its first page. A block points to a `geolocations` row through `geolocation_fk`, and both arrive in the `map` stream. `blocks.update` and its device twin `blockQueue` write the location whole, and only when `was` names `pin`. The server compares to 7 decimals and refuses with the field `pin`. Explore's layers and credits are root-level sheets that take the place sheet's turn on iOS, so the form cannot reuse those routes.

## Findings

| #    | raised by         | file:line      | severity   | claim                                                                                     | status | reason                                                                        |
| ---- | ----------------- | -------------- | ---------- | ----------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------- |
| #P1  | reader            | design.md:81   | blocker    | `startOf` cannot work from `usePlaces`' places: no area, no full chain                    | fixed  | `usePlaces` returns `Located[]`; test two levels down (4.1, 4.2)              |
| #P2  | grounding         | design.md:111  | blocker    | nothing animates the rows on iOS, leaving rows vanish on Android                          | fixed  | value for `FormBody` (3.4); the table says what Android does                  |
| #P3  | reader, grounding | design.md:89   | major      | layers over the map stop the position                                                     | fixed  | all pages named (1.2), scenario added                                         |
| #P4  | reader            | design.md:53   | major      | location not marked optional                                                              | fixed  | "Optional" as its last line                                                   |
| #P5  | reader, grounding | tasks.md:34    | major      | the link test is in the wrong file                                                        | fixed  | `routes.test.ts` (4.4)                                                        |
| #P6  | grounding         | tasks.md:33    | major      | 4.3 and 4.2 too large, no checks                                                          | fixed  | split                                                                         |
| #P7  | reader, grounding | spec Purpose   | major      | Purpose says the location is left alone                                                   | fixed  | 6.6                                                                           |
| #P8  | reader, grounding | design.md:59   | apply-note | four rows in one card                                                                     | fixed  | design says it is one field                                                   |
| #P9  | reader            | design.md:55   | apply-note | Save while the map opens                                                                  | fixed  | `open` is handed in                                                           |
| #P10 | reader            | design.md:66   | apply-note | sheets without Android's handle                                                           | fixed  | folders with `SheetStack`                                                     |
| #P11 | reader, grounding | design.md:46   | apply-note | ambiguous columns in the join                                                             | fixed  | subselects                                                                    |
| #P12 | reader            | design.md:49   | apply-note | "not known" held as their version                                                         | fixed  | `stored` undefined                                                            |
| #P13 | reader            | design.md:93   | apply-note | which location the question compares with                                                 | fixed  | the replaced one                                                              |
| #P14 | reader, grounding | design.md:83   | apply-note | the wait misses the region layers                                                         | fixed  | waits for both                                                                |
| #P15 | reader, grounding | design.md:89   | apply-note | compass must not widen `mapInView`                                                        | fixed  | rule of its own                                                               |
| #P16 | reader, grounding | tasks.md:10    | apply-note | `stories.test.ts` red after 1.3                                                           | fixed  | in 1.3                                                                        |
| #P17 | reader            | design.md:123  | apply-note | differences to the web incomplete                                                         | fixed  | listed                                                                        |
| #P18 | grounding         | design.md:82   | apply-note | `start` is required                                                                       | fixed  | `startOf` always answers                                                      |
| #P19 | reader            | design.md:40   | nit        | the type name `Pin`                                                                       | fixed  | `Spot`                                                                        |
| #P20 | reader            | design.md:81   | nit        | `contentExtent` not named                                                                 | fixed  | named                                                                         |
| #P21 | reader, grounding | design.md:112  | blocker    | `setGeolocation` does not do the same as `blocks.update`: it ignores the rough-guess mark | fixed  | the difference is stated; the mark comes from the replaced location; scenario |
| #P22 | reader, grounding | design.md:71   | major      | `spotOf` cannot see an old position                                                       | fixed  | one request with its time, tested (3.3)                                       |
| #P23 | reader            | design.md:73   | major      | an approximate position counts as stale on Android                                        | fixed  | ten minutes for those                                                         |
| #P24 | reader            | design.md:110  | major      | the move page has no leave guard                                                          | fixed  | `useQueuedSave` brings it; scenario                                           |
| #P25 | reader            | design.md:113  | major      | the conflict dialog has the wrong text                                                    | fixed  | `queued_conflictSomeoneEditing`; `conflicts.add` is not used there            |
| #P26 | reader, grounding | design.md:110  | major      | other refusals and the wait are invisible on the move page                                | fixed  | `busy` and `useFormCheck`; scenario                                           |
| #P27 | reader            | design.md:41   | major      | a location not known says "Saved" on the move page                                        | fixed  | counts as waiting                                                             |
| #P28 | reader, grounding | tasks.md:46    | apply-note | `start/routes.ts` missing                                                                 | fixed  | 5.2, `x-paths`                                                                |
| #P29 | grounding         | tasks.md:47    | apply-note | `FormPath` does not take the path                                                         | fixed  | 5.3                                                                           |
| #P30 | grounding         | design.md:96   | apply-note | `contentExtent` answers in metres                                                         | fixed  | converted                                                                     |
| #P31 | grounding         | design.md:111  | apply-note | `saveWith` against `submit` and `mine`                                                    | fixed  | `saveWith` is gone                                                            |
| #P32 | reader, grounding | design.md:110  | apply-note | one layout names screens that the other folder lacks                                      | fixed  | own stack                                                                     |
| #P33 | reader            | tasks.md:45    | apply-note | two components missing from `stories.test.ts`                                             | fixed  | 5.1, 5.2                                                                      |
| #P34 | reader            | proposal.md:22 | nit        | addresses read wrongly                                                                    | fixed  | written out                                                                   |
| #P35 | grounding         | design.md:73   | apply-note | `getPosition` without a profile: a coarse position counts as exact on Android             | fixed  | the watch's profile                                                           |
| #P36 | reader, grounding | design.md:73   | apply-note | no `maxCachedAge`: a phone at rest waits in vain                                          | fixed  | the limits of `spotOf`, in seconds                                            |
| #P37 | reader, grounding | design.md:72   | apply-note | `approximate` is stale on the press that asks for access; the call can throw              | fixed  | read again after `locate()`; counts as no position                            |
| #P38 | reader, grounding | design.md:115  | apply-note | a location not known waits forever                                                        | fixed  | `read` answers `undefined`                                                    |
| #P39 | reader            | design.md:72   | apply-note | "Save" during the wait loses the position                                                 | fixed  | saves nothing and says so; 6.2                                                |
