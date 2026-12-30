# guidebook/native-route-form Specification

## Purpose

Lets a member with edit rights correct a route's own fields in the native app, with or without a connection, without
overwriting what someone else changed meanwhile.

## Requirements

### Requirement: A route's fields are edited on the device

The native app SHALL offer a form at `/routes/<id>/edit` with the route's name, description, grade, rating, tags, first ascensionists and first ascent year, filled with what the device holds, and with the refused values where a refused edit of it is kept. Every field SHALL be optional and marked so. Grade and rating SHALL be the route's own, not the averages of its climbers. A route without a name SHALL show an empty name field.

#### Scenario: Saved without a connection

- **WHEN** a member changes the grade while the phone is offline and saves
- **THEN** the form closes, a message says that it is saved on this device, the form shows the new grade when it is opened again, and the grade reaches the server once the phone is online

#### Scenario: Route without a name

- **WHEN** a member changes only another field of a route that has no name
- **THEN** the route still has no name

#### Scenario: Values removed

- **WHEN** the member clears the grade, the rating, the year, the description, every tag and every first ascensionist, and saves
- **THEN** the route has none of them

#### Scenario: Nothing changed

- **WHEN** the member saves without having changed anything, or after a tag was taken off and put back
- **THEN** the form closes and nothing is written

#### Scenario: Left with changes

- **WHEN** the member closes the form after changing something
- **THEN** the app asks before the changes are discarded

#### Scenario: Year outside the range

- **WHEN** the member types a year before 1900 or after the current one and saves
- **THEN** nothing is saved, the field keeps what was typed and says which years are allowed

#### Scenario: Name already taken

- **WHEN** the new name belongs to another route of the same block, and the phone is online
- **THEN** the name field says so and nothing is changed

#### Scenario: No tags to choose

- **WHEN** neither the region nor the route has a tag when the form opens
- **THEN** the form has no tags field

### Requirement: The form explains the rating

The form SHALL say what the chosen number of stars means, and SHALL offer below the rating what to weigh, in a sheet that the member opens.

#### Scenario: Opened

- **WHEN** the member presses "How to rate"
- **THEN** a sheet shows the points to weigh, and the form behind it keeps what was entered

### Requirement: A route's save writes only what the member changed

A save SHALL write only the changed fields. A name, description, grade, rating or year SHALL be written only while the server still holds the value that the member saw. Otherwise the save SHALL be refused, and the form SHALL keep what was entered and offer the choice between both versions of that field. Of tags and first ascensionists only the member's own additions and removals SHALL be applied.

#### Scenario: Someone else changed another field

- **WHEN** another member changes the name while this one changes the grade, and both save
- **THEN** the route has both changes

#### Scenario: Someone else changed the same field

- **WHEN** another member has saved a new grade since the form opened, and this one saves another
- **THEN** the form stays open, says who changed it and when, and lets the member choose between both grades

#### Scenario: Refused while scrolled away

- **WHEN** a save is refused for a field that is scrolled out of view
- **THEN** the form scrolls to the field, or for a conflict a message says so where the member is, and the form keeps what was entered

#### Scenario: Someone else had no value before

- **WHEN** another member has given a route without a year its first one, and this one saves another year
- **THEN** the form offers the choice between both years

#### Scenario: Someone else added a tag or a first ascensionist

- **WHEN** another member has added one since the form opened, and this one adds another
- **THEN** the route has both

### Requirement: Lists and the description are changed on pages of their own

The description, the tags and the first ascensionists SHALL each open a page. The form SHALL take over what was changed there only when the member confirms it.

#### Scenario: Confirmed

- **WHEN** the member chooses a tag and presses "Done"
- **THEN** the form shows it in the tags' row, and nothing is saved yet

#### Scenario: Page left without confirming

- **WHEN** the member goes back after changing something on the page
- **THEN** the app asks before that change is discarded, and the form keeps what it had

#### Scenario: New first ascensionist

- **WHEN** the member adds a name that the region does not know, confirms and saves
- **THEN** the route shows that name

#### Scenario: Link to a page

- **WHEN** a link to one of these pages is opened
- **THEN** the form's first page opens

### Requirement: The form opens only for a route the reader may edit

The form SHALL open only for a member who may edit in the route's region. Otherwise it SHALL say why there is no form.

#### Scenario: No right to edit

- **WHEN** a reader without the right opens the form's address
- **THEN** the page says that the permission is missing and offers only the way out

#### Scenario: Route is not there

- **WHEN** the route is not on the device after the guidebook has synced
- **THEN** the page says that the route was not found

#### Scenario: Route goes away while the form is open

- **WHEN** the route is deleted elsewhere while the form is open, and the member saves
- **THEN** the save is refused with a message that the route was not found, and nothing is written

### Requirement: The form opens from the route's page

"Edit" in the "More" menu of a route's page SHALL open the form, and closing it SHALL lead back to that page.

#### Scenario: Opened and saved

- **WHEN** the member opens the form from the route's page, changes the name and saves
- **THEN** the route's page is back and shows the new name
