# topo/native-viewer Delta

## ADDED Requirements

### Requirement: The marked route has its buttons

The row of the marked route SHALL show two buttons: one that shows the topo's block on the map, and one that leads to the
route's page. No other row SHALL show them. The open row SHALL be scrolled into view as a whole, or to its top where it is
taller than the list. A screen reader SHALL reach each button after its row, as a control of its own.

#### Scenario: Show on map

- **WHEN** the reader marks a route and activates "Show on map"
- **THEN** the topo SHALL close and its block SHALL be open on the map

#### Scenario: The last row

- **WHEN** a route at the end of the visible list is marked
- **THEN** the list SHALL scroll until its row and the buttons are in view

#### Scenario: The mark goes

- **WHEN** the mark is taken away or moves to another route
- **THEN** the row SHALL close, and the buttons SHALL no longer be reachable
