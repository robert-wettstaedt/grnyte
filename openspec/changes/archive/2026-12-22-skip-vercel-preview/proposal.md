## Why

Every push to every branch builds a Vercel preview of the web app, also when the push changes only the native app,
the specs or agent files. Each preview stores a full set of function bundles, and the team's included function
storage is used up. Vercel's own skipping of unaffected workspaces never applies here: it treats a file outside the
workspaces as a change to every project, and nearly every commit touches `openspec/`.

## What Changes

- `apps/web/vercel.json` gains an `ignoreCommand` that runs `deployment/vercel-ignore.sh`.
- The script skips a deployment only when every changed file lies in a folder the web build never reads: the native
  app, the specs, the prototypes, the brand sources, agent and editor folders, the workflows, the fallow config and
  root documents. Anything else builds, the lockfile and an unknown path included.
- It compares with the branch's last built commit, which Vercel passes in. A branch without one compares with the tip
  of `develop`. It fetches that commit by name, since the clone is ten commits deep and a force-push takes the built
  commit off the branch. When it cannot fetch or compare, it builds.
- Production and `main` always build. A redeploy of an unchanged commit builds.
- Of the last 60 commits on `develop`, 22 would have skipped.
- `git.deploymentEnabled` in `apps/web/vercel.json` turns deployments off for every branch but `main` and
  `develop`. Vercel deploys a branch when at least one matching rule is `true`, so the two named branches win over
  the `**` rule.
- The CI `build` job builds a second time with the Vercel adapter, which is what a feature branch's preview
  caught. It does not see the Vercel project's environment variables, its Node version or its function size limit.

## Capabilities

### New Capabilities

### Modified Capabilities

## Impact

- A pull request has no preview link any more.
- A skipped commit gets no preview link. No ruleset requires the Vercel status, so whatever state Vercel reports for
  a cancelled deployment blocks no merge.
- A skipped deployment still counts toward Vercel's daily deployment limit, but stores no build output.
- A folder on the skip list must stay unread by the web build. `AGENTS.md` says so.
