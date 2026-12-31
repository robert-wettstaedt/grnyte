# Proposal

## Why

`apps/native/AGENTS.md` has 523 lines and 53 KB, more than four times the root `AGENTS.md`, and nearly every session
that touches the native app has all of it in its context. Rules were added with each change and none ever left. Half of
the file describes what single modules do, which their own comments say too, and a third is facts that belong to one area.

## What Changes

- Every statement of the file is checked: does it still hold, is it said elsewhere, does code, a test or a lint rule
  say it, would a session act differently without it? What fails is removed.
- What holds only for one area moves into `apps/native/.claude/rules/<area>.md` with a `paths:` list, so it loads when
  a matching file is read, as `apps/web/.claude/rules/` does.
- `AGENTS.md` keeps what holds for the whole app and names each rule file with what it covers.

## Non-goals

- A change to any rule's meaning. A rule that looks wrong is a question to the owner.
- The wording of passages about asking for the phone, a simulator or a build (#1957).
- Every other skill and instruction file (#1961), and instruction text for work that is not merged yet.
- Product code, routes, tables and entity modules: none are touched, and nothing is client-breaking.

## Capabilities

### New Capabilities

- none (instructions for agents only).

## Impact

One instruction file and new rule files beside it. No app behaviour change.
