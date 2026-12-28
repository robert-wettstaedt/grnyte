# Plan review

Status: clean (2026-12-28, by convergence)

## Round 1, snapshot 42b112fe1

**What this proposes** (reader): A form field for a route's tags in the native app. `TagsField` is a row showing the chosen tags, comma-joined, and it opens `TagsPage`, where each tag has a checkmark. A tap changes the form at once and back keeps it, with no "Done". Tags the region has dropped but the stored route still carries stay in the list. The list itself (`TagSection`) replaces the map filter's `TagList`. On Android, the filter's tag and climber rows get Material's checkbox. No screen uses the field until #1734.

**How the existing system works** (reader): `PageField` is a form row with a label, up to three lines of text, a note and an arrow, and it opens a page. The map filter's `TagList` and `ClimberList` draw their rows with a `selectable` helper, and `TagList` is tied to the filter's draft. `FormBody` is a form page's ground: a SwiftUI `Form` on iOS, a React Native scroll view on Android. The filter's pages use `SheetForm` instead. The web shows the region's tags in stored order, then the route's tags that the region no longer has. There, such a tag disappears as soon as it is taken off.

Claims: 24 checked, 23 hold, none contradicted. The checkbox's own motion and its reduced form cannot be read from the source; task 4.4 records them.

| #   | Raised by         | Where                     | Severity   | Claim                                                               | Status   | Reason                                                                                       |
| --- | ----------------- | ------------------------- | ---------- | ------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------- |
| P1  | reader, grounding | design.md, `offeredTags`  | major      | A tag chosen before the region removes it is missing from the page  | fixed    | The form's value is offered too; test in 1.1                                                 |
| P2  | reader, grounding | design.md, tasks.md 3.3   | major      | The exception to "until Done" is written down before it is approved | fixed    | No exception any more: the page follows the rule, as Apple's Calendar does                   |
| P3  | grounding         | tasks.md                  | major      | No task marks its files as create or modify                         | fixed    | Marked                                                                                       |
| P4  | reader, grounding | design.md, `selectable`   | apply-note | `toggleRow.android.tsx` already has the checkbox row                | fixed    | Named                                                                                        |
| P5  | reader, grounding | design.md, `TagSection`   | apply-note | `forms/` would import from `map/`                                   | fixed    | `selectable` moves                                                                           |
| P6  | reader, grounding | `forms/fields/`           | apply-note | Ten subfolders, seven allowed                                       | rejected | Older than this change; a field has its own folder there (`apps/native/AGENTS.md`, "Layout") |
| P7  | reader            | design.md                 | apply-note | The comparison with the web is incomplete                           | fixed    | Section added                                                                                |
| P8  | grounding         | tasks.md 2.2, proposal.md | apply-note | No system named in 2.2, no line on reads and writes                 | fixed    | Added                                                                                        |

## Round 2, snapshot 301b190a0

**What this proposes** (reader): The native app gets a form field for a route's tags. `TagsField` is a `PageField` row that shows the chosen tags joined by commas. It opens `TagsStep`, a `FormScreen` page where each tag has a checkmark. The page keeps its own choice until "Done", and asks before a changed choice is dropped. Tags the region has removed stay listed while the stored route or the form's value still has them. The list (`TagSection`) replaces the map filter's `TagList`. `selectable` moves to `forms/fields/tags/` and gets Material's checkbox on Android, which also changes the filter's climber rows. No screen uses the field before #1734.

**How the existing system works** (reader): `PageField` is a form row with a label, up to three lines of text, a note and an arrow. `TextStep` is the existing page that edits one value: it holds the value until Done and guards the way out with `useLeaveGuard`. `FormBody` is a form's ground: a SwiftUI `Form` on iOS, a React Native scroll view on Android. The map filter's pages use `SheetForm` instead, and each tap there changes a draft that the sheet's button applies. The web shows the region's tags in stored order, then the route's removed ones, and a removed tag disappears once it is taken off.

Round 1's fixes confirmed by both, P6's rejection accepted. 14 of 15 new claims hold, Apple's Calendar was seen on a simulator by the author.

| #   | Raised by         | Where                    | Severity   | Claim                                                     | Status | Reason                               |
| --- | ----------------- | ------------------------ | ---------- | --------------------------------------------------------- | ------ | ------------------------------------ |
| P9  | reader, grounding | tasks.md 3.3             | major      | Nothing imports `TagsStep`, so `lint:unused` fails        | fixed  | It comes with #1734, as both propose |
| P10 | reader            | design.md, `offeredTags` | apply-note | A tag chosen on the page and then removed leaves the list | fixed  | Those chosen now are listed too      |
| P11 | reader            | design.md, `sameTags`    | apply-note | Repeats the web's private `sameSet`                       | fixed  | Not needed: both sides are sorted    |
| P12 | reader            | tasks.md 2.2             | apply-note | Stories with `SheetForm` would import from `map/`         | fixed  | Expo UI's own `Host`                 |
| P13 | reader, grounding | design.md                | apply-note | Nobody draws "Tap all that fit"                           | fixed  | The form's `subtitle`                |

Subtracted before building: `TagList`, its stories, and the planned `offeredTags`, `sameTags` and `TagsStep`.
