# Review

Status: clean (2026-12-26)

Round 1: 56205dbaac10797e7db3cd28347399888c38d4b7

Round 2: 4b8e0be8aa85fcce6be3acb3fd3fc820e4132012, clean. Nothing to remove in the touched code; the test seam is `planStatus`.

## Round 1 paraphrases

**What this proposes.** The roadmap project has its own Status column, separate from the GitHub issue's status, and the two drift apart because GitHub does not copy one to the other. After the sync has settled the status of an open issue that a change names, it will also set that column to the option of the same name, ignoring case. It leaves the column alone in three cases: the issue is closed, its status could not be settled, or the column has no matching option (logged). It reuses `planStatus` for the decision and `setField` for the write, so there is no new module. Issues that no change names, and "Done", are never written.

**How the existing system works, per this plan.** `syncStatus` in `cli/sync.ts` reads the issue with `issueProgress`, decides with `planStatus` and writes with `setStatus`, all with the issues token. `issueOnProject` and `projectFields` read the project fields and `setField` writes them, with the project token. The status step runs apart from the comment and the other fields, so a failure in one does not cost the other. A dry run swaps the `Writer` for one that does nothing. An agent runs the sync from the main checkout.

## Round 2 paraphrases

**What this proposes.** On each pass, once an open linked issue's own status is settled, the sync also sets the roadmap project's Status column to the option of the same name, ignoring case. It reuses `planStatus` for the decision and `setField` for the write. Closed issues, unlinked issues and missing options are left alone, and a missing option is logged.

**How the existing system works, per this plan.** A background agent runs a sync that writes a linked issue's status with the issues token, and its project fields with the project token. The status runs in its own step, so its failure does not cost the comment or the fields. The sync never writes the column, because it was assumed that GitHub mirrors the issue status into it.

## Claims

Every claim about `scripts/issue-sync/` and about GitHub's single-select API holds. Not checked: the live project's option names and the measurement of 2026-12-24.

## Findings

| #   | Raised by         | Where                                                      | Severity   | Claim                                                                                       | Status     | Reason                                                                        |
| --- | ----------------- | ---------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------- |
| #P1 | reader, grounding | tasks.md 1.2, 1.3, 2.1                                     | major      | No task runs the new write; the dry run and the types cannot catch a wrong payload          | fixed      | 1.2 checks the recorded request; a `[you]` item covers the first real write   |
| #P2 | reader            | main spec, "A status write never opens or closes an issue" | major      | "SHALL NOT keep the project fields from being written" contradicts leaving the column alone | fixed      | The requirement is in MODIFIED, narrowed to the comment, Worktree, Open tasks |
| #P3 | reader, grounding | design.md, Migration Plan                                  | apply-note | The agent keeps the old code until it is restarted                                          | fixed      | Migration Plan and the `[you]` item name the restart                          |
| #P4 | grounding         | design.md D3                                               | apply-note | A missing Status field would be reported as "run issues:setup-project"                      | rejected   | Status is built into every project; it cannot be deleted                      |
| #P5 | reader            | tasks.md 1.3                                               | apply-note | The log line for a missing option is not verified                                           | apply-note | Note under 1.3                                                                |
