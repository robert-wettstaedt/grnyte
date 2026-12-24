## MODIFIED Requirements

### Requirement: Search results ignore the route filter

The route filter SHALL NOT narrow the web's search suggestions and search results page, nor the native app's result list; it
narrows only the map.

#### Scenario: Searching a route the filter excludes

- **WHEN** a route filter is active and the reader searches the name of a route it excludes, and nothing else matches
  that text
- **THEN** the search suggestions and the search results page SHALL list that route, and the map SHALL NOT draw its
  block

#### Scenario: The native app's list

- **WHEN** a route filter is active in the native app and the reader searches the name of a route it excludes
- **THEN** the list SHALL hold that route, and the map SHALL NOT draw its block until the reader opens it
