# Spec Delta

## ADDED Requirements

### Requirement: A tab from the previous release still reads from the server

A server read SHALL keep answering a tab that loaded the release before the one that moved it, until that tab reloads, for at least one release.

#### Scenario: A tab open across the deploy

- **GIVEN** a member with a route's "last edited" log open in a tab loaded before the release that removes Zero
- **WHEN** the tab reads the log again after the deploy and before it reloads
- **THEN** the log is answered as before

### Requirement: The feed's "N new" pill and seen mark work

The feed SHALL count events that arrived after the reader's mark in the pill while the feed is open. Taking them in, or the first window the reader is shown, SHALL record the reader's seen mark on the server, so the push digest does not repeat what was read.

#### Scenario: Another member logs an ascent

- **WHEN** a member has the feed open and another member of the region logs an ascent
- **THEN** the pill shows one new entry within a few seconds, and the list on screen does not move

#### Scenario: Taking in the new entries

- **WHEN** the reader presses the pill
- **THEN** the new entries join the top of the list, the pill goes, and the reader's seen mark on the server moves to the newest entry

#### Scenario: A filtered feed

- **WHEN** the reader has the feed narrowed to one region or one person and presses the pill
- **THEN** the entries join the list and the seen mark on the server does not move

### Requirement: The inbox and the unread count follow new notifications

A notification aimed at the member SHALL show in the open inbox and in the unread count (the bell on the feed, the dot on the feed tab while another tab is open, and the installed app's badge) within a few seconds, without a reload or a write of their own.

#### Scenario: A notification while the feed is open

- **WHEN** a member has the feed open and another member's action sends them a notification
- **THEN** the bell shows one more unread within a few seconds

#### Scenario: A notification while another tab is open

- **WHEN** a member has the explore map open and a notification aimed at them arrives
- **THEN** the dot on the feed tab shows one more unread within a few seconds

#### Scenario: A notification while the inbox is open

- **WHEN** a member has the inbox open and a notification aimed at them arrives
- **THEN** it joins the top of the inbox, marked unread, within a few seconds

#### Scenario: A notification while hidden

- **WHEN** a notification aimed at the member arrives while their app is hidden, and they show it again
- **THEN** the unread count shows it once the device has synced, without a read from the app server

### Requirement: Opening the inbox shows what was unread and clears the count

Opening the inbox SHALL show the notifications that were unread as new on that visit and SHALL mark read on the server those it showed. A visit that showed none SHALL mark nothing. The unread count SHALL no longer count them by the time the member is back on a screen in the app that shows it; one that arrives after the inbox has settled stays unread until the next visit.

#### Scenario: Opening the inbox

- **WHEN** a member with unread notifications opens the inbox
- **THEN** those notifications show as new on that visit, and they are read on the server

#### Scenario: Back from the inbox

- **WHEN** a member opens the inbox and goes back to the feed
- **THEN** the bell shows no unread, and on the explore map neither does the feed tab

#### Scenario: Leaving before the inbox shows

- **WHEN** a member opens the inbox and goes back before any of its notifications have shown
- **THEN** none is marked read, and the bell still counts them until a visit that shows them

## MODIFIED Requirements

### Requirement: A read the device does not hold is answered by the app server

A read with no synced copy on the device SHALL be answered by the app server, with the rows, in the shape, that the sync engine's query for that read gives the same caller, less any row that row-level security refuses that caller.

#### Scenario: The "last edited" line

- **WHEN** a member opens the log behind a route's "last edited" line
- **THEN** the log is read from the app server, with the same entries the query gives that member

#### Scenario: The feed

- **WHEN** a member loads older feed entries past the held window
- **THEN** the app server answers with the cards the feed's query gives that member, less what row-level security refuses

## REMOVED Requirements

### Requirement: The feed's "N new" pill and seen mark work in either build

**Reason**: Replaced by "The feed's "N new" pill and seen mark work"; there is one build, so the Zero-client scenario goes.
**Migration**: None.

### Requirement: The inbox and the unread count follow new notifications in either build

**Reason**: Replaced by "The inbox and the unread count follow new notifications"; there is one build.
**Migration**: None.

### Requirement: Opening the inbox shows what was unread and clears the count in either build

**Reason**: Replaced by "Opening the inbox shows what was unread and clears the count"; there is one build.
**Migration**: None.
