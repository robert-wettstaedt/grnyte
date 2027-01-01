## ADDED Requirements

### Requirement: A refused edit opened before the server's copy arrives is sent when saved

An edit form opened with a refused edit while the device's row still holds the refused value SHALL, when its Save is
pressed, send every field the refused edit changed, checked against the value that edit had replaced. A value or
location the device has shown another value for since SHALL be checked against that one. Of a list, only the edit's own
additions and removals SHALL be taken back.

#### Scenario: Saved again while offline

- **WHEN** a maintainer's grade change was refused, the connection drops before the server's copy arrives, and they open the edit from the notice and save it
- **THEN** the grade change is queued and sent once the device is online

#### Scenario: A newer edit of another field is queued

- **WHEN** a maintainer's refused grade change is opened while their newer edit of the route's description is queued, and they save it
- **THEN** the grade change is sent, and the description is not

#### Scenario: A refused list

- **WHEN** a refused edit that added a tag and removed a climber is opened and saved offline
- **THEN** the save sends the tags and first ascensionists checked against the lists without the changes of that edit

#### Scenario: Someone else added a tag too

- **WHEN** a refused edit added a tag, and the device shows that tag and one another member added since
- **THEN** the save adds only the tag of the refused edit

#### Scenario: A refused location

- **WHEN** a refused pin is opened and saved offline
- **THEN** the save sends the pin with the location the edit had replaced

## MODIFIED Requirements

### Requirement: An uploaded edit waits for the server's copy before the entity is edited again

While online, once every queued edit of an entity has been sent, an edit form or topo editor opened for it before
the server's copy reaches the device SHALL say it is waiting for that copy and SHALL NOT save. A form already open
keeps its values, and stays open with its unsaved changes when another member's save reaches the device. A refused
edit opened from the notice SHALL change only what the refused edits changed. Once the
server's copy has arrived, it SHALL be checked against the values the device shows then.

#### Scenario: Editing again right after a refusal

- **WHEN** a maintainer's route edit was refused and another write of theirs is still waiting to upload
- **THEN** the route's edit form says it is waiting for the server's copy and offers no save, and once the server's copy arrives the form opens with the server's values

#### Scenario: Another member saves while a form is open

- **WHEN** a maintainer has unsaved changes to a route's grade and tags and another member renames the route
- **THEN** the form stays open with the maintainer's changes, and saving writes them and keeps the new name

#### Scenario: Saving a restored edit

- **WHEN** a maintainer opens a refused route edit from the notice once the server's copy has arrived, and saves it
- **THEN** the edit is checked against the server's values the device now shows, not against the values the refused edit started from

#### Scenario: A restored edit keeps the other member's changes

- **WHEN** a maintainer's offline grade change was refused because another member changed the grade and also fixed the name, and the maintainer opens it from the notice and saves
- **THEN** the form shows the fixed name and the offline grade, and the save changes only the grade
