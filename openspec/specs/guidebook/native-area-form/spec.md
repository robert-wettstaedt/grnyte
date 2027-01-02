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

### Requirement: An area is added on the device

The native app SHALL offer a form that adds an area: at `/areas/<id>/add` under the area `<id>`, and at `/areas/add` at the top of a region. It SHALL have the name, required with at least 3 characters without the spaces around it, and the optional description on a page of its own, as the form that edits an area. Its action SHALL read "Add". The name SHALL have the focus when the form opens.

#### Scenario: Added with a connection

- **WHEN** a member types a name and adds the area while the phone is online
- **THEN** the form closes, a message says that it is saved, and the area is on the server under that parent

#### Scenario: Added without a connection

- **WHEN** a member types a name and adds the area while the phone is offline
- **THEN** the form closes, a message says that it is saved on this device, the area shows on the device at once, and it reaches the server once the phone is online

#### Scenario: Name too short

- **WHEN** the name has fewer than 3 characters and the member leaves the field or adds the area
- **THEN** nothing is saved and the field says how many characters it needs

#### Scenario: Added twice in a row

- **WHEN** the save is sent a second time from the same form, after a refusal or by a late upload
- **THEN** there is one area

#### Scenario: Left with something typed

- **WHEN** the member closes the form after typing a name or a description
- **THEN** the app asks before it is discarded

#### Scenario: Left empty

- **WHEN** the member closes the form without having typed anything
- **THEN** it closes without a question

### Requirement: The form says where the new area goes

The form SHALL name the parent area in a line above the fields. At the top of a region it SHALL name the region in that line when the reader can add areas in one region only and the link names no other, and otherwise offer a "Region" menu with the regions the reader can add areas in. The menu SHALL start with the region the link names, and with none when the link names none.

#### Scenario: Under an area

- **WHEN** the form opens under the area "Forest"
- **THEN** below the words "Add to", a row above the fields names Forest as the place pages name a parent (its icon, its name, "Area" and its region for a reader of several), without a press, and the new area is added under it in its region

#### Scenario: One region

- **WHEN** the form opens at the top for a reader who can add areas in one region only
- **THEN** below the words "Add to", such a row names that region, there is no menu, and the area is added in that region

#### Scenario: Several regions, none chosen

- **WHEN** the reader can add areas in two regions, the link names none, and the member adds the area without choosing
- **THEN** nothing is saved and the menu says to choose a region

#### Scenario: The link names a region the reader cannot add in

- **WHEN** the reader can add areas in one region only and the link names another
- **THEN** the menu shows with no region chosen, and nothing is saved until one is chosen

#### Scenario: Region named by the link

- **WHEN** the link names one of several regions the reader can add areas in
- **THEN** the menu shows that region

### Requirement: The new area is the open place after the save

After an accepted or stored save the app SHALL close the form and show the new area as the open place on the map. The place SHALL stay open, with nothing said about a missing place, when the server's copy of the area replaces the device's.

#### Scenario: Lands on the new area

- **WHEN** a member adds an area from the form opened over an open place
- **THEN** the new area is the open place, and the way back leads to the place that was open before

#### Scenario: Added from another tab

- **WHEN** a member adds an area from the form that a notice opened over another tab
- **THEN** the map shows with the new area as the open place

#### Scenario: Left while the save waits

- **WHEN** the member leaves the form while its stored save still waits for the answer
- **THEN** the app stays where the member went, and opens no place

#### Scenario: The server's copy arrives while the place is not in front

- **WHEN** the upload is answered while a form or another place covers the new area
- **THEN** the new area is there with its name once it is in front again

#### Scenario: Opened from its parent's list before the upload

- **WHEN** a member opens an area that was added offline from its parent's list, and its upload is answered then
- **THEN** the same area stays open, with its name

#### Scenario: Saved again while it is open

- **WHEN** a refused area that is the open place is saved again from its notice
- **THEN** it is the open place once, and the way back leads to the place before it

#### Scenario: The server's copy arrives

- **WHEN** the new area is open and its upload is answered
- **THEN** the same area stays open, with its name, and never reads "not found"

### Requirement: A refused area keeps what was typed

A refusal that arrives while the form is open SHALL show at the field it names, or in a dialog when it names none, and the form SHALL keep what was typed. A refusal that arrives later SHALL be a notice. Its "Open" SHALL bring the form back with the refused name and description and the reason, unless the area was refused for its parent or for a missing right to edit, or its parent is no longer on the device.

#### Scenario: Name already taken

- **WHEN** the name belongs to another area under the same parent, and the phone is online
- **THEN** the name field says so, the form stays open with what was typed, and no area is added

#### Scenario: Refused after the form closed

- **WHEN** an area added offline is refused once the phone is online
- **THEN** a notice says so, and "Open" brings the form with the name and description that were typed and the reason at its field

#### Scenario: Saved again from the notice

- **WHEN** the member changes the name in the form that the notice opened and adds the area
- **THEN** there is one area, and the notice is gone

#### Scenario: Refused at the top of a region

- **WHEN** an area added at the top of a region is refused for its name after the form closed
- **THEN** "Open" brings the form with that region, the name and description that were typed and the reason

#### Scenario: Refused for a missing right

- **WHEN** an area is refused because the member may no longer edit in the region
- **THEN** the notice offers to copy what was typed, and no "Open"

#### Scenario: Parent gone since the refusal

- **WHEN** an area is refused for its name and its parent is deleted before the member looks at the notice
- **THEN** the notice offers to copy what was typed, and no "Open"

#### Scenario: Refused for its parent

- **WHEN** an area is refused because its parent is gone or holds blocks now
- **THEN** the notice offers to copy what was typed, and no "Open"

### Requirement: The add form opens only where the reader may add an area

The form SHALL show its fields only under an area that is on the device, holds no blocks and is in a region where the reader may edit, or at the top for a reader who may edit in at least one region. Otherwise it SHALL say why and offer the way out. While areas or memberships may still arrive it SHALL NOT claim that something is missing.

#### Scenario: Under a sector

- **WHEN** a member with edit rights opens the form under a sector
- **THEN** it says that sub-areas go in areas

#### Scenario: No right to edit

- **WHEN** a member without edit rights in the parent's region opens the form
- **THEN** it says that this needs edit access

#### Scenario: Parent is not there

- **WHEN** the form opens under an area that does not exist, on a device that has synced
- **THEN** it says that the area was not found

#### Scenario: No region to add in

- **WHEN** a reader without edit rights in any region opens the form at the top
- **THEN** it says that none of their regions take new areas from them

#### Scenario: Link to the description's page

- **WHEN** a link names the description's page of the add form
- **THEN** the form's first page opens
