# interface/native-press Specification

## ADDED Requirements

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
