# Plan review

Status: clean (2026-12-31)

## Round 1, snapshot 0d44ec29a1ca7ff42fae28a4e5c33b0b069fc3b4

### Paraphrases

**What this proposes.** `apps/native/AGENTS.md` (523 lines, 53 KB) is audited statement by statement. A statement goes if it is stale, said elsewhere, enforced by code, a test or lint, or would not change what a session does. What holds for one area moves into eleven files under `apps/native/.claude/rules/`, each with `paths:` globs. `AGENTS.md` keeps the app-wide rules, a one-line-per-folder layout and a list of the rule files with when to open each by hand. No rule changes meaning and no product code is touched. The proof is a blind old/new comparison plus a fresh agent that notes which rule files load.

**How the existing system works, per this plan.** A nested `.claude/rules/*.md` file loads when a file matching its `paths:` is read, with paths relative to the app folder, as `apps/web` already does. `apps/native/AGENTS.md` does not load by itself: the root `AGENTS.md` tells a session to read it, so nearly every native session carries all of it. A rule that must be known before a matching file is read therefore cannot live in a rule file.

### Claims

All claims about existing files hold, except one: the root `AGENTS.md` names the native file and does not order a session to read it (#P1).

## Round 2, snapshot 6919aebd83047eb6e3abaec4fd5b5588bb5dc384

Clean: both reviewers confirm every fixed row and accept P11. P8 was reopened in part as an apply-note: settings had no home.
Fixed: settings is named under what stays.

After the review, each statement was asked again whether it is needed at all before it moves. Sync, media and lists lost
their files that way, by the merge rule the plan already had.

## Findings

| #   | raised by         | where                               | severity   | claim                                                                                        | status                                                                       |
| --- | ----------------- | ----------------------------------- | ---------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| P1  | grounding         | design.md, "How loading is checked" | blocker    | "tells a session to read it" is contradicted by the root file                                | fixed: reworded, #1962                                                       |
| P2  | reader, grounding | design.md, `android.md`             | major      | loads only with `*.android.*`, but React Native and TalkBack faults are made in shared files | fixed: `android.md` holds Compose facts only, the others stay in `AGENTS.md` |
| P3  | reader            | design.md, "What stays"             | major      | reviewers read with `git show`, and new files match nothing: no rule loads                   | fixed: both are named as moments to open the file by hand                    |
| P4  | reader, grounding | tasks.md 2.4                        | apply-note | removed on purpose would be restored                                                         | fixed: checked against the table                                             |
| P5  | reader            | design.md                           | apply-note | eleven files whatever is left                                                                | fixed: the feed is part of `guidebook.md`, small files merge                 |
| P6  | reader, grounding | design.md                           | apply-note | paths miss the block's location and topos pages, two list modules, the root's `patches/`     | fixed                                                                        |
| P7  | reader            | design.md                           | apply-note | `src/auth/*` may match subfolders                                                            | fixed: files only                                                            |
| P8  | reader, grounding | design.md                           | apply-note | icons, loading, Markdown, settings, temp have no home                                        | fixed: named under what stays                                                |
| P9  | reader            | tasks.md                            | apply-note | found work not recorded                                                                      | fixed: Discovered                                                            |
| P10 | reader, grounding | tasks.md 2.5                        | apply-note | the gate fails on its own open box                                                           | fixed: `--draft`                                                             |
| P11 | grounding         | tasks.md 1.2                        | apply-note | all rule files in one task                                                                   | does not hold: one move of one text, checked by 2.1 to 2.4                   |
