# Proposal

## Why

The first use of the shorter review loop showed seven gaps. The costliest: the simplify pass started five agents on a
change of about 400 lines of code and replaced 18 lines with 15.

## What Changes

- Simplify is skipped below 100 changed lines of code outside tests. Below 500, `/ce-simplify-code` runs one combined
  reviewer through its own `size-cutoff`. It runs once per change and gets no proof test as a path to edit.
- The skill covers an open pull request, an archived change, running code from the snapshot, the severity words of
  `/code-review` and the `check` slot.
- Reasons and repeats are cut, so that the file does not grow.

## Non-goals

- Who reviews what, and the drive reviewer.
- Product code: none is touched, and nothing is client-breaking.

## Capabilities

### New Capabilities

- none (instructions for agents only).

## Impact

`.agents/skills/review-loop/SKILL.md` only.
