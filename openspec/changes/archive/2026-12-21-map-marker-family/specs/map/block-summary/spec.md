# Spec Delta

## MODIFIED Requirements

### Requirement: The unfiltered map draws from the summaries

With no route filter and no search text active, the map SHALL draw every block's marker and route count, and every area's and sector's
route count and grade donut, from the block summaries, and SHALL NOT need any route of the region on the device to do so. Each count and donut
SHALL equal what counting the live routes under it gives. This holds on every sync engine the app can be built with.

#### Scenario: Opening the explore map

- **WHEN** a reader opens the explore map with no filter and no search, on a device that does not keep the
  guidebook for offline use
- **THEN** every block SHALL show its marker with its route count, every area and sector its route count and
  grade donut, and no route rows SHALL be requested for the map

#### Scenario: A large region

- **WHEN** a reader opens the map of a region with 8,000 routes, on a device that does not keep the guidebook for
  offline use
- **THEN** the map SHALL show every block's count and every area's and sector's donut without syncing those 8,000 routes

#### Scenario: A device that keeps the guidebook offline

- **WHEN** a device that keeps every route for offline use opens the map, or returns to it after the sync
  connection was dropped
- **THEN** the map SHALL still draw from the summaries, and SHALL request the region's routes as well, so a
  resumed connection does not send the kept routes again

#### Scenario: A device that holds every route in its local database

- **WHEN** the app is built on an engine that keeps the whole region in a local database, and a reader opens the
  map with no filter, or with only a grade range or "not sent yet"
- **THEN** the counts and donuts SHALL come from the block summaries, and SHALL NOT wait on reading the region's
  routes
