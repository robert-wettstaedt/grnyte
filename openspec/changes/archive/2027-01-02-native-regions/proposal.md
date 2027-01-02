# Proposal

## Why

The native app holds a person's regions, their members and roles on the device, but shows only a region's name on a place and in search results: nobody can see
which regions they belong to, in which role, or who else is in one. The PWA shows this in its settings and on the
region's page, and the later region work (members, name) needs these pages to stand on.

## What Changes

This change is the first of three parts of issue 2003. It reads only, and sends nothing.

- The native settings page gets a "Regions" section, as the PWA's settings have: one row per region of the person with
  its name and the person's role there. A row opens the region's page.
- A new region page in the Profile tab's stack shows the region's name, when it was created, its owner, and its members
  with their roles, all from the device, so it works offline.
- A link in the app's own scheme to `/regions/<id>` opens that page. Web links to `/regions` stay in the browser, as
  `auth/app-links` requires.

Nothing here is client-breaking: no URL of the PWA, remote function export, mutator or `manifest.id` changes. The app
reads tables it already syncs (`regions`, `region_members`, `users`).

## Non-goals

- Managing members: inviting, changing a role, removing with Undo, the open invitations, leaving a region, and the seat
  counter, which counts open invitations that only the server knows. Its own issue.
- The name form. Its own issue, after the fields that wait for a value (#1989).
- What the owner ruled out for now: delete, hand over, statistics, tags, the map layer editor, forecast, moderation and
  creating a region. Their rows are left out, not shown as dead ends.
- The PWA's "Invitations" section of the settings (accepting an invitation) and "All regions" for operators.
- A page for another climber's profile: the member rows do not open one.

## Capabilities

### New Capabilities

- `regions/native-region-pages`: what the native app shows of a person's regions: the list in the settings and the
  region's page with its members.

### Modified Capabilities

None.

## Impact

- `apps/native/src/regions/` (new): the reads and the page's rows. `feed/change/role.ts` moves there.
- `apps/native/src/settings/SettingsForm.tsx`, `apps/native/src/app/(tabs)/profile/settings.tsx`: the new section.
- `apps/native/src/app/(tabs)/profile/regions/[id].tsx` (new route), `apps/native/src/app/+native-intent.ts` and
  `apps/native/src/pages/`: the link and the "not found" notice.
- `packages/shared/messages/`: no new key is expected; every text has one from the PWA.
- `.claude/skills/ux-research/findings.md`: what the research found.
- Tables read: `regions`, `region_members`, `users`. No route of the server, no mutator.
