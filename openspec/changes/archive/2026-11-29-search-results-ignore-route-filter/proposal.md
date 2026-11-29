# Proposal

## Why

With a route filter active, the explore search still lists a route the filter excludes, while the
map does not draw its block. No spec says which is intended, so it was reported as a bug. It is
intended: search finds any route, and the route filter narrows only the map. Measured on both sync
engines with a grade range filter.

## What Changes

- `map/marker-search` gains a requirement, with one scenario: the route filter does not narrow the
  search suggestions or the search results page.

Documentation only. Not client-breaking: no URL, remote function export or `manifest.id` changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map/marker-search`: search results ignore the active route filter while the map still narrows by
  it.

## Non-goals

- Dimming or hiding search results that the filter excludes.
- Any code or test change.

## Impact

- Code, entity modules and tables: none.
- Routes the requirement describes: `/explore` (search suggestions and map) and `/search`.
