# sync/write-path Specification

## Purpose

How a client's write reaches the app server and the database without the sync engine carrying it, who may send one, and what a client can rely on when the same write is sent more than once.

## Requirements

### Requirement: A write is one request to the app server

The app server SHALL accept a write as one request that names a mutator, its arguments and a write id. It SHALL run that mutator in one transaction and answer with the mutator's result. A request that names no known mutator, or carries no write id, SHALL be refused and SHALL write nothing.

#### Scenario: Creating an area

- **WHEN** a member who may add areas sends `areas.create` with a name, a region and a write id
- **THEN** the area exists once, and the answer carries its id

#### Scenario: An unknown mutator

- **WHEN** a request names a mutator that does not exist
- **THEN** the app server refuses it and nothing is written

### Requirement: The write route trusts the access token and nothing else

The write route SHALL act for the caller named by a valid access token in the request, whose session is still live. It SHALL NOT read a session cookie. A request without a valid token, or whose session was ended, SHALL be refused before anything is written.

#### Scenario: An expired token

- **WHEN** a write arrives with an expired access token
- **THEN** it is refused as unauthenticated and nothing is written

#### Scenario: A cookie and no token

- **WHEN** a request arrives with a signed-in browser's session cookie and no access token
- **THEN** it is refused as unauthenticated

#### Scenario: A session ended elsewhere

- **WHEN** a write arrives with a token whose session the member ended from another device
- **THEN** it is refused as unauthenticated and nothing is written

### Requirement: A write applies once however often it is sent

The app server SHALL record a write's id in the same transaction as the write. A later request with that id, from the same caller and for the same mutator, SHALL NOT run the mutator again and SHALL get the answer the first request got.

#### Scenario: The answer was lost

- **WHEN** a client sends `areas.create`, the area is created, the answer never arrives, and the client sends the same request again
- **THEN** there is still one area, and the second answer carries the id the first one carried

#### Scenario: Two copies at once

- **WHEN** the same request arrives twice at the same moment
- **THEN** the mutator runs once and both requests get the same answer

### Requirement: A refused write leaves no record

A write that its mutator refuses SHALL change nothing and SHALL NOT record its write id, so the same request sent again is judged again.

#### Scenario: Refused, then allowed

- **WHEN** a write is refused because a name is taken, the other row is renamed, and the same request is sent again
- **THEN** the second request is applied

### Requirement: A write id belongs to one caller and one mutator

A request whose write id was recorded for another caller or for another mutator SHALL be refused, SHALL write nothing and SHALL NOT reveal the recorded answer.

#### Scenario: Another member reuses an id

- **WHEN** member B sends a write with an id that a write of member A recorded
- **THEN** B's request is refused, B learns nothing of A's answer, and nothing is written

### Requirement: The same rules decide a write on either route

A mutator SHALL apply the same permission gate, the same row-level security and the same validation whether its write arrives through zero-cache or through the write route. CI SHALL run every test that writes through a mutator once through each route on every pull request.

#### Scenario: A member without edit rights

- **WHEN** a member who may not edit a route sends `routes.update` through the write route
- **THEN** it is refused as it is through zero-cache, and the route is unchanged

#### Scenario: A mutator that differs on the write route

- **WHEN** a pull request makes a mutator answer differently through the write route than through zero-cache, and a test covers it
- **THEN** CI fails on that pull request

### Requirement: A refusal reaches the client in the application's own words

A refused write SHALL answer with the application's message for the refusal and, where it concerns one field, that field. Text the application did not write, such as a database error, SHALL be replaced by the general failure message.

#### Scenario: A refusal about one field

- **WHEN** a route is saved under a name another route of its block already has
- **THEN** the answer carries the message for a taken name and the field `name`

#### Scenario: A database error

- **WHEN** a mutator fails with a database error
- **THEN** the answer carries the general failure message and none of the error's text

### Requirement: Write ids are kept for 30 days

The app server SHALL delete a recorded write id 30 days after it was recorded, and SHALL delete a member's recorded write ids when their account is deleted.

#### Scenario: The scheduled cleanup

