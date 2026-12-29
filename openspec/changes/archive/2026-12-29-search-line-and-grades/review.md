# Plan review

Status: clean (2026-12-29)

## Rounds

### Round 1, snapshot 464241023: clean

**What this proposes** (reader): Two small fixes to the native map search. The line below the results ("956 more…", and "syncing", which uses the same helper) gets the same text-size cap as the names in the rows. The person's grade scale is read through one watch per open database and kept, as the grades already are. A list that opens later then has its grades in the first frame. The shared part of `grades.ts` moves into a new `markdown/names/watchOnce.ts`, which `grades.ts` and `useGradeScale.ts` both use.

**How the existing system works, per this plan** (reader): `useGradeOf` answers nothing until both the grades and the scale are read. The grades come from a watch kept per database object, so later readers have them at once. The scale comes from `useQuery`, which starts a new read in every component, so rows first draw without grades (62 ms measured). Each account opens a new database object, so nothing kept per database reaches another account. A watch follows its table, so a changed scale still arrives.

**Claims** (grounding): 17 claims about existing code checked, all hold. The measured time cannot be checked from the code.

After the round `/principle-subtract-before-you-add` found the watch lines in `grades.ts`, which 2.2 moves, and nothing else to remove. `/tdd` keeps 2.1 as the test that comes first.

## Findings

| #   | Raised by | Where                | Severity   | Claim                                                                      | Status        | Reason                                                        |
| --- | --------- | -------------------- | ---------- | -------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------- |
| #P1 | grounding | tasks.md 2.1         | apply-note | Red only because the module is missing proves nothing about the assertions | apply-note    | Under 2.2: the finished module is broken twice                |
| #P2 | reader    | design.md, Risks     | apply-note | A failed first read stays failed                                           | fixed         | Named and accepted under Risks                                |
| #P3 | reader    | design.md, Decisions | apply-note | The reason for the module's place is thin                                  | fixed         | A subfolder of `sync/` counts as a module too, and it is full |
| #P4 | reader    | tasks.md 3.2         | apply-note | "syncing" is not looked at                                                 | does not hold | `note` in `ResultList.tsx` draws both lines with one `Text`   |
