# sync/native-client Specification

## Purpose

What the native app's sync does for the signed-in account: when it starts and stops, how queued writes leave the device, what a return from the background does, and what a sign-out or an ended session leaves on the device.

## Requirements

### Requirement: The native app syncs only while an account is signed in

The native app SHALL open the account's local database and connect its sync once a session exists, with that session's access token, and SHALL hold no sync connection without one. It SHALL sync the same streams the PWA syncs for that account. A session that cannot be read or renewed right now, as without a connection, SHALL NOT count as signed out.

#### Scenario: Signed in on a fresh install

- **WHEN** a person signs in on a device that holds no data
- **THEN** the account's regions, places and routes arrive on the device without any further step

#### Scenario: Opened without a connection after the token expired

- **WHEN** a signed-in person opens the app in airplane mode a day after they last used it
- **THEN** the data already on the device is readable and nothing asks them to sign in again

#### Scenario: Opened signed out

- **WHEN** the app is opened with no session stored
- **THEN** it shows sign-in and makes no sync connection

### Requirement: The native app sends queued writes like the PWA

A queueable write made in the native app SHALL follow `sync/offline-writes`: kept on the device across restarts, sent in order to the app server once it is reachable, applied once. Every upload SHALL carry the build's version. An upload refused for an expired token SHALL be retried once with a renewed token, and no write SHALL be sent with another account's token.

#### Scenario: An ascent logged in airplane mode

- **WHEN** a climber logs an ascent in the native app in airplane mode, closes the app, and opens it again with a connection
- **THEN** the ascent reaches the server and exists there once

#### Scenario: Token expired while offline

- **WHEN** a queued write is sent after the access token expired
- **THEN** the app renews the token and the write is applied once

### Requirement: A return from the background brings the data up to date

When the native app returns to the foreground after more than 3 seconds away, it SHALL re-establish its sync connection. Data already on the device SHALL stay readable throughout, and the return SHALL NOT restart the app.

#### Scenario: Back after ten minutes

- **WHEN** a person returns to the app after ten minutes in the background and a place was renamed on the server meanwhile
- **THEN** the new name shows without restarting the app

#### Scenario: Back within a moment

- **WHEN** a person leaves the app for one second and returns
- **THEN** the sync connection is left as it is

### Requirement: Signing out removes the account's data from the device

Signing out in the native app SHALL end that device's session at the authentication service and no other device's, then remove the account's local database and stored session. No row of the account SHALL remain readable on the device afterwards. Without a connection the device's data SHALL be removed all the same. An answer about the ended session that arrives later SHALL NOT remove anything of the next account's.

#### Scenario: Another account signs in next

- **WHEN** one account signs out and another signs in on the same device
- **THEN** the second account sees none of the first account's data

#### Scenario: Signed in elsewhere too

- **WHEN** a person signs out in the native app while signed in to the PWA on a laptop
- **THEN** the laptop stays signed in

#### Scenario: A renewal from before the sign-out is refused late

- **WHEN** one account signs out while its token renewal is still unanswered, and the renewal is refused just as another account signs in
- **THEN** the second account stays signed in and keeps its database

### Requirement: Signing out asks before unsent writes are lost

As `sync/offline-writes` requires, signing out in the native app SHALL first try to send queued writes when the server is reachable. If writes remain, the person SHALL be told how many and SHALL choose between waiting and signing out anyway; nothing is discarded before they choose.

#### Scenario: Sign out with a queued ascent, online

- **WHEN** a climber signs out with one ascent queued and a connection
- **THEN** the ascent reaches the server before the device's data is removed, and no question is asked

#### Scenario: Sign out with a queued ascent, offline

- **WHEN** a climber signs out in airplane mode with one ascent queued
- **THEN** they are told one change has not uploaded and will be lost, and can wait or sign out anyway

#### Scenario: Sign out while writes are held by an outdated build

- **WHEN** a climber signs out on a build below the required version with one ascent held
- **THEN** they are asked the same question before anything is removed

### Requirement: A session ended elsewhere clears the device

When the authentication service answers that the device's session or its refresh token is gone, the native app SHALL remove the account's local database, its queued writes and its stored session without sending anything further, and show sign-in. A server error, a rate limit or a missing connection SHALL NOT have this effect.

