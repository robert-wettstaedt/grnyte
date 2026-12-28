# guidebook/native-block-form Specification

## Purpose

Lets a member with edit rights correct a block's name and description in the native app, with or without a connection,
without touching its location and without overwriting what someone else changed meanwhile.

## Requirements

### Requirement: A block's name and description are edited on the device

The native app SHALL offer a form at `/blocks/<id>/edit` with the block's name and description, filled with what the device holds. Both SHALL be optional and marked so. A block without a name SHALL show an empty name field, not the number the app shows elsewhere.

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

A save SHALL write only the changed fields, and only while the server still holds the value that the member saw. Otherwise it SHALL be refused, and the form SHALL keep what was typed and offer the choice between both versions of that field.

#### Scenario: Someone else changed the other field

- **WHEN** another member changes the description while this one changes the name, and both save
- **THEN** the block has both changes

#### Scenario: Someone else changed the same field

- **WHEN** another member has saved a new name since the form opened, and this one saves another
- **THEN** the other member's name stays, and the form says who changed it and offers both names

#### Scenario: Name already taken

- **WHEN** the new name belongs to another block of the same sector, and the phone is online
- **THEN** the name field says so and nothing is changed

#### Scenario: Opened again right after a refusal

- **WHEN** the member opens the form again while the device still shows the refused value and the server's is on its way
- **THEN** the form waits for the server's value and starts from it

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
