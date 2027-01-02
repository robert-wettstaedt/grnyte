# Design

## Context

See `proposal.md` for the why. What exists in `apps/native/src/`:

- The edit form of an area: `areas/form/AreaSteps.tsx` and `AreaScreen.tsx` over `forms/edit/` (`EditSteps`,
  `EditScreen`, `EditFields`, `EditDescription`), with `areas/form/device/` for its read and save.
- The one form for something new so far is the ascent's: `ascents/form/AscentSteps.tsx` holds the values, one uuid per
  form, `useQueuedSave`, `saveAgain` and `useReopened`, and reads its refused write with `keptRefusal` and `reasonOf`.
- `areaCreateQueue` in `packages/shared/src/entities/guidebook/area/queue.ts` inserts the area on the device under its
  uuid with a negative number (`deviceNid`). The server's copy later replaces that row under the same `id` (the uuid)
  with the server's number.
- A place on the map is keyed by its number (`area-12` in `map/place/history.ts`, read by `detailsQuery`). `idOf`
  and `kindOf` in `map/place/body/data/details.ts` and `entityOf` in `map/explore/open/open.ts` split the key at every
  dash, so a negative number reads as 0: no place made on the device can be opened today.
- `openHref` (`ui/refusals/`) decides whether a refusal's notice has "Open". The queue entry's `reopen` already
  answers `/areas/<parent>/add`, or `/areas/add?regionFk=<n>` for a refusal at `parentFk`.
- `isForm` (`map/place/surface.ts`) and `LATER_PAGE` (`app/+native-intent.ts`) already know a path part `add`.

Reads, all of synced tables on the device: the parent area is read once when the form opens (`useFormRow`), the regions
and the reader's access are watched. Write: the
queued mutator `areas.create`. No remote function, no schema change, no backfill.

## Goals / Non-Goals

**Goals:**

- The form of the PWA in the parts the edit form has, saved through the queue.
- The part that every form for something new needs stands once, so that the forms for a block (issue 1997) and a route
  (issue 1998) take it as it is.

**Non-Goals:**

- A shared "add" screen for all three: a block has a location and a route has many fields of its own. They share the
  state and the save, not the page.

## Look

The form looks like the edit form of an area: the title "New area" in the top bar with Cancel and the checkmark that
reads "Add", a line above the fields that says where the area goes ("in Forest"), then one group with "Area name" and
the row "Description". At the top of a region there is a second group with the menu "Region", unless the reader can add in one region
only and the link names no other: then the line names that region. Nothing is drawn by hand.

Effort small, deviation none: every part is an existing one (`FormScreen`, `EditFields`, `MenuField`) in its decided
look (`apps/native/.claude/rules/forms.md`).

Alternatives for the one open point, how the form says where the area goes:

| Option                                                       | Effort | Deviation | For                                                                | Against                                                                 |
| ------------------------------------------------------------ | ------ | --------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| A. Title "New area", line "in Forest" above the fields       | small  | none      | The forms' own rule: title in the bar, a line about the form below | Names only the parent, not the whole path                               |
| B. A card above the fields with the whole path, as the PWA's | medium | none      | Shows the whole path, as the PWA's breadcrumb                      | A new part; the place picker's path line (issue 1994) is not merged yet |
| C. Title "New area in Forest", as the PWA                    | small  | some      | The PWA's words                                                    | Android's bar has room for about 20 characters, so it moves below       |

Recommended and built while the owner is away: A. B can replace the line later without touching the rest.

### Guidelines

