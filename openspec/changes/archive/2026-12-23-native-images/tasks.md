# Tasks

Every task that names a test writes it first and sees it fail before the code exists. The app has no component
test runner: components are checked through their stories and the temporary screen on devices.

## 1. Remove first

- [x] 1.1 Move the image sizes, `imageSrc`, the video host's addresses, the readiness rule and the source credit
      from the web app to `packages/shared/src/media/`, with their tests; the web app imports them from there.

## 2. Rules, test first

- [x] 2.1 Wipe: images are cleared after the signed-in screens have gone, on a sign-out, on a session ended
      elsewhere and when nothing is stored; a failed clear keeps neither the files nor the session.
- [x] 2.2 Sources: the Bearer only on the app's own `/image/`, the `Referer` only on the video host, the account in
      every cache key, no key shared by two sizes.
- [x] 2.3 Zoom: pinned to the photo's edges, about the fingers, four times or until it covers the screen; a double tap
      doubles and goes back to fit at the largest.
- [x] 2.4 `app.config.ts` refuses a production build without the video host.

## 3. Components, each with stories

- [x] 3.1 Photo and tile: loading, loaded, failed, offline; a video preparing, unavailable, without a poster.
- [x] 3.2 Strip and viewer: paging, zoom, drag to dismiss, tap for the controls, caption.
- [x] 3.3 The temporary screen and the viewer's route.

## 4. Verify

- [x] 4.1 Every component and the viewer's gestures on the iOS simulator, with sample pictures: portrait and
      landscape, light and dark, the largest text.
- [x] 4.2 On an Android phone, with sample pictures: double tap, pan, paging, turning, drag to dismiss, TalkBack, a
      photo of 48 megapixels at the largest zoom, and that the Release build starts and opens the viewer.
- [x] 4.3 On the iOS simulator and an Android phone, against the local server: a private photo at 256, 1024 and original, and no image left
      on disk after sign-out.

## Discovered

- [ ] [later] #1296 #1297 The wipe also clears upload records, resumable upload addresses and uploads in flight, once
      they exist.
- [ ] [later] #1462 The wipe also clears the search history and what was recently viewed, once they exist.
- [ ] [later] #1468 The viewer's ascent details, share, report, delete and edit source.
- [ ] [later] #1469 On iOS a photo not opened for a week leaves the disk cache, so it is missing offline.
- [ ] [later] #1479 A real video poster from the video host, and a photo of nearly 100 megapixels on a real iPhone.
