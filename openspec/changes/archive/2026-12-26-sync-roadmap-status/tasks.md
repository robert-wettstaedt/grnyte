# Tasks

## 1. Write the column

- [x] 1.1 In `core/plan.test.ts`, add to `planStatus`: a value that differs from the wanted one only in case is
      skipped, and an option whose name differs only in case is found. Verify both fail, then make the name comparison
      in `planStatus` ignore case and verify they pass.
- [x] 1.2 In `edges/github.ts`, read the column's value in `issueOnProject` and the options of a single-select field in
      `projectFields`, and send an option id from `setField` for such a field. Verify with `npm run issues:typecheck`
      and, since the types do not cover the mutation's input, by running the real `setField` against a stand-in `gh` that
      records the request, and comparing it with GitHub's published input type.
- [x] 1.3 In `cli/sync.ts`, plan and write the column in `syncStatus` once the issue's status is settled, with a log line
      for a write and for a missing option. Verify with the dry run of 2.1.
  - Apply note: see the missing-option line once, in a dry run with a changed option name.
- [x] 1.4 Say in `README.md` that the sync writes both statuses, that a column set by hand on an open linked issue is
      replaced, and that an issue without a linked change keeps its column. Verify it against the spec delta.

## 2. Check it

- [x] 2.1 Run `npm run issues:sync -- --once --dry-run` against the real roadmap. Verify that it lists a Status write
      for an open linked issue whose column differs and none for one that matches or is closed.
- [x] 2.2 Run prettier, eslint, the root vitest project, `issues:typecheck`, `lint:unused`, `lint:duplication` and
      `lint:health` over the touched paths. Verify each exits 0. No app code changes, so there is no app to drive.

## Discovered

- [ ] [you] Let the sync make its first real column writes: after the merge, pull `develop` in the main checkout, restart
      the background agent, and check on the roadmap that an open linked issue shows its status in the column and that
      the next pass logs no column write.
