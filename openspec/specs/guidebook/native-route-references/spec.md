# guidebook/native-route-references Specification

## Purpose

Which block a route belongs to, which places mention it, and who last changed it, on its page in the app.

## Requirements

### Requirement: Places that mention a route

A route's page in the app SHALL list the areas, blocks and routes whose description holds a reference to that route, and each row SHALL
open its place.

#### Scenario: Mentioned by several places

- **WHEN** a block and another route name the route in their description
- **THEN** "Referenced by" lists the block with the name of its area, then the route with the name of its block

#### Scenario: A route whose number starts alike

- **WHEN** a description refers to route 421
- **THEN** the page of route 42 does not list it

#### Scenario: Nothing mentions it

- **WHEN** no description names the route, or the guidebook is not on the device yet
- **THEN** the page has no such section

### Requirement: The block a route belongs to

A route's page SHALL name the block the route lies in under the heading "Belongs to", and the row SHALL open that block. It SHALL stand
below the topo, the distance and the actions, and above the tags and the description. While the page loads, the name SHALL NOT show before
the parts above it have their place.

#### Scenario: Opening the page of a route

- **WHEN** a reader opens the page of a route in Moss Wall
- **THEN** "Belongs to" stands above a row with Moss Wall and the word "Block"

#### Scenario: A route with a topo

- **WHEN** a reader opens the page of a route that is drawn on a topo
- **THEN** the topo is the first thing on the page, then come the actions, then "Belongs to", also for a screen reader

### Requirement: Who last changed a route

The page SHALL end with one line that says when the route was last changed and by whom, and SHALL NOT show it before the device holds
the events it is read from.

#### Scenario: Changed after it was created

- **WHEN** the newest event of the route is an edit by Mia three days ago
- **THEN** the line reads "Updated 3 days ago by Mia"

#### Scenario: Never changed

- **WHEN** the route has no event and was created by Mia on a known day
- **THEN** the line reads "Created on" that day "by Mia"

#### Scenario: Events on their way

- **WHEN** the device has not received the events yet
- **THEN** the page has no such line

#### Scenario: Nothing true to say

- **WHEN** the route has no event and no known day of creation
- **THEN** the page has no such line
