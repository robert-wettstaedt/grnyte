# logbook/native-ascent-form Specification

## Purpose

Lets a member log an ascent of a route in the native app, with or without a connection, and never loses what they typed
when the server refuses it.

## Requirements

### Requirement: A member logs an ascent on the device

The native app SHALL offer a form for a new ascent of a route at `/routes/<id>/ascents/add`, with the type, the grade, the rating, the date and the notes. Only the type and the date SHALL be required. The date SHALL start as today on the device's calendar and SHALL never be later than that. The route SHALL be named on the form with its grade in the reader's scale.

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
- **THEN** the ascent is logged with today's date and without a grade, a rating or notes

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
- **THEN** the form says that it is unnamed, shows no badge and three empty stars, and a screen reader says that it is not rated yet

#### Scenario: Long name in large text

- **WHEN** the name does not fit on one line, or the text is large
- **THEN** the whole name shows, and the badge and the stars stay whole too
