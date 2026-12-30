# Plan review

Status: clean, 2026-12-30

## Round 1

Snapshot `ea699ee2061a12a9cedb466f1449f44731adfe51`. Reader and grounding.

**What this proposes** (reader): When a sheet or a question dialog opens over a native form, the app first closes the keyboard with React Native's
`Keyboard.dismiss()`. No text field then keeps the focus behind it, so the form does not scroll back to that field: on Android while the sheet
opens, on iOS when it closes. The keyboard stays closed afterwards, and a tap on the field brings it back. The call goes into three shared places
(`show` in `useSheet`, the opening effect of `Sheet`, and `confirm`), and `useLeaveGuard` loses its own copy. The Android system question for
location access is measured first and fixed only if it shows the fault.

**How the existing system works, per this plan** (reader): Grade, rating, number and optional date rows share `useSheet` for their open state. "How
to rate" uses the separate `ui/sheet/Sheet`, and questions go through `confirm`, notices through `notify`. The text fields are Compose and SwiftUI
fields that Expo UI registers with React Native, so `Keyboard.dismiss()` reaches them; saving a form already uses it. On Android the sheet's window
takes the window focus while the field keeps its own. Compose then asks for the field to be on screen, and React Native's scroll view follows. On
both systems the field that kept the focus gets the keyboard back when the sheet is gone.

Claims: 26 checked. Two contradicted (P1, P2), one not supported (P4), one incomplete (P8), the measurements not checkable, the rest hold.

## Round 2

Snapshot `d8b1facccca2add2a1da19587e061f5aef9ef862`. A fresh reader and the same grounding reviewer. P1 and P3 to P10 confirmed.

**What this proposes** (reader): Before a field's sheet, any `Sheet` or a `confirm` question opens over a native form, the app closes the keyboard
with React Native's `Keyboard.dismiss()`. No text field then keeps the focus behind it, so the form stays where it is while the sheet opens and
after it closes, and the keyboard stays closed. The call goes into three shared places: `show` in `useSheet.ts`, the opening effect of `Sheet.tsx`,
and `confirm`. `useLeaveGuard` loses its own copy. The system's two location windows on Android are measured first, and `useCurrentSpot.ts` changes
only if one shows the fault.

**How the existing system works, per this plan** (reader): Grade, rating, number and optional date share `useSheet`. "How to rate" uses
`ui/sheet/Sheet`, questions go through `confirm`, and OK-only notices through `notify`. Text fields are Compose and SwiftUI fields that Expo UI
registers with React Native, so `Keyboard.dismiss()` reaches them, as it already does on a save. On Android the sheet's window takes the window
focus while the field keeps its own. Compose then asks for the field to be on screen, and React Native's scroll view follows. On both systems the
field that kept the focus gets the keyboard back when the sheet is gone, which is what scrolls the iPhone's form.

## Round 3

Snapshot `885f0a15fccd171f6bf87ecc4ac9b4d40aa8e3af`. The reader and the grounding reviewer of round 2, as only three sentences and two table rows
changed. Clean: P11 to P14 confirmed, and the reader's paraphrases still hold.

Subtract first: the only code to remove is the line in `useLeaveGuard.ts` (2.2). Test first: 1.1 and 2.1.

## Findings

| #   | Raised by | Where                | Severity   | Claim                                                            | Status | Reason                                                             |
| --- | --------- | -------------------- | ---------- | ---------------------------------------------------------------- | ------ | ------------------------------------------------------------------ |
| P1  | both      | proposal, Non-goals  | blocker    | No notice says that a code was sent again                        | fixed  | The true reason stands there now, and the test of `notify` is gone |
| P2  | grounding | proposal, design     | blocker    | Sheets that are routes pass through none of the three places     | fixed  | Wording narrowed, routes named as a non-goal                       |
| P3  | both      | tasks 3.1, 3.2       | major      | Number, menu and dates share no form with a text field           | fixed  | Each row names its form or story, the optional date is dropped     |
| P4  | both      | proposal, design     | major      | The required date on the iPhone was not measured                 | fixed  | Said so, and 3.2 checks it                                         |
| P5  | grounding | spec                 | major      | The system's own question would break the requirement            | fixed  | Limited to the app's own sheets and dialogs                        |
| P6  | reader    | task 2.3             | major      | The window that switches the location on is not measured         | fixed  | 2.3 measures both                                                  |
| P7  | reader    | design               | major      | The update notice is a window too                                | fixed  | Temporary, named as a non-goal                                     |
| P8  | grounding | design, options      | apply-note | `scrollsChildToFocus` is missing                                 | fixed  | In the table as rejected                                           |
| P9  | reader    | task 3.4             | apply-note | `ui/README.md` describes `Sheet` and `confirm`                   | fixed  | In 3.4 and in `x-paths`                                            |
| P10 | reader    | design, tasks        | apply-note | No table of guideline pages, no screen reader pass               | fixed  | Both added                                                         |
| P11 | both      | proposal, Non-goals  | blocker    | The search field of Explore is on a page that opens such a route | fixed  | "a page of a form"                                                 |
| P12 | both      | design, measurements | blocker    | The story asks no question                                       | fixed  | The row was added for the measurement only, and the design says so |
| P13 | both      | task 3.1             | major      | No task looks at a question on Android                           | fixed  | In 3.1                                                             |
| P14 | reader    | design, guidelines   | apply-note | No page on dialogs                                               | fixed  | Two added                                                          |
