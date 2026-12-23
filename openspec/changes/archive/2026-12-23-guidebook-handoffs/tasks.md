# Tasks

Paths are under `apps/native/src/`. Every task that names a test writes it first and sees it fail.

## 1. Remove first

- [x] 1.1 `temp/map/MapScreen.tsx`: its inline `Linking.openURL` call goes, replaced by `openDirections` (2.3).

## 2. Helpers

- [x] 2.1 `handoff/save.ts`: `saveFavorite`. Test first, on a real device database: a save shows the favorite at
      once and queues one `favorites.set` with the caller's user id; clearing removes the row; an account whose
      user row is missing rejects and queues nothing; a block made offline is queued by its device id.
- [x] 2.2 `handoff/share.ts`: `shareContent`. Test first: iOS gets the link as `url`, Android as `message`.
- [x] 2.3 `map/directions.ts` moves to `handoff/`. `handoff/open.ts`: `shareLink` and `openDirections`, the two that touch the device.
      `sync/native.ts` exports the app's origin for the link.
- [x] 2.4 `temp/handoffs/Handoffs.tsx` on the temporary place page: the three on a synced block.

## 3. Verify

- [x] 3.1 prettier, eslint, the native tests, typecheck, the fallow checks, and an iOS and Android bundle.
- [x] 3.2 iOS simulator: share opens the sheet with the grnyte link, directions opens Apple Maps, save with the
      server out of reach shows the favorite at once.
- [x] 3.3 Android phone: share opens the sheet with the link as text, directions offers the map apps, save with the server out of reach shows and clears the favorite at once.
- [x] 3.4 `add-native-app` task 10.14 stays open for the upload of a queued save, which no device check covered.
