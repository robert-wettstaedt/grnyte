---
name: review-loop
description: Review a finished implementation from the session that wrote it, or an OpenSpec change before apply (`plan <change>`), with background reviewer subagents on a pinned snapshot, and fix until a round is clean. Use when the user says "/review-loop", "start the review loop", "get this reviewed", "review the plan", or "review and fix until clean". Args: [base] [+security] [-drive] [-simplify] [+thermo] | plan <change> [+security].
---

# Review loop

You are the implementer. You start the reviewers, rule on their findings and fix. You never review your own
change in their place: a wish to reject a finding is not evidence that it is wrong.

**Touch no tracked file while any reviewer is still running.** Wait for every one, then act.

## Arguments

- `base`: branch to diff round 1 against. Default `develop`.
- `+security`: force the security reviewer. It runs without the flag when the change touches `apps/web/src/hooks*`,
  `apps/web/src/lib/auth/`, `apps/web/src/lib/infra/hooks/`, `*.remote.ts`, `*.server.ts`, `+server.ts`,
  `apps/web/src/lib/infra/db/schema/schema.ts` or `apps/web/drizzle/` (in plan mode: when the plan names any of them).
- `-drive`: skip the driving reviewer (docs, tests or server-only change with no screen).
- `-simplify`: skip the `/ce-simplify-code` pass in Setup.
- `+thermo`: run round 0.
- `plan <change>`: review `openspec/changes/<change>/` before any code exists.

## Setup

1. For an active OpenSpec change, run the draft gate (`AGENTS.md`, "Stay inside the change's `x-paths`"). Stop and
   report if it fails, or if an open task it lists could be done before the pull request exists. An archived
   change has no gate; its `review.md` is in `openspec/changes/archive/*-<change>/`, also in the preamble.
2. List the paths YOU changed. Unless `-simplify` or below 100 changed lines of code outside tests, run
   `/ce-simplify-code mode:pipeline size-cutoff:500 <your paths without the proof tests> proof-test:<each test
   proving the change>`, once per change: after an earlier run, only on what changed since.
   Then run the AGENTS.md hand-back checks. Full checks, simplify's too, run with
   `node scripts/slots/cli.mjs run check -- <command>`.
3. Create the findings file `<scratchpad>/review-loop/findings.md`, one row per issue, numbered across all rounds:
   `#n | raised by | file:line | severity | claim | status | reason/evidence`. A second reviewer with the same
   failure case is added to `raised by`. Severity is `blocker`, `major` or `nit`, and only a reviewer changes it.
   Status is `open`, `fixed`, `rejected`, `disputed`, `decision` (for the user) or `nit`.
4. Snapshot, untracked files included.

   In a worktree, run each line as its own Bash call and copy the printed SHA into the next.

   ```bash
   git add -- <your paths>
   git write-tree
   git commit-tree <tree SHA> -p HEAD -m "review-loop round N"
   git merge-base <base> HEAD
   ```

   In the main checkout, leave the shared index alone, or another agent commits your files:

   ```bash
   idx=$(mktemp); command cp -f "$(git rev-parse --git-path index)" "$idx"
   GIT_INDEX_FILE="$idx" git add -- <your paths>
   SHA=$(git commit-tree "$(GIT_INDEX_FILE="$idx" git write-tree)" -p HEAD -m "review-loop round N")
   command rm -f "$idx"
   ```

   A reviewer's first range is `<merge base>..<SHA>`, later ones `<the SHA it reviewed last>..<SHA>`.

## Reviewers

Spawn a round in ONE message, each with `run_in_background: true`, `model: opus` (never Fable), no `effort`, the
preamble below and its brief. Where the session does not know `reviewer` or `drive-reviewer`, use `general-purpose`.

- **thermo** (`reviewer`, round 0, with `+thermo`): "Read
  `~/.agents/skills/thermo-nuclear-code-quality-review/SKILL.md` with the Read tool and follow it". It runs alone and
  once: apply what holds, snapshot again, then start round 1.
- **code** (`general-purpose`): Load `/code-review` at `high` on the range; keep the second reader it starts, and
  report its `important` as `blocker` or `major`. To run code, unpack the snapshot into a new `$TMPDIR` folder (`git
  archive -o <folder>/s.tar <SHA>`, `tar -xf <folder>/s.tar -C <folder>`). Then check that functions and types the
  change adds side by side share shape, parameter types, naming and error behaviour. Then the module rules of the root
  AGENTS.md: report a module the change adds or grows that holds unrelated concerns, and modules merged to keep a
  folder under its limit.
