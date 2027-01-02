# Pages with all open and all completed projects on the native profile

## Why

The sections "Open projects" and "Completed projects" show six routes each. Their last row, "Show all", leads nowhere yet. The page it should open
exists for the other lists since #1863.

## What Changes

- Two pages of the app, `/profile/list/open-projects` and `/profile/list/completed-projects`, each with all projects of its list: the sessions as a
  row's second line, the climber's own type icon, the order's menu at the end of the line that counts the routes.
- "Show all" in each section opens its page. The stub `profile-route-list` goes.
- The order is the one of the profile: a change on a page shows on the profile, and the other way round.
- While the logbook is not whole, the page shows placeholders and never a list that a late send could still change.
- Four new texts, in English and German, for a list without projects.

Nothing here changes a URL of the web app, a remote function, a mutator, a synced table or `manifest.id`. No open tab or installed build is affected.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `logbook/profile-projects`: gains the pages behind "Show all". Its present requirements stay as they are.

## Non-goals

- Any change to the look of the sections or of the list page.
- The pages of first ascents and favorites and their sections (#1851, #1852), and the sessions' "Show more" (#1894).
- Search or filters, and other people's profiles.

## Impact

- Routes of the app: `apps/native/src/app/(tabs)/profile/list/open-projects.tsx` and `completed-projects.tsx`, new; `profile/index.tsx`.
- Modules: `apps/native/src/profile/projects/` (the modules of the order move into `order/`), `ascents/logbook/useLogbook.ts`,
  `sync/read/missing.ts`, `ui/gaps.ts`.
- Reads: the logbook and the routes by their ids, both existing. Nothing is written.
- Copy: `profile_noOpenProjects`, `profile_noOpenProjectsBody`, `profile_noCompletedProjects`, `profile_noCompletedProjectsBody`.
