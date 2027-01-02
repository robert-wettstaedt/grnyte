# Plan review

Status: clean (2027-01-02, after subtract and tests first)

## Rounds

- Round 1: snapshot `3031c4a4bdd97578fc7cbccf797eedb0f7fa69ab`, reader and grounding. 2 blockers, 5 majors, rest apply notes. All fixed.
- Round 2: snapshot `d1cbc0149dd0f958dadbb31528f1ddfceb50c203`, reader (new) and grounding. No blocker, 3 majors on round 1's fixes, rest apply notes. All fixed. The reader's paraphrases matched the plan.
- Round 3: snapshot `fd86d090d6cd48742721899a251fc1138541e175`, reader (new) and grounding. No blocker, one major on round 2's fix (#P22), rest apply notes. Convergence stop: the major changes one sentence and no task, so it is fixed in place and the review is clean. The reader's paraphrases matched the plan.

### Round 1, reader's paraphrases

**What this proposes.** The native settings page gets a "Regions" section with one row per region the person is an
active member of, showing the region's name and the person's role. A row, or a link to `/regions/<id>`, opens a new
read-only page in the Profile tab's stack with the region's name, creation time, owner, and active members with their
roles and inviter. Everything is read from tables already on the device, so it works offline; no write, server route or
new copy is added. Managing members and renaming are left to #2032 and #2033, and the look (option A) is provisional
until the owner sees the first screenshots.

**How the existing system works, per this plan.** PowerSync already syncs `regions`, all active `region_members` of the
person's regions and those members' `users` rows through the streams `essentials`, `region_activity` and `members`. The
PWA lists a person's regions inside its settings and shows one at `regions/[regionId]`; its `/regions` page is the
operators' list. The native settings page is an Expo UI form (`SettingsForm`) fed by a route file, with `ListItem` plus
`leading(value, onPress)` as the existing row that leads on. Single pages read through `useRead`, which says "missing"
only after a stream has synced, and `missingNotice` turns that into a notice; `+native-intent.ts` maps web links to app
routes.

## Claims

Round 1, grounding: every claim about existing code held except these, each a finding below: the members' order (#P1),
a lazy form list on Android (#P2), `essentials` being enough for members and names (#P3), a missing owner row meaning
"deleted" (#P4), a test for `missingNotice` (#P7), and a recorded decision on read-only rows (#P12).

## Findings

| id   | raised by         | file:line                  | severity   | claim                                                                                      | status     | reason                                                                                                          |
| ---- | ----------------- | -------------------------- | ---------- | ------------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------------------------------------------------------- |
| #P1  | reader, grounding | design.md:71, tasks.md:12  | blocker    | The PWA sorts members and regions by name, not by membership id                            | fixed      | Both sorted by name with `sortByName`; spec and tests say so                                                    |
| #P2  | reader, grounding | design.md:104              | blocker    | The form's list is not lazy on Android                                                     | fixed      | Design names `SheetForm`, states the accepted limit and how it is measured                                      |
| #P3  | reader, grounding | design.md:71               | major      | Members and names come with later streams than `essentials`                                | fixed      | Loading state in the spec, `useSynced` on both streams, test cases in 1.3                                       |
| #P4  | grounding, reader | design.md:83               | major      | A living owner would read "Deleted user" before the sync                                   | fixed      | `personName` for every person                                                                                   |
| #P5  | reader, grounding | spec.md:64                 | major      | The link requirement conflicts with `auth/app-links`                                       | fixed      | Limited to the app's own scheme                                                                                 |
| #P6  | reader, grounding | design.md:73, tasks.md:7   | major      | `feed/change/role.ts` already has `roleLabel`                                              | fixed      | Moved to `src/regions/role.ts`, no second map; `feed/**` in `x-paths`                                           |
| #P7  | grounding, reader | tasks.md:28                | major      | Test files not marked create or modify, and outside `x-paths`                              | fixed      | New `missingNotice.test.ts` named; `start/routes.test.ts` named and in `x-paths`                                |
| #P8  | reader, grounding | .openspec.yaml:13          | apply-note | `findings.md` is reached through a symlink                                                 | fixed      | `.agents/skills/ux-research/findings.md` in `x-paths`                                                           |
| #P9  | reader, grounding | tasks.md:50                | apply-note | `lint:health` missing from the sweep                                                       | fixed      | Added                                                                                                           |
| #P10 | grounding         | tasks.md:29                | apply-note | Task 3.4 has no verification                                                               | fixed      | Added                                                                                                           |
| #P11 | reader, grounding | design.md:83               | apply-note | No text for an inviter who cannot be named, or a region with an empty name                 | apply-note | Inviter: no line, in spec. Empty name: apply note under 1.2                                                     |
| #P12 | reader, grounding | design.md:78               | apply-note | "As decided for read-only rows" cites nothing; an iOS row is a button to VoiceOver         | fixed      | Stated as this plan's choice; VoiceOver check in the risks                                                      |
| #P13 | reader            | design.md:100              | apply-note | An avatar in Expo UI exists in `ConflictAuthor.tsx`                                        | fixed      | Task 3.1 starts from it                                                                                         |
| #P14 | grounding         | proposal.md:5              | apply-note | "Shows none of it" overstates                                                              | fixed      | Reworded                                                                                                        |
| #P15 | grounding         | design.md (Differences)    | apply-note | The PWA's row shows the role; "Manage" is only the sheet's subtitle                        | fixed      | Row removed from the table                                                                                      |
| #P16 | reader, grounding | spec.md:48                 | major      | The members section can say "Loading…" forever offline, and has no failed state            | fixed      | `rowsState` with offline and failed, in spec, test and stories                                                  |
| #P17 | reader            | spec.md:56                 | major      | `useSynced` stays true, so a region joined later lists only who has arrived                | fixed      | Spec limited to the device's first sync; the gap is named and accepted, as in the PWA                           |
| #P18 | reader            | design.md:81               | major      | Nothing times the 40-member story (#P2 reopened in part)                                   | fixed      | Timing in task 6.2                                                                                              |
| #P19 | reader, grounding | tasks.md:14                | apply-note | `personName` for the inviter would read "Invited by Someone"                               | fixed      | Plain username for the inviter                                                                                  |
| #P20 | reader, grounding | design.md:92               | apply-note | No text for the owner before `members` has synced                                          | fixed      | `common_syncing`                                                                                                |
| #P21 | grounding         | design.md:102, tasks.md:43 | apply-note | State table contradicted the loading state; `common_unnamed` missing from 4.1              | fixed      | Both corrected                                                                                                  |
| #P22 | reader, grounding | spec.md:59, design.md:97   | major      | The owner's row could say "Loading…" forever offline, and for a reader who owns the region | apply-note | Spec sentence corrected: the name shows once the device holds it, else the members' state; apply note under 1.3 |
| #P23 | reader, grounding | tasks.md:13                | apply-note | The members' read must wait for its own streams                                            | apply-note | Apply note under 1.3                                                                                            |
| #P24 | reader            | design.md:74               | apply-note | The media section's notice does not fit inside a form                                      | apply-note | Apply note under 3.2                                                                                            |
| #P25 | reader            | tasks.md:65                | apply-note | Task and design disagreed on a slow 40-member page                                         | fixed      | Task reworded                                                                                                   |
| #P26 | reader            | tasks.md:13                | apply-note | Node tests need plain modules beside the hooks                                             | apply-note | Apply note under 1.3                                                                                            |
