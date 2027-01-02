# Plan review

Status: clean (2027-01-02, after the removals and the tests to write first were folded into `tasks.md`)

## Rounds

- Confirmation: snapshot `25ed420ee4e11d3688d76548094a89bba07c8a73`. Grounding alone, on the diff of round 3's fixes: #P23 to #P26 confirmed, no blocker or major, 1 apply-note. The reader was not asked again: three rounds are the limit.
- Round 3: snapshot `7f7da8205b70eb34a2db8bde95e58b67c8539ed1`. Reader: 1 blocker, 1 apply-note. Grounding: 1 blocker (the same), 2 apply-notes; #P1 to #P22 confirmed. Both paraphrases matched the intent.
- Round 2: snapshot `0bf499a789fa962d2fc49a8b3d277874235c4777`. Reader: 1 major, 4 apply-notes. Grounding: 2 blockers, 4 apply-notes; #P1 to #P13 confirmed, #P14 reopened.
- Round 1: snapshot `901dfdedecce20145ad8b42480f3a9de463497ac`. Reader: 2 blockers, 8 majors, 2 apply-notes. Grounding: 4 blockers, 6 majors, 2 apply-notes.

### Round 1, reader's paraphrases

**What this proposes.** A page `/users/<id>` in each tab's stack of the native app shows another climber's profile: header with three numbers, open and completed projects with their "Show all" pages, and the days of the logbook. The profile's reads get an optional `account`, which falls back to the signed-in person; a new `usePerson(id)` turns the id into a name and an account, and `PersonScreen` / `PersonProfile` draw the states and the content. The climber in an ascent's row, the person of a feed entry and a feed entry about a person lead there instead of answering "not yet", and so does a link. Oneself opens the same pushed page.

**How the existing system works, per this plan.** The Profile tab composes `ProfileHeader`, `useProjectSections` and `LogbookList` from reads on the device that are keyed by the signed-in account (`auth_user_fk`). The device syncs the ascents of the regions one may read and the `users` rows of their members, so the same SQL answers for any of them; only the contributions come from the server, by user id. `missing` and `rowsState` tell "gone" from "not here yet", and notices say so. Pages are pushed with `openPage` on the tab that shows, and links are rewritten by `+native-intent.ts`.

Both match the intent.

### Round 2, reader's paraphrases

**What this proposes.** The native app gets a page `/users/<id>` in the stack of each tab, which shows another climber's profile with the own profile's look: avatar, name, three numbers, open and completed projects with their "Show all" pages, and the days of the logbook. The existing profile reads take an optional account and fall back to the signed-in one; `usePerson(id)` turns the id into a name and an account, and one `PersonGate` around all three routes shows placeholders or a notice until the person is known. The Profile tab and the new page share `ProfileBody`. The climber in an ascent's row, the person of a feed entry, a feed entry about a person and a link lead there, so the gap `user-page` goes; oneself opens the same pushed page.

**How the existing system works, per this plan.** The Profile tab's page composes the header, the project sections and the logbook's days from synced data, every read keyed by the signed-in account (`auth_user_fk`). The stream `members` brings the `users` rows of members of shared regions, and the ascents of readable regions are synced too, so the same SQL answers for others; only the contributions come from the server. `useSynced`, `useRead` and `missing` tell loading, failed, not downloaded and not found apart, and `missingNotice` words them per kind of page. `openPage` pushes a page on the tab that shows, `+native-intent.ts` rewrites links.

Both match the intent.

## Claims

Round 2, grounding: the claims in the diff held, except that mentions push `/users/<id>` everywhere (not in `map/place/body/PlacePage.tsx`) and that a route page's foot does (it shows text).

Round 1, grounding. Every claim about existing code held, except these, which were contradicted:

| Claim                                             | Result       | Evidence                                                                       |
| ------------------------------------------------- | ------------ | ------------------------------------------------------------------------------ |
| Favorites of others are not on the device         | contradicted | `sync-config.yaml`, stream `region_activity` syncs `favorites` of read regions |
| The web asks the server for ascents               | contradicted | `userAscentDetailList` and `userById` are reads of the synced collections      |
| A deleted person's row has no account             | contradicted | `users.auth_user_fk` is not null; deletion removes the row                     |
| The reused parts serve another person as they are | contradicted | `useOwnTypes()` reads the signed-in account                                    |
| The existing notice names the failed read         | contradicted | `readNotice('failed')` is the general text                                     |
| `start/links.test.ts` tests the link              | contradicted | `redirectSystemPath` is tested in `start/routes.test.ts`                       |

Held: the gap's uses; `users.auth_user_fk` and `nid` synced for members (stream `members`); numbers and logbook SQL keyed by the account; `contribution-count` takes any user id; `useAscentRow` decides by the reader; `ascent.createdBy`, the feed's actor and subject are `users.nid`; `openPage` and the tab stacks host `users/[id]`; `profile_noAscents` and `profile_notFound` exist.

## Findings

`#n | raised by | file:line | severity | claim | status | reason/evidence`

