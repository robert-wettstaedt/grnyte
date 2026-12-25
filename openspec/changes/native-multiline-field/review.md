# Review

Status: clean (2026-12-25)

## Round 1

Snapshot `c0ca300af`, base `ad791cd56`. Reviewers: reader, grounding.

**What this proposes** (reader). The native forms' `TextField` gets a `multiline` prop: three lines high when empty, growing to 12 lines (fewer with large text, 3 in a compact window), then scrolling inside, with the return key adding a line. While typing, the form's page keeps the line being typed above the keyboard: on iPhone through a new local Swift module `modules/caret` that scrolls to the caret, on Android through a context `FormBody` offers and the field calls. It ships the field with stories only; no screen uses it yet, and markdown and counters are out.

**How the existing system works, per this plan** (reader). `TextField` is a one-line field with a file per platform (SwiftUI on iPhone, Material on Android, through Expo UI) that shares label, last line, error and focus through `useField`. A form's page is a SwiftUI `Form` on iPhone, which scrolls to a field when it takes the focus but not as it grows, and a React Native `ScrollView` in `FormBody` on Android. There is no component test runner; stories and devices are the check, and only pure helpers are tested in Node.

**Claims** (grounding). One contradicted (P1), none missing. All claims about Expo UI, React Native and the forms' code hold. How the systems behave on a device (the page not following, the return key, the turn) is left to tasks 3 and 4.

## Round 2

Snapshot `2e4762fe3`. Reviewers: a fresh reader, grounding. Every row marked `fixed` confirmed, no blocker, no major, two apply notes. Subtraction and test-first passes are folded in: nothing to remove, `lineRange` is the one testable rule.

**What this proposes** (reader). The forms' `TextField` gets a `multiline` option for `kind` `text`: it starts at 3 lines, grows to 12, then scrolls inside, and the return key inserts a new line. A compact window keeps it at 3 lines and large text lowers both limits. The form page also scrolls so that the line being typed stays above the keyboard: on iPhone through a small local native module, `modules/caret`, on Android through a context that `FormBody` offers. Stories, device checks and an AGENTS.md note complete it; no screen uses the field yet, and Markdown and counters are out of scope.

**How the existing system works, per this plan** (reader). `TextField` is a one-line form field with an iOS (SwiftUI) and an Android (Material) file, sharing label, note ("Optional", hint or error), error, focus and `useField`. On iPhone the page is a SwiftUI `Form`, which scrolls to a field when it takes the focus but not as the field grows; on Android `FormBody` is a React Native `ScrollView`, which does not follow a growing field either. The return key normally runs `onSubmit`/an `imeAction`, with `next` naming the following field. The app has no component test runner, so only pure helpers are unit tested and the rest is checked through stories and devices.

## Changed while building

On the phone the page above the keyboard turned out too low for three lines in landscape, and a field taller than the page hid the line being typed. So Android shows one line in a low window, and the page follows the field's lower edge instead of keeping its first line in sight (this replaces part of #P5). The code review covers both.

## Findings

| #    | raised by         | file:line                           | severity   | claim                                                                                                         | status     | reason/evidence                                                                                   |
| ---- | ----------------- | ----------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------- |
| #P1  | grounding         | proposal.md:23                      | blocker    | "No text of a form has a limit" is wrong: the username has one                                                | fixed      | Says now that notes and descriptions have none                                                    |
| #P2  | grounding         | tasks.md:21                         | major      | No closing sweep of static checks                                                                             | fixed      | Task 4.4                                                                                          |
| #P3  | grounding, reader | tasks.md:3, :11, :17, :19           | major      | New and existing files not told apart; `modules/caret` is not under `src/`                                    | fixed      | Create or modify in each task, path named                                                         |
| #P4  | grounding, reader | design.md:63                        | apply-note | The line rule has no test                                                                                     | fixed      | `lineRange` with its test                                                                         |
| #P5  | reader            | design.md:30, :43; tasks.md:19, :24 | major      | With large text in landscape three lines do not fit above the keyboard, and Android would hide the first line | fixed      | Large text lowers the lines to one, Android keeps the first line in sight, checked in 3.1 and 3.2 |
| #P6  | reader            | design.md:55, :59                   | major      | The page still glides on iPhone with reduced motion                                                           | fixed      | The module jumps then                                                                             |
| #P7  | reader            | tasks.md:26                         | apply-note | Two facts in the app's AGENTS.md become incomplete                                                            | fixed      | Corrected, named in 4.3                                                                           |
| #P8  | reader            | tasks.md:24                         | apply-note | No foldable in 4.2                                                                                            | fixed      | Added                                                                                             |
| #P9  | reader            | design.md:23                        | apply-note | `multiline` with another `kind` is not defined                                                                | fixed      | For `text` only                                                                                   |
| #P10 | reader            | design.md:19                        | apply-note | "Last line" reads as the last line of text                                                                    | fixed      | Called the note now                                                                               |
| #P11 | reader, grounding | design.md:31                        | apply-note | "Divides both limits" is ambiguous                                                                            | apply-note | Under task 2.1                                                                                    |
| #P12 | reader            | tasks.md:26                         | apply-note | Nothing named for the moment the keyboard opens on Android                                                    | apply-note | Under task 3.2                                                                                    |
