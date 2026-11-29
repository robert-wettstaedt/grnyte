## ADDED Requirements

### Requirement: Search results ignore the route filter

The route filter SHALL NOT narrow the search suggestions or the search results page; it narrows only the map.

#### Scenario: Searching a route the filter excludes

- **WHEN** a route filter is active and the reader searches the name of a route it excludes, and nothing else matches
  that text
- **THEN** the search suggestions and the search results page SHALL list that route, and the map SHALL NOT draw its
  block
