# Tasks

Nothing is removed first: no screen of decision 32 has a stand-in in the app. Seams under test: what `notYet`
puts on the toaster, and the check's exit code and output, run as the workflow runs it.

## 1. The notice

- [x] 1.1 `apps/native/src/ui/gaps.ts` and `notYet.ts` (create), `common_notBuiltYet` in both catalogues. Test first:
      a call shows the notice. Verify: `npm run check -w @grnyte/native` fails once a name in use is deleted.
- [x] 1.2 `apps/native/src/ui/README.md` (modify): when to call it, and that the change that builds a screen
      deletes its name.

## 2. The release check

- [x] 2.1 `scripts/ci/native-gaps.mjs` (create). Test first: it fails and names each gap, it passes on an empty list,
      and it reads the app's own list. Verify: the test runs with the root tooling tests in CI.

## 3. Hand-back

- [x] 3.1 The sweep over the touched paths: prettier, eslint, tests, typecheck, `lint:unused`, `lint:duplication`,
      `lint:health`.

## Discovered

- [later] #1304: the workflow step that runs the check. Design decision 21 builds for the testers and releases to
  production by hand in the store consoles, so the workflow has to know that a run is for production.
- [later] #1326: the notice on an iPhone and an Android phone, light and dark, once a screen calls it.
