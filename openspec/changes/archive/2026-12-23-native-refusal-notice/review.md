# Plan review

Status: clean (2026-12-23)

Round 1: `5dfb39001a11de8f16c7a26ba3d79e00af1e7e9c`

Round 2: `5fb4bdc6208a8eeae915175a3c1850456a7cd91d`. The one major left, #P2, was about how open checks are recorded. It is fixed
in `tasks.md`, and no third round was run (convergence stop).

## Findings

| #    | raised by         | file:line      | severity   | claim                                                                           | status     | reason                                                                                              |
| ---- | ----------------- | -------------- | ---------- | ------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------- |
| #P1  | grounding, reader | design.md 5    | major      | `queued_fieldChanged` names Open, which is missing                              | fixed      | accepted in decision 5: no native screen queues an edit before the form that brings Open            |
| #P2  | grounding, reader | tasks.md 4.1   | major      | Android, tablet, screen reader and the web drive are not covered                | fixed      | listed as open under Discovered; phone in use and local stack down                                  |
| #P3  | reader, grounding | design.md 2    | major      | the iOS overlay lies over the share sheet                                       | fixed      | the notice is away while it is open                                                                 |
| #P4  | reader            | design.md 2    | major      | lifted by the keyboard it covers the field, and does not fit in landscape       | fixed      | the notice is away while the keyboard is open                                                       |
| #P5  | reader            | proposal.md    | major      | `native-look` lists the allowed custom overlays                                 | fixed      | the list is amended, the native controls that do not fit are named                                  |
| #P6  | reader, grounding | proposal.md    | major      | follow-up issue without a task                                                  | fixed      | task 4.3                                                                                            |
| #P7  | both              | design.md 1    | apply-note | `parseConflicts` is the web's; self-cause counted twice; settled-root test case | fixed      | design 1, task 1.1                                                                                  |
| #P8  | both              | design.md 5    | apply-note | `message()` answers a generic text for unknown keys                             | apply-note | task 2.1 tests the plain sentence                                                                   |
| #P9  | reader            | design.md 8, 9 | apply-note | overlapping reads; several announcements                                        | fixed      | decisions 8 and 9                                                                                   |
| #P10 | reader            | design.md 8    | apply-note | one unreadable row hides every notice                                           | rejected   | the args are JSON the device wrote itself, and the web reads them the same way; a failure is logged |
| #P11 | reader            | design.md      | apply-note | `Slide` needs a numeric id                                                      | apply-note | one `Slide` around the list                                                                         |
| #P12 | grounding         | tasks.md 3.2   | apply-note | stories with args crash on the device (#1439)                                   | apply-note | checked through a temporary screen                                                                  |

Round 2: every `fixed` row was confirmed but #P2, reopened and then fixed. Apply notes: "away" hides the cards only, and a share
that never settles must not keep the notice away (task 3.3).

## Paraphrases of round 1

- What this proposes: the temporary white refusal card is replaced by a notice in the toasts' bottom column, one per root
  refusal, saying what was not saved and why, with Discard and Undo or Dismiss, and Share when the write carried words. The
  grouping moves from the web's database module into the shared package. Open, save again and Copy are left out.
- How the system works: the uploader keeps each refused write in `write_outcomes` with its `cause`; the web's `watchRefusals`
  turns the rows into one `Refusal` per root and `discardRefusal` hides one behind an Undo toast; the app's card runs its
  own query and shows the subject and the raw message.

The grounding claim table had no contradicted claim.
