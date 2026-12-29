# Design

Native paths are under `apps/native/src/`. Every read is a live one of synced tables on the device. Nothing is written.

## 1. What exists

| Piece                                                       | Use here                                                                                     |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `Ascent`, `toAscents`, `ASCENTS_SQL` in `ascents/ascent.ts` | The columns and the mapping, now for this read too                                           |
| `LogbookAscent` in `ascents/logbook/ascent.ts`              | The result's type, which the row takes                                                       |
| `FILE_SQL` in `media/files.ts`                              | The photos and videos                                                                        |
| `useRead`, `missing`, `isOffline` in `sync/read/`           | "Not there" against "not there yet"                                                          |
| `stateOf` in `profile/numbers.ts`                           | `known` once ascents and routes have synced: the same rule as for the numbers above the list |
| `displayName` in `sync/refusal.ts`                          | "Unnamed" and "Block 3", as the web's `toDisplayName` and `blockName`                        |
| `comparing` in `map/rows.ts`                                | The same rows again when a sync writes other columns                                         |
| `splitAscents` in the shared `logbook/ascent/list.ts`       | Holds the order of ascents inline                                                            |
| `groupSessions` in the web's `ascent/summary/sessions.ts`   | Groups by day, without an order within a day                                                 |

## 2. Shared

- `list.ts` exports the comparison that `splitAscents` holds inline as `newestFirst`. Ascents that wait to upload have random ids, so among them
  it compares when they were logged. For that both apps' ascents carry `createdAt`.
- New `days.ts` beside it: `groupByDay` and its type `AscentDay` (`{ ascents, day }`), generic over anything with `dateTime` and `id`. It
  is the web's `groupSessions` under another name, because a session in `CONTEXT.md` is one climber on one route on one day,
  and this groups all routes of a day. It sorts by `newestFirst` and leaves out ascents without a date, as the web does.
- The web's `sessions.ts` keeps `dayCounts`, which only its calendar needs. `ProfileView.svelte` imports `groupByDay` from the
  shared module. `CONTEXT.md` says that `groupSessions` folds rows of one route and day, which it never did: that mention goes.

## 3. The read, in `ascents/logbook/`

- `logbook.ts`, plain rules with Node tests:
  - `LOGBOOK_SQL`: the ascents of the account's own `users` row, joined with their route, so that one whose route is gone is left
    out. The grade and stars are `user_grade_fk` and `user_rating`, the community's.
  - `LOGBOOK_FILES_SQL`: `FILE_SQL` for the same ascents, newest first, the order the viewer pages in.
  - `toLogbook`: `toAscents` plus `route`. `places` has the area, then the block, and only those that are on the device.
  - `logbookState`: `rows`, `loading`, `empty`, `notDownloaded` or `failed`, from `missing`. Rows wait for the first answer to the
    photo read, so that no row grows after it is drawn, and stay from then on. When the photos fail, the rows show without them, as in
    a route's list.
- `useLogbook.ts`, the hook: `{ days, media, retry, state }`. `media` is what `useAscentRow` pages through.
  - `useRead` starts again when `arrived` changes or on `retry`, and has not answered until then. So the photo read gets a constant
    `arrived`, and `retry`, which only a list without rows offers, is the one thing that starts it again. Otherwise the list
    would fall back to its placeholders when the first sync ends.
  - Nothing imports the hook until the page (#1812). `lint:unused` reports such a file, so it carries a
    `fallow-ignore-file` with that reason, which #1812 removes.

`ASCENTS_SQL` and `LOGBOOK_SQL` share the list of columns, taken out as one constant.

## 4. Long logbooks

Measured in Node on a device database with 33,000 ascents (3,000 of them the person's own), 15,000 routes, 3,000 blocks, 200 areas,
6,000 photos and 300 members:

| Read                                       | Time     |
| ------------------------------------------ | -------- |
| Rows, block and area by `left join`        | 5,300 ms |
| Rows, block and area by nested `select`    | 85 ms    |
| Photos, uploader by `left join` (as today) | 90 ms    |
| Photos, uploader by nested `select`        | 24 ms    |

- The synced tables are views over JSON. Behind a `left join` SQLite does not use their indexes and reads the whole table for each
  row. So the block and the area are read by nested selects, as `map/explore/results/find.ts` does, and `FILE_SQL` gets its
  uploader the same way, with the same columns.
- An index on `ascents.created_by` would save another 40 ms and would change the shared device schema for both apps. Left out.
- `toAscents` searches all files once per ascent. It groups them first instead.
- What the list takes to draw on a phone is measured with the page (#1812).

## 5. Differences from the web

- None in what the list holds. The web says "arriving" while older ascents are still missing; the native state is `rows` then, as
  in a route's list.
