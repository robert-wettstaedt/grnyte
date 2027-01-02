# Design

## Context

See `proposal.md` for the why. In the PWA `MergeSheet.svelte` holds the data and the flow and `MergePanel.svelte` draws
three steps: pick, fields, confirm. It reads everything from synced streams, the counts included (`devicePreview`). The
queue entries `areas.merge`, `blocks.merge` and `routes.merge` are shared and in `nativeQueueable` already. No server
read and no `/api/app/v1/` route is involved. Native paths below are under `apps/native/src/`.

## Goals / Non-Goals

**Goals:** the PWA's rules from the shared modules; the app's own picker and form parts for everything drawn.

**Non-Goals:** a comparison component for use outside `merge/`.

## Look

Separate pages, as in the web app: pick the one that stays, choose between the values that differ, then a page that
confirms with a red button.

| Option                                                   | Effort | Deviation                                                                  |
| -------------------------------------------------------- | ------ | -------------------------------------------------------------------------- |
| A. Values and counts on one page, then a dialog          | medium | small: Material advises against a dialog after a full-screen form's button |
| B. Pages for values and for the confirmation, as the PWA | medium | none                                                                       |

Chosen: **B**, by the owner on 2027-01-02.

```text
+--------------------+  +--------------------+  +--------------------+
| X Merge into...    |  | < What to keep     |  | < Merge            |
| [Search by name  ] |  |          Continue  |  | Kante will be      |
| Kante will be ...  |  | Grade              |  | merged into ...    |
| In the same sector |  |  7A  stays       v |  |  Ascents         2 |
|  Linke Kante       |  |  7A+ from Kante    |  |  Photos          3 |
|  Riss              |  | Description        |  | Can't be undone.   |
|                    |  |  text  stays     v |  | [     Merge      ] |
|                    |  |  text  from Kante  |  |                    |
+--------------------+  +--------------------+  +--------------------+
```

The first page's title is the menu's "Merge into…", with the place's name in a sentence above the list: a title with the
name lost its verb in German from about 14 letters on.

### Research