- **drive** (`drive-reviewer`): For `apps/native`, load `/grnyte-verify-native` and run its matrix on `<device: slot name,
  UDID or serial, Metro port>`, then report back for the next device (the session takes it first, "Shared slots" there).
  Otherwise load `/grnyte-verify` and drive every affected screen at 375x667 and 1280x800, both themes, en and de.
  Judge the design too: hierarchy, spacing and alignment consistent with neighbouring screens, and the AGENTS.md rules
  on transitions, layout shift and page chrome. In every round, save a screenshot of each screen or state whose UI the
  whole change alters (light, en, at each size, or for native on each system you drove; another theme or locale only
  where the change looks different there) to `docs/review-loop/screenshots/round-N/<screen>-<state>-<width or
  device>.png`, and end the report with a `Screenshots:` list: path, then what it shows. You are the sole browser
  user: close your pages and say "browser is free".
- **security** (`general-purpose`): Load `/security-review` on the range.

**Round 2 onward**, resume the same reviewers with `SendMessage`, and only those with something to check:

- one whose last result is `not run`;
- one with a finding above `nit` that is `fixed` since its last report or that it may dispute;
- `code` when anything but prose changed (skill and agent files are not prose);
- `drive` when the visible UI changed, or code that decides what a driven screen shows or does;
- `security` when one of its trigger paths changed; if it was forced, when anything but prose changed.

When unsure, ask it again. One that is not asked keeps its last result.

**Not run is not clean.** A reviewer that fails, returns no report, or could not use its instrument (no browser, dev
server down) did not review. Retry it once, with a new one if it cannot be resumed; then record it as `not run`.

### Preamble (send verbatim, then the brief)

> You are one of several independent reviewers of a change in grnyte. Review snapshot `<SHA>`: read
> files with `git show <SHA>:<path>`, never the working tree. Range: `<range>`.
> The implementer's paths: `<paths>`. Task and plan: `<one line + openspec path if any>`. If the change
> has `openspec/changes/<change>/review.md`, plan decisions settled there are out of scope: report only
> where the code departs from the plan.
> Findings so far, with rulings: `<findings file path>`. Read it first. Confirm or reopen every finding marked
> `fixed`. You may dispute a rejection once, with new evidence.
> Before looking, write down what you are trying to falsify. Report only concrete findings: `file:line`,
> the failure case (inputs or state, then the wrong outcome), and severity (`blocker`, `major`, `nit`).
> If clean, say so in one line. In the repo, edit only your notes file `<notes file>` (and, for
> drive, its screenshots folder): append each finding there the moment you can support it.

The notes file is `docs/review-loop/round-N-<reviewer>.md` (gitignored), as an absolute path.

## Ruling

First decide from the reports as they stand whether the round was clean (see Stop); if every finding above `nit`
is then ruled `decision`, it is clean too unless a reviewer is `not run`. Read the cited code at the snapshot for each new finding:

- **holds**: fix it.
- **holds partly**: the bug is real, the proposed fix is not; say what you do instead.
- **does not hold**: the default when the code does not confirm the claim. Cite the `file:line` of the guard, the
  test or the caller; "intended" or "misread" alone is not a reason. It is also the ruling for a comment, guard or
  test that no reader, caller or runtime needs, and the only way to dispute a severity.
- **decision**: a product, copy or scope question, a refutation that lives outside the snapshot (a verbal decision,
  prod state; name it), or a finding disputed a second time. Set it aside for the user and fix the rest.

Update the findings file, then tell the user ONE line: `Round N: c decisions, x findings, a fixed, b rejected,
[not run: <reviewer>], [not asked: <reviewer>], re-review sent.` Fix, rerun the hand-back checks on what you touched,
snapshot, next round.

## Stop

A round is **clean** when no finding above `nit` is open and no reviewer is `not run`; one ruled `decision` is not
open. Stop when any of these holds:

- the round is clean: fix or list the nits, they never trigger a round;
- the remaining findings are only in prose (comments, docs, i18n copy): fix them, and the round
  counts as clean unless a reviewer is `not run`;
- round 4 is done, or **churn**: a new finding sits on an earlier round's fix, and reverting that fix would resolve
  it. List the open findings by severity and ask the user one question: accept them, continue, or go back to the plan.

If a fix changed UI after drive's last screenshots, ask drive for fresh ones first. Send only its last set, with
`SendUserFile` (one call, one caption per screen).

