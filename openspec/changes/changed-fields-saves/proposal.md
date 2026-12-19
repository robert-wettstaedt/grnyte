# Proposal

## Why

Area, block, route and ascent edits already send only what they changed, with the values they replace (`was`), so
another member's change to a different field survives. The region name, the map layers and the topo lines still save a
whole value. A save there either overwrites a change made meanwhile (region name) or is refused because anything on
the page changed (map layers, every line on a topo photo). Moves, merges and reorders already send `was`, but every
handler still accepts a write without it and falls back to older checks (`known` fingerprints) or to none. The native
app (#1239) should ship with one write shape from its first build, so the old shapes go now (#1245).

## What Changes

- **Region name**: `regions.update` carries `was` for the name. A name someone else changed since the form loaded is
  refused as a conflict on the field, with Mine and Theirs, as an area edit is.
- **Map layers**: a save sends one layer, as it was loaded (`was`, none for an add) and as it should be (`layer`, none
  for a remove). The server writes only that layer. Another admin's change to a different layer survives; a change
  to the same layer is a conflict shown on the layer form. The server also refuses a layer whose address and
  parameters equal another stored layer.
- **Topo lines**: a save sends only the lines it touched, each with the path it replaces. Another member's change to
  a different route's line on the same photo survives; a change to the same line is a conflict, as today.
- **Photo delete works offline**: deleting a topo photo queues and applies once, with the same confirm and no Undo, as online.
- **`was` is required** on every write that has one: area, block, route, ascent, region name, map layers, block
  location, topo lines, moves, merges, block and topo reorders.
- **`known` retires**: the route lists, block pin, map layers and topo line fingerprints, the `knownTopoLines`
  count on route move and merge (their `topoLines` fingerprint becomes required), their `*Stale` messages
  (`routes_listsStale`, `blocks_locationStale`, `regions_mapLayersStale`, `topos_linesStale`), and every
  `was == null` path in the handlers.
- **Naming**: "clash" becomes "conflict" wherever it means a refused edit, in code, tests and specs, as the first
  commit. CONTEXT.md defines "conflict". "Clash" meaning a collision stays.
- **AGENTS.md**: the fingerprint rule is replaced by the rule that a write sending more than one field, or one entry
  of a list, sends `was`.

## Non-goals

- User settings, member role, file visibility, video source and the region tag writes: one-field or intent writes
  where `was` would only refuse a same-field change (for your own settings, your own later tap).
- Making region writes queueable; adding a history event for region name or map layer changes (a conflict on them
  names no author).
- Stable ids for map layers, layer reordering, merging line geometry.
- Photo upload and replace offline; Undo for a photo delete (online has none either).
- Renaming "clash" where it means a collision (DOM ids, unique keys, duplicate names).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/offline-edits`: an edit writes only what it changed now covers the region name, one map layer and the touched
  topo lines; a topo save is refused only for a line it touched; "clash" wording becomes "conflict".
- `map/region-layers`: a layer's page saves that layer alone, refused only when that layer changed; "older app
  versions never delete a template layer" and the stale-save scenario are rewritten; duplicate layers are refused by
  the server; the fingerprint wording goes.
- `sync/mutations`: the "Stale lists" scenario (name kept) now describes a list save that is not refused, and a
  scenario for a field conflict is added.
- `sync/offline-writes`: deleting a topo photo works offline and applies once, with no Undo, as online.

## Impact

- Entity modules: `area`, `block`, `route`, `ascent` (`dto.ts`, `save.server.ts`, `queue.ts`), `region` (`dto.ts`,
  `edit.server.ts`, `settings.ts`, `writes.ts`), `topo` (`dto.ts`, `edit.server.ts`, `fingerprint.ts`, `queue.ts`,
  `writes.ts`, `mutators*.ts`), `merge` (`pair.server.ts`, `sides.ts`), block and area move and merge handlers,
  `region/mutators.server.ts`, `$lib/forms/was.ts`, `$lib/forms/EditKeys.svelte`, `$lib/powersync/queueable.ts`,
  `$lib/powersync/queueable.contract.json`, `$lib/components/GuidebookPicker`, `e2e/form-seeding.spec.ts`.
- Routes: `regions/[regionId]/name`, `regions/[regionId]/map-layers/**`, `blocks/[id]/topos/edit`, the area, block,
  route and ascent edit pages. No URL changes; layer page segments stay content hashes.
- Mutators: same names (`was` required; `known` removed; `regions.updateMapLayers` and
  `topos.saveLines` reshaped). Tables: none; no schema change, no backfill. `topos.delete` gains a queue entry.
- i18n: four `*Stale` keys leave both locales; new keys for a map layer conflict and the photo delete toast as
  needed.
- Docs: AGENTS.md (fingerprint rule), CONTEXT.md ("conflict"), `openspec/specs/sync/offline-edits/spec.md` wording.
- No remote function, URL or `manifest.id` changes.
  No native build exists yet, so no app build is affected.
