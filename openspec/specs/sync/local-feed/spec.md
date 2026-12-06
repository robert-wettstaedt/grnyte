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

In a PowerSync build, when a reader loads older entries than the held window can answer exactly, the feed SHALL read
the whole list from the server while online, keeping the entries on screen until it answers. The "N new" pill SHALL
stay live from the device meanwhile.

#### Scenario: The third page online

- **GIVEN** a region with more than 100 ascents and more than 100 other events
- **WHEN** a member online loads older entries until they pass the held window
- **THEN** the entries on screen stay in place and older ones appear from the server

### Requirement: Offline, the feed ends where its held window ends

In a PowerSync build offline, a feed that reaches the end of the held window while older entries exist SHALL end with
a line saying older entries need a connection, and SHALL NOT offer to load older. A feed whose whole history is held
SHALL end as it does online, except a region and category with exactly 100 entries, which the device cannot tell from
more and ends with the line. Entries the server already showed SHALL stay on screen when the device goes offline.

#### Scenario: Scrolling to the end offline

- **GIVEN** a region with more than 100 ascents
- **WHEN** a member offline loads older ascents until the held window ends
- **THEN** the list ends with "Older entries need a connection" and no "Load older" button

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
