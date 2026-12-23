# Native images: viewing and the sign-out wipe

## Why

Photos are private to their region, and the app shows none yet. It needs the grid and the full-screen viewer
the PWA has, and a sign-out that leaves nothing of the last account's photos on a shared phone.

## What changes

- `apps/native/src/media/`: a photo and a video poster through `expo-image`, a horizontal strip of tiles and a
  full-screen viewer with paging, zoom and drag to dismiss. A photo loads in the PWA's steps: 256 in the strip,
  1024 over it in the viewer, the original while it is zoomed in.
- The session's Bearer goes to the app's own `/image/` only, the `Referer` to the video host only.
- Every sign-out clears `expo-image`'s disk and memory caches and the badge, inside the existing wipe. The cache
  key names the account as well, so an image that survives a failed clear is never shown to the next one.
- `packages/shared/src/media/`: the image sizes and addresses and the video rules both apps need move here from the web app,
  which imports them from there. Nothing about them changes.
- A temporary screen lists the account's newest files until a guidebook screen shows the strip.

The plan is `add-native-app`'s design, "Media", reviewed there. This change adds no requirement of its own, so it
carries no spec.

## Compared with the PWA

On purpose:

- The strip scrolls freely instead of snapping to a tile.
- Paging ends at the first and last file instead of wrapping around, as the platforms' own photo viewers do.
- No arrow buttons, keyboard keys or hover: there is no pointer. A screen reader pages with its own scroll gesture.
- A video tile takes the poster's shape from the poster itself and shows the animated preview only once that is
  known, instead of loading the poster a second time out of sight.
- A photo over 100 megapixels (25 on Android 7 to 9), or one without a stored size, stays at the 1024 when it is
  zoomed in: decoding a larger original can end the app. Android 10 and later scale it down instead.

Later:

- On iOS a photo not opened for a week leaves the disk cache, so it is missing offline: the library's limit, which
  only native code can lift. The PWA and Android only drop what was used least. See #1469.
- Playing a video, and hiding the system bars with the controls: #1295. Until then the viewer shows the poster.
- Upload tiles, upload records, resume addresses and cancelling a running upload on sign-out: #1296 and #1297.
- Search history and recently viewed, on sign-out: #1462, which brings them.
- The ascent's details in the caption, share, report, delete, edit source: #1468.

## Non-goals

The topo viewer (#1298), which reuses the zoom. Any change to `/image` or to what the PWA does.
