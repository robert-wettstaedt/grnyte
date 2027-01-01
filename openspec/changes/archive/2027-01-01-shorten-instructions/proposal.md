# Proposal

## Why

The root `AGENTS.md`, the two package files and six skills hold 72 KB of instructions. Rules were added with each change
and none ever left: several stand in three or four files, some are outdated, and two contradict each other. #1953 and
#1960 did the same work for `review-loop` and `apps/native/AGENTS.md`.

## What Changes

- Every statement is checked: does it still hold, is it said elsewhere, does code, a script, a test or a lint rule say
  it, would a session act differently without it? What fails is removed, and each rule keeps one place.
- `grnyte-verify-native` no longer describes an Android emulator: Android is checked on a real phone. Its section
  "Screen readers" moves TalkBack's focus with a virtual touchscreen, and says that "Display speech output" is switched
  off by hand. Both are corrections from the comments of #1961.
- Driving a simulator with `idb` and `hinge` stands in one new file, `grnyte-verify-native/simulator.md`, which both
  verify skills name. The HTTPS setup for a real phone moves to `grnyte-verify/secure-context.md`.
- The Android phone is used for the first look at visible UI and for the full check after the review, a tablet's window
  is checked on it, and foldable postures only on the iPhone Duo.
- `add-i18n-keys` is removed. The rules that only it holds go into the i18n line of the root file (`design.md`).
- `AGENTS.md` says when a plan waits for a go-ahead and when it does not, so that it no longer contradicts `start-issue`.

## Non-goals

- A change to any other rule's meaning. A rule that looks wrong is a question to the owner.
- `apps/native/AGENTS.md` and its rule files, `CONTEXT.md`, `review-loop`, `openspec/config.yaml`.
- The scripts, `phone.sh` and `cleanup.sh` included, and passages about asking for the phone, a simulator or a build,
  which keep their meaning (#1957), apart from when the phone is used (above).
- Loading `apps/native/AGENTS.md` by itself (#1962).
- Product code, routes, tables and entity modules: none are touched, and nothing is client-breaking.

## Capabilities

### New Capabilities

- none (instructions for agents only).

## Impact

Nine instruction files, two of them split. Removing a skill deletes a link under `.claude/skills/`, a folder that an
agent's sandbox may not write: the first pull or rebase across this change needs the owner's shell.
