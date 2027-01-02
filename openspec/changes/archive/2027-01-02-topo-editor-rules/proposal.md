# Share the topo editor's rules between both apps

## Why

Issue 2004 brings the topo editor to the native app with full parity: the same rules as the PWA, offline included.
Those rules (which point a press places, what it snaps to, undo, what a save sends) live in a Svelte class of the
web app, so the native app cannot use them. Written a second time they would drift apart, and one topo would then be
edited by two sets of rules. This is the first of the issue's three pull requests: rules, then the stage with its
gestures, then the page.

## What Changes

- The drawing session `TopoEditor` moves from `apps/web` to `packages/shared/src/topo/editor/`, with its tests. It
  holds no framework state: it reads and writes one immutable value through a small store that each app supplies.
- The web keeps a few lines that supply that store as Svelte state.
- Three rules that stand inside the web stage's component move too: where the + signs between points stand, which holds have more than one point on them, and how far a press reaches in the photo's measure.

Nothing a person sees changes in the PWA. No URL, remote function, mutator, args shape or `manifest.id` changes.

## Non-goals

- Any native screen, component or gesture: the next two pull requests of issue 2004.
- Adding, replacing, reordering or deleting topo photos: issue 2010.
- The geometry both apps draw a line with (marker size, number disc, paint order): issue 1520.
- Refused lines that are opened while the device still shows them: issue 1984. Its fix lands in the shared session
  and then serves both apps.
- Any change to a rule, the faults the plan review found included (design, "Found, not changed").

## Capabilities

### New Capabilities

- `topo/line-editing`: the rules both apps edit a topo's lines by. They exist in the PWA and have no spec yet.

### Modified Capabilities

None.

## Impact

- `packages/shared/src/topo/editor/`: new `line.ts`, `session.ts`, `snap.ts`, `marks.ts` and their tests
- `apps/web/src/lib/entities/guidebook/topo/editor/`: `editor.svelte.ts` shrinks to the store, `TopoEditorStage.svelte`
  takes the three rules from shared
- Importers of the moved names: `topo/write/writes.ts`, and the page, card, toolbar, key handler and tests in
  `apps/web/src/routes/(app)/blocks/[id]/topos/edit/`
- `.fallow-health-baseline.json` and `.fallow-dupes-baseline.json`: the entries of the moved files go
- No table, route, mutator or synced stream
