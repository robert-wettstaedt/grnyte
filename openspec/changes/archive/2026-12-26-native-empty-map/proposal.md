# The map's sheets and its search say why there is nothing to show

## Why

On the native map three places still answer with one grey line or with nothing: a place that is gone shows its title "Area not
found" over an empty sheet, a search without a match shows a line at the edge, and so does the search of the first
ascensionists. While somebody types on after such an answer, the line goes and comes back with every letter. #1588 asks for
a clear view in each place.

## What Changes

- A place that is gone says below its title why that may be.
- A place counts as gone only once the device has read it again after its data arrived.
- A search without a match shows the notice with the text it looked for and a hint. It stays while the next text is searched.
- An empty search field without recent searches shows the notice too, and only once it is known that there are none.
- The search of the first ascensionists shows the same notice as the map's search.
- All of them use `ContentNotice` (the change `native-empty-states`).

## Non-goals

- The map itself when it is offline, still loading, or has failed.
- A place or a search whose read fails.
- A shorter list of tags: it has no search.
- The photo viewer's notice, forms, and the PWA. Its texts stay.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/native-screens`: what a place that is gone shows.
- `map/search-results`: a search without a match, and an empty field without recent searches.
- `map/native-controls`: a search of the first ascensionists without a match.

## Impact

- `apps/native`: `src/map/place/body/`, `src/map/explore/results/`, `src/map/explore/filter/lists/`, the form of a sheet in `src/map/sheet/`, and one new component in
  `src/ui/notice/`.
- `packages/shared/messages/`: new keys in both languages. None is renamed or removed.
- No table, stream, route, URL, mutator or `manifest.id` changes, so nothing happens to open tabs. No native build.
