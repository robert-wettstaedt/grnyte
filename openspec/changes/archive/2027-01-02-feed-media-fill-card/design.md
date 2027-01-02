# Design

Paths are under `apps/native/src/`.

## Context

- `feed/rows/PhotoStrip.tsx` draws an entry's files as `media/grid/MediaTile.tsx` in a sideways `ScrollView`: 150 high, a gap of 8,
  the content padded by `GROUP.padding`, each tile as wide as its shape asks for, with the round corners of `STRIP.radius`, and
  12 of room below. `RowsEntry` shows it for a single row (or when rows do not show their own photos), `PlainEntry` always.
- `MediaTile` loads a photo as the 256 derivative. The other one is 1024 (`DERIVATIVE_SIZES`).
- `feed/place/PlaceItem.tsx` draws `BlockMap` inside the row's link, above the name: 12 below the row's line, indented to the
  text, with round corners. `StillMap` measures its own width and asks for a picture of that size.
- `feed/card/EntryCard.tsx` has the round corners and `overflow: 'hidden'`, and no padding: what leaves its own padding out runs
  to the edge and is cut by the card. The card is at most 640 wide (`COLUMN.maxWidth` less the margins).
- `feed/rows/` holds seven modules, the most a folder may have.

No reads, writes or tables change. An entry's files come from the synced streams as before.

## Look

