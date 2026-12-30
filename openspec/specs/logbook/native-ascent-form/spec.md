# logbook/native-ascent-form Specification

## Purpose

Lets a member log an ascent of a route in the native app, with or without a connection, and never loses what they typed
when the server refuses it.

## Requirements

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

### Requirement: The notes are typed on a page of their own

The form SHALL show the notes as a row with the start of their text, which opens a page for typing. That page SHALL hand its text to the form only when the member confirms it. The form SHALL be saved from its first page, with or without notes.

#### Scenario: Notes typed

- **WHEN** the member types notes on their page and confirms them
- **THEN** no question is asked, the form still holds everything else, and the row shows the start of the notes

#### Scenario: Notes page left without confirming

- **WHEN** the member changes the notes and leaves their page any other way
- **THEN** the app asks before the changes are discarded, and the form keeps the notes it had

#### Scenario: Notes page left unchanged

- **WHEN** the member leaves the notes page without having changed the text
- **THEN** no question is asked

#### Scenario: Notes changed

- **WHEN** the member opens the notes again
- **THEN** the page shows the whole text as it was confirmed

#### Scenario: Form left with notes

- **WHEN** the member closes the form after typing notes
- **THEN** the app asks before they are discarded

### Requirement: One form makes one ascent

A form SHALL log at most one ascent, however often it is saved.

#### Scenario: Saved twice

- **WHEN** the member presses Save again before the form has closed
- **THEN** one ascent is logged

### Requirement: The form opens only for a route on the device

The form SHALL show its fields only for a route that is on the device, which holds the routes the reader may log ascents of. Otherwise it SHALL say that the route was not found and offer the way out. While routes may still arrive in the first sync it SHALL NOT claim that the route is missing.

#### Scenario: Route is not there

- **WHEN** the page opens for a route that does not exist or belongs to a region the reader is not in, on a device that has synced
- **THEN** it says that the route was not found

#### Scenario: First sync still running

- **WHEN** the page opens for an existing route before the routes have arrived
- **THEN** it shows that it is loading, and the fields once the route is there

#### Scenario: Route goes away while the form is open

- **WHEN** the route is deleted by someone else while the member is typing, and the member then saves
- **THEN** the form keeps what was typed and says that the route was not found

#### Scenario: Route uploads while the form is open

- **WHEN** a route made on this device reaches the server while the form for it is open, and the member then saves
- **THEN** the ascent is logged on that route

### Requirement: The form shows the route as it looks elsewhere

Above its fields the form SHALL show the route's name, its grade as the badge and its rating as stars. They SHALL stand in one card, the badge and the stars at its end, or below the name in large text. The name SHALL NOT be cut. A screen reader SHALL say the name, the grade and the rating once, as one element. The card SHALL NOT react to a tap and SHALL NOT show a sign of one, such as an arrow.

#### Scenario: Graded and rated route

- **WHEN** a member opens the form for a route named Karma with the grade 8A and two stars
- **THEN** the name, the badge with 8A and two of three stars stand above the fields, and a screen reader says "Karma, 8A, 2 of 3 stars"

#### Scenario: Nothing known about the route

- **WHEN** the route has no name, no grade and no rating
- **THEN** the form says that it is unnamed, shows a grey badge with a dash and three empty stars, and a screen reader says that it has no grade and is not rated yet

#### Scenario: Long name in large text

- **WHEN** the name does not fit on one line, or the text is large
- **THEN** the whole name shows, and the badge and the stars stay whole too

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

### Requirement: An edited ascent keeps what someone else changed

A save SHALL write only the changed fields, and each only while the server still holds the value that the reader saw. Otherwise the form SHALL stay open with everything that was entered, say above its fields that something was changed meanwhile, and offer the choice between both versions right below each such field, with who changed it and when. The route SHALL stay named above the fields as long as it is on the device.

#### Scenario: Another field

- **WHEN** a region admin changes the notes while the climber changes the grade, and both save
- **THEN** the ascent has both changes

#### Scenario: The same field

- **WHEN** the grade was changed on another device since the form opened, and the climber saves another grade
- **THEN** the form shows both grades to choose from, and saving after the choice succeeds

### Requirement: The edit form opens only for an ascent the reader may change

The form SHALL open for the climber who logged the ascent and for an admin of its region. Otherwise it SHALL say why there is no form and offer only the way out. While ascents may still arrive in the first sync it SHALL NOT claim that the ascent is missing.

#### Scenario: Someone else's ascent

- **WHEN** a member without admin rights opens the address of another climber's ascent
- **THEN** the page says that only the person who logged it or a region admin can change it

#### Scenario: Ascent is not there

- **WHEN** the page opens for an ascent that is not on the device after the region's activity has synced
- **THEN** it says that the ascent was not found

#### Scenario: Ascent goes away while the form is open

- **WHEN** the ascent is deleted elsewhere while the form is open, and the climber saves
- **THEN** the form keeps what was typed and says that the ascent was not found, and nothing is written

### Requirement: The edit form opens from the ascent's row

"Edit" on an open ascent row SHALL open the form over the page, and closing it SHALL lead back to that page with the row as it was.

#### Scenario: Opened and saved

- **WHEN** the climber presses "Edit" in a route's list, changes the type and saves
- **THEN** the list is back with the row still open, and it shows the new type

#### Scenario: Pressed twice

- **WHEN** "Edit" is pressed twice in quick succession
- **THEN** one form opens

### Requirement: A refused ascent opens from its notice

The notice of a refused new ascent SHALL offer "Open" while its route is on the device, and the notice of a refused edit while its ascent is. Open SHALL show the ascent's form over the current page, filled with the refused values. The notice SHALL be away while the form is open. A notice whose route or ascent is gone, and one of an edit that was refused because the climber may not make it, SHALL NOT offer Open.

#### Scenario: New ascent refused

- **WHEN** an ascent logged offline was refused and the climber presses "Open" on its notice
- **THEN** the form for a new ascent of that route opens with the type, the grade, the rating, the date and the notes that were entered

#### Scenario: Edit refused

- **WHEN** two offline edits of one ascent were refused and the climber presses "Open"
- **THEN** the form for editing that ascent opens with what both edits changed, and every other field as it is on the device

#### Scenario: Route is gone

- **WHEN** the route of the refused ascent was deleted meanwhile
- **THEN** the notice has no "Open", and the notes can still be copied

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
