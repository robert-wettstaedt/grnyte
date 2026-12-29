# Design

Paths are under `apps/native/src/`.

## Context

- `map/explore/results/ResultList.tsx` draws the names through `ResultRow.tsx` with `maxFontSizeMultiplier={MAX_TEXT_SCALE}`. Its own
  `note` has no limit.
- `settings/useGradeOf.ts` answers nothing until it has both the grades and the person's scale.
- The grades come from `markdown/names/grades.ts`: one watch per open database, kept until the database closes. Whoever reads
  them later has them at once.
- The scale comes from `settings/useGradeScale.ts` through `useQuery`, which starts a new read for every component. It is the
  late one.
- `sync/start.ts` opens a new database object per account, so what is kept per database never reaches another account.
- Reads: `grades` and `user_settings` on the device. Writes: none. No schema change.

## Measured

On an iPhone simulator, with the search "route" open in the sheet and a tap on the field: the rows showed 62 ms without grades,
about four refreshes of the screen. The app's JavaScript ran without React's development mode, inside a debug build. A
release build was not measured. The wait is a read that starts only once the list is there, so a release build shortens it and
cannot take it away. With the change, the first frame with the rows has the grades.

## Decisions

### The scale is kept like the grades

`markdown/names/watchOnce.ts` (new) takes what `grades.ts` does by itself today: it answers the watch of a statement on a database and
starts it only if there is none yet. `grades.ts` and `useGradeScale.ts` both use it.

- The kept watch follows the table, so a new scale chosen in the settings arrives everywhere, as today.
- PowerSync changes a watch's `state` in place. `useSyncExternalStore` therefore reads the scale out of it, never `state` itself.
- Not a second copy of the lines in `grades.ts`, and not a context around the signed-in screens: that would need a provider and a
  place for it, for one value.
- It stands beside `grades.ts`, where the lines come from. `sync/` and `sync/read/` hold as many modules as a folder may, and a new
  subfolder counts as one.

### The line takes the rows' limit

`note` gets `maxFontSizeMultiplier={MAX_TEXT_SCALE}`.

**Deviation from the guidelines and Expo UI:** none. Effort: small.

## State changes a person can see

| Change                  | Motion                                                                |
| ----------------------- | --------------------------------------------------------------------- |
| A list of results opens | The system's own, unchanged. The grades are part of it from the start |
| Another scale is chosen | None, as today: the settings page covers the lists                    |
| The text size changes   | The system's own                                                      |

## Risks

- The watch runs as long as the database is open. It reads one row, and only when `user_settings` changes.
- A first read that fails can stay failed until the database opens again, and the grades then read in Font: PowerSync may stop
  before it listens for changes. The grades' own watch does the same today. It is one row from the device's own file, so nothing
  is built for it.
