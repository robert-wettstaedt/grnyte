# Spec Delta

## ADDED Requirements

### Requirement: A refused ascent opens from its notice

The notice of a refused new ascent SHALL offer "Open" while its route is on the device, and the notice of a refused edit while its ascent is. Open SHALL show the ascent's form over the current page, filled with the refused values. The notice SHALL be away while the form is open. A notice whose route or ascent is gone, and one of another kind of write, SHALL NOT offer Open.

#### Scenario: New ascent refused

- **WHEN** an ascent logged offline was refused and the climber presses "Open" on its notice
- **THEN** the form for a new ascent of that route opens with the type, the grade, the rating, the date and the notes that were entered

#### Scenario: Edit refused

- **WHEN** two offline edits of one ascent were refused and the climber presses "Open"
- **THEN** the form for editing that ascent opens with what both edits changed, and every other field as it is on the device

#### Scenario: Route is gone

- **WHEN** the route of the refused ascent was deleted meanwhile
- **THEN** the notice has no "Open", and the notes can still be shared

#### Scenario: Normal new ascent

- **WHEN** a refused ascent of a route is kept and the climber logs another one from the route's page
- **THEN** that form starts empty, and the notice stays

### Requirement: "Edit" opens the refused edit

While a refused edit of an ascent is kept, "Edit" on the ascent's row SHALL open the form with the refused values, as Open on the notice does.

#### Scenario: Edit on the row

- **WHEN** an ascent's edit was refused and the climber presses "Edit" on its row
- **THEN** the form shows the refused values, and saving it clears the notice

#### Scenario: Edit right after Discard

- **WHEN** the climber discards the refused edit and presses "Edit" while the Undo is still offered
- **THEN** the form shows the ascent as it is on the device

### Requirement: A reopened form says why it was refused

A form opened with a refused ascent SHALL say why it was refused: at the field, where the server named one that the form has; as the choice between both versions, where someone else changed the field; and otherwise in the line above the fields. It SHALL NOT open a dialog by itself.

#### Scenario: The server failed

- **WHEN** a climber opens an ascent that was refused because the server failed on it
- **THEN** the line above the fields says so, and no dialog opens

#### Scenario: Someone else changed the grade

- **WHEN** a climber opens an edit whose grade a region admin changed first
- **THEN** the line says that a field was changed while the climber was offline, and the grade offers both versions with their own selected

#### Scenario: A field was refused

- **WHEN** a climber opens an ascent whose rating the server refused
- **THEN** the rating says what is wrong with it, no dialog opens on either system, and the mark goes when the rating is changed

### Requirement: Saving a reopened ascent settles its notice

Saving a reopened new ascent SHALL make one ascent, and SHALL then send what waited behind it. Once the save is stored and not refused, the notice SHALL be gone when the form has closed. While the open form shows a new refusal, the notice SHALL be kept.

#### Scenario: Saved again

- **WHEN** the climber corrects a refused ascent and saves it
- **THEN** the route has that ascent once, and no notice shows

#### Scenario: Saved again without a connection

- **WHEN** the climber saves the reopened form while offline
- **THEN** the form closes, a message says that it is saved on this device, and the notice is gone

#### Scenario: Refused once more

- **WHEN** the server refuses the save while the form waits for it, and the climber then leaves the form
- **THEN** the notice is back with the values it had

### Requirement: Leaving a reopened form keeps the notice

A form opened with a refused ascent and left without saving SHALL leave the refusal and its notice as they were. It SHALL ask before it is left only when something was changed since it opened.

#### Scenario: Looked at only

- **WHEN** the climber opens a refused ascent and closes the form without a change
- **THEN** no question is asked, and the notice is back

#### Scenario: Changed and left

- **WHEN** the climber opens a refused ascent, changes the grade and closes the form
- **THEN** the app asks first, and after "Discard changes" the notice is back with the refused values

## MODIFIED Requirements

### Requirement: An ascent is changed on the device

The native app SHALL offer a form at `/ascents/<id>/edit` with the ascent's type, grade, rating, date and notes, filled with what the device holds, and with the refused values where a refused edit of it is kept. Only the type and the date SHALL be required. The form SHALL look and work as the one that logs an ascent. The date SHALL never be later than today, or than the day the form already shows where that is later. A save SHALL leave the temperature, the humidity, the photos and the videos as they are.

#### Scenario: Saved without a connection

- **WHEN** a climber changes the grade while the phone is offline and saves
- **THEN** the form closes, a message says that it is saved on this device, the row shows the new grade at once, and the grade reaches the server once the phone is online

#### Scenario: Values removed

- **WHEN** the climber clears the grade, the rating and the notes, and saves
- **THEN** the ascent has none of them

#### Scenario: Nothing changed

- **WHEN** the climber saves without having changed anything
- **THEN** the form closes and nothing is written

#### Scenario: Left with changes

- **WHEN** the climber closes the form after changing something
- **THEN** the app asks before the changes are discarded

#### Scenario: Ascent not uploaded yet

- **WHEN** an ascent that was logged offline is edited before it has uploaded
- **THEN** the change shows at once, and both reach the server in order
