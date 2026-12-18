# Spec Delta

## MODIFIED Requirements

### Requirement: Forms, creates and deletes wait for the server

Submitting a form, creating an entity or deleting one SHALL wait for the server's answer before
leaving the screen or confirming, and SHALL show the submit as pending meanwhile. A write that
`sync/offline-writes` keeps on the device waits only as that spec's "A form waits briefly for the
server when online" says: offline, or when no answer arrives in time, it finishes without the server
and is marked until the server confirms it.

#### Scenario: Saving an edit

- **WHEN** a region admin renames the region
- **THEN** the save button shows pending until the server answers, then the screen exits to the
  region

#### Scenario: Creating a route

- **WHEN** a person adds a route without photos while offline
- **THEN** the screen leaves for the new route's page under its device id, and the route is marked
  as not uploaded until the server confirms it

### Requirement: Deletes can be undone

A delete SHALL offer an undo, and undoing SHALL restore the entity as it was. A delete that
removes stored media for good has none: an ascent deleted from its row (`ascents.delete`, online and
offline), a topo, a photo or a video; a removal under
`moderation/removal-decisions` keeps the undo that spec gives it. A delete offers it
once the server has confirmed, except a delete the device keeps (`sync/offline-writes`) that finishes
offline or without an answer in time: that one offers it at once, before the server confirms.

#### Scenario: Undoing a route delete

- **WHEN** a person deletes a route and taps undo in the toast
- **THEN** the route comes back with its grade, tags and first ascensionists

### Requirement: Writes are refused while disconnected

While the app has no connection to the sync server, a write SHALL be refused before it is applied,
and SHALL NOT be queued or applied later. The one exception is a write that `sync/offline-writes`
keeps on the device: it is applied locally at once and sent once the device is back online.

#### Scenario: Tapping a toggle offline

- **WHEN** a person changes a photo's visibility while the app shows that it is offline
- **THEN** the control does not change and a toast says they are offline

#### Scenario: Submitting a form offline

- **WHEN** a person submits a form that is not kept on the device while offline
- **THEN** the offline state covers the form, the typed values are still there when the connection
  returns, and nothing is written

#### Scenario: Logging an ascent offline in a PowerSync build

- **WHEN** a climber logs an ascent while offline
- **THEN** the form finishes, the ascent shows as not uploaded yet, and it is sent once the device is back online

### Requirement: Writes need a signed-in session

The write endpoint SHALL reject a request without a valid session token. The client SHALL ask for a
new token once and send the write again under the same write id; if that is refused too, it SHALL
report the write as failed, as it reports any refused write, and SHALL NOT apply it later. A write
kept on the device follows `sync/offline-writes` instead: it stays queued while the token is renewed
and is sent after, and it is removed with the device's data when the session has ended.

#### Scenario: An expired token

- **WHEN** a write arrives with an expired token
- **THEN** the server answers unauthorized, and the client asks for a new token instead of dropping
  the write

#### Scenario: A PowerSync build cannot renew the token

- **WHEN** a person changes a photo's visibility and the write is refused as unauthorized again
  after a new token was asked for
- **THEN** the control returns to its previous state, a toast reports the failure, and the write is
  not applied after the next sign-in
