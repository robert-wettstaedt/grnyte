# logbook/profile-sections Specification

## Purpose

Decides what the sections of a climber's profile count, the same in both apps, and what the native app may say about the routes
those sections list.

## Requirements

### Requirement: A route has one ascent type

Both apps SHALL give each route the highest of a climber's ascent types on it: a repeat before a flash, a flash before a redpoint,
a redpoint before an attempt, in whatever order they were logged.

#### Scenario: Tried again after a send

- **WHEN** a climber redpoints a route and later logs an attempt on it
- **THEN** the route is redpointed

### Requirement: The grade pyramid counts each sent route once

Both apps SHALL count each route with any ascent other than an attempt once, at its community grade. Narrowed to flashes, they SHALL
count only routes whose one type is flash. A route without a community grade SHALL be left out.

#### Scenario: A route sent several times

- **WHEN** a climber has a redpoint and a repeat on one route
- **THEN** its grade counts one route

#### Scenario: Flashed, then repeated

- **WHEN** a climber flashes a route and repeats it later
- **THEN** the route counts among all sends and not among the flashes

### Requirement: Projects are open or completed

Both apps SHALL call a route an open project while a climber has only attempts on it, and a completed one if the first send came on the
third day or later. Several ascents of a route on one day SHALL count as one session. For a completed project only the sessions up to
the first send SHALL count. Each list SHALL have the latest first, by the last attempt or by the first send.

#### Scenario: Sent on the second day

- **WHEN** a climber tries a route on one day and sends it on the next
- **THEN** it is in neither list

#### Scenario: Repeated years later

- **WHEN** a climber sends a route on the third day and repeats it two years later
- **THEN** it is a completed project of three sessions, dated by the first send

#### Scenario: The claim on a feed card

- **WHEN** a send completes a project
- **THEN** the claim on its feed card names as many sessions as the climber's profile

### Requirement: The activity calendar counts ascents per day

Both apps SHALL count every ascent on the day it is dated, attempts and several on one route included. An ascent without a date SHALL count on no day.

#### Scenario: Two ascents on one day

- **WHEN** a climber logs an attempt and a redpoint for the same day
- **THEN** that day counts two

### Requirement: The native app reads routes by their ids

The native app SHALL read a list of routes from the device in the order it was asked for, each with its name, area, block, community
grade, community stars, and the photo with its line. A route that is gone SHALL be left out. A change on the device SHALL show at once.

#### Scenario: A deleted route

- **WHEN** one of the listed routes is deleted
- **THEN** the others stay, in their order

#### Scenario: Another list

- **WHEN** a different list is asked for while the earlier one is there
- **THEN** no route that is only in the earlier list is given

### Requirement: A photo that may still come is told from none

The native app SHALL say of a route without a photo whether it is drawn on none or whether its photo may still come. It is drawn on none
only once the guidebook has arrived on the device.

#### Scenario: Before the first full sync

- **WHEN** a listed route is on the device and the guidebook has not arrived as a whole
- **THEN** a route without a photo is said to be waiting for it

#### Scenario: A route that nobody drew

- **WHEN** the guidebook has arrived and no topo shows the route
- **THEN** the route is said to have no photo

#### Scenario: The guidebook arrives while the list is open

- **WHEN** a route was read before its photo had arrived and the guidebook then arrives
- **THEN** at no moment is the route said to have no photo

### Requirement: Listed routes are only missing when that is known

The native app SHALL call the list of routes empty only once the guidebook has arrived and was read. Before that it SHALL call it
loading, offline not downloaded, and after a failed read failed. Routes that are there SHALL be given in each case.

#### Scenario: Offline before the first full sync

- **WHEN** the connection is lost before the guidebook has arrived and none of the routes is on the device
- **THEN** the list is not downloaded, and is not called empty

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
