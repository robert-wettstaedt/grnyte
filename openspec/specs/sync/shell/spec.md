# sync/shell Specification

## Purpose

What the shell of a PowerSync build tells the reader about the connection, the local database and the session, and what it does when the account changes under an open tab.

## Requirements

### Requirement: A tab whose sync another tab holds is not called offline

In a build that runs PowerSync, while another tab of the same account holds the sync, a tab without a connection SHALL read as reconnecting, and only the browser's flag and the probe SHALL make it offline.

#### Scenario: Another tab holds the sync

- **WHEN** a second tab has opened its database and stays unconnected because a frozen first tab holds the sync, on a working network
- **THEN** it says reconnecting, and a write from it is sent

### Requirement: A tab that cannot open the local database says so

In a build that runs PowerSync, a tab whose local database is not open after 3 seconds, while it waits for a lock on that database another tab holds, SHALL say that the app is open in another tab. The message SHALL rank above every offline and nothing-downloaded message and SHALL go by itself once the database opens. A slow opening with no such lock SHALL NOT show it. Until the database is open, the tab SHALL claim nothing about the connection on PowerSync's word.

#### Scenario: Two tabs on an iPhone

- **WHEN** a second tab waits for the lock the first tab holds
- **THEN** after 3 seconds it names the other tab and offers a reload, not a spinner and not "nothing downloaded"

#### Scenario: The first tab closes

- **WHEN** the tab that holds the lock is closed while the message shows
- **THEN** the second tab opens its database and shows its screen without a reload

#### Scenario: A slow phone with one tab

- **WHEN** the database takes 6 seconds to open and no other tab holds its lock
- **THEN** the message never shows

### Requirement: A device whose session ended clears itself

In a build that runs PowerSync, a write refused as unauthorized SHALL ask the authentication service for a new token once before it is sent again. When the service answers that the session or its refresh token is gone, and no newer token of the same account is stored, the device SHALL sign out, clear its data and go to the start page. Any other failure of the refresh SHALL sign nobody out. A server read refused because the session ended SHALL clear the device too.

#### Scenario: Signed out elsewhere, then a write

- **WHEN** another device ended this session and the member saves a favorite here
- **THEN** the write is refused, and the device clears its data and goes to the start page

#### Scenario: The authentication service is down

- **WHEN** a write is refused as unauthorized and the refresh fails with a server error, a rate limit or no network
- **THEN** the write is reported as failed and the device stays signed in

#### Scenario: Another tab renewed the token

- **WHEN** the refresh is refused as already used and storage holds a newer token of this account
- **THEN** the write is sent with that token and the device stays signed in

#### Scenario: Another account is stored

- **WHEN** a write is refused as unauthorized and storage holds another account's session
- **THEN** that session is neither refreshed nor signed out

#### Scenario: Signed out elsewhere, then a server read

- **WHEN** another device ended this session and the feed asks the app server
- **THEN** the device clears its data and goes to the start page, with no error text shown

### Requirement: A tab that lost its stored session clears the device

In a build that runs PowerSync, a tab that started signed in and finds no stored session at a write, at a server read refused as unauthenticated or when its session is read again SHALL clear the device and go to the start page; a session that could not be read SHALL NOT.

#### Scenario: Another tab already cleared the sign-in

- **WHEN** one tab's refusal cleared the cookie, and a second tab then saves a favorite or asks for the feed
- **THEN** the second tab clears the device and goes to the start page

### Requirement: An account switch ends in the reload alone

In a build that runs PowerSync, a tab that finds another account signed in SHALL clear its own account's database and reload at its own URL. Until the reload, its screens SHALL NOT receive the new session, no error of theirs SHALL be logged, and no redirect SHALL replace the reload.

#### Scenario: Sign-out in a second tab

- **WHEN** the second tab signs out on the invitation page while the first tab runs
- **THEN** the first tab clears the device and goes to the start page, as after a sign-out in the browser

#### Scenario: Switch in a second tab that the first tab did not hear

