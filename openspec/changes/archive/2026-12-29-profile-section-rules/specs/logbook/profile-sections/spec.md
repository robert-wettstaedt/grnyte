# logbook/profile-sections Specification

## Purpose

Decides what the sections of a climber's profile count, the same in both apps, and what the native app may say about the routes
those sections list.

## ADDED Requirements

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
