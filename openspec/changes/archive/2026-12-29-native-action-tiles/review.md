# Plan review

Status: clean, 2026-12-28

Round 1: `9f59aa665`. Round 2: `608682604`, clean; all rows confirmed.

## Paraphrase, round 1

**What this proposes.** The action row of a place or route gets visible words. On iPhone and iPad it becomes equal tiles with the icon above the word (Directions, Map, Favorite with its count, More), which break two by two when room is short. On Android, Directions and Map are Material buttons with icon and word; Favorite and More stay icon buttons, and Map loses its word in a narrow window or with large text. Share moves to the top of the More menu, and becomes a button in More's place where the role allows no other entry. Headers, writes, messages and the role rules stay as they are.

**How the existing system works.** `ActionRow` draws `ActionTile`s in the order `rowActions` gives, and takes the more menu as its child. The first action is a labelled main button and the rest are round icons, sized for both platforms in `tile/look.ts`. `RouteActions` and `PlaceActions` are the callers. The place's menu is the component `PlaceMenu`, which decides by itself whether it draws anything; the route page waits for the role first. Favorites are read from the device, saved with `saveFavorite`, and links are shared with `shareLink`.

## Paraphrase, round 2

**What this proposes.** The action row of places and routes gets visible words. On iPhone and iPad it becomes tiles with the icon above the word (Directions filled, Map, Favorite with its count, More). Tiles on one line are equally wide and wrap in pairs when room is short. On Android the first action and Map are Material buttons with icon and word, the rest stay icon buttons, and the row takes a second line when it does not fit. Share becomes the first entry of the More menu. It stays a button in More's place where the role allows no other entry, and always on a parking spot. Headers, role rules, writes and messages do not change.

**How the existing system works.** `ActionRow` lays out `ActionTile`s in the order `rowActions` gives and takes the more menu as its child. `tile/look.ts` sizes the tiles for both platforms. The first tile is the labelled main button and the others are round icons. `RouteActions` and `PlaceActions` are the callers. The route page waits for the role, while `PlaceMenu` decides by itself whether it draws anything; parking has no menu. Favorites are a synced stream read from the device, saved with `saveFavorite`; links go through `shareLink`.

## Claims

Checked at `9f59aa665`: all hold, except that parking has a menu (#P1), and that the contrast named no ground (#P13).

## Findings

| #    | raised by         | file                     | severity   | claim                                                                                             | status     | reason                                                                  |
| ---- | ----------------- | ------------------------ | ---------- | ------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------- |
| #P1  | reader, grounding | design.md, spec.md       | blocker    | Parking has no More menu today and its data no region; the plan read that as a role not known yet | fixed      | Parking always ends with Share; no menu for it here                     |
| #P2  | reader, grounding | design.md                | major      | Map's word depended on the window, but the row can stand in a 340 dp card                         | fixed      | The rule is gone; the row takes a second line, as today                 |
| #P3  | reader, grounding | design.md                | major      | The width sum left out a count of three characters                                                | fixed      | Same; the case is named                                                 |
| #P4  | reader, grounding | design.md, spec.md       | major      | Three tiles that wrap are not equal                                                               | fixed      | Spec asks for equal width per line; a pair grows by its number of tiles |
| #P5  | reader            | design.md                | major      | The word's size is missing, and 66 points looks too small for it                                  | fixed      | 12 points; 66 is derived from it and measured first                     |
| #P6  | reader, grounding | design.md, spec.md       | major      | Open whether an area's Favorite is filled                                                         | fixed      | It is not, as today                                                     |
| #P7  | grounding         | tasks.md                 | major      | `stories.test.ts` cannot show that the stories exist                                              | fixed      | Each is opened on both platforms                                        |
| #P8  | grounding         | tasks.md                 | major      | Files not marked create or modify, Android would pick up iOS files in between                     | fixed      | Marked, and the platform pairs are made in one task                     |
| #P9  | reader, grounding | design.md                | apply-note | `tile/` would hold 9 modules                                                                      | fixed      | `actions/menu/`                                                         |
| #P10 | reader, grounding | tasks.md, .openspec.yaml | apply-note | `stories.test.ts` and a second line of `AGENTS.md` name `PlaceMenu`                               | fixed      | In the tasks and `x-paths`                                              |
| #P11 | reader            | spec.md                  | apply-note | "The same for every role" against Share in the place of More                                      | fixed      | Reworded                                                                |
| #P12 | reader            | design.md                | apply-note | What a missing `menu` means                                                                       | fixed      | Required but for parking                                                |
| #P13 | grounding         | design.md                | apply-note | The contrast names no ground                                                                      | fixed      | Named, with the numbers                                                 |
| #P14 | grounding         | proposal.md              | apply-note | The change at once was decided in #1759                                                           | fixed      | Corrected                                                               |
| #P15 | reader, grounding | design.md, tasks.md      | apply-note | Moving `MoreMenu` away from `TileFace` and `TileButton` makes `stories.test.ts` fail              | apply-note | Under 1.2: the look moves instead                                       |
| #P16 | reader            | design.md                | apply-note | Only the tile has a largest width, not the pair                                                   | apply-note | Under 2.1                                                               |
| #P17 | reader            | design.md                | apply-note | Nothing tells `tileKind` which tile is first                                                      | apply-note | Under 2.4                                                               |
