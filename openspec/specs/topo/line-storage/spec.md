# topo/line-storage Specification

## Purpose

Which stored topo lines the apps draw and which lines the server accepts, so that one broken line never takes a topo away from its readers.

## Requirements

### Requirement: A line no photo can hold is left out

A stored line with a coordinate further than 100000 from zero SHALL be read as no line, on the web and in the native app. Every other line of
the topo SHALL be shown. Lines stored in photo pixels SHALL still be read.

#### Scenario: One huge number

- **WHEN** a topo has two lines and one of them holds a number of 40 digits
- **THEN** the topo SHALL show the other line and the app SHALL keep running

#### Scenario: A line in pixels

- **WHEN** a line was stored in the pixels of a large photo, such as `M8064,6048 L4000,300 Z`
- **THEN** it SHALL be read as before

### Requirement: The server refuses a line the apps cannot read

A save SHALL be refused when one of its lines holds text but cannot be read as a line, a huge number included. Nothing of that save SHALL be stored.

#### Scenario: A huge number is sent to the API

- **WHEN** a save holds a line with a number of 40 digits
- **THEN** the server SHALL refuse it and store no line

### Requirement: A line longer than any real one is left out

A stored line of more than 1,000 characters SHALL be read as no line, on the web and in the native app. Every other line of the topo SHALL be shown. A line of 1,000 characters SHALL still be read.

#### Scenario: One very long line

- **WHEN** a topo has two lines and one of them holds thousands of points
- **THEN** the topo SHALL show the other line and the app SHALL keep answering

#### Scenario: A line at the limit

- **WHEN** a line has exactly 1,000 characters
- **THEN** it SHALL be read as before

### Requirement: The server refuses a line over the length limit

A save SHALL be refused when one of its lines has more than 1,000 characters. Nothing of that save SHALL be stored.

#### Scenario: A very long line is sent to the API

- **WHEN** a save holds a readable line of more than 1,000 characters
- **THEN** the server SHALL refuse it and store no line

#### Scenario: Only spaces

- **WHEN** a save holds a line of nothing but spaces
- **THEN** the server SHALL refuse it, while an empty text SHALL be accepted as before
