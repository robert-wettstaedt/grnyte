# Tasks

Paths are under `apps/native/src/` unless they start elsewhere.

## 1. Remove first

- [x] 1.1 Create `settings/useGrading.ts` on top of `useGradeScale`, and modify `map/explore/filter/useFilterOptions.ts`
      to use it. Verify: neither file queries `user_settings`, typecheck passes.

## 2. Data

- [x] 2.1 Create `ascents/form/device/ascentRoute.ts` (the query) and `useAscentRoute.ts`, test first and seen red: found by number and by uuid,
      without a name, without a grade, unknown.
- [x] 2.2 Create `forms/actions/saveQueued.ts` and export `reason` from `sync/refusal.ts`, test first and seen red: offline
      returns at once as waiting, applied, refused with text and field and no notice left behind, refused after the form was
      left and the notice kept, no answer in time.
- [x] 2.3 Create `ascents/form/device/logAscent.ts`, test first and seen red: the row is on the device and the intent queued,
      empty fields are left out, a route that uploaded since the form opened, a route that is gone, the same `uuid` twice
      leaves one row.

## 3. Page

- [x] 3.1 Modify `forms/FormScreen.tsx`, `forms/actions/bar.ts`, `FormBar.tsx` and `FormBar.android.tsx`: `subtitle` is
      passed on, the bar's `action` may be left out. Verify: typecheck, and in the app with 3.3.
- [x] 3.2 Create `ascents/form/AscentFields.tsx` with its story: empty, and filled in. Verify: the story on both systems.
- [x] 3.3 Create `ascents/form/AscentForm.tsx`, `forms/actions/useQueuedSave.ts`, `AscentScreen.tsx` and `app/(modals)/routes/[id]/ascents/add/`, and
      modify `stories.test.ts`. Verify by link in the app: the form, a route that does not exist, a refusal, and Log without
      a type (grey on iPhone, the field says so on Android), and leaving while it waits for the server.
  - Apply note: a watched query can still hold its older answer when a stream reports synced (`apps/native/AGENTS.md`), so
    "not found" must not flash when the first sync ends.
  - Apply note: `AscentForm` keeps its own flags for "saving" and "still open"; `useLeaveGuard` stays as it is.
  - Apply note: the toast shows after leaving too, once the answer is there. It is the only word on what became of it.
  - Apply note: watch in the refusal check whether `RefusalNotices` flashes its card before the refusal is settled.
- [x] 3.4 Delete `temp/form/SampleForm.tsx`, `temp/form/SampleFields.tsx` and `app/(modals)/sample.tsx`, and modify
      `app/(tabs)/feed/index.tsx` and the comments in `temp/form/SampleSteps.tsx` and `stories.test.ts`. Verify: no import or
      link is left, and the form with steps still opens.
  - Apply note: `map/place/surface.test.ts` names `/sample` as an example path; use `/steps`.
- [x] 3.5 Texts: every key exists in both languages. Verify: no new key in `packages/shared/messages/`.
- [x] 3.6 Modify `apps/native/AGENTS.md`: `src/ascents/form/` in the list of folders, and `saveQueued` as the way a form saves.
- [x] 3.7 The notes on a page of their own: `AscentSteps.tsx` holds the values and the save, `AscentContext.ts` hands them
      to both pages, `AscentNotes.tsx` shows `TextPage`, and `FormBar` takes a title to show. Verify in the app: confirmed
      notes are in the row, and are there again when the page opens again.
- [x] 3.8 Delete `temp/form/` and `app/(modals)/steps/`: this is the first real form with several pages. Verify: no import
      or link is left.
- [x] 3.9 Modify `app/+native-intent.ts`, test first and seen red in `start/routes.test.ts`: a link to the notes page opens
      the form's first page, warm and cold.

## 4. Check

- [x] 4.1 A first look of the page on iPhone and Android, shown to the maintainer before the review.
- [x] 4.2 An ascent logged offline is on the device at once and on the server after the phone is back online. Two quick
      presses of Log make one ascent and close only the form.
- [x] 4.3 Both systems: phone and tablet, portrait and landscape with a screenshot of each, dark, German, smallest and
      largest text, reduced motion, accessibility tree and TalkBack. An iPad and a foldable too. Android's tablet layout was checked on a phone set to a tablet's size.
- [x] 4.4 A recording of opening, filling in and saving, on both systems, with reduced motion too.
- [x] 4.5 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:duplication`, `lint:unused`, `lint:health`,
      and `expo export` for both systems.

## Discovered

- [x] `[blocks-PR]` On an iPhone narrower than 414 points a text field's label starts 4 points left of every other row's:
      iOS 26 insets its rows by 20 points at every width. `TextField` and `ChoiceField` do the same. Verify: "Notes" stands
      under "When".
- [x] `[blocks-PR]` The dialog that names a missing field reads "How did it go?: This field is required", because this
      label is the first that ends in a question mark. The label becomes the dialog's title and the error its text. Verify:
      press Log without a type on Android.
- [x] `[blocks-PR]` A link to a route that is newer than the device's last sync stays at "Route not found" after the route
      has arrived. The page reads again after each sync. Verify: open such a link, sync, the form appears.
- [x] `[blocks-PR]` Leaving asks nothing as soon as Log is pressed, but the write is stored only after the route was read.
      `saveQueued` tells the form when it is stored, and only then leaving is free. Verify: its test.
- [x] `[blocks-PR]` A refusal notice from an earlier save lies over the form's date and notes. It hides while a form is open
      and comes back after it. Verify: with a notice up, open the form, close it.
- [x] `[later] #1586` A form that a link opens from a closed app has nothing behind it, so it shows as a full page and the
      router warns. Leaving it works.
- [x] `[blocks-PR]` Log and the notes row pressed within 100 ms: the save closed the notes page with what was typed on it.
      The press does nothing once the notes are open. Verify: press both at once with a slow server.
- [x] `[later] #1587` The side margins of a form do not scroll in landscape, and only part of a form turns grey while it
      saves. Both are in the shared form page and older than this change.
- [x] `[blocks-PR]` Log counted as offline while the sync connects anew after a return to the app, so a refusal missed the
      form. Offline is a failed attempt now, as elsewhere in the app. Verify: its test, and logging offline.
- [x] `[blocks-PR]` On Android a new text size while the notes page is open put its text back to what it was at the last
      change of theme or size. `TextPage` now always passes the current text there. Verify: type, change the text size, type
      again, on a phone.
- [x] `[blocks-PR]` Nothing on the notes page said that going back kept the text. Done confirms it now, and every other way
      out drops it, after a question if it changed. Verify on both systems: Done, X or back arrow, swipe, system back.
- [x] `[later] #1629` On Android the date row stays dim when the theme changes while the notes page covers the form. The
      field is shared by all forms and older than this change.
