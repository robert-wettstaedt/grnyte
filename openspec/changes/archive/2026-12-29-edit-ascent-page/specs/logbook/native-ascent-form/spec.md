## ADDED Requirements

### Requirement: An ascent is changed on the device

The native app SHALL offer a form at `/ascents/<id>/edit` with the ascent's type, grade, rating, date and notes, filled with what the device holds. Only the type and the date SHALL be required. The form SHALL look and work as the one that logs an ascent. The date SHALL never be later than today, or than the day the form already shows where that is later. A save SHALL leave the temperature, the humidity, the photos and the videos as they are.

#### Scenario: Saved without a connection

- **WHEN** a climber changes the grade while the phone is offline and saves
- **THEN** the form closes, a message says that it is saved on this device, the row shows the new grade at once, and the grade reaches the server once the phone is online

#### Scenario: Values removed

- **WHEN** the climber clears the grade, the rating and the notes, and saves
- **THEN** the ascent has none of them

#### Scenario: Nothing changed

- **WHEN** the climber saves without having changed anything
- **THEN** the form closes and nothing is written

#### Scenario: Left with changes

- **WHEN** the climber closes the form after changing something
- **THEN** the app asks before the changes are discarded

#### Scenario: Ascent not uploaded yet

- **WHEN** an ascent that was logged offline is edited before it has uploaded
- **THEN** the change shows at once, and both reach the server in order

### Requirement: An edited ascent keeps what someone else changed

A save SHALL write only the changed fields, and each only while the server still holds the value that the reader saw. Otherwise the form SHALL stay open with everything that was entered, say above its fields that something was changed meanwhile, and offer the choice between both versions right below each such field, with who changed it and when. The route SHALL stay named above the fields as long as it is on the device.

#### Scenario: Another field

- **WHEN** a region admin changes the notes while the climber changes the grade, and both save
- **THEN** the ascent has both changes

#### Scenario: The same field

- **WHEN** the grade was changed on another device since the form opened, and the climber saves another grade
- **THEN** the form shows both grades to choose from, and saving after the choice succeeds

### Requirement: The edit form opens only for an ascent the reader may change

The form SHALL open for the climber who logged the ascent and for an admin of its region. Otherwise it SHALL say why there is no form and offer only the way out. While ascents may still arrive in the first sync it SHALL NOT claim that the ascent is missing.

#### Scenario: Someone else's ascent

- **WHEN** a member without admin rights opens the address of another climber's ascent
- **THEN** the page says that only the person who logged it or a region admin can change it

#### Scenario: Ascent is not there

- **WHEN** the page opens for an ascent that is not on the device after the region's activity has synced
- **THEN** it says that the ascent was not found

#### Scenario: Ascent goes away while the form is open

- **WHEN** the ascent is deleted elsewhere while the form is open, and the climber saves
- **THEN** the form keeps what was typed and says that the ascent was not found, and nothing is written

### Requirement: The edit form opens from the ascent's row

"Edit" on an open ascent row SHALL open the form over the page, and closing it SHALL lead back to that page with the row as it was.

#### Scenario: Opened and saved

- **WHEN** the climber presses "Edit" in a route's list, changes the type and saves
- **THEN** the list is back with the row still open, and it shows the new type

#### Scenario: Pressed twice

- **WHEN** "Edit" is pressed twice in quick succession
- **THEN** one form opens
