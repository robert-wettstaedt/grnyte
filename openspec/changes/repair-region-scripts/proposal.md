## Why

Moving an area to another region (`move-area.ts`) and splitting a region (`split-region.ts`) refuse to start: their
preflight lists every table with a `region_fk` and aborts on three it does not handle (`region_counters`,
`moderation_decisions`, `content_reports`). Registering them needs rules for how reports and moderation decisions follow
moved content, and a split, which runs with triggers off, must leave feed data and change markers as the triggers
would have. Issue 1218.

## What Changes

- Both scripts handle the three tables, so their preflight passes again.
- An open report follows its object into the region it moves to. Move-area refuses, whatever `ALLOW_NON_MEMBERS`
  says, while a moving report's reporter has no active membership in the target; an admin closes it in the app first.
- A moderation decision follows its object. One whose object no longer exists (a hard-deleted topo or file) stays.
- A split refuses while an open report names something no new region can hold: a root area it dissolves, a comment
  it drops or copies into several regions, or content already deleted. An admin closes those in the app first.
  Decisions left on the dissolved region lose their region, as the foreign key's `SET NULL` would.
- A split deletes the source region's change marker itself and moves the marker of every new region and the account
  marker of everyone whose notifications it moved or deleted, as the triggers would have, so open apps reload their
  feed and inbox. Move-area needs nothing: its triggers move the markers.
- Both scripts take the region-level locks the app takes (the `regions` row, member and owner locks) on the regions
  they read or write. Content writes stay unlocked; "run while nobody edits" stays.
- Split copies the source's settings verbatim under that lock; `AGENTS.md` lists it as an exception to the
  `settings.server.ts` rule beside the e2e fixtures.
- `purge-region.ts` stops deleting moderation decisions. It clears their region only when it also deletes the region.
- Each of the three scripts' bodies moves into an exported function taking an open transaction, as `guidebookApply.ts`
  is; the script files stay thin entry points. A server test per script runs it on a fixture and rolls back.
- After a committed run, both scripts re-check the regions' feed data with `sync_internal.enqueue_region`
  (move-area: source and target; split: every new region). This lands last, after the R2 sync foundation (PR 1222)
  merges. A failed re-check prints the call to run by hand and exits non-zero; the move stays committed. Move-area
  then also marks its transaction as a bulk write, so its event moves do not queue ahead of members' own writes.

## Capabilities

### New Capabilities

- `regions/region-scripts`: the operator scripts that move an area between regions, split a region and purge one: what
  they carry, what they refuse, and what they leave consistent.

### Modified Capabilities

None. Reports and decisions keep their in-app behaviour; only the scripts gain rules about them.

## Non-goals

- No lock against content writes during a run.
- No in-app UI for moving or splitting.
- No notice to reporters from a script; reports a split would orphan are closed in the app first.
- No change to the R2 sync foundation; this only calls its `enqueue_region`.

## Impact

- Code: `apps/web/src/lib/infra/db/scripts/region/` (`regionMove.ts`, `move-area.ts`, `split-region.ts`, `purge-region.ts`, new
  `moveArea.ts`, `splitRegion.ts`, `purgeRegion.ts`, new `regionScripts.server.test.ts`), `AGENTS.md`.
- Tables written by the scripts: `content_reports`, `moderation_decisions`, `region_counters`, `user_counters`,
  `regions` (lock only, plus split's inserts as today).
- No schema change, no migration, no route, remote function, mutator or `manifest.id` change: nothing is
  client-breaking and already-loaded tabs are unaffected.
- Depends on PR 1222 for the last task only.
