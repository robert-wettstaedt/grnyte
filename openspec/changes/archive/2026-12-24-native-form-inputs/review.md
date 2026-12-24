# Review

Status: clean

Clean on 2026-12-24 after round 2. After that the maintainer decided on the grade's chip, the optional date and
Android's top bar, and the sign-in pages (#1488) landed. Round 3 reviewed the plan as fitted to them and found no
blocker. Its majors sit on what changed since round 2 and name code to reuse, folders, an icon and wording. They are
fixed, and the loop stops there by its convergence rule, without a fourth round.

- Round 1: `6ac9921d8035e15116bf386c318f1a35df66a8c2`, reader and grounding.
- Round 2: `ed9a5a74e2bd8f28a8110ef13869f1db2a809361`, a new reader and grounding. No blocker, no major, P1 to P14
  confirmed.
- Round 3: `b564bb31c0ad601d66870db01d467671bb777c56`, a new reader and grounding.

## Paraphrases

Round 1, reader:

> **What this proposes.** The native app's forms get five more inputs beside `TextField`: number (typed, with minus/plus
> when a step is given), choice (the grade included), date, 1 to 3 star rating, and on/off. Each uses the platform's own
> control and shares the label, the "Optional"/hint/error last line and the required/refusal check. That check is
> widened from text to any value. `forms/fields/` is split into `check/`, `group/`, `typed/` and `tapped/`, one message
> (`form_choose`) is added, and the temporary sample form shows everything. The real forms and storing the values stay
> with #1319.
>
> **How the existing system works, per this plan.** A form holds its values, and a field draws from them. `FieldGroup`
> joins fields, and on Android gives each its corner shape. `useField` and `fieldNote` decide what stands on the last
> line: required, a server refusal until the value changes, or "Optional" plus the hint. The first failing field takes
> the focus. If the focus has not arrived after a second, a dialog names the field. Today only `TextField` exists, and
> its emptiness test sits inside `fieldNote`.

Round 2, reader:

> **What this proposes.** The native app's forms get five fields beside `TextField`: a typed number, with minus and plus
> where the form gives a step; a choice from a menu, which the grade uses too; a day that is always filled; one to three
> stars; on/off. Each uses the platform's own control and keeps the shared last line ("Optional", hint or error) and the
> shared required/refusal check, which widens from text to any value. `forms/fields/` splits into `check/`, `group/`,
> `typed/` and `tapped/`. The map filter's menu and `ChoiceField` share one options module. One message, `form_choose`,
> is added. The look is tried with throwaway rows and shown to the maintainer before the fields are built. The real
> forms and storing the values stay with #1319.
>
> **How the existing system works, per this plan.** A form holds its values and the fields draw from them. `FieldGroup`
> joins fields. `useField` and `fieldNote` decide the last line: required, a server refusal until the value changes, or
> "Optional" plus the hint. The first failing field gets the focus, and if that has not arrived after a second, a dialog
> names the field. Today only `TextField` exists, and the test for empty text sits in `fieldNote`. The map filter
> already has a menu row and an on/off row, but they apply at once and carry no "Optional", hint or error.

Round 3, reader:

> **What this proposes.** The native forms get six more fields: number, menu, grade, date, rating and on/off. Each uses
> the system's own controls and shares the label, the last line and the required/refusal check, which widens to any value.
> The grade is the web's colored chip that opens a menu, with minus and plus beside it. Android's top bar gets a round
> cross, a round back arrow and a filled action. The real forms and storing the values stay with #1319.
>
> **How the existing system works, per this plan.** A form holds its values, and fields draw from them inside a
> `FieldGroup`. `useField` and `fieldNote` decide the last line and give the first failing field the focus, or a dialog
> names it. The map filter has a menu row and an on/off row, which apply at once and have no hint or error.

## Claims

Round 1, grounding: 36 of 41 claims about existing code hold at the snapshot. Contradicted: Android's `max` as a UTC day
(P1), the English rating example (P2). Missing: a name "Decrease temperature" (P7), the path `check/fieldNote.ts` (P5).
Not provable by reading: that Android's number keyboard has a minus (P10), that the iPhone's menu opens at the chosen
item.

Round 2, grounding: every new claim in the diff holds.

## Findings

Lines are those of the round that raised the finding: P1 to P14 round 1, P15 to P20 round 2.

