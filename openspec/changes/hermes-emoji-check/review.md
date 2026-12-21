# Plan review

Status: stale (the plan was clean on 2026-12-21; task 1.5 and its design note were added during apply)

Reviewers: reader, grounding. Snapshots: round 1 `fe156aace`, round 2 `5f3dc88b1`.

## Round 1

**What this proposes** (reader): `isEmoji` decides whether a reaction is exactly one emoji. It stops using `\p{RGI_Emoji}` with the `v` flag, which Hermes rejects, and uses the expression from `emoji-regex` 11, anchored. A second small expression keeps refusing bare text symbols such as `❤` and `©`. Both are built once at module load, and the package becomes a dependency of `@grnyte/shared`. Nothing accepted today is refused, and the nine new Unicode 18 emoji are accepted too.

**How the existing system works, per this plan** (reader): A tap is parsed by `toggleReactionSchema`. It runs `normalizeEmoji`, which drops U+FE0F where the emoji does not need it, and then `isEmoji`. The server and the device queue's `apply` both parse with it, so a throw in either loses the reaction. Today the expression is built inside the call, so an engine without `v` fails on the tap and not at startup. On Hermes it throws for every input.

## Round 2

**What this proposes** (reader): `isEmoji` in the shared package moves from `^\p{RGI_Emoji}$` with the `v` flag, which Hermes rejects, to the anchored `emoji-regex` 11 source plus a second expression. That second expression refuses characters shown as text unless U+FE0F or a skin tone follows. `normalizeEmoji`, the callers, the database and the UI stay the same. Schema-level tests, a sweep over every code point and an iOS Release run show the answers match today's, apart from the new Unicode 18 emoji.

**How the existing system works, per this plan** (reader): `toggleReactionSchema` normalizes a tap by dropping an unneeded U+FE0F, then requires `isEmoji`. The server and the device queue's `apply` both parse with it, so a throw in either loses the reaction. The `v` expression is built inside the call so that an engine without `v` can still load the module.

Both reviewers clean. #P1, #P3 and #P4 confirmed fixed. The steps `/principle-subtract-before-you-add` and `/tdd` were folded in before this round, so it covers them: the only code to remove is the `v` expression and its comment, and the tests go through `toggleReactionSchema`.

After round 2, with the maintainer's agreement, the seams, the order of the slices and one more removal (a repeated comment) were folded into the tasks. The approach, the design and what each task delivers did not change.

## Claims (grounding, round 1)

| Claim                                                                                                               | Result                                                         |
| ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `isEmoji` uses `v` inside the call; `normalizeEmoji` runs first; server and device queue both parse with the schema | holds                                                          |
| No spec says which emoji count; the database only checks the length                                                 | holds                                                          |
| The new check accepts everything today's does                                                                       | holds, probed over about 16M strings                           |
| Exactly nine single emoji are newly accepted; the picker offers none of them                                        | holds, probed; skin-tone forms of two of them are accepted too |
| Dropping the rule of design 2 turns the bare symbols red                                                            | holds, probed                                                  |
| `emoji-regex` 11: MIT, no dependencies, about 2 KB; must be compiled without `u`                                    | holds, probed                                                  |
| Version 8 sits at the root and lacks newer emoji                                                                    | holds; the nesting of 11 follows from npm's rules, not run     |
| The `regexpu-core` alternative is about 8 KB                                                                        | not checked                                                    |
| The Hermes measurements, and the prototype resolving version 8 in the first run                                     | reported, cannot be re-run by a reviewer                       |
| The named tests and the mutation script exist and cover the module                                                  | holds                                                          |

## Findings

| #   | Raised by         | Place                  | Severity   | Claim                                                                                                                                                  | Status     | Reason                                                                     |
| --- | ----------------- | ---------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | -------------------------------------------------------------------------- |
| #P1 | grounding, reader | tasks.md 1.4           | major      | Compared with the raw string, the test fails on a correct check: the schema strips U+FE0F first, and `isEmoji` alone accepts 31 emoji with a spare one | fixed      | 1.4 compares after the selector is dropped; design 2 names the 31          |
| #P2 | grounding         | tasks.md 1.3           | apply-note | Only the bare symbols have a break that turns them red                                                                                                 | apply-note | Reopened in round 2 for the keycap and the flag of England; note under 1.3 |
| #P3 | grounding, reader | tasks.md, "Test first" | apply-note | A `RegExp` stub placed after a static import misses a `v` expression built at load                                                                     | fixed      | The module is imported afresh after the stub                               |
| #P4 | grounding, reader | tasks.md 2.3           | apply-note | How the prototype loads the shared module, and what "the full comparison" is, are not said                                                             | fixed      | 2.3 names the throwaway copy and the set; the design describes the strings |
| #P5 | grounding, reader | tasks.md 1.4           | apply-note | The sweep over every code point may pass Vitest's 5 s limit on a slow machine                                                                          | apply-note | Note under 1.4                                                             |
