# Say "ascent" instead of "climb" in the shared and web code

## Why

`CONTEXT.md` says that "climb" is not a second word for an ascent in names, comments or docs. The native app follows
that, `packages/shared` and `apps/web` do not yet (#1726).

## What Changes

- `grouping.ts`: `climbDayOf` becomes `ascentDayOf`, `sameClimbDay` becomes `sameAscentDay`.
- `cardView.ts`: the locals `climbDates` and `climbs` become `ascentDates` and `ascents`.
- `migrate-accolades.ts`: the loop variable `climb` becomes `climberAscents`.
- Comments, test titles and the feed case descriptions say "ascent", or "the day of the ascent" for its date. The
  render snapshot follows the descriptions.

None of these names is exported. Nothing visible changes. No URL, remote function, mutator or column changes, so nothing
is client-breaking. The comment in `schema.ts` needs no migration.

## Non-goals

- `climbedAt`, `climber` and every name built from them.
- Message keys and copy that people read.
- "climb" as a verb, and where it means the route.
