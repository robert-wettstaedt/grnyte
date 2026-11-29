# Spec Delta

## ADDED Requirements

### Requirement: A PowerSync write finishes once the device holds its result

In a build that runs PowerSync, a write the server applied SHALL report success only once the device's local data includes it, waiting at most 5 seconds. A write the server applied SHALL never be reported as failed because of this wait. Only applied writes sent to the write route wait.

#### Scenario: Creating a block

- **WHEN** a member adds a block and the app opens the new block's page
- **THEN** the page shows the block, and at no point states that the block was not found

#### Scenario: Editing a name

- **WHEN** a member renames an area and the form returns to the area's page
- **THEN** the page shows the new name, not the old one

#### Scenario: A confirm dialog

- **WHEN** a member confirms the deletion of their ascent in a dialog
- **THEN** the dialog shows its busy state until the ascent is gone from the device, then closes

#### Scenario: A slow sync

- **WHEN** a write was applied but the device has not received it 5 seconds later
- **THEN** the write reports success, the form goes on as after any successful save, and the screen shows the change once it arrives

#### Scenario: The connection drops after the answer

- **WHEN** the server applied a write and the sync connection is lost before the device received it
- **THEN** the write reports success within the bounded wait and no error is shown

#### Scenario: The sync connection is down

- **WHEN** the app server applies a write while the device's sync connection is not up
- **THEN** the write reports success at once, without waiting, and the screen shows the change once the connection returns

#### Scenario: A refused write

- **WHEN** the server refuses a write
- **THEN** the refusal reaches the form at once, without waiting on the sync

#### Scenario: A queued ascent

- **WHEN** a climber logs an ascent through the queue
- **THEN** it shows at once from the device, as before, and is not delayed by this wait
