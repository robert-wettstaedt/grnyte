# Native area and sector page: description, grades, mentions and last change

## Why

An area or a sector opened in the native app's place sheet shows its header, the distance line, the action row, its
parent and a list of what it holds. The PWA's page (`areas/[id]/+page.svelte`) shows more: the description, the routes
per grade, what mentions the place and who last changed it. Issue 1329 asks for the PWA page's sections in its order.

The whole issue is more than one pull request. This change is its first part: the sections whose building blocks
already exist in the app. The rest is named under "Non-goals", each with an issue of its own.

## What changes

In the place sheet and the tablet panel, for an area and a sector, in the PWA's order:

1. **Description**, below "Belongs to": the place's Markdown, cut after a few lines behind "Show more"
   (`CollapsibleMarkdown`). Nothing for a place without one.
2. **Grades**, below it: one bar per grade of every route below the place (`GradeBars`), with "n routes graded" and
   "+n ungraded" at the heading's end, in the PWA's words, and the chosen grade's count while a bar is chosen. A typed place without
   routes says "No routes yet." in the chart's place, and one whose routes all lack a grade shows the counts
   without bars. An area without a type (nothing in it yet) has no such section.
3. The list of areas or blocks keeps its place and gets its count at the heading's end ("3 areas", "12 blocks").
4. **Referenced by**, below the list: the areas, blocks and routes whose description mentions the place.
5. **Last change**, as the page's last words: who changed or created the place, and when.

A link to an area, a block or a route inside a description opens it: a place in the sheet, a route on its page.
Today a link to a place leads nowhere in the app. That is fixed for every page that draws Markdown (the route page,
the feed, the ascent rows): outside the sheet such a link shows the place on the map.

All of it is read from the device, so it shows offline.

Also: the plan's texts in `openspec/changes/add-native-app` that still ask for "Sector · 12 blocks · 124 routes" in
the header follow what the owner decided in the comments on issue 1329 and what `body/data/facts.ts` does (kind and route
count only).

## Non-goals

Each has an issue of its own under 1329, or a comment on the issue that owns it:

- The previous and next bar over the map, with "Add area" or "Add block" by role (#2020).
- A sector's blocks with their routes under them, and the Routes and Topos views (#2021).
- Following the map's route filter: "n of N" and dimmed rows and bars (#2022).
- The choice of an empty, untyped area (add a block or a sub-area), and the main "add" action in the action row (#2023).
- Sub-area rows with their grade ring and description (#2024).
- The soft scroll edge under the sheet's header (#2025).
- The line of a refused edit that was kept (#2026).
- Maestro flows and opening the page from a link (#2027).
- "All routes" (issue 1332), select and move several (issue 2009), the forecast hint and pill (issue 1493).
- The block page (issue 1330). It can take the same foot once it is built.
- Dropped by the plan's decision 33: the install prompt and the admin's first-route card.

## What it touches

- Native: `src/map/place/body/` (the read and the body), `src/map/place/list/` (a foot below the rows, the count),
  `src/route/page/foot/` (mentions and the last change for a place too), `src/route/votes/` (the chart's frame),
  `src/route/chart/` (the frame moves there), `src/markdown/` (the fade on a ground that is not the page's, and
  where a link to a place opens).
- Tables read: `areas.description` (new for the sheet's read), `blocks.grade_counts`, `events`, `changes`, `users`.
  All are synced to the app today and read by other native pages. No new mutator, route, column or stream.
- Nothing changes a URL, a remote export or `manifest.id`.
