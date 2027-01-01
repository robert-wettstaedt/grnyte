# Spec Delta

## MODIFIED Requirements

### Requirement: An uploaded edit waits for the server's copy before the entity is edited again

While online, once every queued edit of an entity has been sent and the server refused one of them, an edit form or
topo editor opened for it before the server's copy reaches the device SHALL say it is waiting for that copy and SHALL
NOT save. When the server accepted them all, the native app's edit forms and "Move on the map" SHALL open at once with
the values on the device; the web app's edit forms and topo editor SHALL wait as after a refusal. A form already open
keeps its values, and stays open with its unsaved changes when another member's save reaches the device. A refused
edit opened from the notice SHALL change only what the refused edits changed. Once the
server's copy has arrived, it SHALL be checked against the values the device shows then.

#### Scenario: Editing again right after a refusal

- **WHEN** a maintainer's route edit was refused and another write of theirs is still waiting to upload
- **THEN** the route's edit form says it is waiting for the server's copy and offers no save, and once the server's copy arrives the form opens with the server's values

#### Scenario: Editing again right after an accepted save

- **WHEN** a maintainer saves a route in the native app, the server accepts it, and they open its edit form before the server's copy has synced
- **THEN** the form opens at once with the values they saved, and saving another change is accepted

#### Scenario: A new ascent that was just accepted

- **WHEN** a climber logs an ascent in the native app, the server accepts it, and they open its edit form before it has synced
- **THEN** the form opens at once with what they logged

#### Scenario: A refused create that is saved again

- **WHEN** an ascent logged and edited in the native app was refused, and is accepted when it is saved again
- **THEN** its edit form opens at once

#### Scenario: An accepted save behind a refused one

- **WHEN** the native app's first edit of a route was refused, a second one made afterwards was accepted, and the server's copy has not synced
- **THEN** the route's edit form waits, because the device still shows the refused values

#### Scenario: A refusal the server's copy has settled

- **WHEN** the server's copy arrived after a refused edit, and a later edit of the same route in the native app is accepted
- **THEN** the route's edit form opens at once again

#### Scenario: The app restarts after a refusal

- **WHEN** the native app is closed after a refused edit and opened again before the server's copy has synced
- **THEN** the edit form still waits

#### Scenario: Another member saves while a form is open

- **WHEN** a maintainer has unsaved changes to a route's grade and tags and another member renames the route
- **THEN** the form stays open with the maintainer's changes, and saving writes them and keeps the new name

#### Scenario: Saving a restored edit

- **WHEN** a maintainer opens a refused route edit from the notice once the server's copy has arrived, and saves it
- **THEN** the edit is checked against the server's values the device now shows, not against the values the refused edit started from

#### Scenario: A restored edit keeps the other member's changes

- **WHEN** a maintainer's offline grade change was refused because another member changed the grade and also fixed the name, and the maintainer opens it from the notice and saves
- **THEN** the form shows the fixed name and the offline grade, and the save changes only the grade
