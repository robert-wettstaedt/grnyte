# Proposal

## Why

The native profile ends after the projects. The PWA goes on with "First ascents": the routes the person climbed first. The read
(`useFirstAscents`), the card (`RouteCard`), the page with all of them (`/profile/list/first-ascents`) and the footer of the profile
are merged, so the section itself is what is left of #1851.

## What Changes

- The Profile tab gets the section "First ascents" below the projects: the first six routes, the latest year first, each with where
  it lies and its year, and the person's own ascent type. With more than six, the last row says "Show all 24" and opens the page
  that exists.
- The section also shows for a person who has logged nothing, below the notice "Log your first ascent". That notice then takes only
  the room it needs, not the whole page.
- A section that cannot be read says "First ascents didn’t load" with a way to try again, in the section's place.
- A person without a first ascent has no section.

## Non-goals

- The first ascensionist's name below the username (#1563), linking a person with a first ascensionist, other people's profiles.
- Titles that stay at the top while scrolling (#1864).
- The same note for a project section that cannot be read: those stay missing, as decided in #1849. A follow-up issue asks.
- Telling "linked to a first ascensionist, without a route" from "not linked": both have no section, so the read stays as it is.

## Capabilities

### New Capabilities

- `logbook/profile-first-ascents`: the section "First ascents" of the native profile: what it lists, when it shows, and what it says
  when it cannot be read.

### Modified Capabilities

- `logbook/own-profile`: a person who has logged nothing sees their first ascents below the invitation.

## Impact

- Native only, under `apps/native/src/`: new modules in `profile/routes/firstAscents/`, where `firstAscents.ts` and
  `useFirstAscents.ts` move; `app/(tabs)/profile/index.tsx` (the hook and its parts); `app/(tabs)/profile/list/first-ascents.tsx`
  (the year in its rows); `ascents/list/AscentList.tsx` (the footer below a notice); `ui/README.md`.
- Reads: `useFirstAscents` and `useRouteRows`, both live reads of synced tables (`users`, `first_ascensionists`,
  `routes_to_first_ascensionists`, `routes`, `blocks`, `areas`, topos). No write, mutator, remote function, route or schema change.
- One new text, `profile_firstAscentsFailed`, in `packages/shared/messages/en.json` and `de.json`.
- Nothing client-breaking: no URL, remote export or `manifest.id` changes.
