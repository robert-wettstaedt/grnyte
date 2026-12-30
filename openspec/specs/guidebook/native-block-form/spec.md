# guidebook/native-block-form Specification

## Purpose

Lets a member with edit rights correct a block's name, description and location in the native app, with or without a
connection and without overwriting what someone else changed meanwhile.

## Requirements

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

### Requirement: A block's description is typed on a page of its own

The form SHALL show the description as a row with the start of its text, which opens a page for typing. That page SHALL hand its text to the form only when the member confirms it.

#### Scenario: Description confirmed

- **WHEN** the member types on that page and confirms
- **THEN** the row shows the start of the text, and it is saved with the form

#### Scenario: Page left without confirming

- **WHEN** the member changes the text and leaves the page any other way
- **THEN** the app asks before the changes are discarded, and the form keeps the text it had

#### Scenario: Link to the page

- **WHEN** a link names the description's page
- **THEN** the form's first page opens

### Requirement: The form opens only for a block the reader may edit

The form SHALL show its fields only for a block that is on the device and in a region where the reader may edit. Otherwise it SHALL say why and offer the way out. While blocks may still arrive in the first sync it SHALL NOT claim that the block is missing.

#### Scenario: No right to edit

- **WHEN** a member without edit rights in the region opens a link to the form
- **THEN** it says that changing the block needs edit access

#### Scenario: Block is not there

- **WHEN** the form opens for a block that does not exist, on a device that has synced
- **THEN** it says that the block was not found

#### Scenario: Block goes away while the form is open

- **WHEN** someone else deletes the block while the member is typing, and the member then saves
- **THEN** the form keeps what was typed and says that the block was not found

### Requirement: The form opens from the block on the map

An open block on the map SHALL offer "Edit" in its "More" menu to a reader who may edit it, and to nobody else. After the form closes, the block SHALL be open as it was left.

#### Scenario: Opened and closed

- **WHEN** a member opens the form from the block's menu and closes it
- **THEN** the same block is open at the same height, with its new name if it was changed

#### Scenario: A reader without the right

- **WHEN** a reader without edit rights in the region opens a block
- **THEN** its menu has no "Edit"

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

### Requirement: The spot is picked on a full-screen map over the form

The form SHALL open a full-screen map to pick the spot, with the map's layers and credits. The map SHALL hand its spot to
the form only when the member confirms it. Without a saved location it SHALL NOT be confirmed before the member has
picked a spot.

#### Scenario: Where the map starts

- **WHEN** the map opens for a block without a location
- **THEN** it shows the other blocks of the same sector, or of the nearest area above that has any, and never moves to the member's position unasked

#### Scenario: Confirmed without a change

- **WHEN** a member opens the map for a block with a location and confirms without moving it
- **THEN** the location counts as unchanged, and a save does not write it

#### Scenario: Left without confirming

- **WHEN** a member picks a spot and leaves the map any other way
- **THEN** the app asks before the spot is discarded, and the form keeps the location it had

#### Scenario: Layers over the map

- **WHEN** a member opens the layers from the map, switches one off and closes them
- **THEN** the map shows the change at the same view, and both the map and the form are still open

#### Scenario: Layers over a map that follows the position

- **WHEN** the map shows the member's position and the member opens and closes the layers
- **THEN** the map still shows the position and still follows it

#### Scenario: Link to a later page

- **WHEN** a link names the form's map, its layers or its credits
- **THEN** the form's first page opens

### Requirement: A block is moved from its menu

The "More" menu of an open block SHALL offer "Move on the map" to a reader who may edit the block. It SHALL open the same
map as the form does, and confirming there SHALL save the spot, with or without a connection, and change nothing else.

#### Scenario: Moved from the menu

- **WHEN** a member moves the map and confirms
- **THEN** the map closes, the block stands at the new spot on the device at once, and it is still a rough guess if it was one

#### Scenario: Left with a spot picked

- **WHEN** a member has moved the map and leaves without confirming
- **THEN** the app asks before it drops the spot

#### Scenario: Save refused

- **WHEN** the save is refused for another reason, such as a block deleted or a right lost meanwhile
- **THEN** the app says why, and the map stays open

#### Scenario: Someone else changed only the mark

- **WHEN** another member has marked the location as a rough guess since the map opened, and this one confirms twice
- **THEN** the block stands at the picked spot and keeps the other member's mark

#### Scenario: Confirmed without a change

- **WHEN** a member confirms without having moved the map of a block with a location
- **THEN** the map closes and nothing is written

#### Scenario: Someone else moved it meanwhile

- **WHEN** another member has changed the location since the map opened, and this one confirms another
- **THEN** the other member's location stays, the app says that someone else changed it, and the map stays open with the spot that was picked
- **AND** confirming again saves that spot

#### Scenario: No right or no block

- **WHEN** a link opens this map for a block that is missing, or that the reader may not edit
- **THEN** it says why and offers the way out, as the form does

### Requirement: Removing a location is confirmed at the save

A save that takes away the location a block has now SHALL ask first and say what it means. No other save SHALL ask.

#### Scenario: Removed and saved

- **WHEN** a member removes the location, saves and confirms the question
- **THEN** the block has no location, on the device at once and on the server later

#### Scenario: Question cancelled

- **WHEN** the member cancels the question
- **THEN** nothing is saved and the form stays as it was

#### Scenario: A block that never had one

- **WHEN** a member saves a new name for a block without a location
- **THEN** the form saves without a question

### Requirement: Both locations of a conflict show on the form's map

While a location is in conflict and both versions have one, the form's map SHALL show both, each with the name its version
has on the switch. The version that is chosen SHALL stand out by more than color.

#### Scenario: Two locations

- **WHEN** another member has moved the location meanwhile, and the form offers both versions
- **THEN** the map shows both locations with their names, zoomed so that both are on it

#### Scenario: Very close together

- **WHEN** the two locations are some metres apart, or differ only in the mark as a rough guess
- **THEN** both names can be read

#### Scenario: The other version is chosen

- **WHEN** the member switches to the other version
- **THEN** that location stands out instead, and the map keeps its place and zoom

#### Scenario: Only one version has a location

- **WHEN** the version that is not chosen has no location, or has not arrived on the device
- **THEN** the map shows the chosen location alone, as without a conflict

#### Scenario: Screen reader

- **WHEN** a screen reader reaches the map during a conflict
- **THEN** it says both names, which one is chosen, and how far apart they are
