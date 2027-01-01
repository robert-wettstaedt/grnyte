---
name: start-issue
description: Start work on a roadmap issue in its own worktree, with an OpenSpec change linked to the issue so its open tasks show on GitHub. Use when the user says "/start-issue <n>", "start issue <n>", "pick up #<n>" or "start the next roadmap item". Run from a session in the main checkout. Args: <issue number> [change-name] [base-branch].
---

# Start issue

Creates a worktree and branch for one roadmap issue and an OpenSpec change that names the issue as
`x-issue`. The issue sync then keeps the change's open tasks on the issue (`scripts/issue-sync/README.md`).
It then carries the change through proposal, plan review, implementation, review and pull request in the same session.

## 1. Check where you are

Run `git rev-parse --git-dir --git-common-dir`. If the two paths differ, this session is in a worktree:
stop and say "Run /start-issue from a session in the main checkout. EnterWorktree cannot create a
worktree from inside one." Do nothing else.

## 2. Name it

1. Read the issue: `gh issue view <n> --json title,state`. If it is closed, ask before you continue.
2. The change name is the second argument, or a kebab-case name of two to four words from the title.
   Call it `<change>`; the worktree and slug are `<n>-<change>`.
3. List the worktrees with `git worktree list --porcelain`. If any of them holds
   `openspec/changes/<change>/`, stop and say which worktree uses that change name. Another change for
   the same issue under a different name is fine: several changes may serve one issue.

## 3. Create the worktree

1. `git fetch origin <base>`; `<base>` is the third argument (an open PR's branch the work builds on), else `develop`.
2. Call `EnterWorktree` with the name `<n>-<change>`.
3. In the new worktree, as separate commands:
   - `git reset --hard origin/<base>` (the new branch has no commits of its own yet).
   - `git branch feature/<n>-<change>`, then `git switch feature/<n>-<change>`. The sandbox cannot write
     `.git/config`, so `git switch -c` with an upstream fails.
   - `git branch -D worktree-<n>-<change>`, the branch `EnterWorktree` made.
4. `PUPPETEER_SKIP_DOWNLOAD=1 npm ci --prefer-offline --no-audit`: Puppeteer's browser download can stop the install.

Only a worktree without `node_modules` gets `npm ci`. The sandbox may not delete the `.pem` files in `expo-updates`,
so over an existing install it stops with `EPERM` and leaves it broken. After that first install:

- After a rebase or a changed lock file, or to add a package: `PUPPETEER_SKIP_DOWNLOAD=1 npm install`, for a new
  one with `<package> -w <workspace>`. `cleanup EPERM` warnings about `.expo-updates-*` are harmless.
- An install that a failed `npm ci` broke: `npm install` does not repair it. Move the root `node_modules` and
  `apps/native/node_modules` into a new folder in `$TMPDIR`, then run step 4 again.
- Never clone `node_modules` from another worktree: the copy lacks the `.pem` files, and Android builds read one.

## 4. Create and link the change

1. `npx -y @fission-ai/openspec@<version> new change <change>`, with `<version>` the `OPENSPEC_VERSION` in `scripts/issue-sync/core/version.ts`.
2. Append to `openspec/changes/<change>/.openspec.yaml`:

   ```yaml
   x-issue: <n>
   x-paths: []
   ```

   The change's own folder is always in scope. Add the code globs when you write the proposal.

## 5. Propose

Report the worktree, the branch and the change in one line, then run `/openspec-propose <change>` without
stopping. A decisions file from an earlier grilling (`docs/decisions/<topic>.md` in the main checkout,
gitignored, so absent from the worktree) is its input: reconcile against it, cite none of `docs/`. With no
decisions file and an open design, stop and offer `/grill-with-decisions` instead.

If the change alters anything visible, `design.md` gets a **Look** section: the look in a sentence, effort
(small/medium/large) and deviation (none/some/large) from HIG/Material and Expo UI, two or three
alternatives, a recommendation, and a mockup or screenshot. Only a small fix with no deviation is built straight
away; anything else stops here for the user's pick, or takes the option for a user who is away (`AGENTS.md`,
"Look first"), before the plan review runs, and the chosen option goes into the Look section so the plan review can
see it.

## 6. Review the plan

Once the proposal has no open questions or blockers, run `/review-loop plan <change>`. A question or
blocker stops the chain: ask it, then resume here.

## 7. Subtract and test first

Once the review is clean, run `/principle-subtract-before-you-add` (removable CODE in what each task group
touches, never scope) and `/tdd` (which tests each group writes first and sees red). Fold both results into
the change's tasks and design, then mark it clean in `review.md` with the date.

## 8. Implement

Build the tasks in this session, run the checks and verification, and go on into step 9 without waiting for a
go-ahead.

Never end a turn with a summary of remaining work. Ending the turn is the hand-back, allowed only when the work is
done (pull request open and green, or merged and cleaned up), when a named blocker or a decision only the user can
make stops it, or when the user asked to stop after planning. A finished background reviewer, a clean plan review or
a long session is not a stopping point: read the result and take the next step. `AGENTS.md`, "Hand back whole", says
what may still be open then.

Anything an outside reviewer or the user raised that is not built here becomes an issue (`AGENTS.md`, "Issues the repo's way"),
so that no work is left only in prose.

## 9. Review before the pull request

Before the first review round on code, the thread has posted the first screenshot of the changed UI for
iPhone and Android and the user has answered, or is away and "Look first" lets the look proceed.
Without that, post them and continue only on work that does not depend on the look.

After the implementation, run `/review-loop +thermo +security`. Leave out one of the two flags only if it
is not applicable to the change. Open the pull request only after a clean round, from `feature/<n>-<change>` (step 3),
not from a session's default branch, with the review's fixes squashed into the commits they fix.

## 10. Done

Before you call the work done, each of these holds:

- CI is green on the last push. Watch it with `gh pr checks <number> --watch` and fix a failure yourself.
- Native UI went through the whole of `/grnyte-verify-native`, its "Errors and warnings" and "Screen readers"
  sections included.
- Screenshots of every visible change are posted in the thread at hand-over (`/review-loop`, "Stop").
- The shared phone was used only for the first look, for the full matrix after the clean review and for other
  apps the user asked to see (`/ux-research`), and returned (`/grnyte-verify-native`, "The shared phone").
- From the moment the pull request is open, `.agents/skills/start-issue/wait-for-merge.sh <number>` runs in the
  background. It ends on `MERGED` or `CLOSED`, so the user does not have to report a merge. After a pause of the
  session or exit code 1, check the state once and start it again if the pull request is still open.
- After `MERGED`, clean up without waiting for a word: the worktree and its branch are gone
  (`/grnyte-verify-native`, "Cleaning up"). After `CLOSED`, ask before you delete anything.
