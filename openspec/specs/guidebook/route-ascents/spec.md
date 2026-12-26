# guidebook/route-ascents Specification

## Purpose

Decides what the native app's page of a route's ascents lists, how it is filtered and where its rows lead.

## Requirements

### Requirement: The page lists every ascent of the route

The app SHALL list the ascents of one route from the device, newest first: the reader's own under "Your logbook", everyone
else's under "Community" with their number. On one day, an ascent that waits to upload SHALL come first. The page SHALL name
the route, its grade and the number of ascents. It SHALL open on the tab that is showing and keep the tab bar.

#### Scenario: Own and others' ascents

- **WHEN** a reader with one ascent opens a route that three others climbed
- **THEN** "Your logbook" SHALL hold the reader's ascent and "Community · 3" the others'

#### Scenario: No ascents

- **WHEN** the region's activity has arrived on the device and the route has no ascent
- **THEN** the page SHALL say that there are none yet

#### Scenario: Still arriving

- **WHEN** the region's activity has not arrived yet
- **THEN** the page SHALL show placeholder rows and SHALL NOT say that there are no ascents

#### Scenario: A route that is not on the device

- **WHEN** the guidebook has arrived and holds no route with that id
- **THEN** the page SHALL say that the route was not found

### Requirement: The list can be narrowed to one type

The page SHALL offer "All" and the four types (flash, redpoint, attempt, repeat), each with its number of ascents. One is
chosen at a time. On Android the choice is a row of filter chips, on iOS a menu behind a filter button in the bar.

#### Scenario: Only flashes

- **WHEN** a reader chooses "Flash"
- **THEN** both sections SHALL hold flashes only, a section without one SHALL go, and with none at all the page SHALL say so

### Requirement: The rows lead on

A tap on a photo SHALL open the viewer on it, paging through the photos and videos of all the route's ascents. Edit, Delete,
Report and a tap on a climber's name SHALL say that they are not built yet, until those screens exist.

#### Scenario: A photo while the list is filtered

- **WHEN** a reader taps a photo while only flashes show
- **THEN** the viewer SHALL open on that photo and page through every photo of the route's ascents

### Requirement: A link to one ascent opens its row

A link to one ascent SHALL open the route's list with that row open, marked and scrolled into view.

#### Scenario: From a link

- **WHEN** a reader follows a link to an ascent while Feed shows
- **THEN** the list SHALL be pushed on Feed with that ascent's row open

### Requirement: Changes are shown in motion

A changed filter and a row that arrives or goes SHALL animate, from where things are, and
SHALL answer a tap during the motion. With reduced motion each SHALL happen at once or as a short fade.

#### Scenario: Reduced motion

- **WHEN** the system's reduced motion is on and a reader chooses a type
- **THEN** the rows SHALL be in place at once, without sliding
