# Spec Delta

## MODIFIED Requirements

### Requirement: A block's name and description are edited on the device

The native app SHALL offer a form at `/blocks/<id>/edit` with the block's name and description, filled with what the device holds, and with the refused values where a refused edit of it is kept. Both SHALL be optional and marked so. A block without a name SHALL show an empty name field, not the number the app shows elsewhere.

#### Scenario: Saved without a connection

- **WHEN** a member changes the name while the phone is offline and saves
- **THEN** the form closes, the new name shows on the device at once, a message says that it is saved on this device, and it reaches the server once the phone is online

#### Scenario: Description of a block without a name

- **WHEN** a member changes only the description of a block that has no name
- **THEN** the block still has no name and shows its number

#### Scenario: Name removed

- **WHEN** the member empties the name and saves
- **THEN** the block has no name and shows its number

#### Scenario: Description removed

- **WHEN** the member empties the description and saves
- **THEN** the block has no description

#### Scenario: Location untouched

- **WHEN** a member saves a new name or description
- **THEN** the block's location is the same as before, on the device and on the server

#### Scenario: Nothing changed

- **WHEN** the member saves without having changed anything
- **THEN** the form closes and nothing is written

#### Scenario: Left with changes

- **WHEN** the member closes the form after changing something
- **THEN** the app asks before the changes are discarded

### Requirement: A block's save writes only what the member changed

A save SHALL write only the changed fields, and only while the server still holds the value that the member saw. The
location with its mark as a rough guess counts as one field. Otherwise it SHALL be refused, and the form SHALL keep what
was entered and offer the choice between both versions of that field.

#### Scenario: Someone else changed the other field

- **WHEN** another member changes the description while this one changes the name, and both save
- **THEN** the block has both changes

#### Scenario: Someone else changed the same field

- **WHEN** another member has saved a new name since the form opened, and this one saves another
- **THEN** the other member's name stays, and the form says who changed it and offers both names

#### Scenario: Someone else changed the location

- **WHEN** another member has moved or removed the location since the form opened, and this one saves another
- **THEN** the other member's location stays, and the form says who changed it and shows the location of the version that is chosen

#### Scenario: Name already taken

- **WHEN** the new name belongs to another block of the same sector, and the phone is online
- **THEN** the name field says so and nothing is changed

#### Scenario: Opened again right after a refusal

- **WHEN** the member opens the form again while the device still shows the refused value and the server's is on its way
- **THEN** the form waits for the server's value and starts from it, with the refused values on it while the refused edit is kept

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

- **WHEN** the block is said to have a location that has not arrived on the device, and no refused edit of its location is kept
- **THEN** the form does not offer to change it, and a save leaves it as it is
