# Design

## Context

The ascent form (`apps/native/src/ascents/form/`, #1541) is the pattern: a layout holds the values and the save for its
pages, `FormScreen` draws them, `saveQueued` stores the write and waits a moment for the server. The web's area form is
`apps/web/src/routes/(app)/areas/[id]/edit/+page.svelte`; its queue entry `areaQueue` runs on the web only.

A row has two ids on the device: `nid`, the server's number, negative until uploaded, and `id`, the uuid.
`was` is what an edit sends beside its values: for each changed field the value the form opened with. The server
(`fieldEdit`) writes a field only while it still holds that value.

## Goals / Non-Goals

**Goals:** one form that blocks and routes can copy with little code of their own.

**Non-Goals:** a generic form builder. Each form keeps its own fields, read and save.

## Guidelines

Pages opened for this change. Those on modality, entering data and dialogs are in the ascent form's plan and hold here too.

| Page                                                                                                      | What it says                                                                                        | Here                                                                                                                                                                                       |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [HIG, Pull-down buttons](https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons) | At least three items; for one or two, plain buttons. More is for what needs no prominent place      | As it says for a reader who may edit: Edit and Move, with Report, or with Merge and Delete. **Deviation:** a reader who may not edit sees Report alone, the menu's rule since it was built |
| [HIG, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)                       | One sheet at a time: close the first, show it again afterwards if needed. Cancel leads, Done trails | As it says, from the menu. Only a link meets a sheet that already stands, and leaves it there                                                                                              |
| [HIG, Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)             | A text view for longer text; check a name when people move on; a clear button                       | As it says, with the app's `TextField`                                                                                                                                                     |
| [Material 3, Menus](https://m3.material.io/components/menus/guidelines)                                   | Overflow menus for extra actions; an item that cannot be used now is disabled, not removed          | As it says. An entry the person's role never allows is left out                                                                                                                            |

**Effort and deviation.** The form: small, none. The sheet that closes first and comes back: medium, none. The maintainer chose it over a sheet that stays under the form (small, some).

## Decisions

### Save code (first pull request)

- `updateAreaSchema` and `areaActionSchema` move from the web's `area/model/dto.ts` to
  `packages/shared/src/entities/guidebook/area/schema.ts`; `createAreaSchema` stays and extends the shared one.
- `areaQueue` moves to `area/queue.ts` beside it and into `sharedQueueable`, so both apps queue it. The web's own list
  drops it. As with the ascent's, importers name the new place and nothing re-exports it.
- `wasOf` moves to `packages/shared/src/forms/was.ts`, and `changed`, which it compares with, to
  `packages/shared/src/entities/feed/event/changed.ts`. `fieldEdit` and the restore helpers stay on the web: only the server and
  web forms use them.

The stored intents keep their name and shape (`queueable.contract.json`), so a device that holds one across the release
sends it as before.

### Shared form code (second pull request)

Three pieces of the ascent form become the app's, because each edit form needs them unchanged:

- `forms/row/useFormRow.ts` from `useAscentRoute`: takes the form's read and the stream that brings its row (`guidebook` for a route, `map` for an area). It reads again after each sync and when the connection comes or goes, and answers the row, `undefined` while it may still
  arrive and `null` once it is known to be missing. A read may itself answer `undefined`: still waiting.
- `forms/row/FormNotice.tsx` from `RouteNotFound`, with its icon, texts and bar title as props, and
  `forms/row/FormWaiting.tsx` from `AscentScreen`: the title, and "Loading…" after half a second.
- `forms/fields/page/TextStep.tsx` from `AscentNotes`: a text on its own page that keeps it until Done. With it goes
  `useOpenStep.ts` from `AscentForm`: it opens such a page and holds back a save pressed in the same moment, which would close the
  form over what is typed there.

The ascent form uses them and looks and works as before.

### The page (third pull request)

`apps/native/src/areas/form/`, built like the ascent's folder: `AreaSteps` (the layout: row, changes, save), `AreaContext`,
`AreaScreen` (which state shows), `AreaForm`, `AreaFields` (with the story), `AreaDescription` (a `TextStep`). Its routes are
`app/(modals)/areas/[id]/edit/{_layout,index,description}.tsx`, which only export them.

- **Reading.** `device/editedArea.ts` finds the area by number or uuid: name, description, `region_fk`, `parent_fk`, `type`.
  While not offline (`isOffline`; still connecting counts as online), a row that is `pending` with no queued intent of its own (`forms/row/serverCopy.ts`, for the forms to come too) answers `undefined`: the server's copy is on its way, and
  a refused value would else be taken for the stored one. The web waits in the same case (`serverWait`). Read with
  `queuedIntents` and the entry's `subject`, by number and by uuid, and `creates`, for a row made on the device.
- **Permission.** `canEditArea` with the reader's access (`useReader`). `useReader` answers no access both while it loads and for a reader without rights, so it gets a `ready` flag, and until then the form waits as for its row. Once the fields show they stay; the server checks every save. The text is `form_noEditPermission` under `form_noPermissionTitle`.
- **Values.** The layout keeps the changes only and lays them over the row, so there is nothing to seed. The form counts
  as changed while `wasOf` names a field.
- **Writing.** `device/saveArea.ts` sends what the web's form sends: name, description, parent, region and `was`; the area goes by its number, or by
  its uuid before its upload, as the web's `rowRef` does, so edits of one area queue behind each other. With an empty `was` it writes nothing and answers as saved, so the form closes. A name that is too short is refused at its field (`form_charsMin`) before anything is queued. An area
  that has left the device is refused with `areas_notFound` before anything is queued.
- **Fields.** Name (`areas_namePlaceholder`, `areas_nameHint`), then the description (`editor_descriptionLabel`,
  `editor_descriptionHint`), both in one group, as the maintainer chose after the first look. The title is `areas_editArea`, for a sector too, as on the web. The action is `common_save`.
- **Links.** `+native-intent.ts` sends a link to any later page of a form to its first one.

### The menu

`PlaceActions` gives `ActionRow` a `MoreMenu` with `areaMenu(...)`. "Edit" opens the form. The other entries say
"not built yet" through `notYet`, whose names in `GAPS` are the entries' own. The maintainer chose this over showing "Edit" alone, so that no entry is forgotten. `'edit'` stays in `GAPS` until blocks and
routes have their forms.

`body/data/details.ts` reads `region_fk` and `created_by` too, for areas. The menu shows once the reader's access is `ready`, so no entry comes and goes.

### The place's sheet

iOS draws the sheet over every page. "Edit" therefore opens the form as the map opens its own sheets (`goTo`, `turn.ts`): the place's sheet leaves, then the form comes, and the sheet comes back at its height once the form has gone. iOS drops a sheet that is asked for while another page still slides away, so the way back waits for the form's end, however it was closed. On Android, whose pages cover the sheet, and where the place shows in a panel, the form opens at once.

A link can open a form while the sheet stands. When its route goes then, the form goes with it; when it comes up over a form, it covers it. `sheetUp` therefore keeps a sheet that is up under a form, and brings none up there. When the phone is turned, iOS keeps it until the form is gone, and the place moves to its card then.
Android's sheet goes under the form at once, without the form: kept, it would slide out beside the card. A form is
an address with `add` or `edit` as a part after the first, so the rule covers the ascent form and the ones to come, and
the route page and a topo's page still take the sheet away. `atMap` counts a form as over the map, `/blocks/<id>/edit` included.

## State changes the reader sees

| Change                                  | How it moves                                                                                                                      |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| The menu tile appears                   | With the row's other tiles; it keeps no gap, because the access is on the device                                                  |
| The menu opens and closes               | The system's own                                                                                                                  |
| The form comes and goes                 | The system's own modal. On an iPhone the place's sheet slides away before it and comes back after it, as for the map's own sheets |
| "Loading…", then the fields             | No motion: a read from the device takes milliseconds                                                                              |
| The name is typed, cleared or refused   | The field's own motion (#1536)                                                                                                    |
| The description's page comes and goes   | The system's push within the modal                                                                                                |
| The row shows the confirmed description | No motion: the text is there when the page slides away                                                                            |
| Save becomes active (iPhone)            | The system's button fades                                                                                                         |
| Save turns into the busy sign           | As in every form                                                                                                                  |
| The new name in the place's header      | No motion: it is there when the place shows again                                                                                 |
| The toast                               | The app's own                                                                                                                     |

With reduced motion each follows the system or the component it comes from. The page adds no motion.

## Layouts

`FormBody` limits the width and keeps clear of the system's edges, so the page has no layout of its own for a tablet or landscape.

## Differences to the web, on purpose

- The description is plain text on its own page, without the formatting bar and mentions (#1544).
- The name does not take the focus: the keyboard would cover the description on a small phone.
- On an iPhone the name has the plain keyboard for Latin letters, without emoji and suggestions. It is the only one without the
  spell checker, which selects a whole unknown name at a tap, and the next key replaces it.
- A save closes the form onto the place it came from and says "Saved". The web opens the area's page.
- Without the right or the area, the form offers only the way out, no link to the area: there is no native area page (#1329).
- A clash shows its reason, without the choice (#1652). A refused edit is not laid on the form again (#1475).
- A save without a change writes nothing. The web sends an empty edit.

## Options checked

Expo Router's modal group and nested stack, `@expo/ui`'s `Menu`, `TextField` and form rows, and React Native's
`TextInput` for the long text are what the used components already stand on. Nothing is drawn by hand and no package is added.

## Risks / Trade-offs

- [The web's forms compare with moved code] → its queue and server tests run unchanged but for their imports.
- [The sheet does not come back when a finger swipes the form away, or the phone turns meanwhile] → both are in task 3.8's check.
- [The route page may need `sheetUp`'s rule first] → it is one function with a test, and whoever merges first brings it.

## Tests

The read, the save, the queue entry and the sheet's rules run in Node, the first three against `deviceDatabase()`. A story shows the
fields. The bar, the questions, the menu's way to the form and the states of the page are checked in the app on both systems.
