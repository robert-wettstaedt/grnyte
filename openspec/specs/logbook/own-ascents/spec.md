# logbook/own-ascents Specification

## Purpose

Decides which ascents a climber's own list holds and in what order, in both apps, and what the native app may say about a list
that is not there.

## Requirements

### Requirement: Ascents are grouped by day, newest first

Both apps SHALL group a climber's ascents by the day they are dated, the newest day first. Within a day, an ascent that waits to
upload SHALL come first, then the one logged last. An ascent without a date SHALL be left out.

#### Scenario: Several ascents on one day

- **WHEN** a climber logs three ascents for one day, the last of them offline
- **THEN** the day holds the one that waits to upload, then the second, then the first

#### Scenario: An ascent logged late

- **WHEN** a climber logs an ascent today and dates it last week
- **THEN** it stands under last week's day

### Requirement: The native app reads the person's own ascents from the device

The native app SHALL read every ascent of the signed-in person from the device, each with its own photos and videos and with its route's
name, community grade, community stars, area and block. An ascent whose route is not on the device SHALL be left out. An ascent
that waits to upload SHALL be included at once. A route, area or block without a name SHALL be called as everywhere else in the app.

#### Scenario: Logged offline

- **WHEN** a person without a connection logs an ascent
- **THEN** the list holds it at once, marked as waiting to upload

#### Scenario: A deleted route

- **WHEN** a route the person climbed is deleted
- **THEN** the list no longer holds their ascents of it

#### Scenario: Somebody else's ascent

- **WHEN** another member logs an ascent of the same route
- **THEN** the person's list does not change

### Requirement: An empty list is only claimed when it is known

The native app SHALL call the list empty only when both the ascents and the routes have arrived on the device and none is there. While
they may still come it SHALL call the list loading, offline without them not downloaded, and after a failed read failed. Ascents
that are there SHALL show in each of these cases.

#### Scenario: Nothing logged yet

- **WHEN** a new person's device has synced and holds no ascent of theirs
- **THEN** the list is empty

#### Scenario: Offline before the first full sync

- **WHEN** the connection is lost before the ascents or the routes have arrived, and none of the person's is on the device
- **THEN** the list is not downloaded, and is not called empty

#### Scenario: Logged offline before the first full sync

- **WHEN** a person logs an ascent while the older ones are still missing
- **THEN** the list holds that ascent

### Requirement: An ascent and its photos show and leave together

The native app SHALL show a person's own ascent only with the photos and videos that are on the device for it, and SHALL
take them away only together with the ascent when it is deleted.

#### Scenario: Deleting an ascent with photos

- **WHEN** a person deletes one of their ascents that has photos
- **THEN** the row leaves with its photos still in it
