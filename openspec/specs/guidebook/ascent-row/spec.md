# guidebook/ascent-row Specification

## Purpose

Decides what the native app's ascent row shows, how it opens, what it offers and what a screen reader hears.

## Requirements

### Requirement: A row shows an ascent and opens in place

In a list of several climbers' ascents, a row SHALL show the climber's name and letter, how the ascent went as an icon in the type's colour, its day, the grade and
rating the climber gave, the first two lines of their note and as many of their photos and videos as fit beside each other.
A tap on the row SHALL open it in place and show the whole note, larger photos that scroll sideways, and
temperature and humidity where given, in the units of the reader's settings; a second tap SHALL close it.

#### Scenario: More photos than fit

- **WHEN** an ascent has more photos than fit and its row is closed
- **THEN** the last one SHALL run on to the row's edge, and once the row is open every photo SHALL be reachable by scrolling

#### Scenario: Waiting to upload

- **WHEN** an ascent was logged on this device and is not uploaded
- **THEN** its row SHALL show that it waits to upload, in words once it is open

### Requirement: A missing name is not an endless placeholder

While the climber's name has not arrived, the row SHALL show a placeholder. Once every member the device may hold has
arrived, a climber without a name SHALL read "Someone" and lead nowhere.

#### Scenario: A former member

- **WHEN** the members have arrived and an ascent's climber is not among them
- **THEN** its row SHALL read "Someone" and a tap on the name SHALL open the row

### Requirement: An open row offers what the reader may do

An open row SHALL offer Edit and Delete to the climber and to a region admin, and Report to a member who is neither.

#### Scenario: Someone else's ascent

- **WHEN** a member without admin rights opens another climber's row
- **THEN** the row SHALL offer Report and neither Edit nor Delete

### Requirement: A row is read out as one sentence

In a list of several climbers' ascents, a screen reader SHALL hear the row as one button with everything it shows but the note and the photos, in words, and whether it is open.
The name, the note as it is drawn, each photo the row shows and each action SHALL be reachable after it.

#### Scenario: An open row

- **WHEN** a screen reader is on an open row
- **THEN** it SHALL hear the climber, how it went, the day, the grade, the rating, the conditions and that the row is expanded

### Requirement: The row opens in motion

Opening and closing a row SHALL animate from where it is and SHALL answer a tap during the motion. With reduced motion it
SHALL happen at once. A row that is drawn for the first time SHALL stand still.

#### Scenario: Reduced motion

- **WHEN** the system's reduced motion is on and a reader opens a row
- **THEN** the row SHALL be open at once, without sliding

### Requirement: A logbook row leads with the route

In a list of one climber's ascents, a row SHALL show how the ascent went as an icon in the type's colour, the route's name, the
area and block it lies in, the route's grade and stars, the first two lines of the note and the photos. It SHALL show
neither the climber nor the day.

#### Scenario: The route has no grade

- **WHEN** a route has neither a grade nor stars
- **THEN** its row SHALL show the name, the place and a grey badge with a dash, and nothing in place of the stars

### Requirement: An open logbook row shows the climber's opinion

A tap on a logbook row that has more to show SHALL open it in place, and a second tap SHALL close it. An open row SHALL show
what an open row of a route's list shows: the whole note, larger photos that scroll sideways, the conditions in the units of the
reader's settings, and what the reader may do. It SHALL also show the grade and rating the climber gave, marked as their
opinion. A tap on the route's name SHALL lead to the route.

#### Scenario: The climber's grade differs from the route's

- **WHEN** a climber gave 6C+ to a route graded 7A and opens the row
- **THEN** the row SHALL show 7A at its end and 6C+ as the opinion

#### Scenario: No opinion

- **WHEN** the climber gave neither a grade nor a rating
- **THEN** the closed row SHALL still show the route's grade, and the open row SHALL show no opinion

#### Scenario: Waiting to upload

- **WHEN** an ascent is not uploaded yet
- **THEN** its row SHALL show that it waits to upload, in words once it is open

### Requirement: A logbook row is read out as one sentence

A screen reader SHALL hear the logbook row as one button: the route's name, how it went, where it lies, the route's grade and
stars, the opinion, the conditions, whether it waits to upload, and whether it is open. It SHALL not hear the day. The name, the
note as it is drawn, each photo the row shows and each action SHALL be reachable after it.

#### Scenario: Two grades

- **WHEN** a screen reader is on a row whose climber gave a grade of their own
- **THEN** it SHALL hear the word for opinion before the climber's grade
