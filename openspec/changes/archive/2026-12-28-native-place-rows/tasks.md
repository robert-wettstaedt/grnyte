# Tasks

## 1. Build it

- [x] 1.1 `details.ts`, test first: the kind of the parent and of each place inside, the region for a reader of several, and a route's
      id, grade and rating. A place without a name still says so.
- [x] 1.2 `RouteMarks` with a story, taken out of `ResultRow`, which uses it.
- [x] 1.3 `LinkRow` takes something at its end and words for it; `LinkCard` with a story, taken out of `ReferencedBy`, which uses it.
- [x] 1.4 `PlaceBody` draws the parent and the places inside with them, and a route opens its page. Its stories show an area with both
      kinds, several regions, and routes with and without a grade.
- [x] 1.5 The ground of the sheet, the panel and the card without Apple's glass.
- [x] 1.6 `PlaceRow` goes, with its last two users.
- [x] 1.7 At its full height Apple's glass turns solid in the color of the rows: the grouped page's ground fades in.
- [x] 1.8 After the first screenshots: no "Route" or "Block" below a heading that says it, no bold type in the search results, and in
      large text the badge and stars below the name.
- [x] 1.9 From the review: the list's position after a page, the limit of the text, no grey under the search results, and on Android
      rows that neither stay behind nor slide while a place opens.
- [x] 1.10 On the glass the cards are a tint, as in Apple's Maps, and white at full height.

## 2. Check it

- [x] 2.1 First screenshots for iPhone and Android to the user, before the review.
- [x] 2.2 Phone and tablet, portrait and landscape, a screenshot of each: light, dark, German, largest text.
- [x] 2.3 The motions of the proposal in a recording on both platforms, with reduced motion too; a route opened and left again.
- [x] 2.4 TalkBack through a block; VoiceOver's order from the tree.
- [x] 2.5 Prettier, eslint, native tests, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [ ] [later] #1752 The order of a block's routes by its topos.
- [ ] [later] #1753 The coordinates row, the distance line and the close button before iOS 26 beside the new cards.
- [ ] [later] #1754 On Android the last place can flash when another one opens, and a scroll by TalkBack is not kept for the way back.