#### Scenario: Signed out from another device

- **WHEN** a person ends the phone's session from another device and the phone next tries to renew its token
- **THEN** the phone shows sign-in, holds none of the account's rows, and a write that was queued on it is never sent

#### Scenario: The authentication service is down

- **WHEN** the phone's token renewal is answered with a server error
- **THEN** the phone stays signed in with its data and tries again later

#### Scenario: Renewal rate-limited after a day offline

- **WHEN** a phone with an expired token and an ascent queued reconnects and its token renewal is refused for too many requests
- **THEN** the phone stays signed in, keeps the ascent, and sends it once a renewal succeeds

#### Scenario: Data left behind by an interrupted sign-out

- **WHEN** the app starts with no session stored and an account's database file still on the device
- **THEN** the file is removed before sign-in shows

### Requirement: An account's database closes after everything that reads it

The native app SHALL close an account's local database in the reverse order of its start: first the signed-in screens leave, then the account's collections stop, then the database is cleared and closed. Nothing SHALL read or release rows on a closed database, so a sign-out leaves no failing work behind and logs no error. A screen that does not leave SHALL NOT keep the account's data on the device: the clear goes on after a short wait.

#### Scenario: Sign out with a list on screen

- **WHEN** a person signs out while a screen shows rows from a collection
- **THEN** the screen has left and its collection has stopped before the database closes, no error is logged, and nothing retries against the closed database

#### Scenario: Session ended elsewhere with a list on screen

- **WHEN** the session ends from another device while a screen shows rows from a collection
- **THEN** the device is cleared in the same order and no error is logged

#### Scenario: A screen that does not leave

- **WHEN** a person signs out and a reader of a collection stays
- **THEN** the account's database and stored session are removed all the same, and sign-in shows

### Requirement: The notice of a refused write gives the words back

When a refused write holds words of the person, its notice in the native app SHALL offer to copy them with one tap: always for a refused new entry, and for a refused edit when the notice does not offer Open. Copying SHALL put all words of the notice on the clipboard, SHALL be confirmed on the button and to a screen reader, and SHALL NOT dismiss the notice. The notice SHALL NOT tell the person to open something that it does not offer to open.

#### Scenario: Words of an edit whose place is gone

- **WHEN** a person edited a route's description offline, the route was deleted meanwhile, and they press "Copy" on the notice
- **THEN** the clipboard holds the description, the button says "Copied" for a moment, and the notice stays

#### Scenario: Several refused writes under one notice

- **WHEN** a new ascent with notes was refused together with a later edit of its notes, and the person presses "Copy"
- **THEN** the clipboard holds both texts, the ascent's first, with an empty line between them

#### Scenario: Edit that can be opened

- **WHEN** an edit of an ascent's notes was refused and the notice offers "Open"
- **THEN** the notice offers no "Copy", because the form holds the words

#### Scenario: No words

- **WHEN** a refused write holds no words, such as a changed grade
- **THEN** the notice offers no "Copy"

#### Scenario: Someone else was first

- **WHEN** a write is refused because someone else changed the same field first, and the notice offers no Open
- **THEN** the notice says that someone else changed it, and does not ask to open it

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

### Requirement: The native app queues creating, deleting and restoring like the PWA

Creating, deleting and restoring an area, a block or a route SHALL be queueable in the native app, under the same
mutator names and args as in the PWA, and with the same optimistic rows on the device, as `sync/offline-writes`
requires of them.

#### Scenario: An area added without a connection

- **WHEN** the native app queues the creation of an area under an existing area in airplane mode
- **THEN** the new area is on the device at once, marked as waiting, and exists on the server once after the
  connection returns

#### Scenario: An area deleted without a connection

- **WHEN** the native app queues the deletion of an area that has blocks in airplane mode
- **THEN** the area leaves the device at once, and is deleted on the server after the connection returns

#### Scenario: A deleted area restored without a connection

- **WHEN** the native app queues, in airplane mode, the restore of an area that this device deleted within the last
  day and whose deletion has reached the server
- **THEN** the area is back on the device at once, and live on the server after the connection returns
