# Spec Delta

## ADDED Requirements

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