Report the rounds, the final SHA, any `not run` reviewer, what was fixed and what was rejected with its reason (one
line each), and a numbered list of `decision` items. Do not commit in the loop. If the round was clean and no
`decision` is open, go on with the work that called the loop (`/start-issue` step 9), otherwise hand back. After a
clean round on an open pull request, first squash the fixes, push with `--force-with-lease` and correct its description.

## Plan mode (`plan <change>`)

Reviews an OpenSpec change that has a `design.md`, from the proposing session, before `/openspec-apply-change`. Rerun
it when `review.md` says `stale`. Everything above applies, except:

**Setup.** Only steps 3 and 4, on `openspec/changes/<change>/`. If the change alters visible UI and `design.md` has no
Look section with the user's pick, the option for a user who is away (`AGENTS.md`, "Look first"), or a small effort
and no deviation, stop and ask first. The findings file is `openspec/changes/<change>/review.md`: a `Status: open |
clean | stale` line, the snapshot SHA of each round, each round's paraphrases verbatim, the claim table, then the
findings with ids `#P1..`. Any edit to the change after a clean review sets `Status: stale`, except apply notes.

**Severity.** Measured against the plan, not the code that will follow it:

- `blocker`: the plan cannot be applied, or would build the wrong thing. A `contradicted` claim about
  existing code is always a `blocker`.
- `major`: only when fixing it changes spec behaviour, the approach, or the task breakdown and its
  verification steps.
- `apply-note`: anything the implementation, its tests or code review would handle without changing those. It ranks
  with `nit`. Rule it by writing an indented `Apply note:` bullet under its task in `tasks.md`; status `apply-note`.

**Scope from round 2.** Report NEW findings only on lines changed since the previous snapshot
(`git diff <previous SHA> <SHA> -- openspec/changes/<change>`), or a `blocker` anywhere. Still confirm or reopen each
`fixed` row, and the reader still paraphrases the whole plan.

**Reviewers.** Two `reviewer` agents, plus security when triggered, all in every round. They get the change folder,
CONTEXT.md, `openspec/config.yaml`, the main specs the change modifies, archived changes and the code, all at `<SHA>`.
They do NOT get the conversation, research or decisions files under `docs/`, `*-PLAN.md` scratch, or deliberation
in the brief.

- **reader** (spawned fresh every round): Before anything else, write
  **What this proposes** and **How the existing system works, per this plan**, 2 to 5 sentences each, from the
  artifacts alone. A section you cannot paraphrase is a `blocker`. Flag a project-specific term defined neither in the
  plan nor in CONTEXT.md. For every new module, helper or component the design proposes, search the code at `<SHA>`
  for an existing one. Then YAGNI, failure modes, and every rule the plan breaks or forgets in the root or the app's
  AGENTS.md, citing the line.
- **grounding** (resumed): List every claim the plan makes about code that exists now (a file, symbol, column,
  behaviour, "X already does Y") and check each at `<SHA>`: `holds`, `contradicted` or `missing`. From round 2, only
  claims in the diff. A proposed new file is a finding only if the tasks fail to mark it create or modify (`major`,
  once). Check that each task is one reviewable edit with a concrete verification step, and the `rules` in
  `openspec/config.yaml`. Return the claim table as well as the findings.

Preamble changes: leave out the sentence about `review.md`, and add "The plan is `openspec/changes/<change>/`
(proposal, design, specs, tasks). No code is written yet. Findings so far: `openspec/changes/<change>/review.md`. You
have not seen the conversation that produced this plan; if you need it to understand something, that is a finding.
Memory is no evidence. Cite the artifact's `file:line`; the failure case is what goes wrong
during apply." Then the Severity paragraph verbatim in place of the preamble's list, and from round 2 the Scope
paragraph.

**Ruling.** As above, plus:

- Check each paraphrase against the user's intent and the decisions file, if any. A wrong paraphrase is
  a finding against the plan, never against the reviewer.
- A comprehension gap never rules `does not hold`: the plan is missing context. If only a reviewer without context
  would need it, and no human implementer, make it a `decision`.
- After editing the artifacts, run the coherence pass of `/openspec-update-change` without its per-edit confirmation.
- A finding outside the scope of the round `does not hold`; cite the scope rule.

**Stop.** After one clean round, or after round 3 with the question above; the stop for prose does not apply.
**Convergence stop:** if the only findings
above `apply-note` are `major`, sit on the previous round's fixes, and can be fixed without changing what Severity
protects, write them as apply notes (keep the severity, status `apply-note`) and mark the review clean. This
replaces churn. Set the status, report as above, and on the same condition go on (`/start-issue` step 7), or suggest
`/openspec-apply-change` when nothing called the review.
