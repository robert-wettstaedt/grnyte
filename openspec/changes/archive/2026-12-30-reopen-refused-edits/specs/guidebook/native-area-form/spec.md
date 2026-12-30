# Spec Delta

## MODIFIED Requirements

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
