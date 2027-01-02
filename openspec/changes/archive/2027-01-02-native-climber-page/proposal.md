# The page of another climber in the native app

## Why

A press on a climber in an ascent's row or in the feed answers "not yet" (`user-page` in `ui/gaps.ts`). The web shows
any person with the same view as the own profile, read from the same synced data. The data is on the device already:
the ascents of the regions one may read, and the members of those regions.

## What changes

- A page `/users/<id>` in each tab's stack, pushed over the page one comes from, and opened by a link.
- It shows what the own profile shows, read for that person: name and numbers, open and completed projects with their
  "Show all" pages, and the days of the logbook. The rows of a project show how that person did on the route.
- The profile's reads (`useNumbers`, `useLogbook`, `useOwnTypes`, `useProjectSections`, `ProjectListPage`) take the
  account to read for. Without one they answer for the signed-in person, as today.
- The profile tab and the new page share one body (`ProfileBody`), so that a later section serves both.
- States: placeholders while the person is read, a notice for a person who is not on the device (unknown, or in no
  shared region), one for a device that is offline before the members arrived, one for a failed read, and one for
  somebody without ascents. The two "Show all" pages go through the same gate.
- A failed logbook says "Recent sessions didn't load", on the tab too.
- Every use of the gap `user-page` leads to the page, and the gap goes.
- A press on oneself opens the same pushed page, not the Profile tab.

## Scope

In: the page, its two "Show all" pages, the link, the entries (ascent row, feed person, feed entry about a person),
the states above, all four layouts on both systems. A mention of a person already pushes `/users/<id>` and starts to
work; in Explore's place sheet it is dropped today, and this change opens the page there too.

## Non-goals

- The person's row in events and notifications (#2096).
- New profile sections (#1551, #1851, #1852, #1894). Favorites of others are on the device, but the native profile has
  no favorites section yet.
- A link from a region's member row to the person, which the web has (#2106).
- The name of who changed a route last, in the route page's foot: it stays text.
- Changing anything of the other person.

## Size

About 30 files without tests, stories and docs: one pull request. The reads change by one optional argument each, which
is no plumbing of its own.

## Impact

- `apps/native/src/person/**` (new: the read, the gate, the shared body), `apps/native/src/app/(tabs)/*/users/**` (new)
- `useNumbers`, `useLogbook`, `useOwnTypes`, `useProjectSections`, `ProjectListPage`, `LogbookList` and its notice
- `pages/missingNotice.ts`, `map/place/body/PlacePage.tsx`, `useAscentRow`, `FeedScreen`, `feed/card/target.ts`, `ui/gaps.ts`, `+native-intent.ts`
- `app/(tabs)/profile/index.tsx` uses the shared body. Two threads edit that page meanwhile (#1851, #1894): this change
  moves none of their files and rebases over theirs.
