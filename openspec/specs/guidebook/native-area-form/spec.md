# guidebook/native-area-form Specification

## Purpose

Lets a member with edit rights correct an area's or a sector's name and description in the native app, with or without a
connection, without overwriting what someone else changed meanwhile.

## Requirements

### Requirement: An area's name and description are edited on the device

The native app SHALL offer a form at `/areas/<id>/edit` with the area's name and description, filled with what the device holds, and with the refused values where a refused edit of it is kept. The name SHALL be required and have at least 3 characters without the spaces around it. The description SHALL be optional.

#### Scenario: Saved without a connection

- **WHEN** a member changes the name while the phone is offline and saves
- **THEN** the form closes, the new name shows on the device at once, a message says that it is saved on this device, and it reaches the server once the phone is online

#### Scenario: Name too short

- **WHEN** the name has fewer than 3 characters and the member leaves the field or saves
- **THEN** nothing is saved and the field says how many characters it needs

#### Scenario: Description removed

- **WHEN** the member empties the description and saves
- **THEN** the area has no description

#### Scenario: Nothing changed

- **WHEN** the member saves without having changed anything
- **THEN** the form closes and nothing is written

#### Scenario: Left with changes

- **WHEN** the member closes the form after changing something
- **THEN** the app asks before the changes are discarded

### Requirement: A save writes only what the member changed

A save SHALL write only the changed fields, and only while the server still holds the value that the member saw. Otherwise it SHALL be refused, and the form SHALL keep what was typed and say why.

#### Scenario: Someone else changed the other field

- **WHEN** another member changes the description while this one changes the name, and both save
- **THEN** the area has both changes

#### Scenario: Someone else changed the same field

- **WHEN** another member has saved a new name since the form opened, and this one saves another
- **THEN** the other member's name stays, and the form keeps what was typed and says that someone else changed it

#### Scenario: Name already taken

- **WHEN** the new name belongs to another area under the same parent, and the phone is online
- **THEN** the name field says so and nothing is changed

#### Scenario: Opened again right after a refusal

- **WHEN** the member opens the form again while the device still shows the refused value and the server's is on its way
- **THEN** the form waits for the server's value and starts from it, with the refused values on it while the refused edit is kept

### Requirement: The description is typed on a page of its own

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

### Requirement: The form opens only for an area the reader may edit

The form SHALL show its fields only for an area that is on the device and in a region where the reader may edit. Otherwise it SHALL say why and offer the way out. While areas may still arrive in the first sync it SHALL NOT claim that the area is missing.

#### Scenario: No right to edit

- **WHEN** a member without edit rights in the region opens a link to the form
- **THEN** it says that changing the area needs edit access

#### Scenario: Area is not there

- **WHEN** the form opens for an area that does not exist, on a device that has synced
- **THEN** it says that the area was not found

#### Scenario: Area goes away while the form is open

- **WHEN** someone else deletes the area while the member is typing, and the member then saves
- **THEN** the form keeps what was typed and says that the area was not found

### Requirement: The form opens from the area on the map

An open area or sector on the map SHALL offer "Edit" in its "More" menu to a reader who may edit it, and to nobody else. After the form closes, the place SHALL be there as it was left.

#### Scenario: Opened and closed

- **WHEN** a member opens the form from the place's menu and closes it
- **THEN** the same place is open at the same height, with its new name if it was changed

#### Scenario: One sheet at a time

- **WHEN** a member opens the form from the place's sheet on an iPhone
- **THEN** the sheet closes before the form comes, and is back after the form has closed, however it was closed

#### Scenario: A reader without the right

- **WHEN** a reader without edit rights in the region opens an area
- **THEN** its menu has no "Edit"

#### Scenario: Any form over an open place

- **WHEN** a link opens a form over the map while a place is open
- **THEN** the form stays open, and the place's sheet neither closes it nor comes up over it

#### Scenario: Phone turned with a form over an open place

- **WHEN** the phone is turned while such a form is open
- **THEN** the form stays open with what was typed
