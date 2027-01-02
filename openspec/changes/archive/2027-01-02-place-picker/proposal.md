# Proposal

## Why

Moving and merging areas, blocks and routes in the native app both start by picking a place in the guidebook. The app
has no such picker yet, so it comes first and alone, as a component the two later screens share.

## What Changes

- A new reusable component in `apps/native/src/picker/`: one level of the guidebook as a list of rows, with a search.
  It takes plain values, as the PWA's `GuidebookPicker.svelte` and `MovePanel.svelte` do: the rows of the level, rows
  listed first under their own heading, the path of the level, the search text, whether the rows are whole, and the
  words for an empty level. A row is opened (one level down), picked, or can only be read, and a row that cannot be
  picked says why. A path line above the rows says where the level lies and leads back up.
- Storybook stories for each state: a level with areas and blocks, a deep path, a search with and without hits,
  loading, empty, rows that cannot be picked, a long level.
- `NameSearch` (`apps/native/src/ui/search/`) takes its placeholder and Android's spoken name from the caller and can
  have its text set from outside, so that the picker uses the app's search field.
- `LinkRow` (`apps/native/src/ui/kind/`) exports its measures, so that the picker's row shares them.
- `useStep` (`apps/native/src/ui/motion/step/`) can step sideways, for a change of level.
- `apps/native/AGENTS.md` names the new folder and what `NameSearch` is now.
- A temporary page (`apps/native/src/temp/picker/`, reached from the debug page) shows the picker with fixed rows, since
  Storybook has no title bar for the iOS search field. Move (#1995) deletes it.
- The research behind the look goes into `.agents/skills/ux-research/findings.md`.

In scope: the component, its stories, its Node tests and the named changes to `NameSearch`, `LinkRow` and `useStep`.

## Non-goals

- The data behind the picker (areas, blocks, permissions) and any write. Move (#1995) and merge (#2002) bring those.
- Any lasting route or screen that uses it, the button that confirms a move, and the step that warns about topo lines.
- What only the PWA's creating on the map passes to its picker: a text at a row's end, a second heading and an order
  key.
- Photos in the rows: the PWA's picker has none, and they would need data.
- A layout of its own for tablets: the list keeps the width the page gives it.

## Capabilities

### New Capabilities

- `guidebook/native-place-picker`: how the native app lets a person pick a place in the guidebook from a level's
  rows or a search.

### Modified Capabilities

None.

## Impact

- New: `apps/native/src/picker/**`, `apps/native/src/temp/picker/**` and its route in `apps/native/src/app/(tabs)/profile/`.
- Changed: `apps/native/src/ui/search/NameSearch.tsx` and `NameSearch.android.tsx` (their callers stay as they are),
  `apps/native/src/ui/kind/LinkRow.tsx`, `apps/native/src/ui/motion/step/` and `apps/native/AGENTS.md`.
- Messages: existing `moves_*`, `merges_*` and `common_*` keys are reused in stories; a new key only for a text no
  existing key says, in both `en.json` and `de.json`.
- No entity module, route, table, remote function, URL or `manifest.id` changes. Nothing here is client-breaking.
- No new dependency: `@shopify/flash-list`, `@expo/ui` and `expo-router` are installed.