Photos, videos and the map fill the card's width, as the owner decided in #1919 from sketches. **Effort: small to medium.
Deviation: some, and known**: Material says a card should not hold content that is swiped sideways. The strip of photos scrolled
sideways before, and the design of the cards (#1918) named that exception and left its look to this change.

What the issue leaves open, each with the option this plan takes:

| Question                   | Taken                                                                                                                 | Others                                                                                                                    |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Focus of the crop          | The middle, as `MediaTile` does today (none)                                                                          | Above the middle for upright photos: a guess about where a climber is (some). Finding faces: native code (large, not now) |
| Width of a tile in a strip | Its own shape at the strip's height, between 9:16 and 85 % of the card. The first that does not fit shows at least 40 | All the same width: crops every photo, calmer (none). Each as wide as the card, snapping: one per swipe, no overview      |
| Height on a wide card      | 236 on a phone, also on its side. 16:9 of the card's width on a tablet                                                | Always 236: a single photo is cut to a band of 2.7:1 on a tablet                                                          |
| The map in the row         | Above the name and 12 below the row's line, as today, only wider                                                      | Below the name, ending the card. No line above a picture: a second rule for lines                                         |
| Room below the photos      | 12, then the row's line, as today                                                                                     | None: the line would sit on the photo's edge                                                                              |

The first look on both phones shows one, two and many photos, a video, an upright photo of a climber and the map, in light and
dark. The focus of the crop is a question to the owner there, with real photos.

## Decisions

**The sizes are a rule with tests: `feed/rows/photos/sizes.ts`.** `stripHeight(card, low)` is 236, or 9/16 of the card's width
where that is more. In a low window (`useWindowSize().height === 'compact'`, a phone on its side) it stays 236.
`tileWidths(aspects, card, height)` answers a width for each file: one takes the card, two share it less the gap, three or more
take `aspect × height` between `9/16 × height` and `0.85 × card`. A video's shape is not stored, so it counts as 16:9. Tiles that
together are narrower than the card are stretched to fill it, and then nothing scrolls. The first tile that does not fit shows at
least 40 of itself: when it would show less, the tiles before it get narrower by that much, also below `9/16 × height`, so three
upright photos never look like a finished pair. Widths are not rounded: the card's measured width is no whole number on Android.

**`PhotoStrip` moves to `feed/rows/photos/`** with its story and the sizes, since `feed/rows/` is full. It measures the card's
width itself (`onLayout`, as `StillMap` does). It is always one sideways `ScrollView`, also for one and two files: a tile then
stays the same view when the count changes, so its width can move. The strip scrolls only when its content is wider than the
card. Until the width is known the strip has its height and no tiles, so nothing below it moves.

**`MediaTile` gets `fill` and `square`.** With `fill`, beside its `height`, the tile
takes the size of the view around it in place of its shape's. It draws the 256 derivative at once and the 1024 over it, as the
viewer's `Photo` does: the narrowest tile of a strip is already wider than 256 pixels on a phone, and the viewer's first layer
is the 256, which also has to be there offline. `square` leaves the corners out. `Thumbs` and `MediaGrid` pass neither and stay
as they are. A second tile component for the feed would copy the video states, the press and the labels.

**A video in a filled tile keeps its poster's shape inside.** The moving preview is a 16:9 picture with bars, which `cover` cuts
off only in a box of the poster's shape (`VideoPoster`). With `fill`, `MediaTile` lays the poster and preview into such a box,
centred and large enough to cover the tile, and the tile cuts the rest. The layout sizes it: the poster's shape, the
width the tile's height asks for, and at least the tile's width. `VideoPoster` does not change. The stories' pictures are all square, so an upright video is
checked on the devices.

**The map loses its margins and corners in `PlaceItem`** (`styles.map` keeps `marginTop: 12`). `StillMap` already asks for a
picture of the width it measures. `BlockMap` and `StillMap` do not change, so the form and the sheet of changes keep their look.

**Motion: a tile's width springs, from nothing and to nothing.** The tiles stand in the row's flow, so the place of each one
follows from the widths before it, and one spring moves everything. Each tile stands in `feed/rows/photos/StripTile.tsx`, a view
that springs to its width and opacity itself (`withSpring` with `ROW_SPRING`, at once with reduced motion) and cuts what does not
fit. Its gap belongs to its width, so a tile of no width leaves no gap. A tile that joins after the strip's first draw starts at
no width. A file that leaves is kept as a leaving tile, which springs to no width and is dropped when it got there. That is
`ui/motion/usePresence.ts`, which toasts, pills and refusals use: it gets ids that may be strings and a way to keep what has
gone at its place, where it sorts by id today. Its rule becomes a function of its own in that module, with tests. Reanimated's `layout`,
`entering` and `exiting` are not used for tiles: a layout transition moves a view's frame while the tile inside takes its new
width at once, and a view that leaves with `exiting` is out of the row at once, so its neighbours jump. The strip's frame is
always there, also without files, as an `Animated.View` with `layout={spring}`: its room opens and closes with the card.

**System and library options.** Expo UI has no carousel for React Native views: Material's `HorizontalMultiBrowseCarousel` and
`HorizontalUncontainedCarousel` (Compose) and SwiftUI's `ScrollView` with `scrollTargetBehavior` are native trees of their own,
which would need a host per card in a list and could not hold `expo-image` tiles that move with the app's spring. React Native's
`ScrollView` is the one already used. `expo-image` has `contentPosition` for a crop's focus and no way to find a subject.

**Guidelines.**

| Page                                                                                              | What it says                                                                                                                                      | Here                                                                                                                       |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Material 3, [Cards, guidelines](https://m3.material.io/components/cards/guidelines)               | A card can hold images and video. It should not hold content that is swiped, such as an image carousel                                            | Differs for three or more photos, as before and as chosen. One and two do not scroll                                       |
| Material 3, [Carousel, guidelines](https://m3.material.io/components/carousel/guidelines)         | Uncontained, multi-aspect: items between 9:16 and 16:9, flowing past the edge, default scrolling. All items need a way to be seen without swiping | The strip's widths and scrolling follow it. A press opens the viewer, which pages through the photos of the feed's entries |
| Apple, [Scroll views](https://developer.apple.com/design/human-interface-guidelines/scroll-views) | A sideways scroll view inside a vertical one is fine. Show a part of the next content at the edge to say that there is more                       | Followed: a tile is at most 85 % of the card                                                                               |
| Apple, [Collections](https://developer.apple.com/design/human-interface-guidelines/collections)   | A row or a grid for pictures, no layout of its own. Changes of the layout must be easy to follow                                                  | A row. A photo that joins changes the layout by a sync, and moves in one spring                                            |
| Apple, [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)             | Scale artwork to fill, never change its shape                                                                                                     | Cropped with `cover`, never stretched                                                                                      |
| NN/g, [Carousels on mobile devices](https://www.nngroup.com/articles/mobile-carousels/)           | A cut-off item at the edge is the strong cue, dots are weak. People stop after 3 to 4 swipes. A gutter beside a carousel avoids the edge swipe    | The cue is followed. The card's 16 of margin is the gutter. Several tiles show per swipe                                   |
| NN/g, [Photos as web content](https://www.nngroup.com/articles/photos-as-web-content/)            | Photos of real people and details are looked at closely                                                                                           | Larger photos serve that. It says nothing on cropping                                                                      |

Apple's [Images](https://developer.apple.com/design/human-interface-guidelines/images) page says nothing on cropping photos.

**Other apps**, all three seen in store pictures only, which show a look and no behaviour: Strava's feed shows an activity's photo
from edge to edge of the entry, cropped. Untappd's check-in card shows one large cropped photo from edge to edge of the card, and
advertises it as "Bigger Photos". Komoot heads a tour with a photo as wide as the page. Strava's
[help](https://support.strava.com/en-us/articles/15401859-how-do-i-add-videos-and-photos-to-my-activity) says every shape is
accepted and the app shows at most six per activity. Not found: how any of them crops an upright photo, or what two photos look
like. Three apps are thin evidence, and the look was decided before.

**Dark patterns:** none. The strip hides nothing a person needs, and nothing plays by itself that did not before.

**What goes first, and what is tested.** Removed before anything is added: the strip's own padding, gap of 8 and height of 150.
Tests come first for `sizes.ts` and the rule of `usePresence`. The rest is look and motion, which stories and recordings show.

## What a person can see change

| Change                                           | Motion                                                                                                                                                          |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The first photo joins an entry by a sync         | The strip's room opens and the card grows with the entries below (0.4 s, no bounce). The photo widens from nothing and fades in                                 |
| A photo joins others, at any place               | It widens from nothing and fades in, and the others get narrower and move aside in the same spring                                                              |
| One becomes two, two become a strip, and back    | The widths move in the spring. The strip scrolls once it is wider than the card                                                                                 |
| A photo leaves                                   | It gets narrower down to nothing and fades out, and the others widen into its place in the same spring. After the last one the room closes and the card shrinks |
| A picture has loaded                             | At once over the tile's grey ground, as before                                                                                                                  |
| A video's preview moves over its poster          | As before, cut to the tile without the preview's bars (Android: #1893)                                                                                          |
| A tile is pressed                                | Dims, or Android's ripple, as before                                                                                                                            |
| The strip is scrolled                            | The system's scrolling, without snapping                                                                                                                        |
| The map's picture arrives, or its marker changes | As before: over the empty ground at once, the marker fades                                                                                                      |
| The card gets another width (turn, fold, split)  | The widths move in the spring, with the card. A new height is there at once                                                                                     |
| Light and dark                                   | With the system                                                                                                                                                 |
| With reduced motion                              | Everything at once                                                                                                                                              |

## Differences from the PWA

- The PWA shows a strip of thumbnails 160 high with a gap and round corners, also for one photo. Here they fill the card (chosen).
- The PWA's map is a small picture, 200 by 120, at the start of the card. Here it is as wide as the card, in the block's row (chosen).
- The PWA's strip snaps to each thumbnail. Here it scrolls freely, as Material says for tiles of different widths (open: a
  question at the first look).

## Risks / Trade-offs

- [A middle crop cuts the head of a climber high in an upright photo] → shown to the owner with real photos at the first look.
  Another focus is `contentPosition` of `expo-image`, handed through `MediaImage` and `ImageRequest`: that widens `x-paths`.
- [The 1024 derivative has 1024 pixels on its long side, so an upright photo that fills a phone's card is enlarged 1.4 times
  (3:4) to 1.9 times (9:16)] → accepted: the other source is the original of several MB, which the viewer loads only while a
  photo is zoomed in.
- [Every tile of the strip loads the 1024 derivative, and a `ScrollView` mounts all of them] → the verification scrolls a feed
  with an entry of twenty photos on the Android phone, before and after. If it is slower, the strip becomes a sideways
  `FlatList`, as `MediaGrid` has.
- [A tile that grows from nothing whenever an entry is scrolled back in: the feed's `FlatList` mounts it anew] → only a tile
  that joins after the strip's first draw grows, and the recording scrolls away and back.
- [#1893 works on the same tiles] → this change does not touch `VideoPoster`. Its findings name `PhotoStrip` by its old path: a
  comment there says where it moved.
