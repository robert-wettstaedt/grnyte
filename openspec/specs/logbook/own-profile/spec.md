# logbook/own-profile Specification

## Purpose

Shows a signed-in person who they are and what they have done in the native app, and never shows a number as known
before it is.

## Requirements

### Requirement: The Profile tab shows the person and their numbers

The native app's Profile tab SHALL show the signed-in person's avatar, their username, and three numbers: sends, hardest grade and contributions. Sends SHALL count each route once if the person has any ascent on it other than an attempt. The hardest grade SHALL be the highest community grade among those routes, in the person's grade scale. The numbers SHALL equal those of the web profile for the same account.

#### Scenario: A route climbed several times

- **WHEN** a person has an attempt, a redpoint and a repeat on one route
- **THEN** the route counts as one send

#### Scenario: Only attempts

- **WHEN** a person has only attempts on a hard route
- **THEN** the route changes neither the sends nor the hardest grade

#### Scenario: An ascent logged offline

- **WHEN** a person without a connection logs a send on a route they had not sent
- **THEN** the sends go up by one at once

### Requirement: A number that is not known is never shown as zero

While a number is on its way, the profile SHALL show a placeholder in its place. When it cannot be known, the profile SHALL show a dash, which a screen reader hears as not available. Zero SHALL show only when the person's ascents have arrived on the device and hold no send.

#### Scenario: Offline after an earlier sync

- **WHEN** a person opens their profile without a connection, on a device that has synced before
- **THEN** sends and the hardest grade show, and contributions show a dash

#### Scenario: Offline before the first full sync

- **WHEN** the connection is lost before the person's ascents have arrived
- **THEN** all three numbers show a dash

#### Scenario: The connection returns

- **WHEN** contributions show a dash and the connection returns while the profile is open
- **THEN** the number appears without the person doing anything

#### Scenario: Nothing logged yet

- **WHEN** a new person with a synced device opens their profile
- **THEN** sends show 0 and the hardest grade shows a dash

### Requirement: The profile fits every window and text size

The avatar SHALL stand above the name and the numbers, and beside them in a window of compact height. No name, label or number SHALL be cut off at the largest text size.

#### Scenario: A phone in landscape

- **WHEN** a person turns their phone to landscape
- **THEN** the avatar stands beside the name and the numbers

#### Scenario: The largest text

- **WHEN** the system text size is the largest and the three numbers no longer fit side by side
- **THEN** they stand below each other, each whole
