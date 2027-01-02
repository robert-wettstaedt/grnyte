# Spec Delta

## ADDED Requirements

### Requirement: The native app sends a write that is not queued straight to the server

A write that `sync/offline-writes` does not keep on the device, such as one on a parking spot or a region's name, SHALL be sent to the app server at once, as the signed-in account, with the build's version and the app's language. It SHALL end saved, with the server's data; refused, with the server's message, its field and any conflicts; or with no connection. A token refused as expired SHALL be renewed once and the write sent again, and no write SHALL be sent with another account's token.

#### Scenario: A parking spot is deleted

- **WHEN** a maintainer with a connection deletes a parking spot in the native app
- **THEN** the server applies the deletion and the app learns it was saved, with the server's answer

#### Scenario: The server refuses

- **WHEN** the server refuses such a write with a message that names a field
- **THEN** the app learns the message and the field, and any conflicts sent with them

#### Scenario: The token expired

- **WHEN** such a write is sent after the access token expired
- **THEN** the app renews the token, sends the write again, and it is applied once

#### Scenario: The session is gone

- **WHEN** the server refuses the token again after the renewal because the session ended elsewhere
- **THEN** the write ends refused and the device is cleared as `A session ended elsewhere clears the device` says

### Requirement: A write that is not queued needs a connection

Without a connection, a write that is not queued SHALL end with "no connection" at once, without a request, and SHALL NOT be kept on the device or sent later. A write that got no answer while the device counts as online, a failure of the server, or a refusal whose message the app server did not write SHALL end refused with the general server error ("Something went wrong on our end").

#### Scenario: Airplane mode

- **WHEN** a person saves such a write in airplane mode
- **THEN** the answer is "no connection" within a moment, nothing is sent, and nothing is sent after the connection returns

#### Scenario: Too many writes

- **WHEN** the server refuses such a write for the account's write limit, with no message of its own
- **THEN** the write ends refused with the general server error, never with a status code as text

#### Scenario: The server does not answer

- **WHEN** the app server accepts the connection and never answers
- **THEN** the write ends after 15 seconds as refused with the general server error

### Requirement: A write made again after no answer applies once

When a write that is not queued got no answer, a server failure or a refused token, and the same write with the same args is made again within a minute, the native app SHALL send it under the same write id, so that the server applies it once.

#### Scenario: The answer was lost on the way

- **WHEN** a person adds a parking spot, the server saves it but its answer never arrives, and the person presses save again
- **THEN** one parking spot exists and the second press learns it was saved

#### Scenario: The answer was lost after a renewed token

- **WHEN** the token was refused and renewed, the write sent again was saved, and that answer never arrives
- **THEN** the same write made again is sent under the same write id and one row exists

#### Scenario: Another write in between

- **WHEN** a write got no answer and the person then makes a different write
- **THEN** the different write has a write id of its own

### Requirement: A saved write answers once the device holds it

A write that is not queued SHALL answer "saved" only once the device holds what the server committed for it, so that the next screen can read it, or after 5 seconds. While the sync is not connected it SHALL answer without that wait, and a sync error SHALL neither turn the saved write into a failure nor end the wait while the sync stays connected.

#### Scenario: Opening what was just added

- **WHEN** a write that adds a row answers saved and the app opens the row's page
- **THEN** the page reads the row from the device

#### Scenario: A sync error from before the write

- **WHEN** the sync is connected again but still reports the error of an earlier attempt, and the server saves the write
- **THEN** the write answers saved once the row has arrived, or after 5 seconds

#### Scenario: The sync goes down during the wait

- **WHEN** the server saved the write and the sync is no longer connected before it delivers the row
- **THEN** the write still answers saved

#### Scenario: The sync is slow

- **WHEN** the server saved the write and the sync delivers nothing for 5 seconds
- **THEN** the write answers saved after those 5 seconds

### Requirement: A form that is left still tells how its write ended

A form that sends a write that is not queued SHALL show the submit as pending until the answer. When the person has left the form before the answer, a refusal SHALL still be shown to them, as a dialog, and neither SHALL navigate. A save SHALL be confirmed with the "Saved" toast, whether the form is still open or not. Once the account's session on the device has ended, nothing SHALL be told of its writes.

#### Scenario: Refused after leaving

- **WHEN** a person saves, discards the form while the write is out, and the server then refuses it
- **THEN** a dialog says why it was not saved, on whatever signed-in screen the person is on

#### Scenario: Saved after leaving

- **WHEN** a person saves, discards the form while the write is out, and the server then saves it
- **THEN** a toast says "Saved" and the person stays where they are

#### Scenario: Saved under the discard question

- **WHEN** a person saves, starts to leave so that the discard question opens, the server saves the write, and the person discards
- **THEN** the "Saved" toast has told them that the write is on the server

#### Scenario: Signed out while the write is out

- **WHEN** a person saves, signs out while the write is out, and the write is then refused or gets no answer
- **THEN** no dialog and no toast appear, on the sign-in page or for the next account
