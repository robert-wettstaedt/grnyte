# Design

## Context

All paths are in `apps/native/src/`. The data is the live search of `map/explore/results/useResults.ts` on the device's database, unchanged. Nothing is written, and no schema, server read, mutator or remote function changes.

- `map/explore/results/ResultList.tsx` draws what a search found, with all rows (`SHOWN`, 50) at once. It scrolls with whatever holds it.
- `SearchList.tsx` beside it is drawn in two places: in the `ScrollView` of `SearchCover.tsx` while someone types, and as the head of `PlaceList` in `map/place/body/PlacePage.tsx` after the Search key.
- A visit is one opening of a place or of the results in the sheet, the card or the panel (`map/place/history.ts`). Each has an id.
- `query` is the text that the shown results answer, `pending` tells that the field already holds another one.
- `map/place/list/useBuildUp.ts` gives a place's list more rows every 32 ms, each time in a task of its own, up to a last step. It starts anew when the visit's id changes.
- `scrolls` in `map/place/places.tsx` holds, per visit, where a person left its list. A visit whose list was never scrolled is not in it.
- `map/place/list/scroll/useKeptScroll.ts` sends a list back there with every change of its content, until the reader moves it.

The numbers from before this change are in the proposal. They come from the same search with its results cut to 1, 10 and 50, so the difference is the rows' alone. One route row costs about 7 ms.

## Goals / Non-Goals

**Goals:** for a search that is quick to read, the first rows after about 340 ms with any number of results (10 rows took 299 ms, and a phone gets about 15 at first), and no frame that waits for 50 rows.

**Non-Goals:** drawing only the rows in reach. The list ends at 50.

## Decisions

### The timer of `useBuildUp` is shared

The counting moves out of `useBuildUp` into a new `loading/useBuildSteps.ts`: `useBuildSteps(id, on, last, start = 0)` returns the step it is at. It starts at `start`, goes up by one every 32 ms while `on` is true, stops at `last`, and starts again at 0 when `id` changes. `useBuildUp` keeps what is about FlashList (the first rows, the draw distance) and behaves as before. It stands in `loading/`, beside `useLater`, because both a place's rows and the search use it. `useStep` in `ui/motion/step/` is something else: the step to the next sibling.

### As many rows first as fill the window

`ResultList` draws `first + step × 4` rows, and all of them at the last step, which is always the tenth. `first` is the height of the window divided by 60, rounded up. A row with its two lines is 62 points high at the usual text size, so this fills any window with the list in it, also at the smallest text size, because the search field and the title take room as well. Larger text makes the rows higher, and fewer are needed. A fixed number would show the panel of a tablet growing. `loading/row/rowCount.ts` counts the rows of a placeholder: it rounds down, for another row, so it is not used here.

The last step does not depend on the window, so a list that has all its rows and stays where it is, as on a tablet that is turned, keeps them. Where turning or unfolding moves the results to another surface, the list is built anew, as today: at its top the first rows fill the window, and in the sheet, the card or the panel a scrolled one has all its rows. A phone on its side starts with 7 rows and gets the last 7 in one step.

Four rows per step cost about 28 ms on the Android phone, as in `useBuildUp`.

The line with the number of further results shows once all rows do. A row has a line below it unless it is the last of all, not of those built so far, so no line changes when rows are added.

### A new answer starts anew, an awaited one stops

The id for `useBuildSteps` is `query`. Rows that a sync changes for the same text do not start it anew. It is on while `pending` is false and there are results: during the first sync the list is there without any, and the steps would run out before the rows come.

### All rows for a list that comes back

Back from a route's page the sheet builds its list anew, and goes to where it was left. With only the first rows it would show empty space there for up to half a second. So `PlacePage` tells `SearchList`, and that `ResultList`, whether this visit's list was left further down: `scrolls.current.has(id)`, read once, when `ResultList` is built. `useBuildSteps` then starts at its last step. A list that was not scrolled builds up in steps again: its first rows are the ones in view. On Android, where one page serves all places, the results are taken away while a place is open, so `ResultList` is built anew there too.

### Tests

`useBuildSteps` is a hook, and there is no hook runner. The rule for the number of rows is a pure function, `rowsAt(step, height)` in `map/explore/results/shown.ts` beside the last step, with a Node test. That the steps stop while an answer is awaited cannot be seen in a recording, because the rows come below the visible part. A story shows it: `MoreThanShown` with `pending` stays at the first rows, without the line below. The rest is seen in the stories, in the app and in the measurement.

## Risks / Trade-offs

- A fling within about half a second of an answer can stop at the last row built so far → left so: the rest is there a moment later, and a place's list on Android does the same.
- The rows of an answer that comes after another one are taken away and built again if they stand beyond the first ones → this is in the measurement: one answer with 50 rows after another.
- A screen reader hears the count from `useSpokenAnswer`, which counts the results and not the rows, so it does not change.
- In the card and the panel, the results opened before stay mounted beside the map while someone types a new text over them, so both lists build each answer. That is so today, and gets cheaper → left so.
- If the measurement shows more than about 400 ms with 50 routes, or frames over 77 ms, the steps are not enough, and FlashList is the next option. That is then a change of this plan.

## Measured

Release builds on the same Android phone (Pixel 5) with the same data and the same searches, 50 route rows after another answer with 50.

|                                               | Before             | After               |
| --------------------------------------------- | ------------------ | ------------------- |
| Last letter to the new rows, median           | 568 ms (6 answers) | 295 ms (15 answers) |
| Frames of 77 ms or more while typing, per run | 11 and 12          | 0, 0 and 1          |
| Longest frame, per run                        | 200 and 150 ms     | 65, 73 and 85 ms    |

One frame of 85 ms was left in one of three runs. A search with only 10 rows had as many before this change (1 and 0 in two runs, 77 ms at most), so fewer rows would hardly remove it. The steps stay.

The topo page's list of routes took 427 ms with 19 lines and 314 ms with one, and is left as it is.
