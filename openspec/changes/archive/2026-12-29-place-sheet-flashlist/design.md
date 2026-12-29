# Design

## Context

All paths are in `apps/native/src/`. The data is the live query of `map/place/body/data/useDetails.ts` on the device's database, unchanged. Nothing is written, and no schema, server read, mutator or remote function changes.

- `map/place/body/PlacePage.tsx` is one place of the sheet, the panel or the card: `SheetHeader`, and below it one `ScrollView` that holds the search results, the notice for a place that is gone, or `PlaceBody`.
- `map/place/body/PlaceBody.tsx` draws the parent, the distance, the actions, the coordinates, and the rows with `ui/kind/LinkCard.tsx`, which maps every link to a `LinkRow` at once.
- `map/place/useKeptScroll.ts` puts a list back to where its visit was left.
- A visit is one entry in the sheet's way back, `Visit` in `map/place/history.ts`; the same place can be in it twice. iOS has one `PlacePage` per visit. Android has a single one for all of them, because Material's sheet drags with the first list it finds and never looks for another (`PlaceStack.android.tsx`).

Measured in #1763 in a release build on the Android phone: the query answers after 65 ms with any number of routes. Building the rows then takes 33 ms with one route and 477 ms with 41, and the longest frame after that 102 ms and 247 ms.

Facts about FlashList 2.3.3, read in its source:

- It is JavaScript only: no native module, so no new native build and no R8 rule.
- It places each row absolutely at a `top` it computes from measured heights, and estimates rows it has not built from the average of the last ones of the same type.
- Its first drawing covers only the rows in view, from the top or from `initialScrollIndex`. After that it also builds `drawDistance` × 2 points around them (250 × 2 as delivered), most of it in the direction of the scroll. At the top all of it lies below.
- It reuses the component of a row that left for one that comes, and moves it there.
- `CellRendererComponent` replaces the view around each row. It gets the position as `style`, the `index`, a `ref` that the list measures, and an `onLayout` that has to be passed on.
- A row's content is drawn again when its item changes, not when only its index does.
- It keeps the first visible row in place when rows change above it, unless `maintainVisibleContentPosition` is disabled.

Measured before this change, with a release build of `develop` on the Android phone, from the request to open to the second frame after the name and the first row are committed, five openings each in turns:

| Block                        | Shortest | Median | Longest | Late frames in a scripted fling, three runs |
| ---------------------------- | -------- | ------ | ------- | ------------------------------------------- |
| 41 routes, 21 with a photo   | 656 ms   | 859 ms | 1061 ms | 1.8%, 1.8%, 1.8%                            |
| 45 routes, none with a photo | 660 ms   | 817 ms | 912 ms  | 1.8%, 0.8%, 0.8%                            |
| 1 route                      | 309 ms   | 337 ms | 419 ms  |                                             |

Going back from a route's page builds the sheet anew as well: in a recording it stands empty for about half a second.

## Decisions

### One list for everything the sheet shows

`PlacePage` draws a new `map/place/list/PlaceList.tsx`, a FlashList that is always there, in place of its `ScrollView`. Results, the notice and `PlaceBody` are its `ListHeaderComponent`, and its data is empty where a place has no rows. So the list
Android's sheet drags with stays the same view for every place, as today. It keeps what the `ScrollView` had: `nestedScrollEnabled`, the content one point higher than the view, the space at the bottom and the opacity at the lowest height.

The new folder stands beside `body/`, which already holds seven modules, and takes `scroll/useKeptScroll.ts` (with its logic in `scroll/kept.ts`) in, so `map/place/` holds as many as before.

`PlaceBody` keeps all it draws except the rows. Which rows a place has, and the heading above them, moves into `list/inside.tsx`, from which `PlacePage` hands them to the list.

Making the head the list's first row was the alternative. It would count in the average height, and a head that grows would push the rows with the slide meant for changed rows.

### One row for two groups

`LinkCard` stays for the short lists of a route's page. What it does per link (the words, `alike`, the test id) moves to a new `ui/kind/CardRow.tsx`, used by `LinkCard` and by the list. Whether a row is the first or the last of its group is part of the list's item,
because a changed index alone does not draw a row again.

### Each row keeps its own view

`list/PlaceCell.tsx` is the `CellRendererComponent`. It draws an `Animated.View` keyed by the row's link, so a component that FlashList hands to another row starts anew. Without that, the photo of the row before would fade into the next one's, and a cell that is
moved to another row would slide across the list. FlashList also gives every cell an opacity, for sticky headers, which would fight the fades. The cell leaves it out. The price is that a row is built when it comes into reach instead of refilled. It is measured (task 4.2). It did cost frames while scrolling, so the rows are built ahead ("The list is built in steps"). `keyExtractor` gives the list the same keys, or an added row would give every row below it a new one.

### Rows slide with a transition of `top`

