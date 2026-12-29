# Tasks

## 1. The server first

- [x] 1.1 Against a throwaway server, with the app's own start and sender: a delete of an uploaded ascent stays gone after the sync, offline, as a region admin and refused too. Never the shared database.

## 2. Delete

Removed first: the `delete` entry of `ACTION_GAP` and the gap `ascent-delete`. Nothing else in these files is dead. Tests start red at one seam, `askDelete` on a real device database, with only the
platform's question and the toaster replaced. They miss the wiring of the row and the viewer, which the device checks cover.

- [x] 2.1 Create `ascents/row/askDelete.ts`, test first in `askDelete.test.ts`: the question for one's own, for somebody else's, for a climber or a route without a name; Cancel deletes nothing and says nothing; Delete takes the row away and says so; a failure says so.
- [x] 2.2 Modify `useAscentRow.tsx` (the route's name, the call) and its callers `AscentsScreen.tsx` and `RouteAscents.tsx`, and remove `ascent-delete` from `ui/gaps.ts`. Verify: typecheck, and Delete on both pages.
- [x] 2.3 Modify `app/media/[id].tsx`: it closes once it had files and has none. Verify against the throwaway server: it closes when the ascent of its only photo is deleted; it stays when another photo is left; it stays on a cold start until its files arrive; with another page in front it closes on the way back.
- [x] 2.4 Correct the scenario "Undo after deleting an ascent" of `add-native-app` (`interface/native-look`) to a block. Verify: `openspec validate add-native-app`.
- [x] 2.5 Name `askDelete` in the `src/ascents/` entry of `apps/native/AGENTS.md`. Verify: the entry matches the folder. No i18n task: every text exists in both languages.
- [x] 2.6 Modify `useLayoutMotion.ts`, `AscentList.tsx` and `AscentsPreview.tsx`: a row between others closes up with its neighbours, so that the card stays whole. Verify: a recording of a row in the middle.

## 3. Check it

- [x] 3.1 First screenshots of the question and the toast for iPhone and Android to the owner, before the review.
- [x] 3.2 Recordings on both, with and without reduced motion: a row in the middle, the last row of a section, the last row of all, a further ascent moving up on the route page, on the list and on the route page.
- [x] 3.3 Offline delete, refused delete, two quick presses, somebody else's ascent as a region admin.
- [x] 3.4 Light and dark, English and German, largest text, landscape, tablet, foldable; the tree on iOS and TalkBack on Android.
- [x] 3.5 Over the touched paths: prettier, eslint, native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [ ] [later] #1814 An ascent logged and deleted offline is sent once the device is online, in the shared queue of both apps.
- [ ] [later] #1318 An admin's delete in the native app is always tidying up.
- [ ] [later] #1815 The notice for a refused delete does not say what it was about.
- [ ] [later] #1824 The "Created by" line on the route page jumps while the lists above it slide.
