# Plan review

Status: closed without a clean round (2027-01-02): round 3's seven findings were folded into the plan and the owner was asked; the code review that followed ended clean in its third round

## Rounds

- Round 1: snapshot `dd1c6fd32771f62f6e0adb1c2a7b49a8c4fad1e9`. Reader and grounding ran. 14 findings, 14 fixed.
- Round 2: snapshot `d27b57cfd27062a6961ee3222d72638d0a434997`. Reader and grounding ran. #P4 and #P11 reopened, 7 new findings, all fixed.
- Round 3: snapshot `5c683a07d945f8caac3cb5a5922d8475aac70c72`. Reader and grounding ran. #P11 and #P20 reopened, 5 new findings, all on round 2's fixes, all fixed in the plan. The review stops after round 3 without a clean round.

Between round 1 and 2 the owner chose look B (one page with a path line). The path line, Android's back and the step
between levels entered the plan with the round's fixes.

## Paraphrases

### Round 1, reader

**What this proposes**

A new presentational component, `PlacePicker`, in `apps/native/src/picker/`. It shows one level of the guidebook (areas,
sectors, blocks, routes) as a grouped, virtualized list with a search field. Each row is opened (one level down),
picked, or only read, and a row that cannot be picked is drawn weak with its reason. The caller supplies all rows,
texts and the "rows are whole" flag; the component reads and writes nothing. It ships with stories and Node tests, and
`NameSearch` gains two props. No screen uses it yet: move (#1995) and merge (#2002) will. Until the owner decides, each
level is a page of the system's stack (option A) instead of a path line (option B).

**How the existing system works, per this plan**

The PWA has `GuidebookPicker.svelte`, a searchable list of `PickerItem`s. The plan says `MoveSheet` and `MergeSheet`
fill it, and `MovePanel` puts breadcrumbs above it and keys it by level. Rows already shown keep their place while more
sync in. The native app has no picker but has the parts: `LinkRow`, `RowPicture` and `kindOf` for rows, `NameSearch`
for the system search field, `PlaceList` as the model for a grouped FlashList, `SectionHeading`, `RowPlaceholders` and
`ContentNotice`.

Both match the intent.

### Round 2, reader

**What this proposes**

A reusable presentational component, `PlacePicker`, in the new folder `apps/native/src/picker/`. It shows one level of
the guidebook as a virtualized, grouped list with a search field and, if the caller gives a path, one scrolling path
line whose parts lead back up. A row opens, is picked, only informs, or is weak with a reason; the caller supplies all
rows, texts and the "rows are whole" flag and gets `onOpen`, `onPick`, `onJump` and `onSearch`. Levels change in place
with a sideways step, and Android's back goes up a level before it leaves. Stories and Node tests ship with it, small
changes go to `NameSearch`, `LinkRow` and `useStep`, and no screen uses it until #1995 and #2002.

**How the existing system works, per this plan**

The PWA's `GuidebookPicker.svelte` is a searchable list of `PickerItem`s filled by the move, merge and create-on-map
flows; `MovePanel.svelte` puts wrapping crumbs above it, hides them during a search and keys the picker by level. The
native app has no such picker but has its parts: `LinkRow`/`RowPicture`/`kindOf` for rows, `NameSearch` for the search
on both platforms, `PlaceList` as the FlashList model, `SectionHeading`, the two notices, and `useStep`/`Stepped`,
which today move content vertically between siblings.

Both match the intent.

## Claims

Round 1, grounding: every claim about existing code held except these, each a finding below.

| Claim                                                      | Result                      |
| ---------------------------------------------------------- | --------------------------- |
| `LinkRow`'s measures come from `group.ts` and `RowPicture` | contradicted (#P1)          |
| `RowPlaceholders` fits as it is, in the rows' place        | only in a card (#P2)        |
| The PWA's picker is filled by `MoveSheet` and `MergeSheet` | a third caller exists (#P3) |
| PWA: both headings are the same                            | contradicted (#P8)          |
| The first ascensionists' Android story checks `NameSearch` | contradicted (#P7)          |
| `.claude/skills/ux-research/findings.md`                   | a symlink's path (#P9)      |

## Findings

`#n | raised by | file:line | severity | claim | status | reason/evidence`

- #P1 | reader, grounding | design.md:40 | blocker | `LinkRow`'s measures are private, not in `group.ts` | fixed | `LinkRow.tsx` exports `LINK_ROW` (task 2.2, `x-paths`)
- #P2 | reader, grounding | design.md:37 | blocker | `RowPlaceholders` has no card, margin or 42 pt lead | fixed | the row has a loading state of its own, as `LinkRow` has
- #P3 | reader | design.md:6 | blocker | `CreateOnMap.svelte` is a third caller, and the only one passing `meta`, `restLabel`, `orderKey` | fixed | named in Context; the three props are left out as a non-goal
- #P4 | reader | design.md:107 | major | area and block ids collide in one level | fixed | `keyOf` by table and id, test in task 1.1, spec requirement
- #P5 | reader | design.md:78 | major | option A against `guidebook/moves` (opens at the current place, a result shows where it lies) | fixed | the owner chose B, which the design checks against that spec
- #P6 | reader, grounding | design.md:139 | major | a search without a match is centred behind the keyboard; `SearchNotice` exists | fixed | `SearchNotice` for a search, `ContentNotice` for an empty level
- #P7 | reader, grounding | tasks.md:12 | blocker | the Android story never reaches `NameSearch` | fixed | task 2.1 verifies on the map filter's page of climbers
- #P8 | reader, grounding | design.md:98 | blocker | the second heading's rule differs from the PWA's | fixed | `restLabel` is left out with #P3
- #P9 | reader, grounding | .openspec.yaml:8 | major | the research file's path goes through a symlink | fixed | `.agents/skills/ux-research/findings.md` in all three places
- #P10 | reader | tasks.md | apply-note | `apps/native/AGENTS.md` names neither the folder nor the new `NameSearch` | fixed | task 7.1, `x-paths`
- #P11 | reader, grounding | design.md:143 | apply-note | `NameSearch` needs a start text; `label` does nothing on iOS | fixed | `start` prop; the design says the placeholder is the name on iOS
- #P12 | reader, grounding | tasks.md:7 | apply-note | a row in both lists; a row that left keeps its place | fixed | tasks 1.2 and 1.3 name both cases
- #P13 | reader, grounding | tasks.md:27 | apply-note | the owner's pick is an unmarked open task and two edits | fixed | the owner chose; the path line has tasks 4.1 and 4.2
- #P14 | grounding | tasks.md:35 | major | no verification for the comments on #1995 and #2002; new files not marked create; the catalogue test's command not named | fixed | tasks say Create or Modify, 7.3 verifies by links, 3.2 names the command
- #P4 (reopened, round 2) | reader, grounding | design.md:171 | major | the path's crumbs have no kind, so block 5 inside area 5 is no new level | fixed | `Crumb` has a kind, `keyOf` keys crumbs and the level; task 1.1, spec scenario
- #P11 (reopened, round 2) | reader, grounding | design.md:187 | apply-note | `start` has no counterpart on iOS | fixed | `start` is dropped; the field follows `query` through `SearchFieldRef`
- #P15 | grounding | design.md:157 | blocker | `rowCount` gives three rows for an unknown count, not a full window | fixed | the design says three loading rows
- #P16 | reader, grounding | design.md:186 | major | nothing empties the search field after a result is opened | fixed | `NameSearch` takes `SearchFieldRef`; the picker makes the field follow `query`; spec scenario; checked on the temporary page (task 5.5)
- #P17 | reader, grounding | design.md:177 | major | Android's back during a search jumps to a parent nobody sees | fixed | back ends the search first; spec scenario; task 5.4
- #P18 | reader, grounding | design.md:171 | major | direction by path length is wrong for a result higher up or at the same depth, and known too late for `useStep` | fixed | `take` runs in the press: open is down, a crumb or back is up; `direction.ts` and its task are gone
- #P19 | grounding | tasks.md:27 | major | the check of `useBackUp` needs a story a later task creates | fixed | it is task 5.4, after the picker's story
- #P20 | reader, grounding | design.md:177 | apply-note | `useBackUp` listens also under another page; the handler order can favour a screen's guard | fixed | `useIsFocused` in the design; the order is a named risk and goes into the comment on #1995
- #P21 | reader | design.md:167 | apply-note | a landmark has no counterpart in React Native; `Stepped`'s id takes no `null`; three tasks lack create or modify | apply-note | notes under tasks 4.1 and 2.3; tasks 5.2, 5.3 and 7.2 say Modify
- #P11 (reopened, round 3) | reader, grounding | design.md:198 | blocker | on Android a start text set through the ref at mount is lost | fixed | `start` is back, as state on Android and an effect on iOS, as the map's search does
- #P20 (reopened, round 3) | reader | design.md:181 | blocker | `useIsFocused` throws in stories, which have no navigator | fixed | the navigation context is read as one that may be absent, as `useReveal` does
- #P22 | reader, grounding | design.md:178 | major | `useStep` keeps the last take, so a later level change without a press steps again | fixed | `drop` in task 2.3, called once the level has changed; check in task 5.1
- #P23 | reader, grounding | design.md:198 | major | following `query` can write an older text over typed letters | fixed | the picker writes only a text the field did not report itself; fast typing is checked in task 5.5
- #P24 | reader | design.md:203 | apply-note | the link's home is outside `x-paths`; #1995 is not told to delete it | fixed | the link is in `app/(tabs)/profile/debug.tsx`; task 7.3 names it
- #P25 | reader | design.md:195 | apply-note | the iOS search bar's ref is not a `SearchFieldRef` | fixed | wrapped with `useImperativeHandle`, as `SearchRow.tsx` does
- #P26 | reader, grounding | design.md:132 | apply-note | `keyOf` overlaps `markerKey`; `Crumb` has no shape; the design still says landmark | fixed | `keyOf` builds on `markerKey`, `Crumb` is written down, the last crumb's label says where one is
