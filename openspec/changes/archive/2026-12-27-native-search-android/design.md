# Design

## 1. What was measured

On an Android phone with the app of `develop`, and TalkBack's own display of its speech. "Tablet" is the same phone with its display
set to tablet widths: 800 dp and 617 dp upright, and 800 dp turned sideways, where the tabs are a rail on the left.

| Finding of #1603                        | Before                                  | With the sketch of this design               |
| --------------------------------------- | --------------------------------------- | -------------------------------------------- |
| "Loading…"                              | Read once, 4 of 4 tries                 | Not touched                                  |
| Search pressed right after typing       | The count is never read                 | Read once                                    |
| Search pressed 3 s later                | Read once                               | Read once                                    |
| The same text again, after emptying     | Not measured                            | Read once more                               |
| Search without a match, pressed at once | The notice is read once                 | The notice is read once                      |
| The list on a tablet                    | 380 dp at the right edge, off the field | Below the field, same edges, at all 3 widths |

The archived change `native-empty-map` says that TalkBack stays silent when a live region appears together with its words. "Loading…"
is such a region and was read. So this holds for some regions only, and each one is measured.

## 2. Guidelines

| Page                                                                               | What it asks                                                                 | Here                                                                                         |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [Material: search guidelines](https://m3.material.io/components/search/guidelines) | On medium and expanded windows the results open docked, below the search bar | Followed with this change                                                                    |
| [Material: search specs](https://m3.material.io/components/search/specs)           | A docked list is 360 to 720 dp wide; a field in use has a margin of 12 dp    | Followed: the field's own numbers                                                            |
| The same page                                                                      | A docked list is at most two thirds of the window high                       | Followed with this change                                                                    |
| The same page                                                                      | The list's ground is "surface container high", and a scrim lies behind it    | Older difference, stays: the panel's ground, and the map stays usable (`map/search-results`) |

Effort small, no new deviation. Expo UI has a `DockedSearchBar`, checked in the installed version: its Android side never expands, has
no place for a list, does not report the Search key and cannot be given a text, which picking a recent search needs. So the field stays
`PillField` and the list stays `SearchCover`.

## 3. The list below its field

`SlideAway.android.tsx` places Android's field: centred in the map's width, at most 720 dp, with 12 dp of margin inside. Those four
values move to `map/place/surface.ts` as `FIELD`, beside `PANEL_WIDTH` and `PANEL_GAP`, which place the list today. Both the field and
the list use them, so that they cannot drift apart.

`SearchCover` draws the list's frame and places it. A transparent view around the frame now does the placing: over the whole map on a
phone, and in a window with a side panel (`surface === 'panel'`) with `FIELD` on Android and the right edge with `PANEL_WIDTH` on iOS. It has to be a view of
its own, because the margin of `FIELD` is a padding: on the frame it would push the rows in, not the edges. The frame keeps its
`maxHeight`, so a long list scrolls as before. On Android it is
now at most two thirds of the window: as wide as the field, a longer one would leave no map to touch. The view has `pointerEvents="box-none"`, or the 12 dp beside the list would swallow
taps on the map. On a phone the list looks as before.

The place for an open area or block, `PlacePanel`, stays at the left edge. It steps aside while the list shows, as today.

## 4. One voice for the search

Today `SearchCover` speaks. It is there only while the search is typed, and Search removes it, together with the second it still waits.
The page of the results would be a second voice, and neither would know what the other has said.

So the speaking moves to the map's screen, which stays through the whole search: `useSpokenAnswer`, called by
`app/(tabs)/explore/index.tsx`. It reads what `ExploreProvider` and `PlacesProvider` already hold.

The notices have most of what it needs. `useSpoken` (`ui/notice/`) waits a second, announces, and remembers the last words. That part
becomes `useSaid(words, about)` in `ui/a11y/`, used by both. New in it are two things the search needs: `about` tells the same words about
another text apart, and `undefined` forgets what was said, at once and not after the wait. For the notices nothing changes.

`map/explore/` and its `results/` are at seven modules each. The speaking gets a folder, `spoken/`, and `open.ts` and `useOpenPlace.ts` make
room for it in a folder `open/`.

What there is to say is a plain function, `spokenOf` in `spoken/spoken.ts`, moved out of `SearchCover`. The first row that fits counts:

| The search                                                          | `spokenOf`                                  |
| ------------------------------------------------------------------- | ------------------------------------------- |
| Not typed and without results in the history, or the field is empty | `undefined`: it is over                     |
| The answer is not yet the one for the text in the field             | `''`                                        |
| Not typed, and a place is open on top of the results                | `''`: the page of the place speaks          |
| Results                                                             | The count                                   |
| No match, while typing                                              | "No results for ..."                        |
| No match, on the page of the results                                | `''`: its notice announces itself, as today |
| "Loading…"                                                          | `''`: its live region is read, as today     |

A search typed over an open result speaks: the list covers the place meanwhile.

It announces only while the map or the open place is in front (`mapInFront` in `place/surface.ts`, taken out of
`mapInView`), so not over the filter's sheet or
another tab. When the map comes back to the front, an answer that was already read is not read again. That changes the note in
`native-empty-map` section 6, which had `SearchCover` keep no memory so that a second search with the same count is spoken. The memory
here holds the text too and is erased when a search ends, so that case is covered.

"No results" stays as it is: heard while typing, it is said once more when Search opens the page with the notice. #1603 asks for no
change there.

The reads stay live from the device's streams. No mutator and no remote function is involved.

## 5. What the reader sees and hears

| Change                                   | How it moves                                                                          | Reduced motion |
| ---------------------------------------- | ------------------------------------------------------------------------------------- | -------------- |
| The list appears and goes on a tablet    | At once, as today: the field gets the focus and the keyboard comes at the same moment | Same           |
| The list grows and shrinks with its rows | At once, as today: it follows the typing                                              | Same           |
| The number of results                    | Not visible: spoken                                                                   | Same           |

No visible change of state is new, so there is no new motion.

## 6. Subtract and test first

- Subtract: `spokenOf`, `useLater`, `useAnnounce` and `RESTED_MS` in `SearchCover`, the wait and the memory in `useSpoken`, and the field's own
  numbers in `SlideAway.android.tsx`.
- Test first, seen red: `spokenOf`, a test for each row of the table in section 4, and one for a search typed over an open result.
- Hooks have no test runner in this app. The memory and the wait in `useSaid` are checked with TalkBack.

## Risks

- VoiceOver cannot be heard in the simulator. The announcement is the one `SearchCover` makes today, only made from the map's screen.
  On an iPhone it may meet the sheet that opens after Search; the second of waiting is longer than that sheet's way up.
- Rows that arrive from the sync while the results show change the count, and the new one is spoken. That is so today while typing.
