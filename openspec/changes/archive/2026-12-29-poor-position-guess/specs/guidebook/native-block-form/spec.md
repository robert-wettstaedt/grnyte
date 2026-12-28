# guidebook/native-block-form Delta

## MODIFIED Requirements

### Requirement: A block's location is changed in its form

The form SHALL show whether the block has a location, and where on a map. It SHALL let the member set a location from the
device's position or on a map, move it, mark it as a rough guess, and remove it, with or without a connection. A location
SHALL reach the block only with the form's save.

#### Scenario: Location set without a connection

- **WHEN** a member sets a location for a block without one while the phone is offline, and saves
- **THEN** the block stands on the device's map at once, and the location reaches the server once the phone is online

#### Scenario: Current location

- **WHEN** a member asks for the current location, and access is allowed
- **THEN** the form takes the device's position and shows it on its map, without another page

#### Scenario: Only an approximate location is allowed

- **WHEN** a member asks for the current location, and the device shares only an approximate one
- **THEN** the form takes it and marks it as a rough guess

#### Scenario: The position is poor

- **WHEN** a member asks for the current location, and the device says that its position may be off by more than 50 metres
- **THEN** the form takes it and marks it as a rough guess, and the member can take the mark away

#### Scenario: No position comes

- **WHEN** a member asks for the current location, and the device has none or only an old one
- **THEN** the form shows that it is looking, and after a while says that it found none and leaves the location as it was

#### Scenario: Location access is off

- **WHEN** a member asks for the current location, and access is denied
- **THEN** the app says so and offers the way to the settings, and the spot can still be picked on the map

#### Scenario: Location moved

- **WHEN** a member moves the location on the map, confirms it and saves
- **THEN** the block stands at the new spot, and is still a rough guess if it was one

#### Scenario: Rough guess

- **WHEN** a member marks the location as a rough guess and saves
- **THEN** the map marks the block with a "?", and its spot is the same as before

#### Scenario: Form left without saving

- **WHEN** a member sets a location and discards the form
- **THEN** the block's location is the same as before

#### Scenario: Location not on the device

- **WHEN** the block is said to have a location that has not arrived on the device
- **THEN** the form does not offer to change it, and a save leaves it as it is
