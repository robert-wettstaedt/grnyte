# Proposal

## Why

`mergePreview` in `merge.remote.ts` was kept for one release, for tabs loaded before the merge sheet counted on the device (#1641). Only
tests import the file, so no build registers the function and it answers nobody.

## What Changes

- The remote function goes, with its test, its body in `preview.server.ts` and `mergePreviewSchema`.
- The test of the count on the device names the counts it expects. It compared them with the server function before. The numbers were checked
  against that function before it was deleted.

## Non-goals

- Any change to what the merge sheet shows or to the merge itself.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.

## Impact

- `apps/web/src/lib/entities/guidebook/merge/` only.
- Client-breaking: nothing. The function has no id in the build.
