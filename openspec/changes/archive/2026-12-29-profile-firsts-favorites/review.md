# Plan review

Status: clean (2026-12-29)

Round 1: snapshot 2d87b7062202abeb2823522620a781147cfc2b29

Round 2: snapshot fb123c55cb127f73f02a754e7a56e9ba0fcaaf52, P1 to P7 confirmed, clean

## Paraphrase, round 1

**What this proposes.** Two live, offline-capable reads in the native app, with no UI. `useFirstAscents()` gives `{id, year}` for the routes of every first ascensionist linked to the signed-in person. Latest year comes first, and routes without a year come last. `useFavorites()` gives blocks and areas/sectors with display data, and routes as ids, each list newest first. It also gives `all`, which includes favorites whose object is gone, for "Remove all". Sections #1851 and #1852 will use both reads and pass route ids to the existing `useRouteRows`.

**How the existing system works.** PowerSync streams fill a local SQLite database: `map` (areas, blocks), `guidebook` (routes, first ascensionists, topos, files) and `region_activity` (favorites). `useRead`, `useSynced` and `rowsState` tell "none" from "not here yet", offline and failed. `saveFavorite` writes to the device at once and queues the change for the server. A favorite row outlives a deleted object. `useRouteRows` turns ids into rows with a photo, `null` when there is none and `undefined` while it may still come.

## Paraphrase, round 2

**What this proposes.** The change adds two live, offline-capable reads to the native app and no UI. `useFirstAscents()` gives `{ id, year }` for each route of every first ascensionist linked to the signed-in person. The latest year comes first and routes without a year come last. `useFavorites()` gives the person's favorites as blocks (name, place, photo), areas and sectors (name, place) and route ids, each list newest first. It also gives `all`, which includes favorites whose object is gone, for "Remove all". The sections #1851 and #1852 will show both, and pass route ids to the existing `useRouteRows`.

**How the existing system works.** Synced streams fill a database on the device: `map` holds areas and blocks, `guidebook` holds routes, first ascensionists, topos and files, and `region_activity` holds favorites. `useRead`, `useSynced` and `rowsState` tell an empty list from one that is loading, not downloaded or failed. `saveFavorite` changes the device at once and queues the change for the server. It does nothing locally when the object is not on the device, so such a favorite goes only after the server has answered. The web app reads favorites newest first, but shows routes by id and blocks and areas by name.

## Claims, round 1

All claims about existing code hold, except those of P1 and P2.

## Findings

| #   | raised by         | file:line                    | severity   | claim                                                                                             | status | reason/evidence                                              |
| --- | ----------------- | ---------------------------- | ---------- | ------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------ |
| P1  | reader, grounding | design 6, proposal non-goals | blocker    | The web orders favorite blocks and areas by name, so all three lists differ, not only the routes  | fixed  | design 6 and the non-goal name all three                     |
| P2  | reader, grounding | design 4                     | apply-note | The late removal of a favorite without an object is not in #1852                                  | fixed  | written there as a comment                                   |
| P3  | reader            | design 3                     | apply-note | The web waits for one stream before "Remove all", not three                                       | fixed  | design 3 gives the reason for three, design 6 the difference |
| P4  | reader            | design 1, tasks 2.1          | apply-note | `MAP_SQL`, `AREA_MAP_SQL` and `PARENT` are not named, and favorites have no check against the web | fixed  | design 1, task 2.1                                           |
| P5  | reader            | design 2                     | nit        | A first ascensionist and its link to a person are not explained                                   | fixed  | design 2                                                     |
| P6  | grounding         | tasks 1.1                    | apply-note | `ROUTE_LIST_SQL` has no order of its own                                                          | fixed  | task 1.1 compares which routes                               |
| P7  | grounding         | design 3                     | apply-note | No column of a favorite's row is unique, so the comparator has no key                             | fixed  | design 3: the favorite's id                                  |
