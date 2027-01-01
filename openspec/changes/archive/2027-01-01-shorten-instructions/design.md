# Design

## One place per rule

| Rule                                                | Stays in                              | Leaves                                                                |
| --------------------------------------------------- | ------------------------------------- | --------------------------------------------------------------------- |
| Creating an issue, the `waiting-for-upstream` label | root, "Gates"                         | root, "Record found work" and the dependency line; `start-issue`      |
| Look first, hand back whole                         | root, "Gates"                         | `start-issue` steps 8 and 9 (step 5 keeps what goes into `design.md`) |
| Go on without a go-ahead after a clean plan review  | `start-issue`, one step               | its second copy                                                       |
| What counts as a module, at most 7 per folder       | root; `apps/web` keeps its exemptions | `packages/shared`, `scaffold-entity`                                  |
| Type check beside a running dev server              | `apps/web/AGENTS.md`                  | `grnyte-verify`, `schema-change`, `scaffold-entity`, `add-i18n-keys`  |
| i18n keys                                           | root                                  | `add-i18n-keys`                                                       |
| A new table goes on `regionTables`                  | `scaffold-entity`                     | `schema-change` (`tenancy.test.ts` fails without it)                  |
| A defaulted column is nullable in the row type      | `schema-change`                       | `scaffold-entity`                                                     |
| `idb`, `hinge`, `simctl`, DeviceHub                 | `grnyte-verify-native/simulator.md`   | root "Environment", `grnyte-verify`, `grnyte-verify-native`           |
| Env in a worktree                                   | `apps/native/AGENTS.md`               | `grnyte-verify-native`                                                |
| Metro port and `adb reverse`                        | `grnyte-verify-native`                | nothing: `apps/native/AGENTS.md` no longer has it since #1960         |
| Guidelines first, native first, story first         | `apps/native/AGENTS.md`               | `grnyte-verify-native`                                                |
| Close the browser pages                             | root                                  | `grnyte-verify`, which keeps what a locked browser means              |
| Query the dev database through the container        | `grnyte-verify`                       | `schema-change`                                                       |

The root file is always loaded, so a rule that any session can break stays there. A rule that only the user of one
skill can break stays in that skill.

Before a copy goes, its keeper takes over what only the copy says:

- Root, modules: a source file with its tests, stories and fixtures is one module, a subfolder is one.
- Root, i18n: every text a user sees or hears is a key, aria-labels included, with a real translation in each language; look for an existing key first.
- Root, "No desktop permissions": points to `simulator.md` in place of "the CLI tools below".
- `simulator.md`: `hinge`'s install command, the `idb` companion with `--only simulator`, points against pixels, and that
  DeviceHub has no command line. The line about `expo start` is no simulator rule and stays in the root.
- The dependency line keeps the check of labelled issues and its result in the pull request; only its label sentence goes.
- `start-issue` keeps what the gates do not say: when a turn may end, that feedback not built here becomes an issue, and
  that the user has answered the first screenshot or the when-I'm-away rule applies.
- `grnyte-verify-native` opens with the order to read `apps/native/AGENTS.md`, which does not load by itself (#1962).

## The contradiction about a go-ahead

Answering questions is never a go-ahead. Outside `/start-issue`, a session writes the plan and waits once for an
explicit "start". `/start-issue` is that "start": it goes on after a clean plan review, unless the user asked to stop
after planning. A plan that waits for its go-ahead, in either case, is the only one handed back with unmarked open boxes.

## Android without an emulator

The owner agreed to these on 2027-01-01:

- **When the phone is used:** for the first look at visible UI, and for the whole matrix after the clean review. Today's
  "once, after the code review is clean" would leave no Android screenshot for "Look first".
- **Tablet:** the phone with a tablet's window (`wm size`, `wm density`). `phone.sh` saves and restores both.
- **Foldable postures:** on the iPhone Duo only, named as not checked on Android in the hand-back.

## What stays in `apps/web/AGENTS.md`

The issue names four rules that could move to `.claude/rules/`. They stay, shortened: a rule file loads only when a
matching file is read, and each of the four can be broken from a file that no such path would match (any layout, any
write to `regions`, any page that opens a dialog, a version in `deployment/`). Comments in code and in `deployment/`
name `AGENTS.md` as the place of three of them.

## Sections other files name

These headings and phrases stay, because scripts, comments or other instructions point to them: "Worktrees and
parallel agents" and "Stay inside the change's `x-paths`" in the root file; "Cleaning up", "Build and run", "The shared
phone", "Errors and warnings" and "Screen readers" in `grnyte-verify-native`; steps 7 and 9 of `start-issue`, which
`review-loop` returns to.

Comments also rely on the root's rules about `/api/app/v1` shapes and `*-PLAN.md` files, and `review-loop` and
`openspec/config.yaml` on its hand-back checks and module rules, and on the web rules about transitions, layout shift
and page chrome. Those rules stay. "Cleaning up" keeps the two sandbox settings that `cleanup.sh` sends its reader there
for, and the exit codes of `pgrep`, which it does not print.

## `add-i18n-keys`

| Statement                                                                 | Fate                                                                   |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Both locales, naming, sorting, no em-dashes                               | removed: in the root's line                                            |
| No hard-coded text, aria-labels are keys, a real translation, reuse first | moves to the root's line                                               |
| Where `m` is imported from, how to use it                                 | removed: every component shows it, and the native app's file says it   |
| `npm run machine-translate`                                               | removed: a script in `package.json`, and a session writes the German   |
| A missing key fails the type check                                        | removed: the check says so; a key in one file only fails `key.test.ts` |

## How a lost rule is found

A fate table outside the repo lists every old statement with its fate: kept, shortened, moved, or removed with the reason. A
reviewer gets the old and the new text without the table, compares statement by statement and reads each skill cold.
Each loss it reports is checked against the fate table, and is restored unless the recorded reason holds.
