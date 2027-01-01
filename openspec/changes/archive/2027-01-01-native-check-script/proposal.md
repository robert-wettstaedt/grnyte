# Proposal

## Why

Operating and looking at the simulators and the phone takes about a fifth of all agent usage (#1955). Most of it repeats
one matrix by hand: set the appearance, take a screenshot, look, set the language, take a screenshot, look. Every step is
a request that reads the whole context again, and every picture stays in that context until the end.

This change is a trial. It answers one question with numbers: does a script that takes the whole matrix in one call find
the same faults for less usage? The answer is keep, change or drop, written on #1955.

## What Changes

- `apps/native/scripts/check-sheet.mjs`: opens one story or one link in 16 variants (iPhone and Android, English and
  German, portrait and landscape, light and dark) and puts the screenshots on one labelled sheet.
- A second script, which tapped on the Android phone by text and printed the new screen, was tried too. It saved no steps
  and is gone.
- A pointer to the sheet script in `/grnyte-verify-native`, since the trial's answer is to keep it.
- A comparison: the same check by hand and with the scripts, on the action row (`ActionRow`), with faults seeded for it.

## Non-goals

- Motion recordings and screen reader checks.
- The matrix in `/grnyte-verify-native`, and `/review-loop` and `.claude/agents`.
- Tablet, foldable, text sizes, and more than one component. The report says what one component cannot show.
- Waiting for data on a real route. A link opens and is photographed, but the trial runs on stories.
- Product code, entity modules, routes and tables: none are touched, and nothing is client-breaking. Seeded faults stay
  local and are never committed.

## Capabilities

### New Capabilities

- none (tooling only).

## Impact

One script, its test and one paragraph in the skill. The comparison is on #1955.
