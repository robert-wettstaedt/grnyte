# Plan review

Status: clean (2027-01-01)

## Round 1, snapshot a9c0305a90e19c73e48727f5326ce8e4d18520ab

### Paraphrases

**What this proposes.** The root `AGENTS.md`, the web and shared package files and six skills are checked statement by statement. Whatever is outdated, duplicated or already enforced elsewhere is removed, so that each rule stands in one place (the table in `design.md`). Two reference files are split out: `grnyte-verify-native/simulator.md` and `grnyte-verify/secure-context.md`. The `add-i18n-keys` skill is deleted. Three corrections are deliberate: Android is checked on the real phone and never on an emulator, the TalkBack steps are fixed, and the root file says when a plan waits for a "start". A fate table kept outside the repo, plus a reviewer who does not see it, is meant to catch lost rules.

**How the existing system works, per this plan.** The root file is always loaded. Skills load when used, and `.claude/rules/` files load only when a matching file is read. `apps/native/AGENTS.md` does not load by itself (#1962). The same rules now stand in several of these files, and the root's "stop until start" contradicts `start-issue`, which goes on after a clean plan review. Scripts, code comments and other instructions point to certain headings and step numbers, so those must stay.

### Claims

All claims about existing files hold, except that `add-i18n-keys` repeats the root's line but for one rule (#P1), and that the root already says all of what the copies say (#P4).

## Round 2, snapshot b9fa8b79d3a1338a3c4ec1a8eea40c13f1b8d664

Clean: both reviewers confirm every fixed row. Four new apply-notes, all written into the plan: the i18n rules in task 1.6, "unmarked" open boxes, the phone line of `start-issue`, and where a working `hid` file comes from (the skill names it).

## Findings

| #   | raised by         | where                      | severity   | claim                                                                                      | status                                                 |
| --- | ----------------- | -------------------------- | ---------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| P1  | reader, grounding | design.md, `add-i18n-keys` | blocker    | the skill holds more rules of its own than one                                             | fixed: each statement has a fate                       |
| P2  | reader, grounding | proposal.md, tasks.md 1.2  | major      | without an emulator, the phone rule and the tablet and foldable axes contradict each other | decided by the owner, in "Android without an emulator" |
| P3  | reader, grounding | tasks.md 1.6               | major      | the check cannot pass, other changes name the skill                                        | fixed: excludes `openspec/changes/`                    |
| P4  | reader, grounding | design.md, table           | apply-note | keepers lack what only the copies say                                                      | fixed: listed under the table                          |
| P5  | reader            | design.md, table           | apply-note | a session with only the skill misses the native file's rules                               | fixed: the skill orders to read it                     |
| P6  | reader            | design.md, go-ahead        | apply-note | `/start-issue` may also stop after planning                                                | fixed                                                  |
| P7  | reader            | tasks.md 1.6               | apply-note | the sandbox may not delete the link                                                        | fixed: named in the task                               |
| P8  | grounding         | tasks.md 2.3               | apply-note | prettier skips `.agents/`, the cleanup test reads no Markdown                              | fixed                                                  |
| P9  | grounding         | design.md, pointers        | apply-note | the list of pointers is incomplete                                                         | fixed                                                  |
| P10 | grounding         | tasks.md 1.2               | apply-note | the touchscreen recipe and what `cleanup.sh` sends to are not named                        | fixed                                                  |
| P11 | grounding         | tasks.md 1.1, 2.2          | apply-note | "the table" means two things, and no task makes the second                                 | fixed: task 1.0                                        |
