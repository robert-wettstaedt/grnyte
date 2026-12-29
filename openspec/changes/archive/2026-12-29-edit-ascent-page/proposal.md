# Proposal

## Why

A wrong date or grade in the logbook is noticed on the phone. The native app shows "Edit" on an ascent, but it only says
"Not built yet" (#1800). The code that reads and saves an edited ascent is there (#1799); the page is missing.

## What Changes

- A form at `/ascents/<id>/edit` changes an ascent's type, grade, rating, date and notes, offline too. It has the same fields
  and pages as the form that logs an ascent, and names the route the same way.
- "Edit" on an ascent's row opens it, in a route's list and on the route's page. So does a link to that address.
- When someone else changed the same field meanwhile, the form offers the choice between both versions at that field.
- It says so when the ascent is not on the device, and when the reader may not change it.
- A form can show the line about conflicts and the card that names its route at the same time. Until now it was one or the other.

It reads the synced tables `ascents`, `routes`, `users` and `grades` from the device and writes through the existing mutator
`ascents.update`. Nothing is client-breaking: no remote function, mutator, table or address of the web app changes. The
native app starts to use a mutator that must then keep answering for its builds.

## Capabilities

### Modified Capabilities

- `logbook/native-ascent-form`: changing an ascent, the way to the form, and what it does about conflicts.
- `guidebook/route-ascents`: "Edit" opens the form instead of saying that it is not built yet.

## Impact

- `apps/native/src/ascents/form/`, one modal route folder `app/(modals)/ascents/[id]/edit/`, and the ascent row's "Edit".
- Shared form parts: `FormBody`, `FormScreen`, `useEditable`, `EditNotice`, and `FieldPair`, which moves out of the route's form.
- #1801 (delete, still open) changes `useAscentRow.tsx`, `gaps.ts` and the same sentence of `guidebook/route-ascents`. Whichever
  merges second rebases.

## Non-goals

- Delete (#1801), and opening a refused ascent from its notice or from "Edit" (#1803).
- Temperature and humidity (#1542), photos and videos (#1635): an edit leaves them as they are.
- Earlier notes and the Markdown editor (#1544).
- Web links to `/ascents` do not open the app: that address is not among the ones the app claims, for ascents of any kind.
