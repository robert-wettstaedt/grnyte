# Tasks

## 1. Record the behaviour

- [x] 1.1 Drive the app on both builds at 1280x800 with a grade range filter and a search for an excluded route; verify:
      suggestions and `/search` list it, the map draws no block, and without the filter the map draws its block
- [x] 1.2 Add the requirement and its scenario to the `map/marker-search` delta; verify
      `openspec validate search-results-ignore-route-filter --strict` and prettier over the change