- **WHEN** the first tab missed the second tab's sign-out (it was frozen), the second tab signed in as another account, and the first tab is shown again
- **THEN** the first tab reloads at its own URL, its account's database is gone, and the error log gains no entry

#### Scenario: The stored session cannot be read

- **WHEN** the token expired, the authentication service cannot be reached, and the member leaves the app's screens for a legal page and comes back
- **THEN** the screens show again with this document's account, nothing hangs or reloads its data over and over, and its database stays

#### Scenario: On the explore map while the store empties

- **WHEN** the switch finds the first tab on a screen that sends a member without regions to region creation
- **THEN** it reloads at its own URL and opens neither region creation nor profile completion

### Requirement: The offline bar says changes are kept on the device

The offline bar SHALL say that changes are saved on the device and upload later. While writes the person made are queued, it SHALL count them. Writes that only mark notifications read SHALL NOT count.

#### Scenario: Offline with nothing queued

- **WHEN** the device goes offline with no queued writes
- **THEN** the bar says "You're offline. Changes are saved on this device and upload later."

#### Scenario: Offline with writes queued

- **WHEN** a maintainer has made 4 changes offline
- **THEN** the bar says "You're offline. 4 changes are saved on this device."

### Requirement: A browser tab that is not installed is warned to come back

When the app runs in a browser tab, not installed to the home screen, the offline bar SHALL add, while writes are queued, that the person should open the app again within a week, or install it, so the changes are not lost, with an Install action where the browser offers one.

#### Scenario: Safari tab with writes queued

- **WHEN** a maintainer adds blocks offline in a Safari tab that is not installed
- **THEN** the bar adds "Open grnyte again within a week, or install it, so they aren't lost."

#### Scenario: Installed app

- **WHEN** the same happens in the installed app
- **THEN** the bar shows no such warning

### Requirement: A long upload shows its progress

While a device uploads at least 3 queued writes, the sync pill SHALL say how many of them have been sent, and SHALL go once the queue is empty.

#### Scenario: Back online with a sector

- **WHEN** a device comes online with 40 queued writes
- **THEN** the pill says "Uploading 1 of 40 changes", counts up as each is answered, and goes when the last is answered

#### Scenario: A single write

- **WHEN** a device comes online with 1 queued write
- **THEN** no upload pill shows

### Requirement: A device drops what Zero left in its storage

A device that still holds Zero's local databases SHALL delete them once, at its first start on a release without Zero, signed in or not, and SHALL NOT start a sync engine to do so. A failed delete SHALL be tried again at the next start and SHALL NOT block the app. This SHALL stay in the app until 2027-05-16.

#### Scenario: An installed app that never signed out

- **GIVEN** a device that last ran a Zero build and still holds its local databases
- **WHEN** the member opens the app on the new release
- **THEN** Zero's databases are gone from the device's storage and the app works as before, still signed in

#### Scenario: A device without Zero's databases

- **WHEN** a device that never ran a Zero build opens the app
- **THEN** nothing is deleted and the start is not delayed

#### Scenario: The delete is blocked

- **WHEN** another tab of an old release still holds Zero's database open
- **THEN** the app starts normally and the delete is tried again at the next start

### Requirement: PowerSync alone decides the connection state

The online flag and the status bar SHALL take the sync connection from PowerSync and from no other engine, beside the browser's flag and the reachability probe. A connection short of connected SHALL read as reconnecting, and as offline once it has lasted 10 seconds on a visible page, at a launch too. It SHALL NOT read as a state only a reload leaves, except for the stalled catch-up after a return.

#### Scenario: The sync service goes away

- **WHEN** PowerSync loses its connection and has none for 10 seconds on a visible page
- **THEN** the status bar says the device is offline, and it clears once PowerSync is connected again

#### Scenario: Launched while the sync service is down

- **WHEN** the app opens its database and PowerSync never connects for 10 seconds on a visible page
- **THEN** the status bar says the device is offline

#### Scenario: Signal lost with a connection that has not noticed

- **WHEN** the browser reports offline and PowerSync reports another status on the connection it still holds, with no newer checkpoint
- **THEN** the app stays offline
