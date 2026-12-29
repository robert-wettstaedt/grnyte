## ADDED Requirements

### Requirement: The native app reads a climber's first ascents

The native app SHALL read from the device the routes of every first ascensionist linked to the signed-in person, each once and with its
year, latest year first. Routes of the same year SHALL follow in the order of their ids, and routes without a year SHALL come last.

#### Scenario: Linked in two regions

- **WHEN** a person is linked to a first ascensionist in each of two regions
- **THEN** the routes of both are in one list, by year

#### Scenario: The year is changed

- **WHEN** the year of a listed route is changed on the device
- **THEN** the route moves to its new place at once

### Requirement: The native app reads a climber's favorites

The native app SHALL read from the device the signed-in person's favorites as three lists, routes, blocks, and areas with sectors, each
newest first. A block SHALL have its name, the names of the area it lies in and the one above, and its first photo. An area or a sector
SHALL have its name and the names of the two areas above it. A favorite set or removed offline SHALL show at once.

#### Scenario: Set offline

- **WHEN** a person without a connection sets a block as favorite
- **THEN** it is the first of the blocks

#### Scenario: The photo of a block that may still come

- **WHEN** a favorite block without a photo is on the device and the guidebook has not arrived as a whole
- **THEN** its photo is said to be on its way, and once the guidebook has arrived the block is said to have none

### Requirement: Favorites whose object is gone are counted but not listed

The native app SHALL leave a favorite out of the lists when its route, block or area is gone, and SHALL still name it among all favorites.
All favorites SHALL be unknown until everything they point at has arrived on the device and was read.

#### Scenario: A deleted block

- **WHEN** a favorite block is deleted
- **THEN** it is in no list and still among all favorites

#### Scenario: Before the first full sync

- **WHEN** some favorites are on the device and the first sync is still running
- **THEN** those that can be shown are listed, and how many there are in all is not said

### Requirement: First ascents and favorites are only missing when that is known

The native app SHALL call either list empty only once what it is read from has arrived on the device and was read. Before that it SHALL
call it loading, offline not downloaded, and after a failed read failed. Entries that are there SHALL be given in each case.

#### Scenario: Offline before the first full sync

- **WHEN** the connection is lost before the favorites have arrived
- **THEN** they are not downloaded, and are not called empty