| #   | raised by | file:line        | severity   | claim                                                                           | status     | reason                                                  |
| --- | --------- | ---------------- | ---------- | ------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------- |
| P1  | both      | design.md:107    | blocker    | Android reads the date limit in local time: a UTC `max` locks today west of UTC | fixed      | `max` as local noon; 6.2 and 6.3 check it               |
| P2  | both      | design.md:113    | blocker    | The English example is not the message's text                                   | fixed      | example corrected                                       |
| P3  | both      | tasks.md:21, 34  | major      | Screenshots of every field come before the fields                               | fixed      | section 3 tries throwaway rows, before the fields       |
| P4  | grounding | tasks.md:22-41   | major      | Field tasks name no check                                                       | fixed      | "Every state" and when a field is done stand at the top |
| P5  | both      | tasks.md:7       | major      | No create or modify; `check/` used before it exists                             | fixed      | folders come first, files marked                        |
| P6  | both      | design.md:84-124 | major      | The map filter's picker and toggle rows are not named                           | fixed      | "What exists already", task 2.2                         |
| P7  | both      | design.md:130    | apply-note | Names of minus and plus exist under other words                                 | fixed      | keys named                                              |
| P8  | both      | tasks.md:18      | apply-note | `FieldRow` needs a story                                                        | fixed      | task 4.2                                                |
| P9  | both      | design.md:95     | apply-note | `scaleRungs` needs `current`                                                    | fixed      | design and task 4.3                                     |
| P10 | grounding | design.md:63, 71 | apply-note | The stepper takes whole numbers only; Android's minus key is unproven           | fixed      | `step` or `decimals`; task 6.3                          |
| P11 | grounding | design.md:118    | apply-note | Android's `semantics` has no "selected"                                         | fixed      | `selectable` named                                      |
| P12 | reader    | design.md:63     | apply-note | A stored temperature needs rounding when it is read                             | fixed      | stated                                                  |
| P13 | reader    | proposal.md:21   | apply-note | Differences from the web are incomplete                                         | fixed      | three added                                             |
| P14 | reader    | design.md:29, 56 | apply-note | References a reader cannot follow                                               | fixed      | reworded                                                |
| P15 | reader    | tasks.md:35      | apply-note | `FieldRow`'s story would fail on Android                                        | apply-note | task 4.2                                                |
| P16 | reader    | design.md:51     | apply-note | `toggleRow` takes no accessibility hint                                         | apply-note | task 4.10                                               |
| P17 | reader    | design.md:137    | apply-note | `selectable` on an icon button nests two targets                                | apply-note | task 4.9                                                |
| P18 | reader    | design.md:58     | apply-note | A rating's hint and its meaning want the same line                              | apply-note | task 4.8                                                |
| P19 | reader    | design.md:86     | apply-note | Android's minus key is checked late, without a fallback                         | apply-note | task 3.2                                                |
| P20 | reader    | design.md:111    | apply-note | "V rung" is not explained                                                       | apply-note | task 4.3                                                |
| P21 | both      | proposal.md:21   | major      | "On every page" leaves out the tabs' pages                                      | fixed      | task 7.3 adds them                                      |
| P22 | reader    | design.md:74     | major      | `useHeldValue` exists as `useLater`                                             | fixed      | reused, task 2.5                                        |
| P23 | reader    | tasks.md:88      | major      | The filled action exists as `FormButton`                                        | fixed      | extended, task 7.4                                      |
| P24 | grounding | design.md:68     | major      | `fields/` ends with nine modules                                                | fixed      | `group/` and `choice/`                                  |
| P25 | grounding | design.md:157    | major      | Expo UI draws no dashes on Android                                              | fixed      | task 3.2 tries a view, else a plain line                |
| P26 | grounding | design.md:179    | major      | There is no calendar icon, and its file is outside `x-paths`                    | fixed      | task 4.7, `x-paths`                                     |
| P27 | both      | tasks.md:88      | apply-note | `add-native-app/design.md` keeps the old text                                   | fixed      | tasks 7.4 and 8.5, `x-paths`                            |
| P28 | reader    | design.md:115    | apply-note | `NumberField` has no placeholder                                                | fixed      | added                                                   |
| P29 | reader    | tasks.md:69      | apply-note | `StepButtons` has no story                                                      | fixed      | task 5.3                                                |
| P30 | both      | proposal.md      | apply-note | The empty grade differs from the web                                            | fixed      | listed                                                  |
| P31 | grounding | design.md:179    | apply-note | How a read-only field opens its dialog is open                                  | fixed      | task 3.2                                                |
| P32 | grounding | tasks.md:33      | apply-note | A menu's pick may not be reported                                               | fixed      | task 3.1                                                |
