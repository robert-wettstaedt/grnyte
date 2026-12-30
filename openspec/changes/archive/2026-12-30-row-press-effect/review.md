# Plan review

Status: clean (2026-12-30)

One reviewer, reader and grounding in one, because the change is small. Snapshot: `f7c9101472eb4c9c08b19560a0f350048a7e2061`. Its three majors were fixed in the plan and seen in the code before the rest was built, so there was no second round.

## Findings

| #   | file:line        | severity   | claim                                                                                      | status | reason or evidence                                  |
| --- | ---------------- | ---------- | ------------------------------------------------------------------------------------------ | ------ | --------------------------------------------------- |
| #P1 | EditEntry.tsx:75 | major      | The pressed area goes with the tap: no ripple on Android, and the ground can stay lit      | fixed  | design.md, The parts                                |
| #P2 | ToggleRow.tsx:82 | major      | Beside the content the finger reaches the button for screen readers, and nothing lights up | fixed  | It gets the same props; task 2.2                    |
| #P3 | design.md, table | major      | A ripple starts at the finger's place in the touched child                                 | fixed  | `box-only` in `PressableRow`; named for `ToggleRow` |
| #P4 | ToggleRow.tsx:69 | apply-note | The ground needs the layout spring of its own                                              | fixed  | `layout` of `PressGround`                           |
| #P5 | NameLine.tsx:38  | apply-note | `LINK_ROOM` moves the name by 2 points                                                     | fixed  | `minHeight` and `hitSlop`                           |
| #P6 | design.md        | apply-note | Color and corners are not named                                                            | fixed  | design.md, The parts                                |
| #P7 | CreditsSheet.tsx | apply-note | It is in the table of #1887 too                                                            | fixed  | A comment on #1887                                  |
