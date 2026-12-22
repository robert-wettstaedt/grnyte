# Tasks

## 1. Skip rule, test first

- [x] 1.1 `deployment/vercelIgnore.test.ts` runs the script in a ten-commit clone of a local remote: native, spec and
      root document changes skip; web, shared, lockfile and unknown paths build, as does a web file moved into the native app; an earlier web change on the branch
      builds; production, `main`, a redeploy and an unreachable base build
- [x] 1.2 `deployment/vercel-ignore.sh`, and `ignoreCommand` in `apps/web/vercel.json`. Each rule seen red by removing
      its line
- [x] 1.3 One line in `AGENTS.md` on what the skip list requires

## 2. Verify

- [x] 2.1 prettier, eslint, the root vitest project, `lint:unused`, `lint:duplication`, `lint:health`

## 3. Previews for `main` and `develop` only

- [x] 3.1 `git.deploymentEnabled` in `apps/web/vercel.json`
- [x] 3.2 A second build step with `VERCEL=1` at the end of the CI `build` job

## Discovered

- [you] The first push of the branch got no deployment: Vercel answered with its daily deployment limit. So nothing
  here has run on Vercel. After the merge into `develop`, check that `develop` still gets a deployment before this
  reaches `main`: if it does not, the `**` rule outranks the named branches and `main` would stop deploying too
- [you] On `develop`, check that a commit changing only the native app is cancelled with the script's `skip:` line in
  its build log, and that a feature branch gets no deployment
