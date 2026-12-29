# Plan review

Status: clean (2026-12-29)

Round 1: snapshot 5385d8204f503b5f066a461eb9b2df35df448a04

Round 2: snapshot 72a1bae81182b9d9784941f3acea9309b09ba364, P1 to P4 confirmed by both, clean

## Paraphrase, round 1

**What this proposes.** The change adds a live, device-only read to the native app. It returns every ascent of the signed-in person
whose route is on the device, with the route's name, community grade and stars, area, block, and media. Ascents are grouped by day,
newest first, with a state of `rows`, `loading`, `empty`, `notDownloaded` or `failed`. The web's `groupSessions` moves to
`packages/shared` and takes over the same-day order that `splitAscents` already uses. The web profile's order within a day therefore
becomes defined. No UI or copy is added; the page that uses the read is #1812.

**How the existing system works.** Both apps read synced PowerSync tables, which are views over JSON, so a `left join` misses their
indexes. The native app already reads one route's ascents (`ASCENTS_SQL`, `toAscents`, `FILE_SQL`). `useRead` and `missing` tell "not
there" from "not there yet". `stateOf` calls data known once `guidebook` and `region_activity` have synced. `LogbookAscent` and its
row exist from #1810, but nothing fills them. The web groups by day in `summary/sessions.ts`, with no order inside a day.

## Paraphrase, round 2

**What this proposes.** The change adds a live, device-only native read of the signed-in person's ascents. Each ascent comes with its
route's name, community grade and stars, area, block and media. Ascents are grouped by day, newest first, with a state of `rows`,
`loading`, `empty`, `notDownloaded` or `failed`. The web's `groupSessions` becomes a shared `groupByDay`, which also fixes the order
within a day: waiting to upload first, then last logged. `FILE_SQL` reads its uploader by a nested select for speed. There is no
screen, so the hook stays unused until #1812.

**How the existing system works.** Synced tables on the device are SQLite views over JSON, and their indexes are not used behind a
`left join`. The app reads one route's ascents with `ASCENTS_SQL` and `FILE_SQL`, mapped by `toAscents`. `useRead` runs live reads and
restarts when `arrived` changes or on `retry`. `missing` and `isOffline` tell "not there" from "not there yet". The web groups a
profile's ascents with `groupSessions`, with no defined order within a day, while route pages order through `splitAscents`.

## Claims, round 1

All claims about existing code hold. The timings of design 4 were not measured again.

## Findings

| #   | raised by         | file:line      | severity   | claim                                                       | status     | reason/evidence                                                  |
| --- | ----------------- | -------------- | ---------- | ----------------------------------------------------------- | ---------- | ---------------------------------------------------------------- |
| P1  | reader, grounding | tasks 2.4, 3.2 | major      | `lint:unused` fails on a hook that nothing imports          | fixed      | design 3, task 2.4: an ignore with its reason, until #1812       |
| P2  | reader            | design 3       | major      | Rows fall back to `loading` while the photos are read again | fixed      | design 3: the photo read never starts again under rows, task 2.3 |
| P3  | reader            | design 2       | apply-note | "Session" has another meaning in the glossary               | fixed      | design 2: `groupByDay`, and the wrong sentence goes              |
| P4  | grounding         | tasks 2.5      | apply-note | The script that made the data is gone                       | apply-note | task 2.5                                                         |
| P5  | reader            | design 3       | apply-note | An ignore without a kind hides every finding                | apply-note | task 2.4                                                         |
| P6  | reader            | design 3       | apply-note | No test covers the constant `arrived`                       | apply-note | task 2.4                                                         |
| P7  | reader            | design 2       | apply-note | What becomes of the web's `AscentSession`                   | apply-note | task 1.3                                                         |
