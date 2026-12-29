# Plan review

Status: clean, 2026-12-29

Round 1: `21a599cbc`. Round 2: `78529c33f`: #P1 to #P11 confirmed.

## Paraphrase, round 1

**What this proposes.** In the native app, a row for a block or a drawn route starts with a small photo of its topo, 42 points wide, in place of the kind's icon; a route's photo is cut around its line. Areas, sectors, and rows without a topo or whose photo fails keep the icon, on a tile of the same size, and a row whose name is still loading and has no topo shows a neutral box. Rows keep their heights of 58 and 64 points through a negative margin, and icon, photo and box fade into each other. The memory of photos already shown moves from the large topo picture into the shared `usePhotoLoad` hook, per path and size, so that a small photo drawn again is there without a fade.

**How the existing system works.** `LinkRow` draws one row (icon tile of 36, name, second line, end, arrow) and `LinkCard` several as a card; they serve the place sheets and "Belongs to" and "Referenced by" on a route's page. The reads behind them already deliver an optional `topo` (`RowTopo`: a photo and perhaps a line) from the synced tables, but nothing draws it. `TopoThumbnail` already draws such a topo as a square, with a stand-in for a photo that fails, and `usePhotoLoad` holds whether the photo is there. Only the large `TopoPicture` remembers photos across mounts, in a module-level map, and images are cached on disk per size.

## Claims

Checked at `21a599cbc`: all hold, the heights and what `LayoutAnimationConfig` does in Reanimated 4.8.1 included, except #P1, #P2 and #P3.

## Findings

| #    | raised by         | file                       | severity   | claim                                                                                                   | status | reason                                                                  |
| ---- | ----------------- | -------------------------- | ---------- | ------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------- |
| #P1  | reader, grounding | `design.md`                | blocker    | No spec asks that a photo both routes are on is there at once; an archived proposal does                | fixed  | The proposal and today's behaviour are named                            |
| #P2  | grounding         | `proposal.md`              | blocker    | Expo UI's `List` is virtualized; the reason against it is another                                       | fixed  | The reason of #1732                                                     |
| #P3  | reader, grounding | `tasks.md`                 | blocker    | `apps/native/AGENTS.md` has no line on `src/ui/kind/`                                                   | fixed  | Only the entry on `src/topo/` changes                                   |
| #P4  | reader            | `spec.md`                  | major      | A seen photo that is no longer cached, online, has three answers                                        | fixed  | Requirement narrowed, scenario added                                    |
| #P5  | reader            | `proposal.md`              | major      | No comparison with the web's rows                                                                       | fixed  | Section added, and task 2.7                                             |
| #P6  | grounding         | `proposal.md`, `design.md` | major      | Box to photo fades, but a seen photo must not                                                           | fixed  | The box shares the photo's layer: no fade between them                  |
| #P7  | grounding         | `tasks.md`                 | major      | 1.1 cannot be checked as written; 1.3 to 1.5 have no check                                              | fixed  | Checks moved and added, the four places named                           |
| #P8  | reader            | `spec.md`                  | apply-note | The requirement lacks the exception for a loading name                                                  | fixed  | "once its name is known"                                                |
| #P9  | reader            | `tasks.md`                 | apply-note | The foldable and the skill are not named                                                                | fixed  | Added to 2.2                                                            |
| #P10 | grounding         | `proposal.md`              | apply-note | A name that just fits can wrap, so a row can get taller                                                 | fixed  | Said in the proposal                                                    |
| #P11 | grounding         | `design.md`                | apply-note | The layers have to be one keyed child, or the fade out is lost                                          | fixed  | Said in the design                                                      |
| #P12 | reader            | `spec.md`                  | major      | A seen photo that left the cache comes without a fade, but the main spec asks for one without exception | fixed  | Main requirement modified, scenario says how it comes                   |
| #P13 | grounding         | `design.md`                | apply-note | The line would stand alone on the ground while such a photo loads                                       | fixed  | Said in the spec instead: waiting for the load made cached photos blink |
