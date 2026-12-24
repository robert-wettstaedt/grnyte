## MODIFIED Requirements

### Requirement: One intention owns the camera

At any moment exactly one intention SHALL own the map camera. The intentions are the reader's own
location, one named entity, the matches of a search the reader submitted, and the reader's own hand.

Anything that would move the camera SHALL move it only while it owns the camera, and SHALL leave it
untouched otherwise. The app SHALL NOT arbitrate between two things that both consider themselves
entitled to move the camera, because the reader cannot express two framings at once and every
attempt to serve both produces a camera that moves without being asked.

#### Scenario: A mover that does not own the camera stays quiet

- **WHEN** the camera is owned by an open entity and the reader's location updates
- **THEN** the camera SHALL NOT move, and the reader's position SHALL still be shown on the map

#### Scenario: A mover that owns the camera acts

- **WHEN** the camera is owned by the reader's location and their location updates
- **THEN** the camera SHALL move to keep their position in view

### Requirement: Only a deliberate act transfers ownership

Ownership SHALL transfer only in response to something the reader did: opening an entity's detail,
selecting its marker on the map, asking for the open entity to be shown, asking to be located,
submitting a search in the native app while none of its matches is in view, moving the map by hand,
or returning to an earlier history entry.

Data arriving SHALL NOT transfer ownership. This includes a location fix arriving, an entity's
record arriving, and any part of the guidebook syncing.

#### Scenario: A location fix does not claim the camera

- **WHEN** the reader has not asked to be located and their first location fix arrives
- **THEN** ownership SHALL NOT change, and the camera SHALL NOT move

#### Scenario: Selecting a marker claims the camera for that entity

- **WHEN** the reader selects a block's marker while the camera is owned by their location
- **THEN** ownership SHALL transfer to that block, and subsequent location fixes SHALL NOT move the
  camera

#### Scenario: A submitted search claims the camera for its matches

- **WHEN** the reader submits a search in the native app and none of its matches is in view
- **THEN** ownership SHALL transfer to the matches, and the camera SHALL frame them once

#### Scenario: A submitted search with a match in view claims nothing

- **WHEN** the reader submits a search and one of its matches is in view
- **THEN** ownership SHALL NOT change, and the camera SHALL NOT move

#### Scenario: Closing a result does not claim the camera again

- **WHEN** the reader opens a result of a submitted search, moves the map by hand and closes the place
- **THEN** the list SHALL show again and the camera SHALL remain where the reader left it

#### Scenario: Slow matches do not take over from a reader who moved the map

- **WHEN** the reader submits a search, moves the map by hand before the matches are known, and the
  matches then arrive
- **THEN** the camera SHALL remain where the reader left it
