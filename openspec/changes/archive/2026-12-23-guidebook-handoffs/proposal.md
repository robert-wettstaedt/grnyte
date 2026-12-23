# Guidebook handoffs

## Why

Every guidebook screen of the app offers the same three things: save the place, share its link, and get
directions. They need one implementation before the first of those screens is built.

## What changes

`apps/native/src/handoff/` gets the helpers the screens call:

- `saveFavorite`: saves or clears a favorite of an area, block or route through the device's write queue, the
  same `favorites.set` write the PWA's save button makes. It works offline and uploads later. It rejects when
  the device could not store the tap, so the screen can say so.
- `shareLink`: opens the system share sheet with the PWA's link to the page, as a `url` on iOS and as the
  message text on Android.
- `openDirections`: opens Apple Maps on iOS and the phone's map apps on Android, with the addresses
  `directions.ts` already builds, moved here from `src/map/`. The temporary map screen uses it too.

A temporary panel on the temporary place page (`src/temp/handoffs/`) drives all three against a synced block.
#1272 deletes it with that page.

The plan is `add-native-app`, design decision 34, reviewed there. This change adds no requirement of its own,
so it carries no spec.

The issue's text says save is unavailable offline until #1148. #1148 has shipped and decision 34 was updated
with it, so save works offline.

## Non-goals

The buttons themselves, the saved state and its count, and holding Share back for a row that is not uploaded
yet: those belong to the action row (#1325). Show on map (#1272). Any change to the PWA, to a URL or to a
mutator.
