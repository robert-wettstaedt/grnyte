## ADDED Requirements

### Requirement: An Undo sends every write the dropped row carried

When the device decided to send nothing for a row made offline and the person then taps Undo, the device SHALL send the row's create and then every other write queued on that row or on a row made under it, in the order they were made. Each SHALL apply once. Unless one is refused, the server SHALL end with what the device shows. A child deleted before its parent SHALL end deleted: its create and its delete are both sent.

#### Scenario: Edited, deleted, undone

- **WHEN** a maintainer adds route "Karma" offline, renames it to "Karma neu", deletes it, the device decides to send nothing, and the maintainer taps Undo
- **THEN** the server gets the route and then the rename, and ends with "Karma neu"

#### Scenario: Moved, saved and drawn

- **WHEN** a maintainer adds a route offline, moves it to another block, saves it as a favorite and draws its line on a topo, deletes it, and taps Undo after the device decided to send nothing
- **THEN** the server ends with the route on the other block, saved, with its line

#### Scenario: Edited again between two deletes

- **WHEN** a maintainer deletes an edited offline route, taps Undo, edits it again and deletes it again, all of it unsent, and then taps Undo
- **THEN** the server gets the route once and both edits in their order

#### Scenario: A block deleted before its sector

- **WHEN** a maintainer adds a sector offline with two blocks, deletes one block, then deletes the sector, and taps the sector's Undo after the device decided to send nothing
- **THEN** the server ends with the sector and the remaining block, and the deleted block is not on it

#### Scenario: Undo refused

- **WHEN** the server refuses the route an Undo sends again
- **THEN** its edits are refused with it, unsent, and one notice names the route and counts them

#### Scenario: Only the block of a deleted sector undone

- **WHEN** a maintainer adds a sector with a block offline, renames the block, deletes the block, then the sector, and taps only the block's Undo
- **THEN** the server refuses the block, because its sector is gone, and one notice names the block and counts the rename

#### Scenario: Undo interrupted

- **WHEN** an Undo sends a sector again, the server refuses a block in it, and the connection drops before the rest is sent
- **THEN** the next try refuses the block's routes unsent under the block's notice, and sends the writes that do not depend on the block

### Requirement: A refusal survives the app closing

When the server has refused a queued write and the device has stored the refusal, the device SHALL NOT send that write again, also when the app closed before the device finished with it. The refusal SHALL keep its message and its notice. A refusal that was dismissed SHALL stay dismissed. A write queued after the refusal SHALL be sent.

#### Scenario: The app closes right after the refusal

- **WHEN** the server refuses an offline edit, move, merge, reorder or restore, the app closes at that moment, and the person opens it again
- **THEN** the notice shows the refusal with its message, and the write is not sent again

#### Scenario: Dismissed before the retry

- **WHEN** the app closed right after a refusal and the person dismisses the notice before the device is online again
- **THEN** the write is not sent, and the notice does not come back

#### Scenario: Corrected before the retry

- **WHEN** the app closed right after a refused edit and the person saves a corrected edit from the notice
- **THEN** the corrected edit is sent, and the refused one is not

#### Scenario: A refused Undo cut short

- **WHEN** the server refuses the create an Undo sends and the app closes before the writes dropped with it are handled
- **THEN** on the next start they are refused under that notice, and none of them is sent

### Requirement: A write on several rows is not lost with one of them

When a queued move, merge, reorder or line save names a row made offline and changes a row that stays, and the person then deletes the new row, the device SHALL still send that write. An Undo SHALL NOT send an older write over a newer one on a row the Undo is not about.

#### Scenario: A new and an old block moved together

- **WHEN** a maintainer moves a new and an uploaded block together to another sector offline, deletes the new block, and comes back online
- **THEN** the server ends with the uploaded block in the other sector and without the new one

#### Scenario: A new block moved out of a new sector

- **WHEN** a maintainer adds a sector and a block in it offline, moves the block to an uploaded sector, deletes the new sector, and comes back online
- **THEN** the server ends with the block in the uploaded sector and without the new sector

#### Scenario: Moved between an Undo and a second delete

- **WHEN** a maintainer undoes the delete of an unsent sector, moves its block and an uploaded block together to another sector offline, and deletes the new sector again
- **THEN** the server ends with both blocks in the other sector

#### Scenario: The old route moved back before the Undo

- **WHEN** a maintainer moves a new and an uploaded route together offline, moves the uploaded one back, deletes the new one, and taps Undo once online
- **THEN** the uploaded route stays where the device shows it, and the new route is on the block it was moved to

## MODIFIED Requirements

### Requirement: A row deleted before its create uploads never reaches the server

When a queued delete removes a row whose queued create was never tried, and no other queued create refers to that row, the device SHALL send neither, nor any queued write that refers to the row, and no one SHALL be notified. When the row is an area, block or route whose offline-made children's creates were never tried either, the device SHALL send none of the subtree. A create tried once, answered or not, SHALL be sent with its delete. Undo SHALL bring the row back, also after the decision, and what was dropped with it is then sent, also the create and the delete of a child deleted before it or after the Undo. When a queued move, merge, reorder or line save names the row or one made under it and changes any other row than the deleted one, the device SHALL send everything in order, the delete last, instead of dropping it. Other writes SHALL be sent in order.

#### Scenario: Written and deleted offline

- **WHEN** a member comments offline, deletes the comment, and comes back online
- **THEN** nothing is sent for it, the server holds no such comment, and the card's author is not notified

#### Scenario: Sent without an answer, then deleted

- **WHEN** a member's queued comment is sent but its answer is lost, the member deletes it before the device sends it again, and the device comes back online
- **THEN** the comment and the delete are both sent, and the server ends with the comment deleted

#### Scenario: Undo after the decision

- **WHEN** a member comments offline, deletes the comment, the device decides not to send it, and the member then taps Undo
- **THEN** the comment shows again and reaches the server once when the device is online

#### Scenario: Decision kept across a held write

- **WHEN** a member comments offline and deletes it, behind a write the server fails on, and the app reloads before that write is sent again
- **THEN** neither the comment nor its delete is ever sent, and no refusal shows for it

#### Scenario: Deleted and undone offline

- **WHEN** a member comments offline, deletes the comment, taps Undo, and comes back online
- **THEN** the comment reaches the server once, the card's author is notified once, and nothing about the delete is sent

#### Scenario: With an answer waiting

- **WHEN** a member comments offline, answers it, deletes the first comment, and comes back online
- **THEN** both are sent, the delete is sent after them, and the thread shows the answer under the "Deleted by its author" placeholder

#### Scenario: Deleted after it uploaded

- **WHEN** a member's comment uploaded while online, and they delete it while offline
- **THEN** the delete is sent once the device is online, as any queued write

#### Scenario: A sector deleted offline with its blocks

- **WHEN** a maintainer adds a sector offline with two blocks and a route, then deletes the sector, and comes back online
- **THEN** nothing of the sector, its blocks or the route is sent, and the server holds none of them

#### Scenario: Undo brings the subtree back

- **WHEN** a maintainer adds a sector offline with a block, deletes the sector, and taps Undo
- **THEN** the sector and its block show again, and once online both reach the server once

#### Scenario: One child was already tried

- **WHEN** a maintainer's offline block was sent without an answer, and the maintainer then deletes its offline sector
- **THEN** the sector, the block and the delete are all sent, and the server ends with the sector deleted
