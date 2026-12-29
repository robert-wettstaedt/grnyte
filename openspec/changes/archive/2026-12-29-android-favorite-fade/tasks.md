# Tasks

## 1. Build the fade

- [x] 1.1 Create `switching/fade.ts` and `switching/TileGround.android.tsx`, and put the ground into the toggle of `TileButton.android.tsx`. Verify on the phone: it covers the whole button with and without the word, follows the corners, lets the ripple show and takes no press.
- [x] 1.2 Create `switching/SwitchingFace.android.tsx` and use it in `ActionTile.android.tsx` for every tile that switches; the labelled toggle keeps a transparent face. Reduce `TileIcon.android.tsx` to one icon. Verify: the stories look as before at rest.
  - Apply note: With one icon `TileIcon.android.tsx` equals `TileIcon.tsx`, so it is deleted. A comment in `TileIcon.tsx` changes with it, the only change in a file of iOS.
  - Apply note: `src/stories.test.ts` asks for a story of `TileFace`, which a module of another folder now imports. Create `TileFace.stories.tsx`.
  - Apply note: Centered in the new width, the two icons would lie about 7 dp apart where a number appears. A leaving face keeps its old width at the leading edge, where the icon stands almost still.
  - Apply note: The toggle still gets a face only on a tile with its word. What goes is the ink of that face.
  - Apply note: A number that comes with the press is drawn in the middle of the fade, so the hidden face has it before (decision 3), and `count` is absent where it is not known.
- [x] 1.3 Correct what `apps/native/AGENTS.md` says about `background` not animating: name the cause, and `TileGround` beside `GradeChip`.

## 2. Check it

- [x] 2.1 First recording for the owner, before the review.
- [x] 2.2 Recordings read frame by frame, on and off, light and dark: ground, icon and number together, about 150 ms, no overshoot, no second shape at the edge. Pressed again halfway. From no number to 1 and back, and 9 to 10. With and without the word.
  - Apply note: A development build now and then stalls the fade and widens the button some frames late. A release build does neither, so judge the motion there.
- [x] 2.3 With the system's animations off: at once.
- [x] 2.4 TalkBack: one button with its name, number and state, with and without the word. The ripple shows.
  - Apply note: A finger resting on the button found nothing, because the hosted ground lay under it. The ground now has the button's label (decision 1).
- [x] 2.5 Largest text, German, narrow window, and Favorite while the favorites load.
- [x] 2.6 Prettier, eslint, the tests of `src/actions/` and `src/stories.test.ts`, native typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered
