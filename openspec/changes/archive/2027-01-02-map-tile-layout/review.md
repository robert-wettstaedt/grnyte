# Plan review: map-tile-layout

Status: clean

## Rounds

- Round 1: snapshot `fd925af6b48118ed3ca9ae62404319e2f7ef5e37`. Reader and grounding. 0 decisions, 1 blocker, 3 major, 8 apply-notes, all fixed in the plan. Not clean.
- Round 2: snapshot `00ab837d6b05526802a60189b4517b7881305298`. Fresh reader, resumed grounding. 0 decisions, 1 blocker (a wrong sentence), 3 apply-notes, all fixed. All round 1 fixes confirmed, #P1 still wrong for outlines (#P13). Not clean.
- Round 3: snapshot `69758d2f28151d059009af09d9e28461be3bcc97`. Fresh reader, resumed grounding. 0 decisions, 0 blockers, 0 major, 2 apply-notes. #P13 to #P16 confirmed. Clean, 2027-01-02.
- Subtract and test first, 2027-01-02: nothing in the touched modules is left without use, so nothing is removed first. The tests stand in 1.1.

## Paraphrases

### Round 1 (reader)

**What this proposes.** After a filter, reset or search, the native map first hands MapLibre only the places inside the visible box plus a 100 point margin. It hands over the whole region once the fade of those is over. The box is the one that already decides what fades; it is stored on `Fading`, and a new `inSight` selects the places for outlines, points and always-shown names. Separately, the permanent marker and dot layers get one constant filter ("this band, and not marked fresh"), so a fade no longer changes layer filters. The accepted cost is that a place beyond the margin can be missing for about a second if the reader moves or zooms out right after a change. Two further speedups (asking the map more often, names in their own source) are to be tried and kept only if measurements pass a threshold.

**How the existing system works, per this plan.** Each new set of places is written as complete GeoJSON into MapLibre sources, and MapLibre lays every tile out again after each write, because it has no call for a partial change. A set goes through `ready` (data handed over, the app asks every 50 ms whether it is drawn), a 200 ms fade, and `done`, where the data is written again without fade marks. Only changes inside the box around the view fade; everything else changes with its tile. Two fading layers take turns, and the permanent layers change their filter during a fade to leave the fading markers out. That filter change makes the workers lay out the old data once more before the new. At z11 on the measured phone, hand-over to first drawn takes about 0.6 to 0.8 s.

Ruling: both paraphrases match the intent.

### Round 2 (reader)

**What this proposes.** After a filter, reset or search, the native map first hands MapLibre only the markers and outlines inside the visible box plus 100 points, and the whole region once the 200 ms fade is over. The box that decides what fades is kept as `Fading.box`; `inSight(fading)` picks the places for the sources `hulls` and `points` while the set waits or fades, and all of them at `done`. Names that always show stay complete in their own source. The accepted cost is that a marker or outline beyond the margin can be missing for about a second when the reader moves or zooms out right after a change. Asking the map every 25 ms is tried and kept only if it saves 20 ms; steady filters and a separate source for names are not built.

**How the existing system works, per this plan.** Every change of the drawn places rewrites complete GeoJSON sources, and MapLibre parses them and lays every tile out again, as it has no partial update. A set is handed over at `ready`, the app asks every 50 ms until the map says it draws the new data (`laid`), then fades for 200 ms and ends at `done`, where `hulls` and `points` are written again without the fade's marks. Only places in the box around the view (100 points margin, `SIGHT_MARGIN`) fade; the others change with their tile. With no box, every place counts as in view; if nothing in view changed, the set starts at `done`. At z11 on the measured phone the hand-over to first drawn takes 0.6 to 0.8 s.

Ruling: both paraphrases match the intent.

### Round 3 (reader)

**What this proposes.** After a filter, reset or search, the sources `hulls` and `points` first get only the outlines and markers inside the view plus a 100 point margin, so MapLibre has less to parse and lay out before the first new marker shows. Once the fade is over (`done`) the same sources get every place. The names that always show (`sure`) keep every place throughout. The cost is that a marker or outline beyond the margin can be missing for about a second if the reader moves or zooms at once, and some sources get one more write after the fade. It is measured against a goal of a quarter less time at z11, and the plan reopens if it misses.