- #P1 | reader, grounding | proposal.md:26, design.md:46 | blocker | Favorites of others are synced | fixed | Non-goal now for the right reason: the native profile has no favorites section
- #P2 | reader, grounding | design.md:48 | blocker | The web reads the same synced data | fixed | Difference removed; "Why" says so
- #P3 | grounding | design.md:16, tasks.md:10, spec.md:44 | blocker | No row without an account exists | fixed | Decision 1 and the scenario: a deleted person has no row
- #P4 | reader, grounding | design.md:6, tasks.md:7-12 | blocker | Project rows would show the reader's types | fixed | Decision 4, task 1.2, a scenario, the rule in `guidebook.md` (2.10)
- #P5 | reader, grounding | tasks.md:12, 19 | major | The "Show all" pages fall back to the reader while the person is read | fixed | Decision 2: one gate for all three routes; scenario "Still reading"
- #P6 | reader, grounding | tasks.md:9, spec.md:37 | major | `notDownloaded` missing; `missingNotice` not reused; the stream not named | fixed | Tasks 1.3 to 1.5, scenario "Offline before the members arrived", stream `members`
- #P7 | reader, grounding | design.md:62, spec.md:47 | major | The failed notice names nothing | fixed | Decision 8 and task 1.6 for the sessions; the person's own read keeps the general text, and the spec says so
- #P8 | reader, grounding | tasks.md:9 | major | `profile/` would hold 8 modules | fixed | Everything new lives in `src/person/`
- #P9 | reader | design.md:20 | major | Duplicated body would fail `lint:duplication` | fixed | Decision 3 and task 2.2: one `ProfileBody` for both, 3.4 for the rebase
- #P10 | reader, grounding | tasks.md:21 | major | Wrong test file for the link | fixed | Task 2.6 in `routes.test.ts`, 2.5 keeps the stack in `links.test.ts`
- #P11 | reader, grounding | tasks.md:12, 16 | major | Empty texts of the "Show all" pages say "you" | fixed | Decision 9, tasks 2.1 and 2.4, a scenario
- #P12 | grounding | tasks.md | apply-note | Tasks without verification, two with several edits | fixed | Tasks split and each with a step
- #P13 | grounding | proposal.md:21, spec.md:6 | apply-note | No Non-goals section; "from the device alone" | fixed | Section added; the spec names the contributions
- #P14 | reader | proposal.md:20 | apply-note | Mentions already push `/users/<id>`; the region's member row does not lead there | fixed | Checked in 3.3; the member row is #2106 under Discovered
- #P15 | grounding | proposal.md Scope, tasks.md 3.3 | blocker | A mention in Explore's place sheet is dropped: `PlacePage.tsx` opens only routes | fixed | Task 2.8a, a scenario, the file in `x-paths`
- #P16 | grounding | tasks.md 3.3 | blocker | The route page's foot shows the name as text | fixed | Removed from 3.3; a non-goal
- #P17 | reader | design.md:21, tasks.md:26, spec.md:46 | major | The gate's waiting and title on the "Show all" pages were not said | fixed | Decision 2: title and `waiting` per route; tasks 2.3 to 2.5, the motion table and the scenarios
- #P18 | reader | design.md:24 | apply-note | `ProfileBody` needs where "Show all" leads | fixed | Decision 3, task 2.4
- #P19 | reader, grounding | tasks.md 2.5, 2.10 | apply-note | `stories.test.ts` names the components, not the routes; `src/person/` missing from the rule's paths and the layout list | fixed | Tasks 2.4 and 2.10, `apps/native/AGENTS.md` in `x-paths`
- #P20 | reader, grounding | tasks.md Discovered | apply-note | `[later]` without an issue | fixed | #2106
- #P21 | grounding | spec.md:45 | apply-note | Oneself has a row before the members arrive | fixed | The scenario says "there is no row yet"
- #P22 | reader | .openspec.yaml:20 | apply-note | The gate reads a `*` in a path as a letter | fixed | The three tabs are written out
- #P23 | reader, grounding | design.md:24-26, spec.md:51 | blocker | `RouteListPage` draws a screenful of placeholder rows while loading, not "only once the number is known" | fixed | Decision 2, the scenario and task 2.5: a "Show all" page waits with `RouteListPage`'s loading state
- #P24 | reader | design.md:24, tasks.md:28 | apply-note | A bare `ProfileHeader` as waiting state would sit under the bar and leave the middle empty | fixed | The page waits with `LogbookList` at `state="loading"`
- #P25 | grounding | tasks.md 2.3 | apply-note | `ListNotice` needs the page's `SafeAreaProvider`, `bottom` and `announce` | apply-note | Under task 2.3
- #P26 | grounding | design.md motion table, tasks.md 3.2 | apply-note | The recording was not in 3.2 | fixed | Added to 3.2
- #P27 | grounding | tasks.md 2.5 | apply-note | The waiting `RouteListPage` needs the order menu as `control` | apply-note | Under task 2.5
