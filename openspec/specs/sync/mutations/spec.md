# sync/mutations Specification

## Purpose

Defines how a write behaves for the person making it, on every client, and what the server
guarantees about every write: who may make it, that it happens once, and what it reveals when it
is refused.

## Requirements

### Requirement: Toggles apply instantly

A toggle (saving a favorite, reacting, changing a file's visibility, a setting) SHALL show its new
state in the same frame as the tap, before the server has answered, in either build.

#### Scenario: Saving a favorite

- **WHEN** a person taps the favorite button on a route
- **THEN** the button shows the saved state immediately and the save count includes it

#### Scenario: The server's row arrives

- **WHEN** the server confirms a saved favorite
- **THEN** the count stays the same, never counting the save twice

#### Scenario: Reacting

- **WHEN** a person taps an emoji on a card or a comment, in either build, or taps another emoji while holding one, or taps the one they hold
- **THEN** the chips show their emoji added, moved or cleared before the server has answered, with the counts and the reactor names to match, and stay so when the read catches up

### Requirement: A refused toggle reverts and explains

When the server refuses a toggle, the system SHALL return it to its previous state and SHALL tell
the person why in a toast. An emoji reaction is the exception: a refused one SHALL return to its
previous state without a toast, since the bar then shows exactly what it showed before the tap.

#### Scenario: Losing access while tapping

- **WHEN** a person taps favorite on a route in a region they were just removed from
- **THEN** the button returns to unsaved and a toast says the route was not found

#### Scenario: A refused emoji

- **WHEN** the server refuses a person's emoji on a card or a comment
- **THEN** the chips show what they showed before the tap, and no toast appears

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

### Requirement: A refused form keeps what was typed

When the server refuses a form, the form SHALL stay open with every value the person entered, and
SHALL show the reason on the field it concerns, or at the top of the form when it concerns no
single field.

#### Scenario: A duplicate name

- **WHEN** a person renames a route to the name of another route on the same block and saves
- **THEN** the form stays open, the name field shows that the name exists, and every other field
  keeps its value

#### Scenario: Stale lists

- **WHEN** a person adds a tag to a route and saves, after another member removed a different tag from it since the form loaded
- **THEN** the save is not refused, and the route has the added tag and lacks the removed one

#### Scenario: A field changed elsewhere

- **WHEN** a person changes a route's name and saves, after another member changed that name since the form loaded
- **THEN** the form stays open with every typed value, and the name field shows the conflict, and nothing is saved

### Requirement: Saving a form never drops what it did not show

Saving a form SHALL write every field the form holds, including fields kept outside text inputs
(grade, rating, tags, first ascensionists, pins), and SHALL never clear a value the person did not
change.

#### Scenario: Changing only the year

- **WHEN** a person changes only a route's first-ascent year and saves
- **THEN** the route keeps its grade, rating, tags and first ascensionists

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

### Requirement: Every write is checked against stored data

The server SHALL decide every write's permission from the stored rows it acts on and the caller's
current region membership, never from values the client sent, and SHALL refuse a write the caller
may not make without applying any of it.

#### Scenario: Editing a route in a foreign region

- **WHEN** a client sends an edit for a route in a region the caller does not belong to
- **THEN** the server refuses it, no row changes, and the client reverts its local copy

### Requirement: A write happens once

A write SHALL take effect at most once, however often the client or the sync server resends it, and
its side effects (notifications, push, email, storage cleanup) SHALL happen at most once per write.

#### Scenario: A lost response

- **WHEN** the server applies a write but the answer never reaches the sync server, which sends it
  again
- **THEN** the second delivery changes nothing and sends no second notification

#### Scenario: A rolled-back write

- **WHEN** a write fails after it began and its transaction rolls back
- **THEN** no notification, push or email for it is sent

### Requirement: An invitation shows whether its email went out

Each pending invitation SHALL show whether its most recent email was accepted for delivery, and an
invitation whose last email was not accepted SHALL say so and offer a resend.

#### Scenario: The mail provider refuses the send

- **WHEN** an admin invites an address and the mail provider refuses the email
- **THEN** the invitation is saved, and its row says the email was not delivered and offers a resend

#### Scenario: A delivered invitation

- **WHEN** an admin invites an address and the email is accepted
- **THEN** the invitation's row says when it was sent

### Requirement: A refusal reveals nothing internal

A refused write SHALL tell the client only a translated, user-facing reason and, where it applies,
the field it concerns. It SHALL NOT pass on database errors, stored values or stack traces.

#### Scenario: An unexpected database error

- **WHEN** a write fails with a database error that quotes row values
- **THEN** the client receives only the generic server-error message and the details go to the
  server log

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

### Requirement: Open tabs survive the deploy

A deploy that changes the write path SHALL keep working for tabs that loaded the previous client
until they reload, and a mutation's arguments SHALL NOT be renamed or tightened in the same release
that changes the client sending them.

#### Scenario: A tab open across the deploy

- **WHEN** a person saves a form in a tab loaded before the latest release
- **THEN** the save succeeds

### Requirement: A toggle on a synced row holds its tap until the row arrives

A toggle on a row the device syncs (a favorite, a file's visibility, a setting) SHALL keep showing
the tapped state until the device holds the changed row, also when the server answers first. Taps
on one toggle SHALL reach the server in the order they were made, so it ends in the last tap's state.

#### Scenario: Making a file public before its row syncs back

- **WHEN** an editor turns on a file's public link and the server answers before the changed file reaches the device
- **THEN** the switch shows public from the tap on, and never shows private again in between

#### Scenario: Two quick taps on a setting

- **WHEN** a person turns a notification setting off and on again before either change reaches the device
- **THEN** the switch shows each tap at once and ends on, without showing off again in between
