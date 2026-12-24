# Plan review

Status: clean (2026-12-24)

## Rounds

- Round 1: snapshot `411b10796b1ef7483885f3695e26a1d9ee1f6063`, reader and grounding. Not clean: 2 blockers, 1 major.
- Round 2: snapshot `51c2b9769c8d33ecacacfd9d6afeaf5d77cb46af`, a fresh reader and grounding. Grounding clean; reader: 1 blocker, in wording.
- Round 3: snapshot `365572ca37a6884fffb9cd3c9ba4c33b071dbfed`, a fresh reader and grounding. Clean.
- Subtraction: the ring's `borderColor` and `borderWidth` go in 1.1. `initials` stays, `UploaderBadge` reads it.
- Test first: no test. The change adds no logic and the native app has no component runner; the stories of 1.2
  and the phone check of 2.2 show it.

### Round 1, reader

**What this proposes.** On Android, the Profile tab stops drawing the person's letter inside an outlined ring. It
draws the letter on a filled disc instead. Letter and disc both use the colour the tab bar gives its icons, with the
disc at 22% opacity, so the icon still changes with the selected state. The letter grows from 11 to 13 px. Only
`ProfileIcon.tsx` and its stories change; iOS, the person-icon fallback, the label and the uploader badge stay as
they are.

**How the existing system works, per this plan.** `ProfileIcon` is used only by the Android tab bar
(`_layout.android.tsx`), inside `TabItem`. `TabItem` passes it `onSelected` when the tab is selected and `muted` when
not. iOS shows a pre-drawn image per first character (`avatars.ts`), in one fixed violet with a 22% disc, because a
native tab icon must be an image. The letter comes from `initials(name)`, which gives one character because usernames
have no white space. Until the name has synced, the person icon shows.

### Round 2, reader

**What this proposes.** On Android, the Profile tab's icon changes from a letter in an outlined ring to a 13 px letter
on a filled disc. Letter and disc both use the colour `TabItem` hands to the icon, with the disc as its own view at
22% opacity. The icon therefore follows the selected state, unlike the fixed iOS image. Only `ProfileIcon.tsx` and its
stories change. The person icon before the name syncs, the label, the uploader badge and iOS stay as they are. The
look is checked in Storybook and once on an Android phone, with the display resized to show the rail.

**How the existing system works, per this plan.** The Android tab bar is a pill, or a rail on wide windows. It draws
each tab through `TabItem`, which gives the icon `onSelected` on a `selected` indicator, or `muted` when the tab is not
selected. `ProfileIcon` is used only there. It takes the synced username from `useOwnName` and shows `initials(name)`,
or the person icon without a name. Android's colour roles are a Material palette generated from grnyte's violet, as
hex strings with alpha digits. iOS shows a pre-drawn image per first character instead, because a native tab icon
must be an image.

## Claims

22 claims checked at the round 1 snapshot: 19 hold, 1 not verifiable (iOS has no selected indicator; removed), 2
contradicted (#P1, #P2).

## Findings

| #    | raised by         | file:line                              | severity   | claim                                                                              | status     | reason/evidence                                                |
| ---- | ----------------- | -------------------------------------- | ---------- | ---------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------- |
| #P1  | reader, grounding | design.md:26-28                        | blocker    | a role is never a platform colour (`roles.ts:3`)                                   | fixed      | wording: a hex that may carry alpha                            |
| #P2  | reader, grounding | design.md:19                           | blocker    | the palette is seeded from the violet, not dynamic (`useTheme.android.ts:6`)       | fixed      | wording, and decision 1 no longer leans on it                  |
| #P3  | reader            | design.md                              | major      | no table of the guideline pages read (`apps/native/AGENTS.md`, "Guidelines first") | fixed      | pages opened in a browser, table added with the deviations     |
| #P4  | reader            | tasks.md:13                            | apply-note | the rail does not show on a phone; matrix left out without a reason                | apply-note | under 2.2                                                      |
| #P5  | reader, grounding | tasks.md:8                             | apply-note | which story goes; `Themed` hard-codes `muted`; no selected ground                  | apply-note | 1.2 reworded, note under it                                    |
| #P6  | reader, grounding | specs/navigation/native-tabs/spec.md:5 | apply-note | `add-native-app` plans the same icon as "initials"                                 | apply-note | under 2.2                                                      |
| #P7  | reader            | design.md:29                           | apply-note | a stored name with a space gives two letters                                       | apply-note | under 1.1: one character                                       |
| #P8  | reader            | tasks.md:13                            | nit        | pill and rail are defined in `apps/native/AGENTS.md` only                          | nit        | that file is the native glossary                               |
| #P9  | grounding         | design.md                              | nit        | reads and writes not named                                                         | fixed      | decision 4                                                     |
| #P10 | reader, grounding | design.md:7                            | blocker    | "one fixed violet" against two in `profile-avatars.mjs:8-9` and in decision 1      | fixed      | "two fixed violets"                                            |
| #P11 | reader, grounding | design.md, Guidelines read             | apply-note | no overview page of the bar, no overview or specs of the rail                      | fixed      | the three pages opened and added; none speaks against the disc |
| #P12 | reader            | design.md:39                           | nit        | the letter's contrast is with the disc, not the container                          | fixed      | reworded, looked at in 2.1                                     |
| #P13 | reader            | tasks.md:20                            | nit        | "as the Android tab bar's check did" names no method                               | fixed      | `adb shell wm size` and `wm density`                           |
| #P14 | grounding         | design.md, decision 3                  | nit        | "stays `initials(name)`" against the note under 1.1                                | fixed      | first character                                                |
