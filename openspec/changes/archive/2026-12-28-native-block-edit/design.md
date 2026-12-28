# Design

Native paths are under `apps/native/src/`.

## Context

The area's form (`areas/form/`, #1647 and #1652) edits exactly the two fields a block has. Its layout `AreaSteps` holds the
changes and the save for all pages of the form, `AreaScreen` picks between waiting, a notice and the form, `AreaForm` is the
first page, `AreaFields` draws the fields, and `AreaDescription` is the page for the long text. Only these things are about
areas: the read (`device/editedArea.ts`), the save (`device/saveArea.ts`), the permission, the texts, and that a name is
required.

A row has two ids on the device: `nid`, the server's number, negative until uploaded, and `id`, the uuid. `was` is what an
edit sends beside its values: for each changed field the value the form opened with. The server writes a field only while
it still holds that value.

`blockQueue` (`packages/shared/src/entities/guidebook/block/queue.ts`) and the server both write a block's pin only when `was` names `pin`.

## Goals / Non-Goals

**Goals:** the block's form without a second copy of the area's, and the area's form unchanged for its readers.

**Non-Goals:** a form builder. A form with other fields, such as the route's, takes the parts that fit it.

## Guidelines

Pages opened on 2026-12-28. Those on modality, sheets and dialogs are in the ascent form's and the area form's plans and hold here too.

