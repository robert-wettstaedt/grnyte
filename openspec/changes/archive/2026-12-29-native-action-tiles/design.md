# Design

## Context

`ActionRow` (`apps/native/src/actions/`) lays out `ActionTile`s and takes the more menu as its child. `rowActions` (`rules/entries.ts`) gives the order.
`tile/look.ts` sizes a tile for both platforms. The callers are `RouteActions` and `PlaceActions`, the latter with `PlaceMenu`. See `proposal.md` for the why.

All reads and writes stay as they are: favorites are a synced stream read from the device, saving is the existing `saveFavorite` write, sharing is
`shareLink`. No schema change.

## Goals / Non-Goals

**Goals:** one place decides whether Share is a button or an entry; the platforms differ in the tile's face and the row's layout only.

**Non-Goals:** one look for both platforms.

## Decisions

### 1. The row knows the menu's entries

`ActionRow` takes `menu?: { entries: MenuEntry[] | undefined; onSelect }` in place of `children`. `rowActions(screen, possible, entries)` ends the row with
`'more'`, or with `'share'` when `entries` is an empty list. `undefined` means that the role is not known yet and gives `'more'`: every
member but one who lost the right to edit has at least one entry, so nothing changes for them when the role arrives. `PlaceMenu` becomes the hook `usePlaceMenu`, because a component cannot tell the row what it holds.
The route page waits for the role already. `menu` is required on every screen but
parking, whose props have none: its row ends with Share, as its data holds no region to read a role in.

Alternative: `MoreMenu` decides by itself and draws the Share tile. Then the order and the main button are decided in two places.

### 2. Share is an entry like the others

A type of the menu's own, `MenuAction` in `rules/menu.ts`, is `'share'` or a `MenuEntry`. `menuItem` has its icon and word, and `menuGroups` puts it into a group of its own at the start. The role functions never return
it, so the role table and its tests stay as they are. `ActionRow` adds it and handles its press; the callers' `onSelect` never sees it.

### 3. Face and layout differ by file

- `tile/TileFace.tsx` (iOS, modify) stacks icon with count above the word. `tile/TileFace.android.tsx` (create) keeps today's line.
- `TileRow.tsx` (iOS, create) and `TileRow.android.tsx` (create, today's wrapping line) lay the tiles out. They stand beside `ActionRow`.
- `tile/look/look.ts` keeps the scales and rules of both. The iOS padding is in `shape.ts`, Android's sizes are in `useTileLook.android.ts`. On iOS the fixed width of the round tiles and the remount by `key` go.
- `look`, `colors` and `shape` move into `tile/look/`, because `tile/` holds more than 7 modules already.

Both platforms' files are created in the same task, or Android would pick up the iOS ones in between.

### 4. Equal tiles that break by themselves

The word is 12 points, semibold, times the text scale (at most 2). "Directions", the longest word, is about 58 points wide then, and 4 on each side make the
smallest width of 66 points, times the scale. That is also what four tiles have on a screen 320 points wide: 288 less three gaps of 8.

`TileRow` puts the tiles into pairs. A tile grows from its smallest width to 120 times the scale; a pair grows by its number of tiles, so that three tiles on
one line are equal too. The pairs wrap, so four tiles become two by two and never three and one. No width is measured, so the first frame is right in the
sheet, in the panel beside the map and on the page. The largest width follows the owner's earlier wish that a button is not stretched. Of three tiles in
large text the last stands alone and may be wider than those above it.

Alternative: a count of columns from `useWindowDimensions`. It is wrong in the panel beside the map.

### 5. Ink and ground on iOS

Plain tiles take `useRowGround()`, so they match the rows on glass and on the solid sheet. The ink of plain and switched-on tiles is `onTintWash`, not `tint`:
with the rows' fill over `#e5e5ea` and `#3a3a3c`, about as far as glass goes, `tint` reaches 3.7 and 2.7 to 1, `onTintWash` 6.8 and 4.7 to 1. The corners are 18 points, continuous.

### 6. Words on Android

`labelled` no longer means "main": the first action and Map are labelled. The filled look stays with a labelled tile that is first and does not switch
(`tileKind`), so an area's Favorite keeps its present look. Measured from the parts, Directions, Map, Favorite with two digits and More are 118 + 78 + 62 +
40 dp with three gaps of 8: 322 of the 328 dp of a phone 360 dp wide. A route with 100 saves, large text or a narrower window takes a second line, as today.

Alternative: Map gives up its word where the line is short. That needs the row's measured width, for a case the second line already covers.

### 7. "Map" is seen and heard

`map_label` and `common_more` exist in both languages. The spoken name is the visible word, so that voice control finds the button by what is on it, and
Android needs no second name, which TalkBack would read as well.

## Risks / Trade-offs

- [Sharing takes two presses] → The owner accepted it for the room in the header.
- [The share sheet opens while the menu closes, and iOS may refuse to present it] → First thing to try on the simulator, on the iPad too.
- ["Directions" is wider than estimated] → Measured first, on 320 points. Then the word gets 11 points, Apple's smallest size, before the tiles break sooner.
- [`onTintWash` on a very bright or dark map behind the glass] → Checked over a light and a dark map.