**How the existing system works, per this plan.** React builds GeoJSON for the whole region and hands it to MapLibre, which reparses and lays out every tile, having no call for a partial change. `begin` in `fading/stages.ts` decides from a box around the view what fades; the set then waits until the map reports that it draws the new data (`laidOut.tsx`, asked every 50 ms), fades for 200 ms and ends at `done`, where sources with fade marks are written again without them. Places outside the box change without a fade. With no box (not framed, or moving by itself) every place counts as in view.

Ruling: both paraphrases match the intent.

## Claim table (round 1, grounding)

27 claims: one `contradicted` (#P1), none `missing`. Not checkable in the code: the measured numbers, `RenderGeoJSONSource::update`
and the kept opacity of a name (the recording of the last check covers that one).

## Findings

| #    | raised by         | where              | severity   | claim                                                                            | status     | reason                                                                          |
| ---- | ----------------- | ------------------ | ---------- | -------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------- |
| #P1  | grounding         | design.md D1       | blocker    | `sure` is not written again at `done` today                                      | fixed      | `sure` keeps every place and its one write                                      |
| #P2  | reader            | design.md D1       | major      | a name beside its marker reaches into the view from beyond the margin and blinks | fixed      | `sure` keeps every place; the long centred name is a named risk                 |
| #P3  | reader            | design.md D2       | major      | steady filters show no gain on top of D1                                         | fixed      | dropped, under "Not built"                                                      |
| #P4  | reader, grounding | tasks.md 3.1       | major      | a trial that passes has no task                                                  | fixed      | asking more often is its own task; the names' source is "Not built"             |
| #P5  | reader            | tasks.md 2.2       | apply-note | `inSight` needs a memo of its own                                                | apply-note | under 1.2                                                                       |
| #P6  | reader, grounding | tasks.md 1.1       | apply-note | `features.test.ts` asserts the filter too                                        | fixed      | gone with the steady filters                                                    |
| #P7  | reader            | design.md Look     | apply-note | no PWA comparison, no table of guidelines                                        | fixed      | both added                                                                      |
| #P8  | reader            | design.md Measured | apply-note | undefined terms in the table                                                     | fixed      | explained below it                                                              |
| #P9  | reader            | design.md Look     | apply-note | the margin is outside `x-paths`                                                  | fixed      | `camera/view.ts` added                                                          |
| #P10 | grounding         | design.md Goal     | apply-note | the goal may be missed for three of four steps                                   | fixed      | the estimate mixes two sessions; 2.1 now opens the plan again when it is missed |
| #P11 | grounding         | tasks.md 3.1       | apply-note | "Measured" is in `design.md`                                                     | fixed      | named                                                                           |
| #P12 | grounding         | tasks.md 2.2       | apply-note | a type check does not show a source left on all places                           | fixed      | sizes are checked                                                               |
| #P13 | reader            | design.md D1       | blocker    | outlines without marks are not written again at `done` today                     | fixed      | the sentence names the second write as the price                                |
| #P14 | reader, grounding | design.md Risks    | apply-note | a name can show while its stronger neighbour is missing                          | fixed      | in the risk and the recording                                                   |
| #P15 | reader, grounding | design.md Measured | apply-note | did the trial cut `sure` too                                                     | fixed      | it did, and it says so                                                          |
| #P16 | reader            | spec.md            | apply-note | when is "in view" decided                                                        | fixed      | when the change begins                                                          |
| #P17 | grounding         | spec.md            | apply-note | "when the change begins" can be read as the press                                | fixed      | when the map is given the new markers                                           |
| #P18 | reader            | tasks.md 2.1       | apply-note | the probe cannot tell the whole region from the view                             | apply-note | under 2.1                                                                       |

## Code review, 2027-01-02

- Round 0 (structure): two nits. A second null check is gone, and a rare late outline is named in D1.
- Round 1: trying it on the iPhone simulator found nothing. Reading found four majors: markers that never showed could fade out after a second
  change with a move in between (fixed, with a test), places across the 180th meridian counted as out of view (fixed, with a test), outlines
  before markers beyond the margin (named in D1 and the spec), moves by the app itself (settled by the spec, now named).
- Round 2: clean. The overlap of two changes within one fade is covered by the test alone, as the app's filter cannot be opened that fast.