Reanimated's `layout` animation, which `LinkCard` uses, compares positions within the native parent. FlashList's inner view has no look of its own and is flattened, so that parent is the scroll content, and the rows would slide each time the head grows. The cell
therefore uses Reanimated's CSS transition on `top`, 0.4 s with an easing close to today's critically damped spring. `top` is relative to the start of the rows, so a head that grows moves them at once. The curve and its time live in `list/motion/useSlide.ts`.

This departs from `apps/native/AGENTS.md`, which wants the shared spring for motion and a Reanimated transition only for colors. `ROW_SPRING` of `ui/motion/useLayoutMotion.ts` is that spring for a value a row animates itself, through an animated style. Such a style reaches the view in an effect, after React's commit, so a corrected height (below) would stand in the wrong place for a frame. A transition without a duration applies in the commit itself. Its curve follows the spring to within 1%, so nobody sees a second kind of motion, and the note there names the exception (task 2.9).

The transition has a duration only while the rows change: from the drawing in which their keys differ from those just before, for the 0.4 s it takes and a little longer, or the last bit of a slide that started late would be a jump. Every further change starts that time anew, also one that undoes the last. Without a duration it stays attached, because Reanimated takes the place a row slides from out of the drawing before, and only if the transition was there already; a recording of a first version showed the rows jump. With reduced motion the duration is always 0.

It is off otherwise because FlashList guesses the height of a row it has not built and corrects it when the row comes into reach, at any time while the place is open. With names of one and of two lines such a correction moves the rows below, and it has to do that at once.

### Which rows fade in

`LinkCard` skips the fade of the rows it starts with. In a list, a row also mounts because it came into reach. So a row fades in only if it is new among the keys and mounts within those same 0.4 s. After them it does not fade when it is scrolled away and back,
nor when it arrived out of reach and is scrolled to later. A place that opens has no rows before, so nothing fades or slides. This rule and the one for the transition are one pure function, `arrivals` in `list/motion/arrivals.ts`, with a Node test. `useArrivals.ts` beside it keeps the keys and the time. The fade out stays on the cell. The whole list sits in
`LayoutAnimationConfig skipExiting`, so a page that closes takes its rows with it.

On Android another place brings other rows into the same list, and the old ones fade out for 80 ms on a page that starts at an opacity of 0 and comes in from the side. A recording showed them for about 60 ms, so the
list is invisible until the new place's content is there.

### The ground behind the rows on iOS

On iOS the rows are bare and one ground lies behind all of them, so that nothing shows between two rows that close up. In the list it is an absolute view at the bottom edge of the head, as high as all rows, drawn before them and so behind them. The height comes from FlashList's own
layout (`getChildContainerDimensions`), read in `onCommitLayoutEffect`, before the frame is shown. React ignores a height that has not changed, so this does not loop. It moves with the same transition as the rows. Android's rows bring their own ground, as before.

### The list is built in steps

FlashList builds all rows in view in one go, and nothing of the sheet shows before. With that alone the block with 41 routes took 690 ms, and 6 to 7% of the frames of a fling were late, because a row takes about 35 ms to build on the Android phone. So `list/useBuildUp.ts` gives the list four rows at first, about what the sheet shows at half height. Every 32 ms it gives four more and raises the draw distance by 130 points, up to twenty times. The four rows are Android's alone: its list is as high as the full sheet even while the sheet stands at half height, and would build all of that. On iOS the list is as high as what shows, so it has all rows from the start and only the draw distance grows. With four rows a sheet at full height showed a closed card of four there for a moment. Android's rows bring their own ground, so there the card only grows. As soon as the reader drags the list, it gets all rows on Android too, or a fling right after the opening would stop at the eighth or twelfth. One within about the first third of a second still does, because the app is busy with the first rows and hears of the drag late; the rest is there 0.2 s later. Each step is a task of its own, so the rows that are there show, and touches are heard in between. In the end about forty rows on either side are ready, and a fling builds none in a list of this length.

Measured in a release build on the Android phone, from the tap to the frame with the name and the first rows, before on the base without the native icons:

| Block     | Before              | After                |
| --------- | ------------------- | -------------------- |
| 41 routes | 859 ms (5 openings) | 430 ms (10 openings) |
| 45 routes | 817 ms (5)          | 399 ms (5)           |
| 1 route   | 337 ms (5)          | 364 ms (10)          |

On that same base, without the native icons, this list took 422 ms for 41 routes and 340 ms for one, so the gain is the list's and not the icons'. So a long block still takes about 65 ms longer than one with a single route. 1 to 2% of the frames of a scroll are late, as before. The first scroll of a block had up to 5.5% in one run and 2% in others. The slow frames there spend their time in the graphics step (the first drawing of a row), not in building rows.

A list that comes back gets all its rows at once, or it could not start at the kept one, and FlashList's own draw distance from the start: without any, its first drawing held only the row at the top edge.

### Back to where the list was

