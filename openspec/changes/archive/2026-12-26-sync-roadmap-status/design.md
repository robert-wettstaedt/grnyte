# Design

## Context

See proposal.md, "Why". `syncStatus` in `cli/sync.ts` reads the issue with `issueProgress`, plans with `planStatus`
and writes with `setStatus`, all with the issues token. The project fields are read by `issueOnProject` and
`projectFields` and written by `setField`, all with the project token. A single-select field takes an option's id, not
its name.

## Goals / Non-Goals

**Goals:** the column follows the issue's status through the code that already plans and writes both kinds of value.

**Non-Goals:** a second plan function or writer for the column.

## Decisions

### D1. `planStatus` plans the column too

The column needs the same answers as the issue's status: skip a closed issue, skip an equal value, find the option,
report a missing one. `syncStatus` calls `planStatus` a second time with the column's value and options. Column options
carry no state, so they are passed as `OPEN`: the sync never wants "Done". Name comparison in `planStatus` ignores
case, for both calls.

Alternative: add the column to `Fields` and `planFields`. Rejected: `planFields` compares plain values and knows neither
options nor a closed issue.

### D2. The column is written after the issue's status, in the same step

`syncStatus` already runs apart from the comment and the other fields, so a column that cannot be written costs neither.
If the issue's status cannot be read, written or is unavailable, the column is left alone, so the two never disagree
because of the sync.

### D3. `setField` tells the value's kind from the field

`projectFields` also reads the options of a single-select field, and `setField` sends an option id for a field whose
`dataType` is `SINGLE_SELECT`. The `Writer` that the dry run replaces stays as it is, so a dry run cannot write the
column.

### D4. Issues without a linked change stay out

The sync writes only to issues that a change names. Their status changes only by hand, and so does their column.

## Risks / Trade-offs

- [The developer sets the column of a linked issue by hand] → The next pass replaces it, as it does for the issue's
  status. The README says so.
- [A project automation reacts to a Status write] → Only the options for Backlog, Todo, In progress and In review are
  ever written, never "Done".
- [The issue closes between the read and the write] → The column could leave "Done" for one issue. The same window
  exists for the issue's status today.

## Migration Plan

The background agent that runs the sync (README, "Install") is a long-running process in the main checkout. After the
merge the developer pulls `develop` there and restarts the agent with the command in the README; until then the old code
keeps running. Rollback: revert, pull, restart. The columns stay as last written.
