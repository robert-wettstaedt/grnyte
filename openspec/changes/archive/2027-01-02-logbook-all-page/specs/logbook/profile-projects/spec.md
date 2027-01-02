## REMOVED Requirements

### Requirement: Sections change without moving what is above

**Reason**: the sessions no longer grow in place, so its scenario "Show more" has no case. The requirement below replaces it.

**Migration**: none.

## ADDED Requirements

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

## MODIFIED Requirements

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
