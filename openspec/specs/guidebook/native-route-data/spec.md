# guidebook/native-route-data Specification

## Purpose

What the app reads from the device for a route's page: the route, its place on the block and the topo that stands for it.

## Requirements

### Requirement: The app reads a route for its page from the device

The app SHALL read a route from the device with its block, tags, first ascents and the other routes of its block. The grade and rating
SHALL be the ones its climbers give it, and the grade it was created with SHALL be kept beside it.

#### Scenario: A part that has not arrived

- **WHEN** the route is on the device and its block is not yet
- **THEN** the route SHALL be read without the block's name

#### Scenario: A deleted sibling

- **WHEN** another route of the block was deleted
- **THEN** it SHALL not be among the routes of the block

### Requirement: Previous and next follow the topos

Previous and next SHALL follow the routes of the block as its topos draw them, from left to right, and wrap at both ends. A route alone on
its block SHALL have neither.

#### Scenario: Topos still to be read

- **WHEN** the route has been read and the topos of its block have not
- **THEN** there SHALL be no previous and next yet

#### Scenario: The last route

- **WHEN** the reader is on the rightmost route
- **THEN** next SHALL be the leftmost one

### Requirement: The best topo stands for a route

Of the topos that draw a route, the one whose line has the most points SHALL stand for it, on the web and in the app.

#### Scenario: Two topos

- **WHEN** one topo draws the route with two points and another with three
- **THEN** the one with three SHALL be shown