A sheet that comes back from a route's page is a new list, on both systems. If it drew its top first and scrolled then, the reader would see the wrong rows or a bare ground for some frames; both showed in recordings of a trial. So the list starts where it was left: `useKeptScroll` remembers the row at the
top edge and how far it was scrolled into it, and hands them to FlashList as `initialScrollIndex` and its `viewOffset`. It does so before the rows are known, with the remembered index: FlashList decides when it is built whether it starts further down, and only then leaves its own correction of the place off at first. The first drawing then covers the rows there, as many as at the top. A recording of that shows the name and the kept rows in the same first frame. Until the query answers, the sheet has neither, as when it opens.

FlashList counts that first drawing from the top of the row and not from where the list is scrolled to in it, so up to one row can be missing at the lower edge for a frame. It is looked at with a list that was left partway into a high row (task 3.3).

The row is remembered by its key. Another route may have come or gone while the route's page was open, and FlashList throws for an index past the end. So the index is remembered beside the key, and a list whose row is gone starts at that index, or at its last row.

It remembers the row and not the offset, because the rows above it are not built then and only have guessed heights, and a name in two lines is 22 points higher than one in one line. A list left at its head has no such row and keeps the offset. `onCommitLayoutEffect` sets the place again once the rows
have their heights, before the frame shows. The height of the head is remembered as well and set for the first second. The action tiles are the system's own (Expo UI) and tell their height only after they show. On an iPhone they are 56 points too low at first: the rows stood one row off for some frames, and the scroll that followed was taken for the reader's. On Android they are 152 points too high at first, because of the 200 points high view behind a tile that fades its color, and the list started two and a half rows too far down. For the same second the content is kept as high as it has to be to reach the kept place: Android's list scrolls no further than its content, and the command to scroll comes before the rows are in it. And the list has an opacity of 0 until its rows have their heights, because Android otherwise shows some frames with the rows 200 points apart, which is FlashList's guess. The list's own height counts as the screen's until it is known. With 0 the content was one screen too short, and recordings on Android showed other rows for about 0.1 s. Hiding the list until a scroll event tells that it stands there cost another 0.1 s of an empty sheet, because FlashList drops the events of the first 100 ms. The same late height moves the rows when a place opens, before this change too; #1797 is about that.

Until the reader moves the list, every change of its content does so too, as before. After the first second it is sent again only where the place itself has moved, or a TalkBack user who moves on would be thrown back: neither system tells a drag for a screen reader. So a scroll event counts as the reader's if the list stands at none of the places it was sent to in this visit. On Android that holds after the first second, because the one list still hears the scroll of the last place before. A change of the rows themselves ends that: they slide, and following the kept row as well would move them twice. Android's one list goes back to an earlier place by the same call, without a new first drawing. FlashList learns where it is from the scroll event and builds the rows there after it, so for some frames there may be none. The page starts at an opacity of 0 and comes in from the side, which hides that: in recordings with the list left halfway down, the right rows are in the first frame that shows any.

FlashList's own correction (`maintainVisibleContentPosition`) is off in a list that comes back until the reader moves it or its rows change. Together with ours it moved the rows twice, by up to 7 points for 0.2 s. The drawing that turns it on goes without a correction, because FlashList would compare with a position from before. FlashList also sends a new list to its first row for 0.1 s after the rows show, which pulled a finger back that already moved it. So the list loses its `initialScrollIndex` once it is moved.

When the reader then scrolls up, rows with guessed heights come into reach above. `maintainVisibleContentPosition`, on as delivered from then on, keeps the rows in view where they are while those are corrected. When the rows themselves change it must not: a route that arrives above the first row would scroll the head away, and the rows are to slide. For that one drawing the list calls `prepareForLayoutAnimationRender`, which FlashList has for this. The call comes from an insertion effect in `useArrivals`, because FlashList's own layout effects, as those of a child, run before the ones of `PlaceList`.

### No component tests

There is no component runner. What is a rule (`cells.ts`, `motion/arrivals.ts`, `scroll/kept.ts`) gets a Node test, the rest is checked in stories, in the app and by the measurement.

## Risks / Trade-offs

- Where names of one and of two lines stand together, a row that comes or goes makes some rows trail the others by up to 11 points for a quarter of a second, because FlashList places them by the height of the row before and corrects it during the slide → left so. Nothing overlaps or jumps, and all rows end in their places.
- A fast fling can outrun the rows and show the bare ground → measured on the Android phone with the same block, and looked at in a recording. A larger draw distance helps, at the cost of the opening.
- The first drawing takes several passes, because FlashList starts with an estimate of 200 points a row and two rows a pass → the list is hidden until they are through, and starts with four rows ("The list is built in steps").
- React Native Screens #4994: a list that mounts after the sheet can drag the sheet instead of scrolling → the list is there from the start, as today.
- The place that is gone back to depends on `getLayout` and `computeVisibleIndices` of FlashList's ref, both documented → `scrollToOffset` alone stays as the fallback without a row.
- A second list library user comes with #1332. It finds the dependency there and takes nothing else from here.
