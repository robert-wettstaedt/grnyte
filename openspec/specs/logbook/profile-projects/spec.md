# logbook/profile-projects Specification

## Purpose

TBD - created by archiving change profile-projects. Update Purpose after archive.

## Requirements

### Requirement: The profile lists open and completed projects

The native Profile tab SHALL show the sections "Open projects" and "Completed projects", in that order, below the recent sessions and
their "Show all". Each SHALL list its routes in a card of routes, with the number of sessions below each name in place of where the
route lies. A section without routes SHALL be missing, title included.

#### Scenario: Both kinds

- **WHEN** a climber has routes with only attempts and routes sent on the third day or later
- **THEN** both sections show, open projects first, each route with its number of sessions

#### Scenario: No completed project

- **WHEN** a climber has open projects and no completed one
- **THEN** only "Open projects" shows

#### Scenario: More than six

- **WHEN** a climber has nine open projects
- **THEN** the card shows six and a last row that says there are nine

### Requirement: Projects wait for the whole logbook

The sections SHALL show only once the whole logbook has arrived on the device and was read since. Before that, and offline when it
never arrived, neither SHALL show, and nothing SHALL stand in for them.

#### Scenario: The first sync is running

- **WHEN** some days of the logbook show and the logbook has not arrived as a whole
- **THEN** no project section shows

#### Scenario: The routes of a list cannot be read

- **WHEN** the logbook is whole and the read of a list's routes fails before any of them shows
- **THEN** that section is missing

#### Scenario: A send that arrives late

- **WHEN** the attempts on a route arrive before its send
- **THEN** the route is at no moment listed as an open project

### Requirement: One order for both sections

Each title SHALL end in a control that names the order in effect and opens a menu of two choices, "Recent" and "Sessions", with the
one in effect marked. "Recent" SHALL put the latest session first, for a completed project the day of its first send. "Sessions" SHALL
put the most sessions first, and among equals the latest. A choice in either title SHALL apply to both sections. The app SHALL start
with "Recent".

#### Scenario: Chosen in one title

- **WHEN** a climber chooses "Sessions" in the title of the open projects
- **THEN** both lists are by sessions and both controls say "Sessions"

#### Scenario: Equal sessions

- **WHEN** two projects have four sessions each
- **THEN** by sessions the one with the later session comes first

#### Scenario: Large text

- **WHEN** the system's text is larger than 1.2 times its size
- **THEN** the control stands below the title and stays whole

#### Scenario: A screen reader

- **WHEN** a screen reader stops at the control
- **THEN** it says that it sorts and which order is in effect

### Requirement: A row shows how the route was climbed

A row of either section SHALL show the icon of the climber's ascent type on the route: an attempt in the open projects, and in the
completed ones the type the route has now.

#### Scenario: An open project

- **WHEN** a route has only attempts
- **THEN** its row shows the icon of an attempt

#### Scenario: Repeated after the send

- **WHEN** a completed project was repeated later
- **THEN** its row shows the icon of a repeat

### Requirement: A logged ascent moves its route at once

An ascent that is logged, changed or deleted on the device SHALL change the sections at once, without a connection too: a first attempt
adds an open project, a first send on the third day or later moves the route to the completed ones, an earlier send takes it out of
both, and a deleted last ascent takes it out.

#### Scenario: Sent offline on the third day

- **WHEN** a climber without a connection logs a redpoint on an open project of two earlier sessions
- **THEN** the route leaves the open projects and is a completed project of three sessions

#### Scenario: The only attempt is deleted

- **WHEN** a climber deletes the only ascent of an open project and it was the last open project
- **THEN** the section "Open projects" is gone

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

### Requirement: A section changes without moving what is above

A change in a section SHALL leave every row above it where it is. A section that comes in SHALL fade in and one that goes SHALL fade
out, while what is below makes or closes the room with the app's spring. A day of sessions that comes or goes SHALL move the sections with the
same spring. A new order SHALL slide each row to its place. With reduced motion all of this SHALL happen at once.

#### Scenario: A day goes

- **WHEN** a climber deletes the only ascent of one of the six days that show
- **THEN** the next day takes the sixth place, and the project sections keep their look and neither fades

#### Scenario: Another order

- **WHEN** the order changes and the same six routes show
- **THEN** the rows slide to their new places and no placeholder shows in between

#### Scenario: Reduced motion

- **WHEN** reduced motion is on and a section goes
- **THEN** it is gone at once
