# Plan review

Status: clean (2026-12-24, convergence stop). Design decision 1 changed on 2026-12-25: tiles, chosen from pictures.

Covers this change and `native-profile-numbers`, which was split from it after round 1.

## Rounds

- Round 1: `3aa2cf6562bdf96a3486ef7190ead222d2a915c7`. Reader, grounding, security. Not clean.

- Round 2: `d6fdcac84d461d55c7a0bcd862edeab19edd80e3`. Reader and security clean; grounding 2 major, both on round 1's
  fixes and settled in the changes' files, so the review stops here.

## Paraphrases, round 2

What this proposes: Two consecutive changes for the native app. The first adds pure functions and a hook in
`src/profile/`. They read sends and hardest grade from the device's synced database, ask the existing server route for
the contributions count, and show all three on the temporary debug screen for comparison with the web. The second
replaces the Profile tab's debug screen with a real page: avatar, name and three numbers. A number shows a placeholder
while it arrives and a dash when it is unknown. The debug screen moves behind a row.

How the existing system works, per this plan: The web derives the numbers from the person's ascents, drops ascents
whose route is not synced, and gets contributions from the server. The native app has a "sent routes" SQL used by the
map. Its per-stream sync status says whether rows can be trusted. It also has an authenticated `/api/app/v1` client,
already used for push. The Profile tab is a debug screen with the push card and sign-out.

## Paraphrases, round 1

What this proposes: The native Profile tab stops being the debug screen. It shows the signed-in person's avatar, name
and three numbers: sends, hardest grade and contributions. The first two come from one SQL query on the device and work
offline. The third is asked from the existing `users/contribution-count` route on focus and on reconnect. A number on
its way is a placeholder, one that cannot be known is a dash, and zero shows only when it is true. The debug screen,
with the push card and sign-out, moves to `/profile/debug` behind a row. It ships as two pull requests: the numbers on
a debug line, then the page.

How the existing system works, per this plan: The web derives its numbers in JavaScript (`deriveStats`) from every
ascent with its route, because its page needs those rows anyway. The device holds ascents in the stream
`region_activity` and routes in `guidebook`, and each stream says whether it has ever synced. The app calls
`/api/app/v1` through one `api` with the session's token, wired in `src/sync/native.ts` as `createPush` is. The
settings page already gives the tab its title and gear. The avatar comes from the unmerged ascent row (#1334).

## Claims, round 1

Contradicted: the numbers of a left join equal the web's (#P1), `hasSynced` means the query's rows are complete (#P2),
`LoadingText` fits a name that wraps and fades (#P4). Not checked: that no library has a component for a row of figures.
All others hold: the web's sources, grade ids in order, the streams, `hasSynced` after a restart, the count route and
its number id, `useOwnName`, `useWindowSize`, `useBarInset`, `gradeLabel`, `formatCompactCount`, `Avatar` without a
size, the settings title and button, no route test to edit.

## Findings

| #    | raised by         | file:line (round 1)                     | severity   | claim                                                                    | status     | reason/evidence                                                                        |
| ---- | ----------------- | --------------------------------------- | ---------- | ------------------------------------------------------------------------ | ---------- | -------------------------------------------------------------------------------------- |
| #P1  | reader, grounding | design.md:27                            | blocker    | The left join counts sends on deleted routes, the web does not           | fixed      | numbers design, decision 1: over `SENT_ROUTES_SQL`, test reversed                      |
| #P2  | reader, grounding | design.md:31                            | major      | A false 0 when the first sync ends                                       | fixed      | numbers design, decision 3; checked in 1.7 there                                       |
| #P3  | reader, grounding | design.md:32                            | major      | `connecting` flickers offline                                            | fixed      | numbers design, decision 2                                                             |
| #P4  | reader, grounding | design.md:15                            | major      | `LoadingText` cannot wrap or fade                                        | fixed      | design, decision 2; task 1.4                                                           |
| #P5  | grounding         | tasks.md:3                              | major      | One change over two pull requests never passes the ready gate            | fixed      | split into two changes                                                                 |
| #P6  | grounding         | tasks.md:11                             | major      | No step checks when contributions are asked for                          | fixed      | numbers tasks 1.7, task 2.3                                                            |
| #P7  | reader            | design.md:41                            | apply-note | The debug row needs a message key                                        | rejected   | The whole temporary screen has English labels (`src/temp/debug/Debug.tsx`); decision 4 |
| #P8  | reader            | design.md:14                            | apply-note | Where the scale and the grades come from; a dash until the grades arrive | fixed      | design table, decision 3, task 1.2                                                     |
| #P9  | reader            | tasks.md:27                             | nit        | "All four layouts" is not defined                                        | fixed      | task 2.2                                                                               |
| #P10 | grounding         | design.md:9                             | apply-note | `SENT_ROUTES_SQL` is not named                                           | fixed      | with #P1                                                                               |
| #P11 | grounding         | tasks.md:9                              | apply-note | "The person's id" is ambiguous                                           | fixed      | numbers task 1.3                                                                       |
| #P12 | security          | design.md:35                            | apply-note | A count held in a module would show for the next account                 | fixed      | numbers design, decision 4                                                             |
| #P13 | grounding         | native-profile-numbers/.openspec.yaml:5 | major      | The page's plan on the first branch is outside its `x-paths`             | fixed      | the page's plan is committed on the page's own branch                                  |
| #P14 | grounding, reader | tasks.md:8                              | major      | The scale hook has no file                                               | apply-note | task 1.2 names it, `x-paths` holds it                                                  |
| #P15 | grounding, reader | design.md:35                            | apply-note | A Font grade flashes before the scale is read                            | apply-note | task 1.2                                                                               |
| #P16 | grounding, reader | design.md:19                            | apply-note | `FadeIn` reads reduced motion only at launch                             | apply-note | task 1.4                                                                               |
| #P17 | grounding, reader | native-profile-numbers/                 | apply-note | No `review.md` there                                                     | fixed      | added                                                                                  |
| #P18 | reader            | native-profile-numbers/tasks.md:10      | apply-note | A new account's id arrives after the first ask                           | apply-note | numbers task 1.4                                                                       |
