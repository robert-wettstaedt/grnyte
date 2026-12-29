# Proposal

## Why

Two small flaws in the search on the native map (#1837):

- At the largest text size the line "956 more. Refine your search" is much larger than the names in the rows above it.
- When a list of results opens, its rows show for a moment without their grades. The grades then come in and push the stars
  down.

## What Changes

- The line with the further results, and "syncing", which stands in the same place, stop growing where the rows do.
- The person's grade scale is read once per open account and kept, as the grades are already. A list that opens then has its
  grades from the first frame.

## Non-goals

- How the results are built (#1826), and any other change to the look of the rows.
- The same line in the filter's list of climbers and in the form's list of first ascensionists. Both are the system's own
  lists: their rows and the line below grow alike, so nothing is out of proportion there.
- The very first read after the start of the app. The recent searches show before any result, and the scale is read by then.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map/search-results`: two new requirements, on the size of the text and on the grades of a list that opens.

## Impact

- `apps/native`: `ResultList.tsx`, `useGradeScale.ts`, `grades.ts` and one new module beside it. Every page that shows a grade in
  the person's scale reads it through `useGradeScale` and gains the same. No entity module, route or table changes, and no text.
- JavaScript only: no new native build is needed.
- Client-breaking: nothing.
