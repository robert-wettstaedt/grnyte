# Tasks

Paths are under `apps/native/src/media/viewer/`. The app has no runner for components and gestures, so each case is driven in the `MediaViewer` story, first without the fix and then with it.

## 1. The fix

- [x] 1.1 Modify `page/ZoomView.tsx`: a new optional `pages` says which list is around it. The first finger names its page in `held`, a second one on any page copies it to `pinched`, the last finger up clears it, and the pinch runs beside the list and the drag that closes. Verify: without the fix a pinch that starts sideways moves the list, with it the photo zooms.
- [x] 1.2 Modify `PageList.tsx` and pass `pages` through `page/MediaPage.tsx`: Reanimated's list in a native gesture, with `scrollEnabled` and `scrollTo` from `pinched`. Verify: two still fingers, then a swipe: the next photo comes.

## 2. Check in the app

- [x] 2.1 iPhone and Android: twenty pinches in a row, slow, fast, sideways, recorded. On Android with a late second finger too; the iPhone simulator can only put both down at once, so that one is not driven there. None moves the neighbour into view.
- [x] 2.2 On both: paging, double tap, pan and closing by a drag, each right after a pinch too. Keyboard or screen reader focus still brings its page into view on Android.
- [x] 2.3 On both: a pinch on a topo page, on a block with several topos too.
- [x] 2.4 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
