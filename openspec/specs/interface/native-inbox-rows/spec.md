# interface/native-inbox-rows Specification

## Purpose

Shows a person what one notification in the native app's inbox is about: who or what caused it, what happened, when, and
the thing it concerns, and whether they have seen it before.

## Requirements

### Requirement: A row says who did what and when

A row of the native inbox SHALL show the notification's sentence with the names in it in bold, and below it, in smaller
gray text, when it happened. For a reader in more than one region that second line SHALL start with the region it
happened in, and for a reader in one region it SHALL NOT name it. The sentence SHALL wrap and SHALL NOT be cut off.

#### Scenario: A reply

- **WHEN** Mira replied to the reader two hours ago
- **THEN** the row reads "Mira replied to you" with "Mira" in bold, and "2 hours ago" below it

#### Scenario: A reader in two regions

- **WHEN** Mira commented on the reader's entry in the region "Frankenjura", and the reader is in two regions
- **THEN** the line below the sentence reads "Frankenjura" and the time

#### Scenario: A reader in one region

- **WHEN** the reader is in one region only
- **THEN** the line below the sentence reads the time alone

#### Scenario: A name still on its way

- **WHEN** the name of the person who acted has not arrived on the device yet
- **THEN** a placeholder stands in for the sentence until it has, and no wrong name shows

### Requirement: The start of a row shows who or what caused it

A row SHALL start with the disc of the climber who acted. A notice that names nobody SHALL start with a symbol for what
happened in place of a face. A notification that the reader's own video is ready SHALL start with a frame of that video.

#### Scenario: A removal

- **WHEN** a region admin removed the reader's photo
- **THEN** the row starts with a symbol, and no person is shown or named

#### Scenario: A ready video

- **WHEN** the reader's video has finished processing
- **THEN** the row starts with a frame of the video, not with the reader's own disc

### Requirement: A row shows what it is about

Where a notification concerns a route, a block, an area or an ascent, the row SHALL show that thing below a thin line,
as the feed shows a place: its kind, its name, where it lies, and for a route or an ascent the grade as its badge and
the community's stars. An ascent SHALL start with the badge of how it went in place of the kind's symbol. A ready video
SHALL show what the video hangs on. A notification whose sentence already says it all, or one that is about a person, SHALL show no such row.

#### Scenario: A comment on an ascent

- **WHEN** someone commented on the reader's ascent of a route
- **THEN** the row shows the badge of how the ascent went, the route's name, its grade badge and stars below the sentence

#### Scenario: A ready video on a block

- **WHEN** the reader's video on a block has finished processing
- **THEN** the row below the sentence shows the block, with a block's symbol

#### Scenario: A comment on an entry about a member

- **WHEN** someone commented on the reader's entry about a member's new role
- **THEN** the row shows the sentence and the time, and no row for that member

#### Scenario: An accepted invitation

- **WHEN** someone accepted the reader's invitation
- **THEN** the row shows the sentence and the time, and nothing below them

### Requirement: A thing that is gone shows as deleted

Where the thing a notification concerns no longer exists, the row SHALL show a trash symbol and that it was deleted,
named by its kind, in gray, and SHALL NOT be a link.

#### Scenario: A deleted route

- **WHEN** the route a notification is about has been deleted
- **THEN** the row shows a trash symbol and "Route deleted" in gray, and nothing opens from it

### Requirement: An unread row stands out by more than color

A row the reader has not seen before SHALL have a tinted ground and a dot, in light and in dark mode, and a screen
reader SHALL say that it is unread before the sentence. A read row SHALL have the plain ground of a card and no dot.

#### Scenario: Unread and read side by side

- **WHEN** an unread row stands above a read one
- **THEN** the unread one has a tinted ground and a dot, and the read one has neither

#### Scenario: With a screen reader

- **WHEN** a screen reader reads an unread row
- **THEN** it says "Unread" first, then the sentence and the time

### Requirement: The words and the thing open apart

Where the notification leads somewhere, the sentence with its second line SHALL be one link to where it happened. The
thing the row is about SHALL be a link of its own, to that thing. A row that leads nowhere SHALL have no link and SHALL
still be read out as one.

#### Scenario: A comment

- **WHEN** a row about a comment shows the route below it
- **THEN** a press on the sentence opens where the comment was written, and a press on the route opens the route

#### Scenario: A role change

- **WHEN** a row about a role change is shown
- **THEN** nothing in it answers a press

### Requirement: A row that turns read changes gently

When a row turns from unread to read while it shows, its ground SHALL fade to the plain one and the dot SHALL fade out.
With reduced motion both SHALL change at once.

#### Scenario: Read while it shows

- **WHEN** a row that shows turns read
- **THEN** the tint and the dot fade away in place, and nothing in the row moves

#### Scenario: Reduced motion

- **WHEN** the system's reduced motion is on and a row turns read
- **THEN** the tint and the dot are gone at once
