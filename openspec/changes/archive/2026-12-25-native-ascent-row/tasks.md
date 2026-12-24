# Tasks

Paths are under `apps/native/src/` unless they start with `apps/`.

## 1. Subtract

- [x] 1.1 Take the grade tag and the stars out of `map/explore/results/ResultRow.tsx` into `route/GradeTag.tsx` and
      `route/Stars.tsx`, each with a story. Verify: the result row's story looks as before.
- [x] 1.2 Move the four types with their icons out of the form's field into `ascents/types.ts`, for the badge and the
      form alike.

## 2. Rules, no device

- [x] 2.1 `ascents/ascent.ts`: the read and `toAscents`. Test first against the device database.
- [x] 2.2 `ascents/row/actions.ts`: Edit and Delete, or Report. Test first.
- [x] 2.3 `ascents/row/spoken.ts`: what a screen reader hears, and the conditions line. Test first.
- [x] 2.4 Record the columns the app reads on the comment of `ascents` in `apps/web/src/lib/infra/db/schema/schema.ts`.

## 3. The row

- [x] 3.1 `ascents/row/AscentRow.tsx` with a story per state.
- [x] 3.2 The motion of design section 3.

## 4. Checks

- [x] 4.1 `/grnyte-verify-native` on a phone: both themes, English and German, text sizes, TalkBack, and the
      accessibility tree on iOS. Tablet and landscape are checked with the list, where a row has neighbours.
- [x] 4.2 Recordings of the motion on iPhone and Android, with reduced motion too.
- [x] 4.3 Screenshots of every state on iPhone and Android, light and dark.