- **WHEN** the scheduled cleanup runs
- **THEN** write ids recorded more than 30 days ago are gone and newer ones remain

### Requirement: A PowerSync build sends every write to the write route

In a build that runs PowerSync, every write SHALL go to the write route with a write id made on the device, and none SHALL go through the Zero client. While the device is offline, a write SHALL be refused before it is sent unless `sync/offline-writes` keeps it. A send that fails on the network or on the server SHALL be repeated with the same write id before the client reports a failure: the offline message when the device is offline, the general failure message otherwise. A form SHALL keep what was typed.

#### Scenario: Saving a favorite

- **WHEN** a member saves a route in a PowerSync build
- **THEN** one request goes to the write route, and the route shows as saved

#### Scenario: Another account in the same browser

- **WHEN** a screen of one account sends a write after another account signed in to the same browser
- **THEN** nothing is sent, and no write is made as the other account

#### Scenario: A dropped connection

- **WHEN** a write's first send fails on the network and its second send arrives
- **THEN** the write is applied once and the member sees no error

#### Scenario: Offline

- **WHEN** a member submits a form while the device is offline
- **THEN** the form shows the offline message and no request is made

#### Scenario: A queued write offline

- **WHEN** a climber logs an ascent while the device is offline
- **THEN** no request is made until the device is back online, and then one request goes to the write route with the write id the ascent was queued under

### Requirement: Saving again after a lost answer applies once

In a PowerSync build, when a write the client reported as failed was the last write the tab began,
and the next write the tab begins is the same write (the same mutator with the same arguments), it
SHALL go out under the failed write's id, within 60 seconds of the failure and while no toggle on synced
data has appeared or seen its row change since the write began. Every other write SHALL get a new write id.

#### Scenario: Saving again after a lost answer

- **WHEN** the server commits a new route but no answer reaches the device, the form reports the failure, and the member presses Save again without changing anything
- **THEN** the route exists once, and the form goes on as after a successful save

#### Scenario: Saving changed values after a failure

- **WHEN** a form reported a failure and the member changes a field and presses Save again
- **THEN** the write goes out under a new write id and is applied as a new write

#### Scenario: Undo in between

- **WHEN** a save of a favorite reports a failure although the server committed it, the member then unsaves it successfully, and saves it again
- **THEN** the last save goes out under a new write id and the route ends saved

#### Scenario: The row changed elsewhere after a lost answer

- **WHEN** a member's tap making a file private is committed but its answer is lost, another device then makes the file public, and the member taps private again
- **THEN** the tap goes out under a new write id and the file ends private

#### Scenario: Saving again much later

- **WHEN** a form reported a failure more than a minute ago and the member presses Save again without changing anything
- **THEN** the write goes out under a new write id

#### Scenario: Quick taps

- **WHEN** a member turns a setting off, on and off again while the first write is still on its way
- **THEN** each tap goes out under its own write id

#### Scenario: Another write while the first is still being resent

- **WHEN** a form's save is still being resent, the member saves a favorite and gets an answer, the form's save then reports a failure, and the member presses Save again without changing anything
- **THEN** the form's save goes out under a new write id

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

### Requirement: The write route counts requests per account

The write route SHALL limit requests by the account its verified access token names, at 1000 per 15 minutes, and SHALL NOT count them against the IP budget of other routes. A request whose token does not verify SHALL count against its IP. A request over the limit SHALL be answered as rate-limited, and the device SHALL send it again later without counting it as a failure.

#### Scenario: A long upload

- **WHEN** a device uploads 600 queued writes within 15 minutes
- **THEN** every write is applied, and the same IP can still load pages

#### Scenario: Two accounts behind one IP

- **WHEN** two members on the same hut wifi each upload 600 writes within 15 minutes
- **THEN** both uploads finish, each counted against its own account

#### Scenario: Over the account's limit

- **WHEN** one account sends its 1001st write within 15 minutes
- **THEN** it is answered as rate-limited, nothing is written, and the device sends it again later without counting it as a failure

#### Scenario: A token that does not verify

- **WHEN** requests to the write route carry tokens that do not verify
- **THEN** they count against the IP's budget, and are refused as unauthenticated
