# guidebook/native-screens Specification

## Purpose

How the app's guidebook screens show an area, a block, a parking spot and a route the platform's way.

## Requirements

### Requirement: A place's location line shows the distance only on request

A place with a position SHALL show a location line above its actions. Opening a place SHALL NOT ask for the location
permission. While no distance is known or awaited and the permission is not refused, the line SHALL offer "Show distance", and a
tap SHALL ask for the permission if the system still asks. When the permission is refused or approximate only, the
place SHALL show no line.

#### Scenario: First visit

- **WHEN** a reader who was never asked opens a block
- **THEN** no permission prompt appears, and the line offers "Show distance"

#### Scenario: Asking

- **WHEN** the reader taps "Show distance" and allows precise location
- **THEN** the line SHALL show the distance once a position arrives

#### Scenario: Refused

- **WHEN** the reader taps "Show distance" and refuses
- **THEN** the line SHALL go, and opening further places SHALL NOT ask again and SHALL show no gap in the line's place

#### Scenario: Approximate location

- **WHEN** the reader granted only approximate location
- **THEN** no line is shown

### Requirement: A place's location line keeps its place

While a place is open, a change of what its location line shows SHALL NOT move what stands around it. A place opened
without a line SHALL get none until the next place is opened.

#### Scenario: The answer arrives

- **WHEN** a distance takes the place of "Show distance", or the line goes after a refusal
- **THEN** the actions below SHALL stay where they are

#### Scenario: Allowed in the settings

- **WHEN** a reader who refused opens a place, allows precise location in the system's settings and comes back
- **THEN** the open place SHALL stay as it is, and the next place opened SHALL show the line

### Requirement: A place's distance comes from a recent precise position

With precise location granted and a position no older than 10 minutes, a place's location line SHALL show the distance
from that position, or that the reader is there within 50 metres. On iOS, which sends a resting phone no new position,
the age SHALL count up to when the app last came back from the background or the map back into view. The position
SHALL be dropped once the phone stops giving any, as when location is switched off.

#### Scenario: At the place

- **WHEN** the last position is less than 50 metres from the place
- **THEN** the line SHALL say that the reader is there

#### Scenario: An old position

- **WHEN** precise location is granted, and the reader comes back to the app with a position older than 10 minutes
- **THEN** the line SHALL offer "Show distance" instead of a distance

#### Scenario: Waiting for a position

- **WHEN** the reader taps "Show distance" with precise location granted and no position known
- **THEN** the line SHALL say that it is locating, and after 15 seconds without a position it SHALL offer "Show distance"
  again and say that it took too long

#### Scenario: Leaving while it is locating

- **WHEN** the map goes out of view or the app to the background while the line is locating
- **THEN** the 15 seconds SHALL start anew on return
- **WHEN** another place comes to the front, the search covers the place or the place closes
- **THEN** the locating SHALL end without a message

### Requirement: A place that is gone says why

When a place does not exist on a device that holds the map's data, its page SHALL keep its title, which says that it was not
found, and SHALL show below it a notice (`interface/content-notices`) that says why that may be: it was deleted, or the reader
no longer has access to its region. A screen reader SHALL speak the notice once.

#### Scenario: A deleted block

- **WHEN** a reader opens a link to a block that was deleted
- **THEN** the title SHALL read "Block not found", and the notice below it SHALL name both reasons

#### Scenario: The first sync ends with a place open

- **WHEN** the map's data arrives while a link to an existing block is open
- **THEN** the page SHALL show the block, and SHALL NOT say in between that it was not found

### Requirement: The sheet and the map agree after a swipe back

When a swipe back on iOS takes a place's page away, the app SHALL drop that place and no other from the places opened. The
sheet, card or panel and the map's marked place SHALL then be the same place, also when another place was opened just before
or during the swipe.

#### Scenario: A swipe back before the new page has come in

- **WHEN** a person has two blocks open one above the other, taps a third block's marker, and swipes back before the page of
  the third one has come in
- **THEN** the third block's page SHALL show and stay, the map SHALL mark that block, and the next swipe back SHALL show the
  first block

#### Scenario: An ordinary swipe back

- **WHEN** a person opens an area, then a block from its list, and swipes back
- **THEN** the area SHALL show and be marked, and the camera SHALL be where the person had left it
