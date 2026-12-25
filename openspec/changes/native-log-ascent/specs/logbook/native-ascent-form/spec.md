# Native ascent form

## ADDED Requirements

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
