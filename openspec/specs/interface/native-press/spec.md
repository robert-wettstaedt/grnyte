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

### Requirement: A button answers every press the same way

Every button, chip, photo and avatar that can be pressed SHALL show the system's press effect, also on the shortest tap: on Android a ripple in its own shape, on iPhone it SHALL dim without a fade once it is a press, shrink a little, and come back after the finger has gone, or show the effect of the glass it is made of. With reduced motion it SHALL only dim, and so SHALL an emoji in the full list.

#### Scenario: A quick tap

- **WHEN** a person taps a button for a moment
- **THEN** the button shows the effect, and it ends by itself

#### Scenario: A button in a row

- **WHEN** a person taps a button, a photo or an avatar in a row that opens
- **THEN** the button shows the effect, and the row does not

#### Scenario: A scroll

- **WHEN** a finger lands on a photo in a list and moves on at once to scroll
- **THEN** the photo does not show the effect

#### Scenario: A control that answers by itself

- **WHEN** a person taps a bar of the grade chart or the handle of a sheet
- **THEN** the bar is selected or the sheet moves, without another effect
