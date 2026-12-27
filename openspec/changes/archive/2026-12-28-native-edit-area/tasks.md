# Tasks

Native paths are under `apps/native/src/`.

## 1. The page

- [x] 1.1 Create `areas/form/device/editedArea.ts`, test first and seen red: found by number and by uuid, unknown, waiting for
      the server's copy, and not waiting while an edit is queued or the device is offline.
- [x] 1.2 Create `areas/form/device/saveArea.ts`, test first and seen red: only the changed field in `was`, an emptied description, a name of 2 characters, nothing changed, an area not uploaded yet, an area that is gone.
- [x] 1.3 Create `areas/form/AreaFields.tsx` with its story: filled, without a description, a refused name. Verify: the
      story on both systems.
- [x] 1.4 Modify `account/useReader.ts` to say when the access is known. Verify: typecheck, and
      `AscentsScreen` works as before.
- [x] 1.5 Create the rest of `areas/form/` and `app/(modals)/areas/[id]/edit/`, and modify `stories.test.ts`. Verify by link:
      the form, an unknown area, a reader without the right, a name of 2 characters, a refused name, and a
      connection lost while the form waits for the server's copy. A cold start by link with edit rights never shows "No
      permission".
  - The lost connection is checked by the test of `readEditedArea` alone: on a device the wait is too short to cut.
- [x] 1.6 Modify `app/+native-intent.ts`, test first and seen red in `start/routes.test.ts`, and add the page to
      `start/links.test.ts`. Verify: a link to the description's page opens the first one.
- [x] 1.7 Modify `map/place/body/data/details.ts` and `PlaceActions.tsx`: the menu for areas and sectors, the query's test first
      and seen red. Verify: with and without edit rights, what the menu offers; "Edit" opens the form.
- [x] 1.8 Modify `map/place/surface.ts`, `turn.ts` and `places.tsx`, tests first and seen red: a form with the sheet up and down, a route's
      and a topo's page, and the turn from the place to a form and back. Verify on iPhone: from the menu the sheet leaves, the form comes, and
      after Cancel, Save and a swipe the place is back at its height, also after a turn of the phone; by link over an open place the form
      stays and closes.
  - Apply note: the wait for a form's end starts only while the place's sheet is down. Else a form that a link opened over a
    standing sheet would take that sheet away when it closes. A turn test covers it, and the check by link looks for the place.
  - Apply note: a page that a finger swiped away may report no end, and then the sheet would never come back. Check it first.
- [x] 1.9 Texts: every key exists in both languages. Verify: no new key in `packages/shared/messages/`.
- [x] 1.10 Modify `apps/native/AGENTS.md`: `src/areas/` in the list of folders.
- [x] 1.11 Record on the mutator `areas.update`, and on `areas` in `schema.ts` for `description`, `region_fk` and `created_by`, that
      native builds use them. Verify: worded as the notes that stand there.
- [x] 1.12 Modify `forms/fields/text/`: a kind `name`, with capitals per word as on the web and no correction. Verify: typed on both systems.
- [x] 1.13 Modify `actions/tile/MoreMenu.android.tsx`: room for the shadow inside the scrolling menu. Verify: on the phone, light, dark
      and landscape.

## 2. Check the page

- [x] 2.1 A first look at the form and the menu on iPhone and Android, shown to the maintainer before the review.
- [x] 2.2 An edit made offline shows at once and reaches the server; another member's change to the other field survives.
- [x] 2.3 Both systems: phone and tablet, portrait and landscape with a screenshot of each, dark, German, smallest and
      largest text, accessibility tree and TalkBack. Android: phone only, and the largest text only.
- [x] 2.4 A recording of menu, form, description page and save on both systems, with reduced motion too.
- [x] 2.5 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for both systems.
