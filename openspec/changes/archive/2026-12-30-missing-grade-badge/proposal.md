# Show a missing grade as a badge with a dash

## Why

A route without a grade shows nothing where the others have their badge in the native app (#1889). The PWA shows a grey
badge with a dash there, and so does the app's own topo list. Without it a reader cannot tell "no grade" from a gap.

## What Changes

- `useGradeOf()` already answers the dash for a route without a grade, and nothing until the grades have arrived. Its
  callers stopped before asking it. They now ask it for every route: the route rows (a block's list, the search, the
  profile's cards), the header of a route's page, the route above the ascent form, the page with a
  route's ascents, the routes in the feed and the logbook.
- In the feed a row can also be an area, a block or an ascent whose route is gone. Only what has a `routeId` is a route.
- The topo's list used a dash of its own, which also stood while the grades load. It takes the shared one and waits.
- `GradeTag` and `GradePill` take their two colors from one hook. A badge without a grade gets the darker grey in dark
  appearance, as the PWA's (`UNGRADED_COLOR_DARK`, unused in the app until now).
- A screen reader says "No grade" (`routes_form_gradeNone`, the PWA's words in its grade picker). The PWA itself has no
  words for the dash.

A route named in a text has no grade in either app, only its name, so nothing changes there.

The badge is the app's own on both systems already, so no system or library option was looked for.

What a person can see change: the badge is there or not. It arrives with the grades on a cold start, at once, as every
other badge does. A route that gets its first grade changes the badge's color and text at once, as with any new grade.

No URL, remote function or table changes, so nothing is client-breaking.

## Non-goals

- A climber's own opinion: nothing there means "did not say".
- One component for all grade badges (#1528, #1592).
- A dash for missing stars.
- The number's disc in the topo's list: it has the color of its line on the photo.
