## MODIFIED Requirements

### Requirement: An Undo stays until it is used or closed

In the native app, an Undo SHALL stay offered until it is used, closed or replaced by a newer Undo, or until a time that its caller sets because the server stops accepting it or because the toast would cover the next step of the same work. Any other toast SHALL cover it for its own time only, and the Undo SHALL then show again. Whatever waits for an Undo's toast to close SHALL happen when it closes, not while it is covered.

#### Scenario: Saved while an Undo is open

- **WHEN** a maintainer deletes a block and then saves another change
- **THEN** "Saved" shows for its time, and the block's toast with its Undo is back after it

#### Scenario: Moving one place after another

- **WHEN** a maintainer moves a block and opens the move of the next one
- **THEN** the first move's Undo goes after 10 seconds, or later where the system asks for more time, and no longer covers the button