| Source                                                                                                                                       | What it says                                                         | Here                       |
| -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------------------------- |
| Apple, [modality](https://developer.apple.com/design/human-interface-guidelines/modality)                                                    | a modal task is short, with one path                                 | the same                   |
| Material, [dialogs](https://m3.material.io/components/dialogs/guidelines)                                                                    | no extra dialog after the button of a full-screen dialog             | the same                   |
| NN/g, [confirmation](https://www.nngroup.com/articles/confirmation-dialog/)                                                                  | confirm what can't be undone, name the action on the button          | a page instead of a dialog |
| NN/g, [radio buttons](https://www.nngroup.com/articles/radio-buttons-default-selection/)                                                     | preselect one                                                        | the survivor's value       |
| [HubSpot](https://knowledge.hubspot.com/records/merge-records), [MusicBrainz](https://musicbrainz.org/doc/How_to_Merge_Releases), their help | pick the value to keep per field; pick the target, details move over | the same                   |

No app was used on a device.

### Differences from the PWA, each accepted by the owner

1. A place that cannot be picked says why.
2. A grade is its badge.
3. Two locations stand on a small map, not as coordinates.
4. Long values show in full, without "More".
5. While online the form waits up to ten seconds for the server, as the app's other forms do. The PWA closes at once.

Later pages have the back arrow on both systems, as in the sketch the owner chose: they are steps, and back keeps the
choices. `forms.md` has an X on iOS for a page that edits one field.

### State changes and motion

| Change                                     | How it moves                                                                    |
| ------------------------------------------ | ------------------------------------------------------------------------------- |
| Opening and leaving the form, page to page | the system's modal and push                                                     |
| The picker's rows, search and notices      | the picker's own                                                                |
| The chosen value                           | the system's radio button on Android, the checkmark on iOS; no row changes size |
| The chosen location                        | as `BothMap`: map and names stand still, the marker and the name's color fade   |
| The counts arriving                        | fade into rows that hold their place; at once with reduced motion               |
| The line about removed topo lines          | its room is held while it is counted, then it fades in, or the room goes        |
| The failed notice                          | the notice's own                                                                |
| Counting, and Merge working                | the button's own spinner                                                        |
| The survivor's page replacing the source's | none: it happens behind the closing form                                        |

## Options checked

1. **The values:** rows of a `FieldGroup.Section` with `selectable` (`forms/fields/tags/`), Expo UI's `ListItem` with the
   system's checkmark. Taken. Rejected: `ChoiceField` (segments hold a word, not a description), Expo UI's `Picker`
   (hides its value from VoiceOver), `ConflictField` (shows one version at a time). On Android `selectable` draws a
   checkbox, which means "any number". It gets a third argument for a choice of one: Compose's `RadioButton` with the
   role `radioButton`. iOS has one drawing for both.
2. **The red button:** `FormButton` with `destructive`, as the last row of the form. Rejected: the action in the bar,
   which
   on iOS is a plain red word beside nothing that says what it does, and `confirm()`, which is look A.
3. **The save:** `useQueuedSave` with `saveQueued`. It waits for the answer, shows a refusal and says what was saved.
4. **Landing:** the router's `SET_PARAMS` sent to each route page that shows the source, with the page's key as `source`
   and its stack's key as `target`, which the router needs for a page that is not in front. `explore/place.tsx` sends its
   pop the same way. For a place a new function of the map's `history`. Rejected: `dismissTo` and `replace`, which also
   touch what lies under the page.

## Decisions

### 1. Folder `merge/` (create), as three entities share it

- `MergeSteps.tsx`: the layout of the three routes. It holds the source, the survivor, the choices and the save in
  `MergeContext.ts`, as `RouteSteps` does, and shows `EditNotice` when the source is gone or may not be merged.
- `steps/` with `PickStep.tsx`, `KeepStep.tsx`, `ConfirmStep.tsx`: a page each, at `merge/index`, `merge/keep` and `merge/confirm`. A
  later page that is opened without a survivor leads back to the first.
- `pick/`: `useRegionRoutes.ts` with its query in `routes.ts`, `candidates.ts` (who is listed and why one cannot be picked).
- `data/`: `side.ts` (one row as a `MergeSide`), `preview.ts`, `save.ts`, `land.ts`.
- `parts/`: `ValueSection.tsx` and `CountRows.tsx`, with stories.

### 2. Who and what is listed

- The menu's rule decides who may open it: `useEditable` with `canDeleteArea`, `canDeleteBlock` or `canDeleteRoute`, whose
  arguments are in another order and need the row's creator. `EditNotice` gets `form_noPermission` as `denied`. Edit
  rights on the survivor follow, as both are in one region.
- Areas and blocks come from `useRegionPlaces`. Routes are not in it: `useRegionRoutes` reads id, uuid, name and block of
  the region's routes, rows made offline included, and takes their sector and crumbs from the region's places.
- Without a search text `pinned` holds what is nearby: the same parent, or the same sector for a route. With one, `items`
  holds the region's matches by the shared `matchesText`. The source is never listed. No `path`: nothing opens.
- An area that cannot take the source has a `reason`: it lies inside the source (`merges_reasonInside`), or one holds
  blocks and the other areas (`merges_reasonMixed`, new). An area whose only child is the source counts as holding
  nothing, as in the PWA.

### 3. Values

- Both sides are read from the device by one query per kind when the survivor is picked, not when the form opens. So a
  pick after a refusal asks about what is there by then. `was` comes from that read.
- After a refusal a side may not be usable yet: the source is missing until the next checkpoint brings it back, or a
  survivor still holds the refused value (`awaitsServer`). The pick then waits for it, at most ten seconds, and the picker
  shows its placeholder rows. After that a missing source shows as `EditNotice`, a missing survivor leaves the picker as
  it is with a toast that it was not found, and a value that still waits is taken as it stands: the server checks `was`.
- `conflicts` and `stepAfterPick` decide which page follows, `mergeArgs` builds the args.
- Sections follow `MERGE_FIELDS`. A name or year is text, a grade `GradeChip`, a rating its stars with `ratingWords` for a
  screen reader. A description is its stored text with the names of its references (`WithReferences` with the shared
  `referencesAsText`, as in the feed's changes).
- Two locations: `BothMap` above two rows that carry the names. `Both` gets the name of its first version from its
  caller, which is "Mine" in the block form.
- Two sides that are called the same are told apart by where they lie: the shared `nameBeside`.

### 4. Confirmation

- `preview.ts` reads the counts and, for a route, the lines that go in one read transaction, and builds the fingerprint
  from those lines (`offBlockLinesOnDevice`, `offBlockLinesFingerprint`). What is sent is what was counted, as
  `guidebook/merges` asks. The PWA reads the fingerprint only on the press.
- It is read when the page opens and again after a refusal, or every further press would send the refused fingerprint.
  Right after a refusal the device still holds the merged state, so that read first waits for a whole checkpoint
  (`caughtUp`, as the pick does). The counts then show as on their way. A source that is still missing then is gone
  (`EditNotice`); offline the page shows the failed notice, whose retry waits again.
- Until the counts are there the button is `busy`: grey with a spinner and without a press, as in every form
  that saves. The rule in `forms.md` that Android never disables an action is about required fields that are empty. When
  they cannot be read, a notice with a retry stands in place of the page's content.

### 5. After the save

- The form lands on the survivor once the save is stored and not refused, before it closes. Until then the page behind,
  covered by the form, may say that the source is gone. A form that is left while it waits lands at that moment, and
  opens nothing: a refusal is then a notice, as for a merge made offline. It lands once.
- A route: `pagesOf(state, id)` in `land.ts` finds every page of the source in every tab, its ascents page included, and
  each gets the survivor's `id`. If none was in front of the tab (`topOfTab`), as after a link, the survivor's page is
  opened once the form has closed, on the map's tab through `goTo`, which waits for an open place's sheet to leave.
  `submit()` answers after that.
- A place: `history.replaced(history, from, to)` (create), reached through a new `replaced` of `Places`, changes every
  visit of the source and asks the camera for the survivor. Two visits of the same place in a row become one. Where the source
  was not the open place of the map in front, as
  after a link, `useShowOnMap` opens the survivor once the form has closed.
- A refusal shows in the form's dialog (`useFormCheck`), since no field of the last page has its name.

### 6. Ways in

`isForm` (`surface.ts`) and `FormPath` (`turn.ts`) learn `merge`, so that the place's sheet makes way for the form and
comes back after it. `LATER_PAGE` (`app/+native-intent.ts`) learns it too, so that a link opens the first page.

### 7. Data

Reads are synced streams: `essentials` for regions, `map` for areas, blocks and locations, `guidebook` for routes, topos
and files, `region_activity` for ascents. The counts wait for the last two. Writes are the
three mutators through the queue. Schema: none.

## Risks / Trade-offs

- [The source leaves the device as soon as the merge is stored, while the form waits] the form keeps the sides it read.
- [A block's location made offline has an id the server never sees] `mergeArgs` names the side instead.
- [All routes of a large region are read for the search] four columns without joins; measured on the phone in 3.5.
- [#1995 touches the same lines] whoever merges later keeps both entries.

## Migration Plan

#2077 lands before. Rollback is a revert.
