# Plan review

Status: clean (2026-12-26)

## Rounds

Round 1, snapshot f17e37932f0ada6969ae4107766d7754e06ac658: reader and grounding, 4 major, 4 apply-notes after merging doubles.

Paraphrase, what this proposes (round 1): On Android, the number of search results is lost when Search is pressed right after typing, because the component that speaks it is removed before its one-second wait ends. The plan moves the speaking to the map's screen, which stays through the whole search. A new hook, `useSpokenAnswer`, gives it a memory, so each count is read about a second after its answer and is not repeated. On an Android window with a side panel, the result list also moves from the right edge to directly below the search field, with the field's edges. The field and the list share one set of numbers, `FIELD`, for that. "Loading…" was measured as already read, so it stays as it is.

Paraphrase, how the existing system works (round 1): `SearchCover` draws the list while a search is typed. It also announces the count, or "No results", once the answer has stood for a second. Pressing Search removes `SearchCover` and shows the results as a page in the sheet, card or panel, where only the "no match" notice announces itself. `ExploreProvider` holds the text and the live answer; `PlacesProvider` holds the open places, the results' place in the history and whether a search is being typed. On Android `SlideAway` centres the field at up to 720 dp with 12 dp of margin. On a large window the list is 380 dp wide at the right edge, which is where iPadOS has its field.

Round 2, snapshot 0b60dcf220ff3fae0d928cabb04eb057cf3d5c61: fresh reader and grounding, clean, 2 apply-notes. All rows of round 1 confirmed.

Paraphrase, what this proposes (round 2): On the native map's search, speaking the result count moves out of the typed list (`SearchCover`) into a hook on the map's screen, `useSpokenAnswer`. The count is then heard about a second after the answer, even when Search is pressed at once. It is not repeated for the same text until the search ends or the field is emptied. The hook is fed by a pure function, `spokenOf`, and by `useSaid`, a wait-and-remember hook taken out of the notices' `useSpoken`. Separately, on an Android window with a side panel, the list is placed directly below the field with the field's edges, using shared `FIELD` numbers. iOS keeps its layout but also gets the new speaking.

Paraphrase, how the existing system works (round 2): `SearchCover` shows the list while a search is typed and announces the count after a one-second wait. Search removes `SearchCover`, so a pending announcement is lost. Search then opens a page of results, whose no-match notice announces itself through `useSpoken`. "Loading…" is read through a live region. In a window with a side panel the list sits at the right edge, 380 dp wide, while Android's field is centred, at most 720 dp with 12 dp of margin inside. An open place steps aside while the list shows.

## Claims

Round 1: 31 claims checked, none contradicted. Five are measurements on a phone, which code cannot confirm.

## Findings

| #    | Raised by         | Where                         | Severity   | Claim                                                                                                | Status     | Reason                                                                                                                    |
| ---- | ----------------- | ----------------------------- | ---------- | ---------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| #P1  | reader, grounding | design 3 and 4, tasks 1 and 2 | major      | The new modules overfill `map/explore/` and `results/` (limit of 7)                                  | fixed      | `open/` and `spoken/` are folders now, `FIELD` is in `place/surface.ts`                                                   |
| #P2  | reader            | design 4, table               | major      | A search typed over an open result would be silent                                                   | fixed      | The row says "not typed", the first fitting row counts, a scenario and a test were added                                  |
| #P3  | reader, grounding | spec, design 4                | major      | The spec forbids any repeat, the design only one in a row, and a count changed by the sync is spoken | fixed      | The spec says "twice in a row", and that a changed number is spoken                                                       |
| #P4  | reader            | design 4                      | major      | `useSpoken` already has the wait and the memory                                                      | fixed      | Both use `useSaid`, taken out of it                                                                                       |
| #P5  | reader            | design 3                      | apply-note | A long list could run past the bottom                                                                | fixed      | The frame keeps its `maxHeight`, the design says so                                                                       |
| #P6  | reader            | design 4                      | apply-note | The memory must be erased at once                                                                    | fixed      | The design says so, and 3.2 checks it                                                                                     |
| #P7  | reader            | design 6                      | apply-note | The memory rule has no automated test                                                                | rejected   | What erases it is in `spokenOf`, which is tested. What stays is one comparison in a hook without a runner, checked in 3.2 |
| #P8  | grounding         | proposal                      | apply-note | The visible field is at most 696 dp wide                                                             | fixed      | The proposal says so                                                                                                      |
| #P9  | reader, grounding | task 1.3                      | apply-note | A notice that is switched off must keep its memory                                                   | apply-note | Under task 1.3                                                                                                            |
| #P10 | grounding         | task 1.1                      | apply-note | The moved files' own imports change too                                                              | apply-note | Under task 1.1                                                                                                            |
