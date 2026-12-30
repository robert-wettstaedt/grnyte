## ADDED Requirements

### Requirement: The native app follows the system's network state

When the system reports that the network went, came back or changed its kind, the native app SHALL connect the sync anew at once and SHALL give up the requests in flight, which keeps their writes queued. While the system reports no internet and the sync is not connected, the app SHALL count as offline. A report that changes nothing SHALL NOT interrupt the sync. The sync's requests after a change SHALL NOT wait on a connection from before it.

#### Scenario: The network goes

- **WHEN** the device goes offline while the app is open, also when its session has expired
- **THEN** the app shows its offline state within about 2 seconds, without waiting for a request to run out

#### Scenario: The network comes back

- **WHEN** a climber logged an ascent offline and the network comes back
- **THEN** the sync opens a new stream, the ascent uploads, and its "Not uploaded yet" mark goes within seconds

#### Scenario: The network comes back after more than an hour

- **WHEN** the session expired while the device was offline and a renewal failed a moment before the network comes back
- **THEN** the session is renewed without waiting for the auth client's pause between failed renewals, and the sync goes on as above

#### Scenario: The network goes during an upload

- **WHEN** the network goes while a write is on its way and comes back a moment later
- **THEN** the write stays queued, is sent again on a new connection, and is stored once

#### Scenario: Only the signal strength changes

- **WHEN** the system reports the same network again
- **THEN** the running sync goes on undisturbed

### Requirement: An upload that is not confirmed connects the sync anew

When the last queued write was uploaded and the sync has neither completed nor received data within about 10 seconds, the native app SHALL connect the sync anew, once for that upload.

#### Scenario: The stream is dead without a network change

- **WHEN** an upload succeeds while the open stream no longer delivers anything
- **THEN** the sync connects anew after about 10 seconds and the row loses its "Not uploaded yet" mark

#### Scenario: Confirmed in time

- **WHEN** the sync completes after the upload within that time
- **THEN** the sync stays connected as it is

#### Scenario: A long download

- **WHEN** an upload ends while the sync downloads for longer than that time
- **THEN** the download goes on
