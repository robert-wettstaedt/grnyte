## MODIFIED Requirements

### Requirement: The block a route belongs to

A route's page SHALL name the block the route lies in under the heading "Belongs to", and the row SHALL open that block. It SHALL stand
below the topo, the distance and the actions, and above the tags and the description. While the page loads, the name SHALL NOT show before
the parts above it have their place.

#### Scenario: Opening the page of a route

- **WHEN** a reader opens the page of a route in Moss Wall
- **THEN** "Belongs to" stands above a row with Moss Wall and the word "Block"

#### Scenario: A route with a topo

- **WHEN** a reader opens the page of a route that is drawn on a topo
- **THEN** the topo is the first thing on the page, then come the actions, then "Belongs to", also for a screen reader