| Page                                                                                                      | What it says                                                                               | Here                                                                                                        |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| [HIG, Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)             | A label beside the placeholder, a hint for the purpose, a text view for longer text        | As it says, with the app's `TextField` and the page for the description                                     |
| [HIG, Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)         | The button is available only once the required data is there                               | Nothing is required, so "Save" is always available                                                          |
| [HIG, Pull-down buttons](https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons) | At least three items; destructive ones in red                                              | As it says for an editor. **Deviation:** a reader who may not edit sees Report alone, as in the area's menu |
| [Material 3, Text fields](https://m3.material.io/components/text-fields/guidelines)                       | "Optional" as supporting text, which may wrap; at most three connected fields              | As it says: both fields are marked, two are connected                                                       |
| [Material 3, Menus](https://m3.material.io/components/menus/guidelines)                                   | Overflow menus for extra actions; an item that cannot be used now is disabled, not removed | As it says. An entry the person's role never allows is left out                                             |

**Effort: small. Deviation: none** beyond what the maintainer chose for the area's form.

## Decisions

### `forms/edit/`: what a form for a name and a description is made of

The parts move out of `areas/form/` and lose what is about areas. A copy per entity would be about 250 lines each, and
every later fix would be needed in each copy.

| New                                           | From                                | What it is given                                                                          |
| --------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------- |
| `EditSteps.tsx`                               | `AreaSteps.tsx`                     | `canEdit`, `query`, `read`, `save` of the entity                                          |
| `EditContext.ts` with `useEdit()`             | `AreaContext.ts`                    |                                                                                           |
| `EditScreen.tsx`                              | `AreaScreen.tsx` and `AreaForm.tsx` | `title`, `notFound`, `name` (its label, hint, rule, and `optional`), `path` of the entity |
| `EditFields.tsx` with its story               | `AreaFields.tsx`                    | `name`, as above                                                                          |
| `EditDescription.tsx`                         | `AreaDescription.tsx`               |                                                                                           |
| `edited.ts`: the type `Edited` and `replaced` | `saveArea.ts`                       |                                                                                           |

- `EditScreen` greys out "Save" on an iPhone without a name only where the name is required.
- `areas/form/` keeps `AreaSteps`, `AreaScreen` and `device/`. The first two only fill in the shared parts.
- `EditSteps` is not generic over the values: both forms have the same two. #1655 and #1651 widen it when they bring more.

### The block's form

`blocks/form/` holds `BlockSteps`, `BlockScreen`, `device/editedBlock.ts` and `device/saveBlock.ts`. The routes
`app/(modals)/blocks/[id]/edit/{_layout,index,description}.tsx` only export the pages.

- **Reading.** `blockQuery` reads the synced table `blocks` by number or uuid: `name` and `description` with null as an
  empty text, `area_fk`, `region_fk`, `pending`. The stream is `map`, as for areas. It waits for the server's copy as the
  area's does (`awaitsServer`).
- **Permission.** `canEditBlock`. The text is `form_noEditPermission`.
- **Writing.** `saveBlock` queues `blocks.update` with `areaId`, `description`, `id`, `name` and `was`. It names neither `pin`
  nor `lat`, `long` or `estimated`. With an empty `was` it writes nothing and answers as saved. A block that has left the
  device is refused with `blocks_notFound` before anything is queued. No rule checks the name: the schema has none.
- **Fields.** Name (`blocks_add_nameLabel`, `blocks_add_nameHint`, optional), then the description as in the area's form. The
  hint says that an empty name means a number. Title `blocks_editBlock`, missing `blocks_notFound`.

All texts exist in both languages.

### The menu

`body/data/details.ts` reads `region_fk` and `created_by` for a block too, so `owner` is there. `PlaceMenu` then asks
`blockMenu` and opens `/blocks/<id>/edit`. Every other entry says "not built yet" through `notYet`. Parking still has no menu.
`isForm`, `sheetUp` and `turn.ts` already treat `/blocks/<id>/edit` as a form (`surface.test.ts`), so the place's sheet needs no change.

### Notes for later builds

`blocks.update` gets the note that native builds call it. `blocks` in `schema.ts` already says that they read every column.

## State changes the reader sees

| Change                                  | How it moves                                                                                         |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| The menu tile appears on a block        | Without motion, a moment after the row's other tiles, as on an area: the access is read first        |
| The menu opens and closes               | The system's own                                                                                     |
| The form comes and goes                 | The system's own modal. On an iPhone the place's sheet slides away before it and comes back after it |
| "Loading…", then the fields             | No motion: a read from the device takes milliseconds                                                 |
| The name is typed, or refused           | The field's own motion                                                                               |
| The description's page comes and goes   | The system's push within the modal                                                                   |
| The row shows the confirmed description | No motion: the text is there when the page slides away                                               |
| Save turns into the busy sign           | As in every form                                                                                     |
| A conflict arrives, a version is chosen | As in the area's form: the cards come apart, the choice fades in, the text fades over                |
| The new name or number in the header    | No motion: it is there when the place shows again                                                    |
| The toast                               | The app's own                                                                                        |

With reduced motion each follows the system or the component it comes from. The page adds no motion.

## Layouts

`FormBody` limits the width and keeps clear of the system's edges, so the page has no layout of its own for a tablet or landscape.

## Differences to the web, on purpose

- No location (#1655). The web's form shows it between the name and the description.
- The description is plain text on its own page (#1544).
- No path of areas above the fields: the form comes from the open block, which names its sector.
- No example in the empty name field. The web's says "e.g. The Arch", and the hint below the field already ends in an example.
- A save closes the form onto the place it came from. The web opens the block's page.
- Without the right or the block, the form offers only the way out: there is no native block page yet.
- A refused edit is not laid on the form again (#1475).
- A save without a change writes nothing. The web sends an empty edit.

## Options checked

Expo Router's modal group and nested stack, `@expo/ui`'s `Menu`, `TextField` and form rows are what the used parts already
stand on. Nothing is drawn by hand and no package is added.

## Risks / Trade-offs

- [The area's form changes while its parts move] → its tests for reading and saving run unchanged but for imports, its stories
  move with the fields, and it is opened once more on both systems.
- [A later form bends the shared parts] → they take only what differs today. A form that does not fit writes its own page from `forms/`.

## Tests

The read, the save and the place's query run in Node against `deviceDatabase()`. A story shows the fields with a required and an
optional name. The page itself, its bar and the menu's way to it are checked in the app on both systems.