| Page                                                                                                  | What it says on this                                                                                                                                                 | The design                                                                                                                                   |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| [Apple: Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)   | Make the button available only after the required data is entered; prefill reasonable defaults; offer choices                                                        | Follows: the action is grey on iOS until there is a name, the region is prefilled, a menu in place of typing                                 |
| [Apple: Modality](https://developer.apple.com/design/human-interface-guidelines/modality)             | A title that names the task; an obvious way out; confirm before closing loses content                                                                                | Follows                                                                                                                                      |
| [Apple: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)                 | Cancel at the leading edge, Done at the trailing edge; people expect to return to the parent view                                                                    | Follows for the bar. Differs after the save: the app shows the new area, as the PWA does and as the issue asks                               |
| [Apple: Pop-up buttons](https://developer.apple.com/design/human-interface-guidelines/pop-up-buttons) | For a flat list of exclusive options; a useful default                                                                                                               | Follows: the region menu, with the link's region                                                                                             |
| [Apple: Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)             | Confirm that a significant task has completed, without taking people out of their context                                                                            | Follows: the toast of every form                                                                                                             |
| [Material: Dialogs](https://m3.material.io/components/dialogs/guidelines)                             | A full-screen dialog for a task with fields; the action says what happens ("Create"); do not disable it; confirm before discarding; field errors inline, all at once | Follows: "Add" as the checkmark's word (decided for all forms), never disabled on Android                                                    |
| [Material: Menus](https://m3.material.io/components/menus/guidelines)                                 | A menu takes less room than radio buttons; it opens from a field                                                                                                     | Follows                                                                                                                                      |
| [Material: Text fields](https://m3.material.io/components/text-fields/guidelines)                     | A label that is always visible; mark the optional fields when most are required; the error takes the hint's place                                                    | Follows, through the existing fields                                                                                                         |
| [NN/g: Web form design](https://www.nngroup.com/articles/web-form-design/)                            | No drop-down for 2 or 3 options that fit as radio buttons; the most common values first                                                                              | Differs in the letter: a reader can have more than three regions, so it is `MenuField`, as the forms' rules say for every list that can grow |
| [NN/g: Breadcrumbs](https://www.nngroup.com/articles/breadcrumbs/)                                    | Show where something is in the hierarchy; for a flat one name the section it lives in (about websites)                                                               | Follows with the line "in Forest"; the whole path is option B                                                                                |
| [NN/g: Errors in forms](https://www.nngroup.com/articles/errors-forms-design-guidelines/)             | Dialogs sparingly, the error at its field                                                                                                                            | Follows                                                                                                                                      |

Nothing on this: Apple's text fields page, Android's predictive back page, NN/g's confirmation dialogs (beyond "not for
routine actions") and the GOV.UK confirmation pages, which are about a transaction's last page. None of the pages says
where the focus goes when a form opens.

### Other apps

Read in their help pages, none used on a device, so this is thin:

- [Apple Reminders](https://support.apple.com/en-asia/119953): "Add List" asks for the account only "if you have more
  than one", then a name, then Done. The same rule as the region here.
- [Mountain Project](https://www.mountainproject.com/help/12/adding-new-climbing-areas-routes): an area is added from
  its parent's page ("Add To Page"), so the parent is never picked in the form.
- [theCrag](https://www.thecrag.com/en/article/areatypes): "Add a sub area" in the parent's menu, the same.
- Todoist's help says nothing on choosing a parent when a project is made on a phone.

Worth trying on a device, as a question to the owner: Apple Reminders' "Add List" and Calendar's "New Event", for
where they leave the person after the save.

### Differences from the PWA

| #   | The PWA                                                                         | The app                                                          | Kind       |
| --- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------- |
| 1   | Title "New area in Forest"                                                      | Title "New area", line "in Forest"                               | on purpose |
| 2   | The parent's whole path as a breadcrumb above the fields                        | Only the parent's name                                           | on purpose |
| 3   | The description is typed in the form                                            | On a page of its own                                             | decided    |
| 4   | A button "Add" below the fields                                                 | The checkmark in the bar, read out as "Add"                      | decided    |
| 5   | One region: shown as a labelled text "Region"                                   | In the line above the fields                                     | on purpose |
| 6   | The region select lists every region and greys out the ones without edit rights | The menu lists only the regions the reader can add in            | on purpose |
| 7   | Refused for its parent: the form opens with the place picker                    | The notice keeps "Copy"; the picker comes with a follow-up issue | open       |
| 8   | Entries: the area page's "Add", the map's "+", the empty region                 | None yet: the area screen brings "Add area" (issue 2020)         | open       |
| 9   | Lands on the new area's page                                                    | The new area is the open place on the map                        | same       |
| 10  | The name has the focus                                                          | The same                                                         | same       |

Each "on purpose" row is a question to the owner with the first look.

### What changes on screen, and how it moves

| Change                                                  | How it moves                                                          |
| ------------------------------------------------------- | --------------------------------------------------------------------- |
| The form comes up and goes                              | The system's modal                                                    |
| The keyboard comes up for the name                      | The system's                                                          |
| The action turns from grey to the tint on iOS           | The system's toolbar, no motion of our own                            |
| A refusal or a rule appears at the name                 | As in every form: the field grows, `FieldGroup` moves what is below   |
| The description row shows the start of its text         | As in the edit form: `PageField`                                      |
| The region menu opens, and the row shows the chosen one | The system's menu                                                     |
| The form waits for its parent                           | The form with waiting fields, no text about loading                   |
| The toast after the save                                | The toast's own                                                       |
| The new area's sheet comes up after the form            | The place sheet's own rise, one sheet at a time (`map/place/turn.ts`) |
| The open place takes the server's number                | Nothing to see: the page keeps what it shows                          |

No new motion is built. With reduced motion every part above already jumps.

## Decisions

### D1 One state hook for every form that adds something: `forms/add/useNewForm.ts`

It holds what `AscentSteps` holds today: the values (the refused ones, else the empty ones, with the changes on top),
whether something was typed, one uuid per form (the refused write's, else a fresh one), `useQueuedSave` around
`saveAgain`, and `useReopened`. `AscentSteps` moves onto it, so the code stands once. A form passes `empty`, the
`refused` it read, and `save(values, uuid, saving)`.

Alternative: copy the 15 lines into `NewAreaSteps`. Refused: issues 1997 and 1998 would copy them twice more, and
`lint:duplication` has no baseline room.

### D2 A save can name its own way out

`useLeaveGuard`'s `finish` takes, in place of a path, a function that leaves: it lifts the guard as before and then
calls that function instead of going back. `useQueuedSave` gets a fourth optional argument `leave`, a function that
answers such a way out for the saved write, or nothing for the usual one. It is asked only for a form that is still
open, so a member who left while the save waited is not pulled to the map.

Alternative: `finish(to)` with a path. Refused: it goes back and then pushes, which puts a second map over a page of
that tab (the comment in `useShowOnMap`), and a place is opened through the places' `open`, not by a path.

### D3 The page: `areas/form/add/`

- `NewAreaSteps.tsx`: the layout of both routes. Under a parent it reads the row with `useEditable`
  (`forms/row/useEditable.ts`) over `areaRow` (`areas/form/device/editedArea.ts`, by number or uuid) with `canAddArea`
  as its rule, so the form stays open once it is. At the top it watches the regions (`select nid, name from regions`)
  and the reader's access, and waits for `useSynced('essentials')` and `useReader().ready` before it says that no
  region takes areas. It reads the refused write named by `restore` before any field shows, since text fields keep
  their first value. It builds the state with `useNewForm` and hands it to the pages through `NewAreaContext.ts`.
- `NewAreaScreen.tsx`: the first page. `FormScreen` with the title, the line, and `NewAreaFields`, whose fields wait while the place is
  read; else `EditNotice` (`forms/row/EditNotice.tsx`) for missing and no permission, and `FormNotice` for a sector and for no region.
  The line joins "in Forest" and the reason of a reopened refusal that names no field, each on its own line, as
  `useEditForm` joins its two.
- `NewAreaFields.tsx` with its stories: `EditFields` (name and description row, no conflicts) and, where the menu
  shows, a `FieldGroup` with `MenuField` "Region". `NameField` in `forms/edit/EditFields.tsx` gains `autoFocus`.
- `NewAreaDescription.tsx`: `TextStep`, as `EditDescription`.
- `device/newArea.ts`: `readRefusedArea` (the refused write as values, uuid and reason) and `createArea`, which checks
  the name with the existing `checkName`, checks the region, and queues `areas.create` through `saveQueued` with
  `parentFk` as `rowRef` of the parent, so a parent made offline is named by its uuid.
- `device/regionChoice.ts`: which regions the reader can add in (`canAddArea`), which one is preselected, and whether
  the menu shows. The PWA's rules: the link's region if it is in the list; none while a link names a region that is
  not in the list; else the only one. The line names the region only when there is exactly one to add in and it is
  the preselected one. In every other case the menu shows, so a region that is missing can always be chosen.

The routes in `app/(modals)/areas/add/` and `app/(modals)/areas/[id]/add/` only re-export.

`forms/` is over the limit of 7 modules already (13). `forms/add/` is one more topic folder there, as `forms/edit/`
is; sorting `forms/` is not part of this change.

### D4 After the save: the new area on the map

Once the write is stored, `createArea`'s caller reads the new row's number by its uuid with `getOptional`. With a
row, the save's way out (D2) is: `open(markerKey('area', nid), uuid)`, `moveTo(HALF)` and `router.dismissTo('/explore')`,
what `useShowOnMap` does, which gains the uuid as an optional argument. Without a row the form closes the usual way.
The place's sheet comes once the form is gone (`sheetUp` holds it back under a form).

### D5 A place made on the device can be opened, and follows its row to the server's number

- `idOf`, `kindOf` and `entityOf` split a key at its first dash only, so `area--5` is the area -5.
- A visit in `history.ts` can carry the `uuid` of a row made on the device. The save gives it to `open`. For every
  other way in (the parent's list, the search), `PlacesProvider` looks it up: it is always mounted inside the
  signed-in app, and for each visit with a negative number and no uuid it reads the row's `id` while the row is there.
- `PlacesProvider` watches the numbers of the visits' uuids in `areas` and `blocks` (one query, only while a visit
  has a uuid) and calls `rekey` when a number differs from the key. So it follows a place whose page is not mounted:
  under a form, below another place on Android, or before the sheet is up.
- `history.ts` gets `rekey(history, uuid, key)`, which gives every visit with that uuid the new key and keeps its
  `id`, and the rule that picks what to rekey. `add` takes a visit with the same uuid as the same place: it rekeys
  the open one and adds none, so an area saved again after a refusal is not in the history twice.
- `PlacePage` keys `PlaceBody` by the visit's `id` in place of its key and passes that `id` to `useDetails`, which
  keeps the last details across a rekey of the same visit. So the page neither remounts nor blinks.

It is written for areas and blocks alike, so issue 1997 gets it for free.

Alternatives: key places by uuid (refused: every list, marker and link of the map names a place by its number);
follow inside `useDetails` (refused: it runs only in a mounted page).

### D6 "Open" on a refused `areas.create`

`openHref` answers the form for `areas.create` too, with two exceptions that leave the notice without "Open": a
refusal whose `field` is `parentFk`, which needs the place picker (see Non-goals in the proposal), and one for
`form_noPermission`, as for the edits. `openHref` takes `field` from the refusal. It joins `restore` with `&` when
the address already has a query, as `/areas/add?regionFk=3` has.

`reopen` of `areaCreateQueue` answers the form under a parent only while that parent is on the device (`onDevice`),
as the edits' and the ascent's `reopen` do. Without "Open" the notice has "Copy" (`RefusalCard`). The entry is
shared, so the PWA's notice changes the same way: it loses an "Open" that led to "Area not found", which the delta for `sync/offline-writes` records. The add
forms of a block and a route have the same dead "Open" in the PWA; they are left to issues 1997 and 1998, whose
comments name it.

### D7 Small edits

- `ui/gaps.ts` loses `add-area`.
- `FormPath` in `map/place/turn.ts` gains `/${string}/add`, so that the area screen can call `openForm` with it.
- The comment of `areaCreateQueue` names the app as a caller since this build, as the deploy rule in `AGENTS.md` asks.

### How the form is reached until the area screen has its entry

By the link `grnyte://areas/<id>/add` (and `/areas/add?regionFk=<n>`), opened on the simulator with `simctl openurl`
and on the phone with `adb shell am start`, and by "Open" on a refusal's notice. Issue 2020, which gives the area
screen its "Add area", already names the route; it gets a comment once the form is merged.

## Risks / Trade-offs

- [The place history and `useDetails` are also touched by the threads of the area screen] → the edits are additions
  (`rekey`, the uuid on a visit, one watch in the provider), told to them through the coordinator before the pull
  request opens.
- [A refusal for the parent has no way back into a form yet] → "Copy" keeps the text, and the follow-up issue names
  the picker.
- [The add form has no entry in the app when it merges] → stated in the pull request; the entry is one line in the
  area screen's change.
- [`dismissTo('/explore')` from a modal form is untried] → task 4.3 tries it on both systems from over the map and
  from another tab before anything builds on it; the fallback is the usual way out followed by the tab's own link.
- [The page of a place made on the device uses its device number elsewhere: the edit form opened from its menu is
  refused as not found once the server's copy arrived, and Share sends a link nobody can open] → a follow-up issue
  for every such use on a place's page.
- [A parent that becomes a sector, or a right that is lost, after a refusal for another reason: "Open" leads to the
  form's notice without what was typed] → accepted as rare; "Copy" stands beside "Open" on a create, so the text can still be copied.

## Open Questions

- Whether the line "in Forest" stays or the whole path comes (option B): asked with the first look, built as A.
