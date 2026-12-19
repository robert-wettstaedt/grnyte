## ADDED Requirements

### Requirement: Deleting a topo photo works offline and applies once

Deleting one's own topo photo SHALL work offline, after the same confirmation as online and with no Undo. The photo
and its lines SHALL leave the device at once. A delete sent twice, or sent again after the server forgot its write
id, SHALL apply once. Line saves queued before it SHALL be sent first. A moderator removal SHALL need a connection.

#### Scenario: Deleting a photo at the crag

- **WHEN** a maintainer deletes a topo photo offline and confirms
- **THEN** the photo and its lines disappear from the topo editor and the block's page, and the photo is deleted on the server once the phone is back online

#### Scenario: A delete sent again

- **WHEN** a queued photo delete applied, its answer was lost, and the device sends it again after the server forgot its write id
- **THEN** it answers as applied and nothing else changes

#### Scenario: Lines drawn on a deleted photo

- **WHEN** a maintainer draws a line on a topo photo offline and then deletes that photo offline
- **THEN** the line save and then the delete are sent, and the photo ends deleted with its lines

#### Scenario: Removing someone else's photo offline

- **WHEN** a moderator opens the removal of another member's topo photo while offline
- **THEN** the removal says it needs a connection and nothing is queued
