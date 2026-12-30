# Proposal

## Why

When the server refuses an edit of an area, a block or a route that was made offline, the native app's notice offers only
"Copy" and "Discard my edit". Copy holds the name and the description. A route's grade, rating, year, tags and first
ascensionists and a block's location are lost, also when only one other field was in conflict. Refused ascents have had
"Open" since #1803. The owner met the gap in a release build and wants it closed first.

## What Changes

- The notice of a refused edit of an area, a block or a route gets "Open" while the place is on the device. It opens the
  edit form with the refused values and says why they were refused, as for an ascent.
- "Edit" on the place opens the same refused edit while it is kept.
- A field that somebody else changed first shows both versions to choose from, with the existing control.
- Of tags and first ascensionists only the person's own additions and removals come back, laid on the lists as they are now.
  What somebody else added meanwhile stays.
- Saving clears the notice. Leaving without saving keeps it.
- Copy goes from these edits where Open is there, because the form holds the words. An edit that was refused because the
  person may no longer edit the place keeps Copy and gets no Open: the form would not open for them. The same now holds for the edit of an ascent.

Tables read from the device: `write_outcomes`, `areas`, `blocks`, `geolocations`, `routes` and the route's two lists.
Mutators, through their existing queue entries: `areas.update`, `blocks.update`, `routes.update`. The three form addresses
take an optional `?restore=<id>`, as the web's do. No server route, remote function, mutator, table or web address changes,
so nothing is client-breaking and open web tabs are not affected.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface/native-forms`: a refused edit of an area, a block or a route opens in its form.
- `guidebook/native-area-form`, `guidebook/native-block-form`, `guidebook/native-route-form`: the form starts with the refused values where a refused edit is kept.
- `logbook/native-ascent-form`: Open is no longer limited to ascents, and is left out of an edit where the person lost the right.

## Impact

- `packages/shared/src/forms/was.ts` takes `restoreList` from the web app, which imports it from there and behaves as before.
- `apps/native/src/forms/refused/` and `forms/edit/` (every edit form, the ascent's included), the forms of areas, blocks and
  routes, and `ui/refusals/openHref.ts`.

## Non-goals

- Refused comments (#1316), and moves, merges and reorders, which no form owns.
- How an open form shows what the other person changed: highlighting, scrolling, a more prominent line. That is still being decided.
- The line "Your offline edit was not saved" on the place's page, which the web app has.
- "Move on the map" of a block: it stays a page of its own, and a refused move opens in the block's form.
- A right that is lost after a refusal for another reason: Open then shows that the place may not be edited, as "Edit" would.
