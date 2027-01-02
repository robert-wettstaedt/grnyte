# sync/local-feed Specification

## Purpose

Defines which feed, "last edited" and event-page reads a PowerSync device answers from the rows it holds, where the
held feed window ends, and how the feed behaves past that end, online and offline.

## Requirements

### Requirement: The feed reads its held window on the device

In a PowerSync build, the feed SHALL answer from the device every entry newer than the point where the held window of
any region and category it shows ends, unnarrowed or narrowed to a category or a region. It SHALL show the same
cards, in the same order, as the server's feed over the same data, live and offline, except that a card about a
deleted entity, or drawn under one, shows it as deleted and may group differently.

#### Scenario: The first page offline

- **GIVEN** a member whose device synced their region's feed
- **WHEN** they open the feed in airplane mode
- **THEN** it shows the newest entries with their emoji, as it showed them online

#### Scenario: Narrowed to ascents offline

- **WHEN** a member switches the feed to ascents while offline
- **THEN** it shows the newest held ascents of their regions

#### Scenario: Matches the server

- **WHEN** the same member reads the feed's first page on the device and from the server over the same data
- **THEN** both show the same cards in the same order

#### Scenario: An entry another member logs

- **WHEN** another member of the region logs an ascent while the feed is open
- **THEN** the "N new" pill counts it within a few seconds, without a server read

#### Scenario: A card about something deleted

- **WHEN** a held entry is about a route, block, area or ascent that has since been deleted
- **THEN** the card on the device shows it as deleted, with no link, while the server's feed still shows its name

#### Scenario: An ascent on a deleted route

- **WHEN** a held entry is an ascent on a route that has since been deleted
- **THEN** the card on the device shows the ascent under an unnamed headline with no route row beneath it, and does not fail

#### Scenario: Narrowed to a person

- **WHEN** a member narrows the feed to one person
- **THEN** the feed is read from the server, online only

### Requirement: The feed asks the server past its held window

In the PWA, in a PowerSync build, when a reader loads older entries than the held window can answer exactly, the feed SHALL read
the whole list from the server while online, keeping the entries on screen until it answers. The "N new" pill SHALL
stay live from the device meanwhile.

#### Scenario: The third page online

- **GIVEN** a region with more than 100 ascents and more than 100 other events
- **WHEN** a member online loads older entries until they pass the held window
- **THEN** the entries on screen stay in place and older ones appear from the server

### Requirement: Offline, the feed ends where its held window ends

In the PWA, in a PowerSync build offline, a feed that reaches the end of the held window while older entries exist SHALL end with
a line saying older entries need a connection, and SHALL NOT offer to load older. A feed whose whole history is held
SHALL end as it does online, except a region and category with exactly 100 entries, which the device cannot tell from
more and ends with the line. Entries the server already showed SHALL stay on screen when the device goes offline.

#### Scenario: Scrolling to the end offline

- **GIVEN** a region with more than 100 ascents
- **WHEN** a member offline loads older ascents until the held window ends
- **THEN** the list ends with "You’re offline. Older entries need a connection." and no "Load older" button

#### Scenario: Back online

- **WHEN** the device comes back online with that list open
- **THEN** "Load older" is offered again

#### Scenario: Losing the connection deep in the feed

- **WHEN** a member has loaded older entries past the held window from the server and the device goes offline
- **THEN** every entry on screen stays where it is

#### Scenario: A small region

- **GIVEN** a region with 30 events in all
- **WHEN** a member scrolls to the end of its feed offline
- **THEN** the list ends without the line

### Requirement: The "last edited" line reads the device

In a PowerSync build, the line naming who last edited an area, block or route, and when, SHALL be answered from the
device, counting an event that names the entity only through its changes. It SHALL agree with the first entry of that
entity's log on the server. Before the device has synced the feed once, it SHALL show nothing rather than a guess.

#### Scenario: A route page offline

- **WHEN** a member opens a route page in airplane mode
- **THEN** the "last edited" line names the route's latest edit

#### Scenario: A reorder

- **WHEN** a member reorders the blocks of an area and opens one of the moved blocks
- **THEN** its "last edited" line names the reorder

#### Scenario: A cold device

- **WHEN** a member signs in on a new device and opens a block page before the feed has synced
- **THEN** the line is absent until it can name the latest edit, and never first says "Created"

### Requirement: A recent event's page reads the device

In a PowerSync build, the page of an event held in the feed window SHALL be answered from the device, offline too.
The page of any other event SHALL be read from the server.

#### Scenario: Opening a recent event offline

- **WHEN** a member opens, offline, the page of an event from the feed's first page
- **THEN** it shows the event's card with its emoji

#### Scenario: An old event offline

- **WHEN** a member opens, offline, the page of an event older than the held window
- **THEN** the page says it needs a connection

### Requirement: The native feed reads older entries from the server

