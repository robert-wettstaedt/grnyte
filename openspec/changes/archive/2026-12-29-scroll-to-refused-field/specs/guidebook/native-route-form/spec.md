# Spec Delta

## MODIFIED Requirements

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
