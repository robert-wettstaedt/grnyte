# logbook/profile-route-card Specification

## Purpose

The card that the lists of routes on a climber's profile in the native app share: what its rows show, how it leads to all routes of a long list, how it
loads, moves and is read out.

## Requirements

### Requirement: A row names a route and how it was climbed

Each row of a card of routes on a climber's profile SHALL show the photo with the route's line, or an icon where there is none, the route's name, a
second line, its community grade as a badge, its community stars, and an icon for how the climber did on it. A tap SHALL open the route's page.
The second line SHALL be where the route lies, unless the list says something else there.

#### Scenario: A list of projects

- **WHEN** a list gives "3 sessions" for a route
- **THEN** the row shows "3 sessions" below the name, and not the place

#### Scenario: A route the climber never logged

- **WHEN** a listed route has no ascent of the climber
- **THEN** its row has no icon for an ascent, and no gap in its stead

#### Scenario: Neither grade nor stars

- **WHEN** a route has no grade and no stars
- **THEN** its row has a grey badge with a dash and three empty stars

#### Scenario: Large text

- **WHEN** the system's text is larger than one and a half times its size
- **THEN** the icon, the badge and the stars stand below the row's words

### Requirement: The card shows the start of a long list

The card SHALL show the first six routes of its list. When the list has more, the card SHALL end in a row that says how many there are and leads to all
of them. A list without routes SHALL show nothing.

#### Scenario: More than six

- **WHEN** a list has 24 routes
- **THEN** the card shows six of them and "Show all 24" as its last row

#### Scenario: A short list

- **WHEN** a list has six routes
- **THEN** the card shows all of them and no further row

### Requirement: Waiting for routes does not move the page

While its routes load, the card SHALL show as many placeholder rows as routes will show, each as high as the loaded row of a graded route the climber logged whose
name and second line fit on one line each. The last row SHALL be there from the start. A row whose photo may still come SHALL show a placeholder in its place, not the icon. A screen reader SHALL NOT stop at placeholder rows.

#### Scenario: The routes arrive

- **WHEN** six such routes take the place of six placeholder rows
- **THEN** the card keeps its height at every text size

#### Scenario: No photo after all

- **WHEN** the device knows that nobody drew a route whose photo was awaited
- **THEN** the icon fades in where the placeholder was

### Requirement: Rows come, go and change places visibly

A row that comes in SHALL fade in, a row that is taken out SHALL fade out, and rows that get another place SHALL slide there, the last row
included. With reduced motion all of this SHALL happen at once. Rows that are there from the start SHALL NOT move.

#### Scenario: Another order

- **WHEN** a list is sorted anew
- **THEN** each row that stays slides to its new place, and the others fade

#### Scenario: A route leaves

- **WHEN** a route is taken out of a card that has more
- **THEN** its row fades, the ones below close up and the next route comes in at the end

### Requirement: A row is read out as one button

A screen reader SHALL hear a row as one button: the name, the second line, how the climber did, the grade and the stars in words, in this order.
What a route does not have SHALL be left out, except that a route without stars is said to be not rated yet.

#### Scenario: A flashed route

- **WHEN** a screen reader reaches the flashed route Karma in Moss Wall, 8A with two stars
- **THEN** it says "Karma", the place, "Flashed", "8A" and the rating

### Requirement: A section's title can hold a control

The title of a section of the native profile SHALL have room for one control at its end. In text larger than 1.2 times its size the control SHALL
stand below the title. A title that does not fit beside the control SHALL wrap.

#### Scenario: A long German title

- **WHEN** "Abgeschlossene Projekte" stands beside a control on a narrow phone
- **THEN** the title wraps and the control stays whole
