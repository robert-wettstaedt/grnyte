# Plan review

Status: clean

## Rounds

### Round 1, snapshot `be4905343fd35f1f5dea89516aa15ffdad9c2d03`

**What this proposes** (reader): A trial of two scripts for checking the native app. `check-sheet.mjs` opens one Storybook
story or link in 16 variants (iPhone and Android, English and German, portrait and landscape, light and dark). It puts the
screenshots on one labelled sheet. `phone-tap.mjs` taps an Android control by its text and prints the resulting screen as
text in the same call. Two fresh `drive-reviewer` runs then check `ActionRow` / `Block` with four seeded faults, one by hand
and one with the scripts. Faults found and weighted token usage lead to keep, change or drop on #1955. On drop, the scripts
are deleted.

**How the existing system works, per this plan** (reader): `/grnyte-verify-native` lists commands per platform, but nothing
in the repo runs them together. Each setting, screenshot and look is its own request, and the pictures stay in the context.
`phone.sh take` and `return` save and restore the shared phone's settings. The on-device Storybook opens a story by link and
names it in its bar. `sharp` belongs to the web app, and `splash.mjs` already borrows it. The iOS simulator tool can already
return the screen as text (`read_screen`).

Claims (grounding): all checked claims hold except #P1. Not checked: `simctl openurl`, how Maestro behaves, and the numbers
taken from session transcripts.

### Round 2, snapshot `da28a9c56fbe6120ba59908c47fe0925fb3048a5`

**What this proposes** (reader): A trial of two scripts. `check-sheet.mjs` photographs one story or link in 16 variants
(platform, language, orientation, appearance) and tiles them on one labelled sheet. `phone-tap.mjs` taps an Android control
by its text and prints the resulting screen as text. One run by hand and one with the scripts, on `ActionRow` with four
seeded faults, are compared on faults found and weighted usage. Thresholds set beforehand lead to keep, change or drop, and
the user decides. No product code or skill rules change.

**How the existing system works, per this plan** (reader): `/grnyte-verify-native` lists commands per platform, but nothing
in the repo runs them together. `phone.sh take` and `return` save and restore the phone's settings, except the app
language, and leave a state file naming the holding checkout. The on-device Storybook opens a story by link and names it in
its bar. `sharp` comes from the web app, and `splash.mjs` already borrows it. The iOS simulator tool can already return the
screen after a tap; Android has no equivalent.

#P1 to #P7 confirmed. Convergence stop: the two open majors sit on round 1's fixes and became apply notes.

## Findings

| #    | raised by         | file:line           | severity   | claim                                                    | status     | reason/evidence                                                                            |
| ---- | ----------------- | ------------------- | ---------- | -------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| #P1  | grounding, reader | design.md:8         | blocker    | `phone.sh` does not save the app language                | fixed      | script reads and restores it                                                               |
| #P2  | reader            | design.md:29-34     | major      | a language that never arrived is not noticed             | fixed      | `--words`, and checks in 1.3 and 1.4                                                       |
| #P3  | reader            | tasks.md:8,13,18,19 | major      | the shared phone's rules are missing                     | fixed      | section The shared phone, state file check, tasks 1.4 and 3.3; emulator not used           |
| #P4  | reader            | design.md:42-68     | major      | the comparison says nothing about `phone-tap`            | fixed      | one tap in both briefs, counted apart; it stays because #1955 names it                     |
| #P5  | grounding         | tasks.md:13         | apply-note | "Save" is labelled "Favorite"                            | fixed      |                                                                                            |
| #P6  | grounding         | tasks.md:24         | apply-note | typecheck left out without a reason                      | fixed      |                                                                                            |
| #P7  | reader            | tasks.md:17         | apply-note | the earlier check is counted twice                       | fixed      |                                                                                            |
| #P8  | grounding         | design.md:32        | major      | a lost link leaves another story with the same word open | apply-note | 1.3                                                                                        |
| #P9  | reader            | design.md:27        | blocker    | `adb` started by `node` may see no phone                 | rejected   | tried: a node script lists the phone with `adb` and the simulators with `simctl` and `idb` |
| #P10 | reader            | tasks.md:20         | major      | the phone goes back before extra faults are checked      | apply-note | 3.3                                                                                        |
| #P11 | both              | design.md:33        | apply-note | the old word right after a switch is no error yet        | apply-note | 1.3                                                                                        |
| #P12 | reader            | design.md:69        | apply-note | thresholds unclear for the tap step                      | apply-note | 3.4                                                                                        |
| #P13 | reader            | tasks.md:20         | apply-note | the run by hand may leave German set                     | apply-note | 3.3                                                                                        |
| #P14 | grounding         | design.md:33        | apply-note | a story may keep its old language on Android             | apply-note | 1.4                                                                                        |
