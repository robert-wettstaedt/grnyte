# Plan review

Status: clean (2026-12-28)

Round 1: `61131cf0f84e77c0122c891dbabaf3f582a14ed8` (reader, grounding, security). No blockers. The grounding claim table: every claim about existing
code holds; those about #1727 are pending.

Round 2: `1a7a951e8e2cbac92e5fc40a12d3f9c2f5f15802` (reader, grounding, security). Clean, all fixes confirmed.

After round 2 the maintainer's choice of a typed year went in. Its text is that of round 1's snapshot, whose claims were checked there.

During apply the maintainer chose a sheet for "How to rate" over the fold-out. No plan review ran on it: the code review covers it.

## Round 1, the reader's paraphrases

**What this proposes.** The native app gets a form at `/routes/<id>/edit` for a route's name, description, grade, rating, tags, first ascensionists and first-ascent year, all optional, usable offline and opened from "Edit" in the route page's "More" menu. The description, the tags and the first ascensionists are each edited on a page of their own that hands its value to the form only on "Done", and "How to rate" opens in place below the stars. A save goes through the existing mutator `routes.update` and names only what changed. If someone else changed the same scalar field meanwhile, the form offers both versions; lists are merged by the member's own additions and removals. Without the route or the right to edit, the page says why there is no form.

**How the existing system works, per this plan.** The field components, the pages for a long text, tags and first ascensionists, the conflict choice and the queued save already exist. `forms/edit/` is a shared form for a name and a description, used by areas and blocks. #1727, not merged, takes `useEditable` (the row, and whether there is a form) and `EditNotice` (what stands there instead) out of it. An edit sends `was`, the values the form opened with for each changed field. The server writes a scalar only while it still holds that value, and applies a list as a difference. The route and both lists arrive in the sync stream `guidebook`, and an unsent edit marks the route `pending`.

## Findings

| #    | raised by         | file:line                  | severity   | claim                                                            | status | reason/evidence                                                                              |
| ---- | ----------------- | -------------------------- | ---------- | ---------------------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------- |
| #P1  | reader            | design.md:155, tasks.md:11 | major      | No step says how the page waits for #1727                        | fixed  | Group 3 starts on #1727, groups 1 and 2 need nothing of it                                   |
| #P2  | reader            | design.md:37               | major      | The typed year is an open decision treated as settled            | fixed  | The plan builds the menu, which stays within the guidelines; task 1.3 holds the other choice |
| #P3  | reader            | design.md:53               | major      | The first page needs the region's tags, or the field comes late  | fixed  | Read in the same statement; decided by the tags the route opened with                        |
| #P4  | grounding, reader | design.md:70               | major      | A stored rating of 0 cannot be changed                           | fixed  | The form keeps the 0 and names it in `was`; case in 2.2                                      |
| #P5  | grounding         | tasks.md                   | major      | New files are not marked create                                  | fixed  | Create or Modify on every task                                                               |
| #P6  | reader, grounding | tasks.md:11                | apply-note | `useEditable` changes callers outside x-paths                    | fixed  | The parameter is optional                                                                    |
| #P7  | reader, grounding | design.md:70               | apply-note | `routeInput` has no home, and `was` needs texts too              | fixed  | `texts` in `device/values.ts`, used for both                                                 |
| #P8  | reader            | design.md:74               | apply-note | `ROUTES_BY_ID_SQL` already reads this                            | fixed  | Its two list parts are used; it finds by number only                                         |
| #P9  | reader, grounding | design.md:76               | apply-note | The wait for the stream is not needed, and needs a stub in tests | fixed  | Removed: one priority is applied in one transaction                                          |
| #P10 | reader, grounding | design.md:113              | apply-note | `regions.settings` misses in the schema notes                    | fixed  | Added                                                                                        |
| #P11 | reader            | spec.md:58                 | apply-note | No scenario for a name already taken                             | fixed  | Added, and in 4.2                                                                            |
| #P12 | reader, grounding | tasks.md:9                 | apply-note | `StepBar` turns `stories.test.ts` red                            | fixed  | 1.2 modifies it                                                                              |
| #P13 | reader, grounding | design.md:100              | nit        | No text reads "How to rate"                                      | fixed  | The key is named; also where the guide stands beside a conflict                              |
| #P14 | grounding         | tasks.md:25                | apply-note | `start/routes.test.ts` is not in the tasks                       | fixed  | In 3.3 and x-paths                                                                           |
| #P15 | grounding         | design.md:68               | apply-note | The fields take undefined, not null                              | fixed  | `RouteFields` converts                                                                       |
| #P16 | grounding         | design.md:97               | apply-note | Streams of the other reads, and what `answer` waits for          | fixed  | Named under Reading                                                                          |
| #P17 | grounding         | tasks.md:24                | apply-note | 3.1 has no verification, 3.2 is large                            | fixed  | Split into 3.2 to 3.4                                                                        |
| #P18 | security          | tasks.md:20                | apply-note | No test that people of another region are not offered            | fixed  | In 2.3; tags come from the route's own region                                                |
| #P19 | reader, grounding | tasks.md 2.4               | apply-note | A stored year outside 1900 to 2100 blocks every save             | fixed  | Sent as empty while unchanged; case in 2.2                                                   |
| #P20 | reader            | tasks.md 1.3               | apply-note | A task for a choice not taken                                    | fixed  | The year is typed: 1.3 is needed                                                             |
| #P21 | grounding         | tasks.md 3.6               | apply-note | The year's empty entry reads "Choose"                            | fixed  | No menu any more                                                                             |
| #P22 | grounding         | tasks.md 2.4               | apply-note | A conflict's year outside the list shows empty                   | fixed  | No menu any more                                                                             |
| #P23 | grounding         | design.md 36               | apply-note | 127 items may open the form slowly on Android                    | fixed  | No menu any more                                                                             |

## Round 2, the reader's paraphrases

**What this proposes.** The native app gets a form at `/routes/<id>/edit` for a route's name, description, grade, rating, tags, first ascensionists and first-ascent year. All fields are optional, it works offline, and it opens from "Edit" in the route page's "More" menu. Description, tags and first ascensionists each have a page of their own that hands its value over only on "Done". The year is chosen from a menu, and "How to rate" opens in place. A save goes through the existing `routes.update` and names only what changed. If someone else changed the same scalar, the form offers both versions; list edits are merged. A reader without the right, or a missing route, gets an explanation instead of the form.

**How the existing system works, per this plan.** The fields, the list and text pages, the conflict choice and the queued save already exist. Areas and blocks share `forms/edit/`. #1727 (unmerged) takes `useEditable` and `EditNotice` out of it, and only group 3 needs those. An edit sends `was`, the opening value of each changed field. The server writes a scalar only while it still holds that value, and applies a list as a difference. A route and its lists arrive together in the stream `guidebook`; the region's settings, which hold its tags, arrive earlier in `essentials`. An unsent edit marks the route `pending`.
