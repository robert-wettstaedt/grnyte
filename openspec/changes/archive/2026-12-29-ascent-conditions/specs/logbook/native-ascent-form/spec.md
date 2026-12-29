# logbook/native-ascent-form Delta

## ADDED Requirements

### Requirement: The conditions of an ascent are typed in the reader's unit

Both ascent forms SHALL offer the temperature and the humidity as optional whole numbers, which can be typed, changed with minus and plus, and cleared. The temperature SHALL be shown and typed in the reader's unit, from -10 to 40 °C or from 14 to 104 °F, and stored in whole degrees Celsius. The humidity SHALL be 0 to 100 percent. The form SHALL hold only values in these ranges, except for a stored one that the reader does not touch.

#### Scenario: Logged with conditions

- **WHEN** a member types 12 °C and 45 % while the phone is offline and saves
- **THEN** the ascent shows both at once, and both reach the server once the phone is online

#### Scenario: Typed in Fahrenheit

- **WHEN** a reader who uses Fahrenheit types 60 and saves
- **THEN** the ascent is stored with 16 °C, and it reads 61 °F, because whole degrees Celsius are stored

#### Scenario: Minus or plus on an empty field

- **WHEN** a reader who uses Celsius presses plus on the empty temperature
- **THEN** it shows 18, one step above the middle of its range, and minus would have shown 14

#### Scenario: Left empty

- **WHEN** the member fills in neither
- **THEN** the ascent is saved without conditions, and no question is asked

#### Scenario: Zero

- **WHEN** the member types 0
- **THEN** the ascent has 0, not an empty value

#### Scenario: Refused ascent opened again

- **WHEN** the form opens with an ascent that the server refused
- **THEN** both fields have the values that were entered

## MODIFIED Requirements

### Requirement: A member logs an ascent on the device

The native app SHALL offer a form for a new ascent of a route at `/routes/<id>/ascents/add`, with the type, the grade, the rating, the date, the temperature, the humidity and the notes. Only the type and the date SHALL be required. The date SHALL start as today on the device's calendar and SHALL never be later than that. The route SHALL be named on the form with its grade in the reader's scale.

#### Scenario: Logged without a connection

- **WHEN** a member fills in the form while the phone is offline and saves
- **THEN** the form closes, the ascent is on the device at once, a message says that it is saved on this device, and it reaches the server once the phone is online

#### Scenario: Refused with a connection

- **WHEN** the server refuses the ascent while the form waits for its answer
- **THEN** the form stays with everything that was entered and says why

#### Scenario: Left while waiting for the server

- **WHEN** the member closes the form after Log was pressed and before the server has answered
- **THEN** the form closes without a question, the ascent stays logged, and a refusal that comes later shows as a notice

#### Scenario: Nothing but the type

- **WHEN** a member picks a type and saves
- **THEN** the ascent is logged with today's date and without a grade, a rating, conditions or notes

#### Scenario: Route made on the device

- **WHEN** the route itself has not been uploaded yet
- **THEN** its ascent can be logged, and both reach the server in order

### Requirement: An ascent is changed on the device

The native app SHALL offer a form at `/ascents/<id>/edit` with the ascent's type, grade, rating, date, temperature, humidity and notes, filled with what the device holds, and with the refused values where a refused edit of it is kept. Only the type and the date SHALL be required. The form SHALL look and work as the one that logs an ascent. The date SHALL never be later than today, or than the day the form already shows where that is later. A save SHALL leave the photos and the videos as they are, and every value that the reader did not change.

#### Scenario: Saved without a connection

- **WHEN** a climber changes the grade while the phone is offline and saves
- **THEN** the form closes, a message says that it is saved on this device, the row shows the new grade at once, and the grade reaches the server once the phone is online

#### Scenario: Values removed

- **WHEN** the climber clears the grade, the rating, the temperature, the humidity and the notes, and saves
- **THEN** the ascent has none of them

#### Scenario: Temperature outside the field's range

- **WHEN** an ascent is stored with 45 °C and the climber changes only its notes
- **THEN** the field shows 45, and the ascent keeps it

#### Scenario: Nothing changed

- **WHEN** the climber saves without having changed anything
- **THEN** the form closes and nothing is written

#### Scenario: Left with changes

- **WHEN** the climber closes the form after changing something
- **THEN** the app asks before the changes are discarded

#### Scenario: Ascent not uploaded yet

- **WHEN** an ascent that was logged offline is edited before it has uploaded
- **THEN** the change shows at once, and both reach the server in order
