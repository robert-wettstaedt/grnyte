# native-toasts Specification

## Purpose

Decides which toast the native app shows when several want the screen, so that an error is read and an Undo can still be reached.

## Requirements

### Requirement: The native app shows one toast at a time

The native app SHALL show at most one toast, and a new toast SHALL replace the one on screen. This narrows, for the native app, every requirement that offers an Undo while its toast is open: of two deletes in a row, only the last one can be undone from its toast.

#### Scenario: Two deletes in a row

- **WHEN** a maintainer deletes a block and then its sector in the native app
- **THEN** only the sector's toast is on screen, its Undo restores the sector, and the block's Undo is gone

#### Scenario: A discarded edit and another Undo

- **WHEN** a maintainer discards a refused edit and a newer Undo replaces its Undo
- **THEN** the edit is deleted, as when its toast is closed

### Requirement: An Undo stays until it is used or closed

In the native app, an Undo SHALL stay offered until it is used, closed or replaced by a newer Undo, or until a time that its caller sets because the server stops accepting it or because the toast would cover the next step of the same work. Any other toast SHALL cover it for its own time only, and the Undo SHALL then show again. Whatever waits for an Undo's toast to close SHALL happen when it closes, not while it is covered.

#### Scenario: Saved while an Undo is open

- **WHEN** a maintainer deletes a block and then saves another change
- **THEN** "Saved" shows for its time, and the block's toast with its Undo is back after it

#### Scenario: Moving one place after another

- **WHEN** a maintainer moves a block and opens the move of the next one
- **THEN** the first move's Undo goes after 10 seconds, or later where the system asks for more time, and no longer covers the button

### Requirement: An error toast is not hidden by a later toast

In the native app, an error toast SHALL stay for its full time or until it is closed, unless a newer error or a toast that offers Undo replaces it. Any other later toast SHALL wait behind it, the newest one only, and then show for its full time. A toast that offers Undo SHALL never wait, so that its Undo is always seen. What waits SHALL be dropped when the error is replaced, except an Undo.

#### Scenario: Saved right after a failure

- **WHEN** a change fails and another one is saved a moment later
- **THEN** the failure stays for its 8 seconds, and "Saved" shows after it

#### Scenario: A delete right after a failure

- **WHEN** an error is on screen and a maintainer deletes a block
- **THEN** the block's toast with its Undo replaces the error at once

### Requirement: A running Undo on Android leaves the snackbar

On Android the snackbar SHALL close as soon as its Undo is tapped, without showing it as pending. This is the exception, for Android, to every requirement that shows a tapped Undo as pending. On iOS the Undo SHALL show as pending until it is done. On both, an Undo that fails while it runs SHALL be reported in a toast of its own. A queued Undo that the server refuses later SHALL be reported by the notice for refused changes and not by a toast.

#### Scenario: Undo fails on Android

- **WHEN** a person taps Undo in the snackbar and it fails at once
- **THEN** the snackbar is gone at once, and an error toast follows
