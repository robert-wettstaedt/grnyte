# The map's search on Android: a count that is always read, and a list below its field

## Why

#1603 names three older faults of the native map's search on Android. Each was measured on an Android phone first:

- **The number of results is lost** when Search is pressed right after typing. TalkBack never reads it. Pressed three seconds
  later, it is read once.
- **On a tablet the list stands apart from its field.** It is 380 dp wide at the right edge of the window, where iPadOS has its
  search field. Android's field stands in the middle of the map, at most 696 dp wide. Sideways the two do not even touch.
- **"Loading…" was thought to be silent.** It is not: TalkBack read it once in four of four tries, while typing and after Search,
  pressed at once and after a pause. Nothing changes there.

## What Changes

- The count is read once for each answer, about a second after its answer is there, whether the person is still in the field
  or has pressed Search.
- On an Android window with a side panel, the list opens directly below the field, with the field's edges, and is at most two thirds of the window high.

## Non-goals

- "Loading…": measured, and read already.
- Where the list stands on iOS: iPadOS puts its field at the right edge, and the list is below it.
- The list on a phone, upright or sideways, and the page of the results.
- The list's ground and the map beside it, which is not dimmed.
- What the list finds, its order and its texts.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map/search-results`: where the list stands on a large window, and when the number of results is spoken.

## Impact

- `apps/native`: the map's screen, `src/map/explore/`, `src/map/place/surface.ts`, and `src/ui/a11y/useSaid.ts`, which the notices use
  too. `open.ts` and `useOpenPlace.ts` move into `src/map/explore/open/`, unchanged, because the folder is full.
- What is spoken is shared code, so iOS gets the count after a quick Search too.
- No text, table, stream, route, URL, mutator or `manifest.id` changes, so nothing happens to open tabs. No native build.
