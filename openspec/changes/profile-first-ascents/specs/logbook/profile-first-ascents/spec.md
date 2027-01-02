# Spec Delta

## Purpose

Decides what the section "First ascents" of the native profile lists, when it shows, and what stands in its place when its routes
cannot be read.

## ADDED Requirements

### Requirement: The profile lists the person's first ascents

The native Profile tab SHALL show the section "First ascents" below the project sections: the routes of every first ascensionist
linked to the person, the latest year first, in a card of routes. Each row SHALL say where the route lies and, where it is known,
the year, and SHALL show the person's own ascent type on the route. A row SHALL open its route.

#### Scenario: Three first ascents

- **WHEN** a person is linked to a first ascensionist with routes of 2024, 2021 and an unknown year
- **THEN** the section lists them in that order, the first two with their year

#### Scenario: More than six

- **WHEN** a person has nine first ascents
- **THEN** the card shows six and a last row that says "Show all 9", which opens the page with all of them

#### Scenario: No first ascent

- **WHEN** a person is linked to no first ascensionist, or to one without a route
- **THEN** the section is missing, title included

### Requirement: First ascents do not depend on the logbook

The section SHALL show for a person without any ascent too, and the invitation SHALL wait for it, so that it does not move when the section comes. It SHALL wait until the logbook above it is whole or known to be empty,
so that nothing pushes it down, and SHALL be missing while the logbook says that it failed or is not downloaded.

#### Scenario: The first sync is running

- **WHEN** some days of the logbook show and the logbook has not arrived as a whole
- **THEN** the section does not show

### Requirement: The section says when it cannot be read

While the routes are on their way, the section SHALL show placeholder rows, as many as it will have routes, at most six. When the
read of the first ascents or of their routes fails and no row shows, the section SHALL keep its title and say in its place that the
first ascents did not load, with a button that reads again.

#### Scenario: The read fails

- **WHEN** the read of the first ascents fails
- **THEN** the title "First ascents" shows over a card that says "First ascents didn’t load" with "Retry"

#### Scenario: Retry works

- **WHEN** the person presses "Retry" and the read answers with routes
- **THEN** the note stays until the read has ended, and the card of routes then takes its place
