# Proposal

## Why

Every pull request with new UI adds its research at the end of `.agents/skills/ux-research/findings.md`, so open pull
requests conflict with each other after nearly every merge.

## What Changes

- `findings.md` becomes one file per topic, `findings/<issue>-<topic>.md`, with every section word for word.
- The `ux-research` skill finds the topics by their headings in that folder and adds each new one as a new file.
- The introduction of `findings.md` moves into the skill's steps.

## Non-goals

- An index file: every pull request would edit it, and the conflicts would be back.
- New research or changes to what the notes say.
- Archived changes that name the old file: they record what was true then.
- Product code: none is touched, and nothing is client-breaking.

## Capabilities

### New Capabilities

- none (instructions for agents only).

## Impact

Only `.agents/skills/ux-research/`.
