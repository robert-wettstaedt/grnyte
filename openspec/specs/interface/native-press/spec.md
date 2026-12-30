# interface/native-press Specification

## Purpose

Shows a person at once that a row or a link took their tap, the same way on every screen of the native app and as the system's own rows do.

## Requirements

### Requirement: A row answers every press the same way

Every row and every link on a line of its own SHALL show the system's press effect: on Android a ripple in the color of the text, clipped to the row's corners, and on iPhone a ground behind the content that is there at once and fades out after the finger has gone. A tap that is shorter than the effect SHALL show it too. With reduced motion the ground SHALL still fade, because nothing moves, and the ripple SHALL follow the system.

#### Scenario: A quick tap

- **WHEN** a person taps a row for a moment
- **THEN** the row shows the effect, and it ends by itself

#### Scenario: A row that opens in place

- **WHEN** a person taps a row that opens for its note
- **THEN** the effect shows while the row starts to open

### Requirement: Only what is pressed lights up

A scroll that starts on a row SHALL NOT light it up. A press on a link or a button inside a row SHALL NOT light up the row.

#### Scenario: A scroll

- **WHEN** a finger lands on a row and moves on at once to scroll
- **THEN** no row shows the effect

#### Scenario: A name in a row

- **WHEN** a person taps the name of a climber in the row of an ascent
- **THEN** the name shows the effect, and the row does not
