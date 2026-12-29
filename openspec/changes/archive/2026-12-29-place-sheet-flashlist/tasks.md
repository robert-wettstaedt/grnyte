# Tasks

## 1. Before

- [x] 1.1 Build a release app of `develop` with temporary time stamps, from the request to open a place to its name and its first row on screen. The stamps are never committed.
- [x] 1.2 On the Android phone, for a block with one route, one with about 41 routes with photos and one with about 45 without: the times over five openings each, the late frames of a scripted scroll through the long list, and recordings of an opening and of going back from a route. Write the numbers into the design.

## 2. Build it

- [x] 2.1 Modify `apps/native/package.json` and `package-lock.json`: `@shopify/flash-list` in the version Expo names (`~2.3.2`). Check: `npm ls @shopify/flash-list` shows one version.
- [x] 2.2 Create `ui/kind/CardRow.tsx` out of `ui/kind/LinkCard.tsx` with a story of its own, and use it there. Check: the stories of `LinkCard` look and move as before.
- [x] 2.3 Create `map/place/list/cells.ts` and `motion/arrivals.ts`, each with its test, test first: the first and the last row, a single row, a place that opens, rows that stay as they are, a row that comes at the top and at the end, one that goes, two that change places, and one that goes and comes back at once.
- [x] 2.4 Create `map/place/list/inside.tsx` out of `PlaceBody.tsx`: the heading and the rows of a place. Modify `PlaceBody.tsx` to draw no rows. Checked by 2.7.
- [x] 2.5 Create `map/place/list/PlaceCell.tsx`, `motion/useSlide.ts` and `motion/useArrivals.ts`: the keyed view with the fade and the transition. Checked by the story of 2.8 with the button.
- [x] 2.6 Create `map/place/list/PlaceList.tsx`: the list, its head, the ground on iOS. Checked by 2.7.
- [x] 2.7 Move `map/place/useKeptScroll.ts` to `map/place/list/scroll/`, its logic with tests to `kept.ts` beside it, and let it remember the row by its key and index (#P24), and let go of it when the rows change (#P21). Modify it, `map/place/places.tsx` (the type of what is remembered) and `map/place/body/PlacePage.tsx` to use the list. Check in the app: a block, a sector, an area, a parking spot, the search results and a place that is gone.
- [x] 2.8 Create `PlaceList.stories.tsx` with the rows from the stories of `PlaceBody`, a block of 41 routes with names of one and of two lines, and a button above the list that takes a row away and brings it back. Modify `PlaceBody.stories.tsx`: what stands above the rows. Check: `src/stories.test.ts`.
- [x] 2.9 Modify `apps/native/AGENTS.md`: where a long list comes from, what a row in FlashList has to watch for, and the transition of `top` as an exception to the shared spring. Check: every name in it is found in the code.

- [x] 2.10 Create `map/place/list/useBuildUp.ts`: four rows at first on Android, the others in steps or once the reader scrolls, and the usual draw distance for a list that comes back. Modify `useKeptScroll.ts`: it keeps the former room for a second. Modify `PlaceList.tsx`: it is hidden until its rows have their heights. Checked by 4.2.

## 3. Check it

- [x] 3.1 The sheet on both systems: pulled up and down with the list at its top, in the middle and at its end; back from a route's page to the same row, also with names of two lines above it; from one block to another and back.
- [x] 3.2 `/grnyte-verify-native` on both: phone, tablet and foldable, portrait and landscape, light and dark, German, largest text. The row heights are the same as on `develop`.
- [x] 3.3 Recordings on both, with and without reduced motion: a place opens, back from a route with the list left partway into a high row, a row comes and goes in view and above the rows in view, also twice within 0.4 s, a list with rows of different heights scrolled down and up, a fling to the end and back, one block after another, and on Android back to a block whose list was left far down. Also a row that comes above an untouched list just gone back to (#P21), and one that has come and is scrolled out of reach and back, or came out of reach (#P22).
- [x] 3.4 Screen readers: TalkBack through a long list to its last row and back. On iOS the tree, with the rows in their order.

## 4. After

- [x] 4.1 Build the release app again from this branch, with the same time stamps.
- [x] 4.2 Repeat 1.2 the same way and put both columns into the design. Set the steps of 2.10 by it. Going back from a route takes about as long as opening.

## 5. Hand back

- [x] 5.1 No new text, so no i18n keys. Prettier, eslint, native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [ ] [later] #1797 On an iPhone the action tiles tell their height after they show, so what stands below them moves by 56 points when a place opens. Before this change too.
