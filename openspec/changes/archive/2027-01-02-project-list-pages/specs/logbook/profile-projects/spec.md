## ADDED Requirements

### Requirement: Each list of projects has a page with all of them

The last row of a section SHALL open a page titled as the section that lists all projects of that list. Each row SHALL show what the section's row
shows: the number of sessions as its second line and the climber's own ascent type.

#### Scenario: Show all

- **WHEN** a climber with nine open projects presses "Show all" below them
- **THEN** a page titled "Open projects" says "9 routes" and lists all nine, each with its number of sessions

#### Scenario: Opened by a link

- **WHEN** the closed app is opened at the page of the completed projects
- **THEN** the page shows, and the way back leads to the profile

### Requirement: The page shares the order of the profile

The page SHALL list its projects in the order in effect on the profile and SHALL end the line with the number of routes in the same control. A
choice on the page SHALL apply to both sections of the profile and to both pages.

#### Scenario: Another order on the page

- **WHEN** a climber chooses "Sessions" on the page of the open projects and goes back
- **THEN** both sections of the profile are by sessions

### Requirement: The page waits for the whole logbook

The page SHALL list projects only once the whole logbook has arrived on the device and was read since. Until then it SHALL show placeholder rows.
Without a connection and with a logbook that never arrived as a whole, it SHALL say that the list is not downloaded. When the logbook cannot be
read, it SHALL say so and offer to try again.

#### Scenario: Part of the logbook has arrived

- **WHEN** the first sync is running and some ascents are on the device
- **THEN** the page shows placeholder rows, no project and no number of routes

#### Scenario: Offline with a part of the logbook

- **WHEN** the connection is lost before the logbook has arrived as a whole
- **THEN** the page says that the list is not downloaded

#### Scenario: The read fails

- **WHEN** the logbook cannot be read
- **THEN** the page shows an error with "Retry", which reads the logbook and the routes again

### Requirement: The page stays when its last project goes

A page whose list has no project SHALL say so and how one gets there. It SHALL stay open until the climber leaves it.

#### Scenario: The last open project is sent

- **WHEN** the page of the open projects shows one route and a send of it arrives from another device
- **THEN** the row goes and the page says "No open projects" with one sentence
