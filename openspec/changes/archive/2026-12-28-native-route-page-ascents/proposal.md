# Native route page, ascents and grade opinions

## Why

The route's page (#1333) ends at the first ascent. Who climbed the route, and which grade they give it, is what a climber looks for next.

## What Changes

- "Ascents": the reader's latest ascent in a card of its own, then the three newest of the others, then "See all", which opens the
  ascents page. A tap opens a row in place, as on that page.
- "Grade opinions": the chart of #1667 with the grade the route was created with.
- Offline, before a device has everybody's ascents, both say that they are not downloaded and show no part of them.

Checked before building by hand: the row (`AscentRow`), the data (`useRouteAscents`), the notices and the chart (`GradeVotes`) are parts
the app has. New are the two sections and the rules of what they show.

## What moves

| Change                           | Motion                                                                         |
| -------------------------------- | ------------------------------------------------------------------------------ |
| The ascents arrive               | They take the placeholders' place at once, as the content above them           |
| A row opens or closes            | The row's own motion; what stands below moves with it                          |
| An ascent is logged or removed   | The row fades, the others move to their place; all at once with reduced motion |
| A bar is tapped, a vote is added | The chart's own (#1667)                                                        |
| Previous or next                 | At once, with the rest of the page                                             |

## Differences from the web

- The reader's own ascent has a card of its own in place of a coloured one.
- A row opens in place, with its whole note and photos.

## Capabilities

### New Capabilities

- `guidebook/native-route-page-ascents`: a route's ascents and grade opinions on its page in the app.

### Modified Capabilities

None.

## Non-goals

- Photos and videos of the route, "Updated" and "Referenced by": pull requests of their own.
- Editing, deleting and reporting an ascent: they lead to the same note as on the ascents page.

## Impact

`apps/native/src/route/` and `apps/native/src/ascents/`. No table, mutator or URL is new.
