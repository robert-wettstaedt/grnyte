# Tasks

Each test runs first and is seen red. Reads are tested on a device database (`deviceDatabase`).

## 1. Shared order and grouping

- [x] 1.1 Export `newestFirst` from the shared `logbook/ascent/list.ts` and use it in `splitAscents`. Its tests stay green.
- [x] 1.2 Create the shared `logbook/ascent/days.ts` with `groupByDay`. Verify by test: newest day first, the order within a
      day, one dated late, one without a date.
- [x] 1.3 Remove `groupSessions` from the web's `summary/sessions.ts`, import `groupByDay` in `ProfileView.svelte`, and correct
      the sentence about it in `CONTEXT.md`. Verify with the web's typecheck. Apply note: `AscentSession` goes too, `dayCounts` takes the shared `AscentDay`.

## 2. The native read

- [x] 2.1 `media/files.ts`: read the uploader by a nested select. Verify: the tests of every read that uses `FILE_SQL` stay green, and
      the file of an uploader who is not on the device is still read.
- [x] 2.2 `ascents/ascent.ts`: take the columns out as a constant and group the files once. The existing tests stay green.
- [x] 2.3 Create `ascents/logbook/logbook.ts`. Verify by test: only the account's own ascents, each with its route's community grade
      and stars, area and block; a route without a name, block or area; one whose route is gone; one waiting to upload; its files
      newest first and nobody else's; every state, and rows that stay while the ascents are read again.
- [x] 2.4 Create `ascents/logbook/useLogbook.ts` with its `fallow-ignore-file` (design 3). It only joins the tested rules; verify
      with the typecheck and `lint:unused`. Apply note: write `// fallow-ignore-file unused-file -- <reason>`; a comment without the kind hides everything. Apply note: one line at the photo read says why its `arrived` is constant, since no test covers the hook.
- [x] 2.5 Measure both reads on the data of design 4 again and write the times into the pull request. Apply note: the script that made the data is gone, so write it again as a scratch file.

## 3. Finish

- [x] 3.1 Name the read in the `src/ascents/` entry of `apps/native/AGENTS.md`.
- [x] 3.2 Prettier, eslint, the tests of the three packages for the touched paths, typecheck, `lint:unused`, `lint:duplication`,
      `lint:health`.
- [x] 3.3 Open the web profile of a seeded account at 375x667 and 1280x800: the days and the order within a day are right.

No new copy: the texts come with the page (#1812). There is no native screen to drive.
