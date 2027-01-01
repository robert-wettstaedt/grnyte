# Open and completed projects on the native profile

## Why

The native profile page ends after "Recent sessions". The PWA goes on with the routes a climber is still trying and the ones that
took three days or more, and the app has the rule, the read and the card for them since #1846 and #1847 but no section that uses
them.

## What Changes

- Two sections on the native Profile tab, "Open projects" and "Completed projects", below "Show more" of the sessions. Each is a
  title with a control for the order and the card of #1847 with its first six routes, "3 sessions" below each name.
- One order for both, "Recent" or "Sessions", chosen from the system's menu at the end of either title.
- The sections wait until the whole logbook is on the device and was read, and a section without routes is missing.
- An ascent logged, changed or deleted moves its route at once, offline too.
- The end of the ascent list holds several parts, each with its own place and motion. Only "Show more" is new after a press.
- `useLogbook()` says whether the logbook is whole.
- "Show all 24" opens the page of #1863, which another change builds at the same time. Until both are merged the row says that
  the page is not built yet (`notYet`).

No URL, remote function, mutator, synced table or column changes. Nothing is client-breaking.

## Non-goals

- The card, its rows and "Show all" (#1847), and the counting rule and the read of the routes (#1846).
- The page with all routes of a list (#1863), titles that stay at the top (#1864), first ascents (#1851), favorites (#1852).
- Other people's profiles.
- Keeping the chosen order across a restart of the app. The PWA forgets it with every visit of the page.

## Capabilities

### New Capabilities

- `logbook/profile-projects`: the two project sections of the native profile: when they show, what a row says, the order and
  its control, how a logged ascent moves a route, and what moves visibly.

### Modified Capabilities

None. `logbook/profile-sections` already holds the rule for what a project is, and `logbook/profile-route-card` the card.

## Impact

- `apps/native/src/profile/projects/` (new): the order, the sections, the menu.
- `apps/native/src/profile/routes/useRouteRows.ts`: says whether it has answered for the ids asked.
- `apps/native/src/ascents/logbook/useLogbook.ts`, `ascents/logbook/page/LogbookList.tsx`, `ascents/list/AscentList.tsx`.
- `apps/native/src/app/(tabs)/profile/index.tsx`: a few lines. #1863 touches the same stack, so expect a rebase.
- `apps/native/src/profile/contributions.ts` moves into `profile/numbers/`, so that `profile/` keeps seven modules;
  `apps/native/src/sync/native.ts` imports it from there.
- `apps/native/src/ui/gaps.ts`: one name until #1863 is merged.
- Entities read: `ascents`, `routes`, `blocks`, `areas`, topos, all from synced tables on the device. No write.
- Copy: the existing `profile_openProjects`, `profile_completedProjects`, `profile_sessionsCount`, `profile_sortRecent`,
  `profile_sortSessions`, `sort_sortBy`.
