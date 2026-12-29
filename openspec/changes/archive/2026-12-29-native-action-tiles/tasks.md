# Tasks

## 1. Which buttons there are

- [x] 1.1 Modify `rules/entries.ts`, test first in `entries.test.ts`: the row ends with more, with share for an empty list and on parking, with more while the role is unknown, for every screen.
- [x] 1.2 Move `look`, `colors` and `shape` into `tile/look/`. Modify `rules/menu.ts`, test first in `menu.test.ts`: share has its word and icon and stands in the first group alone.
  - Apply note: `TileFace` and `TileButton` have no story, and `stories.test.ts` accepts that only while `MoreMenu` stands beside them. So `MoreMenu` stays in `tile/`, and `look`, `colors` and `shape` move into `tile/look/`.
- [x] 1.3 Modify `ActionRow.tsx`: `menu` in place of the child, and share is handled there. Replace `PlaceMenu.tsx` by `usePlaceMenu.ts` (create), with its line in `stories.test.ts`; modify `RouteActions`, `PlaceActions` and the stories. Verify: native typecheck and tests.

## 2. How they look

- [x] 2.1 Create `TileRow.tsx`, `TileRow.android.tsx` and `TileFace.android.tsx`, modify `TileFace.tsx`. Verify: both platforms bundle, and Android looks as before.
  - Apply note: A pair needs a largest width of its own, that of its tiles and the gap, or a hole opens between the pairs on a tablet.
- [x] 2.2 iOS: modify `look.ts`, `colors.ts`, `shape.ts`, `TileButton.tsx`, `ActionTile.tsx` and `MoreMenu.tsx` for the tile's size, ground, ink and corners. Verify: the stories on an iPhone, "Directions" whole on 320 points.
- [x] 2.3 iOS: Favorite blends its ground and rolls its count, with reduced motion too. Verify: a recording.
- [x] 2.4 Android: Map with its word, only the first action filled. Verify: the stories on the phone.
  - Apply note: The row tells the tile that it is the main one with a prop of its own (`main`), or `tileKind` fills Map too.
- [x] 2.5 Modify the stories: every screen, saved with a count, loading, no location, only share, 320 wide, on glass. Verify: each one opened on both platforms.
- [x] 2.6 Correct the three requirements and decision 27 of `add-native-app`, and the lines on `src/actions/` and on `PlaceMenu` in `apps/native/AGENTS.md`. Verify: `openspec validate` of both changes.

## 3. Check it

- [x] 3.1 First screenshots for iPhone and Android to the owner, before the review.
- [x] 3.2 Share from the menu opens the share sheet on iPhone, iPad and Android.
- [x] 3.3 Block, area, parking and route on both platforms: light and dark, English and German, 320 wide, largest text, phone and tablet in both orientations, the panel beside the map, half and full height of the sheet.
  - Not seen: landscape and a tablet on Android, the smallest iPhone and the foldable.
- [x] 3.4 VoiceOver's tree and TalkBack: one name for each button, the count and the state.
- [x] 3.5 Recordings of saving, the menu and the sheet's pull on both, with and without reduced motion.
  - Not recorded: the pull with reduced motion on Android. The finger drives it.
- [x] 3.6 Prettier, eslint, native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered
