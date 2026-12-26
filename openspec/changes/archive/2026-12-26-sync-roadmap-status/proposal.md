# Proposal

## Why

The roadmap's views show the project's own Status column, and the issue sync never writes it. The sync was built on
the assumption that GitHub copies an issue's status into the column option of the same name. It does not: on
2026-12-24, 115 of the 118 open issues on the project had a column value that differed from the issue's status, so
merged work looked like it had not started.

## What Changes

- On each pass, after an open linked issue's own status is settled, the sync writes the same status to the project's
  Status column, when the column shows another one.
- Status names are compared without regard to case: the issue status is "In progress", the column's option
  "In Progress".
- A closed issue is not written. A status the column has no option for is skipped with a log line.
- The dry run prints the planned column write.
- The README says that the sync writes both.

## Non-goals

- An issue that no change names keeps its column as it is: the sync writes only to linked issues, and nothing but the
  developer changes the status of the others.
- "Done" is not written. GitHub sets it when an issue closes.
- No new project field, and no change to how a status is derived from a change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `development/issue-sync`: the project's Status column follows the status of an open linked issue. Today the spec
  forbids writing it.

## Impact

- `scripts/issue-sync/core/plan.ts` with its test, `scripts/issue-sync/edges/github.ts`,
  `scripts/issue-sync/cli/sync.ts` and `scripts/issue-sync/README.md`.
- No entity module, route, table, URL or remote function changes. Nothing here is client-breaking.
- The first real pass, once the sync's background agent is restarted after the merge, changes the column of every open
  linked issue where it differs.
