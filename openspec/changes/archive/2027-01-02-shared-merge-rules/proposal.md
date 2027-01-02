# Proposal

## Why

The native merge form (#2002) needs the PWA's merge rules, which `apps/web` holds where the app cannot import them. A
copy could miss a field and drop a value unseen.

## What Changes

- `MERGE_FIELDS`, `MergeKind`, `MergeSide`, `mergeArgs`, `devicePreview` and `MergePreview` move from
  `entities/guidebook/merge` in `apps/web` to the same place in `packages/shared`, with the tests that need no web code.
- The rule that adds its place to a name when both sides are called the same leaves `MergeSheet.svelte` for there.
- The web app imports them. Nothing it shows or sends changes, so no spec changes.

## Non-goals

- The fingerprint of removed topo lines and `mergeTopoLines`, which #1995 moves.
- `areaSide`, `blockSide` and `routeSide`, which read the PWA's own types.
- Anything native (#2002), and the server's merge.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.

## Impact

- Entity module `entities/guidebook/merge` in both packages. No route, table, mutator, remote export or `manifest.id`
  changes: nothing is client-breaking.
