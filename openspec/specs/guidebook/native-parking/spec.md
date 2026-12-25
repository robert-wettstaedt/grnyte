# guidebook/native-parking Specification

## Purpose

What the native app adds to a parking spot beyond what every place has.

## Requirements

### Requirement: A parking spot's coordinates can be copied

An open parking spot SHALL show only its name in the header, and its coordinates once, in a row below its actions. A tap on the row SHALL copy them as
shown, and the row SHALL confirm it for a moment without moving anything around it. It SHALL work offline.

#### Scenario: Copying

- **WHEN** a reader taps the coordinates of a parking spot
- **THEN** the clipboard holds them as shown, the row's icon turns into a check mark, and it turns back after 1.5 seconds

#### Scenario: Copying again

- **WHEN** the reader taps again while the check mark shows
- **THEN** the check mark SHALL stay for another 1.5 seconds

#### Scenario: With a screen reader

- **WHEN** a screen reader reaches the row
- **THEN** it SHALL read that the row copies the coordinates, and the coordinates
- **WHEN** the reader activates the row
- **THEN** it SHALL be told that they were copied

#### Scenario: Other places

- **WHEN** a reader opens a block or an area
- **THEN** no coordinates row is shown
