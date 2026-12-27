# The native feed page

## Why

The Feed tab of the app still shows sixty temporary rows. The parts of the feed (#1316) are finished: the frame of an entry, the ascent
card, the reactions and the data (`useFeed`). This change puts them together into the page.

## What Changes

- The Feed tab shows the feed from the device: the entries under a heading for each day, newest first.
- An entry about ascents is the ascent card. Every other kind uses the plain frame: sentence, line below, and its reactions.
- "N new" stands in the status pill when events arrive. "Load older" stands at the end of the list.
- The page has a state for loading, no entries, a failed read, and no connection with and without stored entries.
- An entry about one area or one block opens it on the map. One about a route opens its page. One about a person says that its page is not built yet.
- At the end of what the device holds, a new text says that only the most recent entries are stored on it.
- The links to the two sample forms move from the Feed tab to the debug page.

## Non-goals

- Filters, comments, the page of a single event, and a button that shows what an edit changed.
- An own look for places and photos (#1579) and for edits (#1580). Until then they use the plain frame.
- A layout of its own for tablets: the page keeps the column that the other pages have.
- Pull to refresh. The list is live, and neither guideline asks for it on such a list (design, "Guidelines").
- Entries older than the ones on the device (#1616).

## Capabilities

### New Capabilities

None: `skip_specs`, like the other pages of the native app.

### Modified Capabilities

None.

## Impact

- App only: a new folder `src/feed/page`, the route file of the Feed tab, the debug page. `AscentList` hands the look of its heading to
  `src/ui/group.ts` and the ascents page two of its notices to `src/ui/notice`, so that both pages share them.
- One new message in both languages. No URL, remote export, mutator or synced table changes. Tabs of the web app that are already open notice nothing.