In the native app, when a reader asks for older entries at the end of the held window, the feed SHALL read the next
page from the app server and show it below the device's entries. Every entry SHALL show once, in the server's order,
and none between the device's last entry and the server's first SHALL be missing. The feed SHALL go back as far as
the web's feed for the same account.

#### Scenario: Past the held window

- **GIVEN** a region with more than 100 ascents and more than 100 other events
- **WHEN** a member online loads older entries until the device's end, and once more
- **THEN** the entries on screen stay in place and the server's next page appears below them

#### Scenario: No entry twice

- **WHEN** the server's page starts with the entry the device's list ends with
- **THEN** that entry shows once

#### Scenario: The whole history

- **WHEN** a member keeps loading older entries
- **THEN** the list ends with the oldest entry the web's feed shows for the same account, and offers no more

#### Scenario: The window moves while older entries show

- **GIVEN** a feed that shows entries from the server
- **WHEN** new events arrive on the device, before and after the reader takes them into the list
- **THEN** every entry that was on screen stays, and the list has no gap and no entry twice

#### Scenario: A page asked while the window moves

- **WHEN** the reader asks for older entries and the window moves, or the app returns to the front, before the answer
- **THEN** the page still appears below

#### Scenario: More new events than one page shows

- **GIVEN** a feed that shows entries from the server
- **WHEN** so many events arrive that none of the entries shown before is in the device's new list
- **THEN** the list starts anew with the new entries, ends at the held window and offers older entries again, without a gap

#### Scenario: Entries grouped across the end of the window

- **WHEN** the device's last entry and the server's first belong to one group, such as one climber's session
- **THEN** they show as one entry, as the web's feed shows them

### Requirement: The native feed reads its server entries again when they may be stale

In the native app, the entries the feed shows from the server SHALL be read again after the reader's own reaction on
one of them was answered, when the app returns to the front, when the device is online again after a read found no
connection, and when the end of the held window moves. It SHALL NOT need to follow the synced change markers. A
repeated read that fails SHALL leave the entries on screen and SHALL NOT show an error.

#### Scenario: Back from the background

- **GIVEN** a feed that shows entries from the server
- **WHEN** the member returns to the app
- **THEN** those entries are read again and show what changed meanwhile

#### Scenario: Back without signal

- **WHEN** the member returns to such a feed and the repeated read fails
- **THEN** the feed keeps showing its entries

### Requirement: Without a connection the native feed ends at its held window and says why

In the native app, while the device is offline or the read of older entries got no answer for lack of a connection,
the list SHALL end where it ended before, with a line saying that older entries need a connection, and SHALL offer to
try again. Entries the server already showed SHALL stay on screen. A read that fails for another reason SHALL say
that something went wrong and offer the same.

#### Scenario: Asking without a connection

- **GIVEN** a list that ends at the held window
- **WHEN** a member without a connection asks for older entries
- **THEN** the list ends with "You’re offline. Older entries need a connection." and a way to try again

#### Scenario: Offline for longer than the session lasts

- **WHEN** a member whose session could not be renewed for lack of a connection asks for older entries
- **THEN** the list ends with "You’re offline. Older entries need a connection.", not with a failure

#### Scenario: Trying again with a connection

- **WHEN** the connection is back and the member tries again
- **THEN** the older entries appear and the line is gone

#### Scenario: Back online

- **WHEN** the device is online again with the line on screen
- **THEN** "Load older" is offered again

#### Scenario: Losing the connection deep in the feed

- **GIVEN** a member who has loaded entries from the server
- **WHEN** the next page gets no answer
- **THEN** every entry on screen stays where it is, and the line stands below the last of them

### Requirement: A reaction on an entry from the server shows at once

In the native app, a reaction a reader sets or takes back on an entry the device does not hold SHALL show at once and
SHALL be saved as on any other entry, offline too. It SHALL keep showing until the server's entries are read again,
and SHALL stop showing when the server's refusal arrives within an hour of the tap.

#### Scenario: Reacting deep in the feed

- **WHEN** a member reacts to an entry that came from the server
- **THEN** their emoji shows on it at once and is still there after the feed is opened again

#### Scenario: Taking it back

- **WHEN** the member takes back an emoji of theirs on such an entry, set just now or long ago
- **THEN** it is gone at once and is still gone after the feed is opened again

#### Scenario: Two emoji on one row

- **GIVEN** a row from the server that is about two events, with a different emoji of the member on each
- **WHEN** the member takes their emoji back, or chooses another
- **THEN** both earlier emoji are gone and stay gone

#### Scenario: Refused

- **WHEN** the server refuses the reaction after the connection is back
- **THEN** the emoji stops showing

#### Scenario: Reacting without a connection

- **WHEN** a member reacts to such an entry and then loses the connection before it is sent
- **THEN** the emoji keeps showing, and is sent when the connection is back
