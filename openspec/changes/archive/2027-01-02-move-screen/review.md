# Plan review

Status: clean (2027-01-02)

## Rounds

### Round 1, snapshot `a0525f813e01eac4aed707db7f4bbd9f930a67f6`

What this proposes (reader): The native app gets a modal page, opened from "Move" in the More menu of an area, sector,
block or route, on which a maintainer walks the guidebook with the existing place picker and confirms with one bottom
button that names the destination. The move goes into the device queue, the page closes at once, and a toast offers Undo
for 10 seconds; a route that would lose topo lines asks first. To send the same inverse move as the PWA, the undo snapshot
and the "way back" functions move from `apps/web` to `packages/shared`. "Open" on the notice of a refused move or merge
leads to the place, and the temporary picker page goes. The toast spec is widened so that a caller may end an Undo early
where it would cover the next step.

How the existing system works, per this plan (reader): The PWA moves places in `MoveSheet.svelte` (rules) and `moves.ts`
(queued write with Undo), where a tap opens a level and one control confirms. Native already has a data-free
`PlacePicker`, a region read `useRegionPlaces`, and the three move mutators in its offline queue, but lists Move only as a
gap. Native forms save through `useQueuedSave`, which waits for the server's answer and says "Saved"; an `enqueue` with
`notifyUndo` is the other path. A refused queued write shows as a notice whose "Open" address comes from `openHref.ts`,
and areas and blocks have no page of their own in the app: they open on the map by `/explore/place?open=`.

### Round 2, snapshot `78327c8bf5dffacdfb6f4d86d882726fa672d299`

Every `fixed` row confirmed but #P11, reopened as #P15, and #P5, reopened in part as #P14. Both paraphrases match the
change.

### Round 3, snapshot `bff2cd12e0baba7fa150a7dd7ed376422ce92450`

Grounding: no blocker, no major. Reader: #P15 reopened for one phrase of the scenario, and an apply-note on the delta of
`guidebook/moves`. Both took the reviewer's wording. No fourth round ran; the code review reads the specs again.

## Claims

Of the claims about existing code all hold but these: `/explore/place?open=<kind>-<id>` opens the place of a refused move
(contradicted, #P1), `guidebook/moves` is kept (contradicted, #P2 and #P4), pins are cleared at the start (missing, #P3).

## Findings

| #    | raised by         | place                  | severity   | claim                                                                                   | status     | reason or evidence                                                                                            |
| ---- | ----------------- | ---------------------- | ---------- | --------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------- |
| #P1  | reader, grounding | design 5, task 3.3     | blocker    | "Open" on a refused move gets a uuid, its targets take numbers                          | fixed      | `refusedPlace.ts` reads `subject.page`; its test queues and refuses real moves and a merge                    |
| #P2  | reader, grounding | design 3               | major      | Undo stays on the toast after lines were removed, against `guidebook/moves`             | fixed      | delta on `guidebook/moves`: both apps explain after the press, as the PWA's `moves.ts` does for a queued move |
| #P3  | reader, grounding | design 3               | major      | pins of an app that was ended are never released                                        | fixed      | `sync/start.ts` empties `undo_pins`, task 3.5                                                                 |
| #P4  | reader, grounding | native-move spec       | major      | `guidebook/moves` wants a reason only where the type does not say why                   | fixed      | delta on `guidebook/moves`                                                                                    |
| #P14 | reader, grounding | specs/guidebook/moves  | major      | its delta wants an area that leads on dimmed, `native-move` forbids it                  | fixed      | the delta dims only what neither takes the move nor leads on                                                  |
| #P15 | reader, grounding | design, Look; task 3.6 | blocker    | on Android a drag closes the keyboard only over a list that scrolls, and the X does not | fixed      | spec, design and 3.6 name Android's own button; seen on iPhone                                                |
| #P16 | reader, grounding | proposal, design       | apply-note | `openHref` still named                                                                  | fixed      | Impact and Verification                                                                                       |
| #P17 | reader            | design                 | apply-note | the failed store is missing among the differences                                       | fixed      | row added                                                                                                     |
| #P5  | reader, grounding | native-move spec       | major      | "a row that cannot be the destination is weak" is false for some rows                   | fixed      | requirement reworded, scenario added                                                                          |
| #P6  | reader            | design 5               | major      | `useShowOnMap` exists and is not used; a URL can put a second map                       | fixed      | design 5, task 3.3, scenario "From a page over the map"                                                       |
| #P7  | reader, grounding | design, Look           | major      | the page seems to break `interface/native-forms`                                        | fixed      | design says why it is no form in that sense; `forms.md` names the exception                                   |
| #P8  | reader            | design, Look           | major      | no list of the differences from the PWA                                                 | fixed      | design, "Differences from the PWA"                                                                            |
| #P9  | grounding, reader | task 2.5               | major      | `offerUndo.ts`, `useMove.ts`, `useDestinations.ts` not marked as created                | fixed      | task 2.5, design 3                                                                                            |
| #P10 | reader            | design 3               | apply-note | how a failed store is told                                                              | fixed      | design 3: a toast, as `askDelete`                                                                             |
| #P11 | reader            | design, Look           | apply-note | the keyboard covers the button while the field is empty                                 | fixed      | design, task 3.6; above or below the keyboard is with the owner                                               |
| #P12 | reader            | proposal               | apply-note | a refused merge cannot happen in the app before issue 2002                              | apply-note | tested in Node from a queued merge; on a device with 2002                                                     |
| #P13 | grounding         | task 2.3               | apply-note | several modules in one task                                                             | apply-note | already built                                                                                                 |
