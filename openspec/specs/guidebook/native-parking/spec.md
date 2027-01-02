# guidebook/native-parking Specification

## Purpose

What the native app adds to a parking spot beyond what every place has.

## Requirements

### Requirement: A parking spot's coordinates can be copied

An open parking spot SHALL show only its name in the header, and its coordinates once, in a row below its actions. A tap on the row SHALL copy them as
shown, and the row SHALL confirm it for a moment without moving anything around it. It SHALL work offline.

#### Scenario: Copying

- **WHEN** a reader taps the coordinates of a parking spot
- **THEN** the clipboard holds them as shown, the row's icon turns into a check mark, and it turns back after 1.5 seconds

#### Scenario: Copying again

- **WHEN** the reader taps again while the check mark shows
- **THEN** the check mark SHALL stay for another 1.5 seconds

#### Scenario: With a screen reader

- **WHEN** a screen reader reaches the row
- **THEN** it SHALL read that the row copies the coordinates, and the coordinates
- **WHEN** the reader activates the row
- **THEN** it SHALL be told that they were copied

#### Scenario: Other places

- **WHEN** a reader opens a block or an area
- **THEN** no coordinates row is shown

### Requirement: A parking spot is added to a sector

A member who may edit a sector's region SHALL be able to add a parking spot to it from the sector's more menu. The form
SHALL be a full-screen map with two pages: the spot, then the walking path. It SHALL NOT edit or delete a parking spot.

#### Scenario: From the menu

- **WHEN** a member with edit access opens the more menu of a sector and chooses "Add parking"
- **THEN** a full-screen map opens on the sector's blocks, with a pin in its middle and the map's layers and credits

#### Scenario: No entry without the right

- **WHEN** a reader without edit access, or anyone on an area that is not a sector, opens the more menu
- **THEN** "Add parking" is not offered

#### Scenario: An area that is not a sector

- **WHEN** the form is opened for an area that holds other areas
- **THEN** a notice says that parking goes on a sector, in place of the map

#### Scenario: Gone or not allowed

- **WHEN** the form is opened for an area that is gone, or by a reader who may not edit it
- **THEN** a notice says so, in place of the map

### Requirement: The spot is picked before the path

The first page SHALL pick the spot under the pin as the block's map does, and SHALL NOT go on before the member has
moved the map. The spot SHALL be the middle of the map at the moment the member goes on.

#### Scenario: Not picked yet

- **WHEN** the map has not been moved
- **THEN** iOS greys out "Next", and Android says on its press that the map has to be moved

#### Scenario: Going on and coming back

- **WHEN** a member goes on to the path, comes back, moves the map and goes on again
- **THEN** the path starts at the new spot and keeps the points after its start

### Requirement: The walking path is drawn point by point

The second page SHALL draw the walking path from the parking spot as a line of points. A tap on the map SHALL add the
tapped spot as the next point, as in the PWA, and a button SHALL add the middle of the map, so that a gesture is never
the only way to add. The path SHALL be optional.

#### Scenario: Adding a point

- **WHEN** a member moves the map so that its middle is on the trail and presses "Add point"
- **THEN** the line reaches that spot at once, and the page shows the path's length and its walking time

#### Scenario: Where the path page starts

- **WHEN** the path page opens
- **THEN** the map shows the parking spot and the sector's blocks together

#### Scenario: A point on the last one

- **WHEN** a member presses "Add point" with the map's middle within a metre of the last point
- **THEN** no point is added, and the page says to move the map

#### Scenario: A drag to the right

- **WHEN** a member drags the map to the right on an iPhone
- **THEN** the map moves, and the form stays on the path page

#### Scenario: A tap on the map

- **WHEN** a member taps a spot on the map
- **THEN** the line reaches that spot at once and the map stays where it is, unless the spot is within a metre of the
  last point

#### Scenario: Taking back and clearing

- **WHEN** a member presses Undo
- **THEN** the last point is gone, and the parking spot stays
- **WHEN** a member presses Clear
- **THEN** only the parking spot is left, without a question

#### Scenario: No path yet

- **WHEN** no point has been added
- **THEN** the page says that the path is optional, shows neither a length nor Undo, its bar has no "Clear", and it can be saved

#### Scenario: Units

- **WHEN** the member's units are imperial
- **THEN** the length shows in feet or miles

#### Scenario: With a screen reader

- **WHEN** a screen reader user activates "Add point", Undo or Clear
- **THEN** it is told what happened and the path's length

### Requirement: A parking spot is saved online only

The save SHALL go straight to the server and SHALL keep nothing on the device, as in the PWA. While it is out the
checkmark SHALL show that it saves and the map SHALL take no touch.

#### Scenario: Saved

- **WHEN** the server accepts the save
- **THEN** a toast says "Saved", the form closes onto the sector, and the parking spot is on the map without a reload

#### Scenario: No connection

- **WHEN** a member saves without a connection
- **THEN** the form says so at once, stays open, and keeps the spot and the path

#### Scenario: Refused

- **WHEN** the server refuses the save
- **THEN** a dialog gives its reason, and the form stays open with the spot and the path

#### Scenario: A path of one point

- **WHEN** a member saves without an added point
- **THEN** the parking spot is saved without a path

### Requirement: Leaving the parking form asks first

Leaving the form SHALL ask before a picked spot or a drawn point is lost, on both pages and by every way out but the
save.

#### Scenario: Left with a spot

- **WHEN** a member has moved the map and closes the form
- **THEN** the app asks before it closes

#### Scenario: Left untouched

- **WHEN** a member closes the form without having moved the map
- **THEN** it closes without a question

#### Scenario: Back from the path

- **WHEN** a member goes back from the path to the spot
- **THEN** nothing is asked and the drawn points are kept
