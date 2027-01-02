# Proposal

## Why

The native app can edit an area but not add one: `add-area` is still a gap. The write `areas.create` is in the app's
queue since issue 2008, so the form can work like the PWA's, offline included (issue 1996).

## What Changes

- A form that adds an area, as a modal with the parts of the edit form: the name, the description on a page of its own,
  and the action "Add". It has two routes, as the PWA: `/areas/<id>/add` under a parent area and `/areas/add` for an
  area at the top of a region, which takes `?regionFk=<n>`.
- The form says where the new area goes: a line "in <name>" above the fields names the parent, or the region when the
  reader can add in one region only and the link names no other. Otherwise the form has a "Region" menu.
- It saves through the device's queue, online and offline. The area shows on the device at once. A refusal shows at
  its field while the form is open, and later as a notice whose "Open" brings the form back with what was typed.
- After the save the form closes and the new area is the open place on the map. The open place stays when the server
  gives the area its number.
- Leaving with something typed asks first, as the edit forms do.
- `add-area` leaves `ui/gaps.ts`.

## Non-goals

- The entry "Add area" itself: it belongs to the area screen (issue 2020), which opens `/areas/<id>/add`. Until then
  the form is reached by a link and by a refusal's notice.
- Adding from a long press on the map (issue 1292), and an entry for an area at the top of a region, which the PWA
  has on its map's "+".
- Picking another parent for an area that was refused because its parent is gone or holds blocks now. The PWA offers
  its place picker there. The app's picker is issue 1994, so such a refusal has "Copy" and no "Open" for now, and a follow-up issue
  adds the picker.
- Adding a block (issue 1997) and a route (issue 1998).
- Any change to the write, the schema or the server. The PWA changes in one point only: the shared queue entry no
  longer offers "Open" on a refused area whose parent has left the device.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/native-area-form`: gains the requirements for adding an area. Its requirements for editing stay as they
  are.
- `sync/offline-writes`: a refused create of an area has no "Open" once its parent has left the device.

## Impact

- Routes, new: `apps/native/src/app/(modals)/areas/[id]/add/` and `apps/native/src/app/(modals)/areas/add/`, each with
  `_layout.tsx`, `index.tsx` and `description.tsx`. No existing route changes, so nothing breaks for an installed app.
- Modules: `apps/native/src/areas/form/add/` (new), `apps/native/src/forms/add/` (new, the part every form for
  something new shares), `apps/native/src/forms/actions/useQueuedSave.ts`, `apps/native/src/ascents/form/AscentSteps.tsx`
  (moves onto the shared part), `apps/native/src/ui/refusals/openHref.ts`, `apps/native/src/ui/gaps.ts`,
  `apps/native/src/map/place/` (`turn.ts`, `history.ts`, `places.tsx`, `body/data/`),
  `apps/native/src/map/explore/open/open.ts`, `apps/native/src/forms/useLeaveGuard.ts` and
  `apps/native/src/forms/edit/EditFields.tsx`.
- Tables read on the device: `areas`, `regions`, `region_members` with `role_permissions`, and the queue's own. The
  app already reads all of them. Write: the queued mutator `areas.create`, whose write is unchanged; this is its first
  native caller, which its queue entry's comment records. `reopen` of that entry in
  `packages/shared/src/entities/guidebook/area/queue.ts` gains the check for the parent, which the PWA's notice gets too.
- No new message keys are expected: the PWA's form has them all.
- `.agents/skills/ux-research/findings.md` gains what the research found.
