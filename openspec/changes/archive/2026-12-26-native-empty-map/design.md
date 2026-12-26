# Design

It builds on `ContentNotice` and its `announce` (`native-empty-states`, `native-empty-ascents`).

## 1. Guidelines

The table of `native-empty-states` (design section 1) covers the notice. Apple's page on it has a case for this very use, a
search without results, with a magnifying glass, "No Results for ..." and "Check the spelling or try a new search." The
notice says the same in the app's language. Apple's ready-made version of it follows the language of the phone, not the
app's own setting, so the app gives the texts itself. No control is added or moved.

## 2. What each place shows

| Place                                                            | Symbol      | Title                    | Sentence                                   |
| ---------------------------------------------------------------- | ----------- | ------------------------ | ------------------------------------------ |
| A place that is gone                                             | `map-pin-x` | None: the header says it | `error_gone_body`                          |
| A search without a match, while typing and in the sheet or panel | `search`    | "No results for ..."     | "Check the spelling, or try another name." |
| An empty field without recent searches                           | `history`   | "No recent searches"     | "Search areas, blocks and routes by name"  |
| First ascensionists without a match                              | `search`    | "No results for ..."     | "Check the spelling, or try another name." |

None has a button. One to empty the field would repeat the field's own cross.

Every one stands at the top, right below the header or the field, and not in the middle as on a full page. While typing the
keyboard covers the lower half. In Android's sheet the page is always as high as the sheet can get, so at half height its middle
lies at the edge of the screen. On iOS the middle would move while the sheet is dragged. A view of its own height around the
notice keeps it from growing into the free room.

The search says "No results" only once the device holds everything. Until then it says "Syncing", as today.

## 3. No blink while typing

`stateOf` (`explore/results/find.ts`) drops an empty answer as soon as the text in the field differs, and the list is then
blank until the next answer comes, about 100 ms later. With the larger notice that would flash with every letter. Now an empty
answer stays until the next one is there, exactly as rows do today. It stays true meanwhile, because the notice names the text
it was the answer to (`found.search`), not the one in the field. The answer to the empty text is no answer: with the first letter
the list waits, as today.

So the notice stays in place while its words change, and does not fade in anew. An answer that takes longer than 300 ms shows
its indicator in the top right corner over the notice, where it also stands beside the heading over rows. It takes no room there,
so the notice does not move.

The search of the first ascensionists filters in memory, so it has no gap.

## 4. A place is gone only once that is certain

`useDetails` says "gone" when its stream has arrived, while the read may still hold the answer from before, and also after a
read that failed. So far this put a wrong title there for a moment. With a sentence that says the place was deleted it must not
happen. `useDetails` now reads through `useRead` (`src/sync/read/`), as `apps/native/AGENTS.md` asks: gone is only what has
arrived and was read since. A failed read stays as undecided as one that is under way.

While the query is read again because the stream arrived, the page keeps the details it had for the same place, so that an open
place does not go blank. For another place they do not count, as today: Android's page stays for the next place.
Which of the three it is, `decided` says (`place/body/data/decided.ts`), a plain function with a test.

## 5. Where the code goes

- `ui/notice/SearchNotice.tsx`: the notice of a search without a match, from `query` and `announce`. Used in both searches.
- `ResultList` shows it. `query` becomes the text the answer is for, which `SearchList` passes from `found.search`.
- `RecentList` shows its own notice. `SearchList` draws nothing until the recent searches have been read.
- `ClimberList` gives it to its form: `SheetForm` gets `empty`, what the page shows when the form has no rows. On iOS it is one
  clear row of the form, hosted as in `FormBody`: a form without any row stops drawing its ground, and a scroll view laid over it
  loses its height when the sheet changes size (both measured). On Android it takes the rows' place inside the form's own scroll
  view: the sheet follows only the first scroll view it finds, and would not move under a second one.
- Known gap: with a phone sideways the keyboard covers most of the notice. It shows once the keyboard is gone.
- `PlacePage` shows the notice for a place, not for the page of the results: `useDetails` finds nothing for that one either.

The reads stay live from the device's streams.

## 6. Speaking and motion

A screen reader hears a notice the same way on both platforms. A live region does not help on Android: TalkBack stayed silent
when one appeared together with its words (checked on a phone).

| Notice               | How it is spoken                                                                                                                          |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| A place that is gone | `announce` while the page is in front, with the header's "Block not found" before the sentence                                            |
| The map's search     | `SearchCover` speaks it once the typing has rested. The page of the results speaks it after Search is pressed, which may come before that |
| First ascensionists  | `announce`: it waits until the words have stood for a second                                                                              |
| No recent searches   | Not spoken: it is no answer to anything, and the field speaks as it gets focus                                                            |

Pressing Search after the typed answer was read says it once more: it opens a page, and silence would leave the press without an
answer. `SearchCover` also repeats its answer when the map comes back to the front. It keeps no memory of what it said, or a second
search with the same count would stay silent.

`SearchCover` speaks an empty answer only while it is the one for the text in the field, or it would say "No results" for a
text that has just been typed on.

| Change the reader sees                       | How it moves                                      | Reduced motion |
| -------------------------------------------- | ------------------------------------------------- | -------------- |
| A search has no match                        | The rows go at once, the notice fades in (150 ms) | At once        |
| The next letter has no match either          | The title changes in place                        | Same           |
| The next text has a match                    | The notice goes at once, the rows are there       | Same           |
| An answer takes longer than 300 ms           | The indicator appears and goes at once, as today  | Same           |
| The last recent search is removed, or all    | The notice fades in where the rows were           | At once        |
| The field gets focus without recent searches | The notice fades in with the list                 | At once        |
| A place turns out to be gone                 | The notice fades in below the header              | At once        |

The rows of a search do not animate today, because they follow the typing. This stays.

## 7. Texts

| Key                     | English                                  | German                                                           |
| ----------------------- | ---------------------------------------- | ---------------------------------------------------------------- |
| `search_noResults_body` | Check the spelling, or try another name. | Prüfe die Schreibweise oder versuche es mit einem anderen Namen. |
| `search_noRecent`       | No recent searches                       | Keine letzten Suchen                                             |

`search_noResults`, `search_emptyHint`, `error_gone_body` and the titles of the places exist. `filter_noResults` stays for the web.

## 8. Differences from the PWA

| PWA                                                  | App                                 |            |
| ---------------------------------------------------- | ----------------------------------- | ---------- |
| A line in the middle: "No results for ..."           | The notice with a hint              | on purpose |
| First ascensionists: "No matches" in the drop-down   | The notice with the text and a hint | on purpose |
| An empty search page: recent searches and new things | Recent searches, or the notice      | as today   |
| A place that is gone: the web's page for it          | The notice in the sheet             | on purpose |

## 9. Subtract and test first

- Subtract: the line's style in `RecentList` and the `none` line in `ResultList`.
- Test first, seen red: `stateOf` keeps an empty answer for the next text, and still waits after the empty text.
  `decided`: a new place does not show the last one's details, the same place keeps its own while it is read again, gone only
  once arrived and read since, and never after a failure, which leaves the last answer in place.

## Risks

- A low sheet shows only its header, so the notice of a gone place is seen once the sheet is pulled up. The header says "not found"
  already.
- With reduced motion the climbers' notice was once cut to the height of a list row for one frame as it arrived. Left as it is.
