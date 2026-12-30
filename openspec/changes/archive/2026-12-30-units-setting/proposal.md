# Show distances in the units a person chose

## Why

The distance line of the native app's place sheets and route page takes its units from the phone's region and never
from the units setting (#1881). A person on metric with a phone set to the US reads miles, and changing the setting
does nothing.

## What Changes

- `wordsOf` (`map/location/line/words.ts`) takes `imperial` from its caller, as the rows of ascents and the feed do,
  and no longer reads the phone's region.
- `PlacePage.tsx` and `RouteScreen.tsx`, the two callers of `PlaceDistance`, pass it on from `useReader()`, which
  reads the setting live. A place sheet's page shows once that is read, so no distance appears in the wrong units first.
- A lint rule: in the native app only `account/reader.ts` may use `isImperialRegion`.

Nothing else is wrong today: temperatures, the feed's changes and the two locations of a conflict already take the
reader's units, the map has no scale bar, and the PWA formats every distance by its setting.

No system or library option replaces this: the setting is the account's, which no system formatter knows.

What a person can see change: the words of the distance line. The setting is on another tab, so the line is not in view
while it changes. The words are replaced at once, as they are when the distance itself changes: a fade would repeat
with every step a person walks.

No URL, remote function or table changes, so nothing is client-breaking.

## Non-goals

- New units or another wording.
- The PWA.
