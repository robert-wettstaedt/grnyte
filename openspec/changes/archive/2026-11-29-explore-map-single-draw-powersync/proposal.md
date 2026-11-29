## Why

Since production moved to the PowerSync build (2026-11-29), `/explore` draws in stages on every visit, warm ones
too: an empty map, then every area pin unclustered and without counts, then the clustered pins, then the counts.
The Zero build draws the same map once, in its final form. Measured locally (dev, Firefox 375x667, unthrottled,
maintainer@, 1,780 blocks / 1,206 areas / 8,088 routes, `/feed` then back to `/explore`, 5 runs each):

|           | first pins       | areas cluster | counts     | layer redraws |
| --------- | ---------------- | ------------- | ---------- | ------------- |
| PowerSync | 134-180 ms       | 177-232 ms    | 263-332 ms | 13            |
| Zero      | 49-86 ms (final) | same pass     | same pass  | 6             |

At 4x CPU throttle in Chrome (375x667, mobile emulation), PowerSync shows first pins at 376-470 ms, clustered at
472-590 ms and counts done at 679-820 ms over 14 layer redraws. Zero draws once, from 191-240 ms to 266-320 ms, with
7 layer updates. Chrome throttles only the main thread, not the SQLite worker, and a phone slows both, which
stretches the steps to the ~1 s / 0.5 s / 1 s reported.

## What Changes

- The PowerSync explore map draws its counts and grade donuts from the block summaries (`blocks.grade_counts`,
  already on the device in the `map` stream), as the Zero twin and `map/block-summary` already require. The region's
  routes are read for the map only under a filter the summaries cannot answer.
- The PowerSync map draws no marker until both its blocks and its areas are on hand, so pins appear clustered in the
  first pass.
- The map's block and area watched queries stay open for the session, shared across mounts as the PowerSync docs
  recommend. Returning to `/explore` draws at once from their current result, with no read and no setup queries.

## Non-goals

- The Zero build: unchanged.
- The first read after a reload or on a cold device: it still costs one SQLite pass for blocks and areas (~65 ms
  unthrottled here); this change only removes the steps after it.
- Filtered maps (tags, rating, first ascensionists, media, favorites, ascent status other than "todo"): they still
  wait for their routes, as on Zero.
- Merging the two `exploreData` twins.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map/block-summary`: the unfiltered-map requirement gains a scenario for returning to the map, and a new
  requirement says markers appear once, in final form.

## Impact

- `src/lib/map/explore/exploreData.powersync.svelte.ts`: summary path, blocks gated on areas.
- `src/lib/powersync/resource.svelte.ts` (`sqlResource`): an opt-in shared watched query that outlives the mount.
- `src/lib/entities/block/resources.powersync.svelte.ts` (`blockMapList`) and
  `src/lib/entities/area/resources.powersync.svelte.ts` (`areaMapList`): opt into it.
- Tables read: `blocks`, `areas`, `geolocations`; `routes` no longer on the unfiltered map. No schema change, no
  sync-config change, no URL, remote function or `manifest.id` change: nothing client-breaking, open tabs keep
  working across the deploy.
- Production is in the post-switch freeze (runbook 3.3): this lands on `develop` and ships only after the switch is
  judged stable.
