# Spec Delta

## MODIFIED Requirements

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
