# interface/native-feed-entries Specification

## Purpose

Shows a person at a glance what belongs to one entry of the native feed: who did what, what it is about, and how others reacted.

## Requirements

### Requirement: One card holds a whole entry

Every entry of the native feed other than a quiet edit SHALL stand in one card that holds all of it: the claim, the sentence and
the time, photos, rows, the way to its changes and the reactions. The card SHALL stand out from the page by its shade, in light
and in dark mode, and SHALL hold no second box. A thin line SHALL part each row from what stands above it,
and the reactions from rows above them.

#### Scenario: A session

- **WHEN** a climber logged three ascents on one day
- **THEN** one card shows the sentence and the three ascents, each below a line, with the reactions to an ascent in its row

#### Scenario: An entry without rows

- **WHEN** someone joined a region
- **THEN** the entry is a card with the sentence, the time and the button to react

#### Scenario: A claim

- **WHEN** an entry has a claim
- **THEN** the claim is a tinted strip along the top edge of the card, above the sentence

### Requirement: A quiet edit stays a line on the page

An edit nobody reacted to SHALL be one small gray line on the page, without a card. Opened, it SHALL be a card, and closed again
a line. Its changes SHALL open in a sheet and SHALL NOT be listed in the feed.

#### Scenario: An edit between two entries

- **WHEN** an edit stands between two ascents
- **THEN** it is a line on the page between their cards

#### Scenario: Someone reacts

- **WHEN** an edit gets a reaction
- **THEN** it is a card

### Requirement: What changes in a card moves the rest

When rows, reactions or an edit open or close, the card SHALL grow or shrink with them and the entries below SHALL move along. With reduced
motion everything SHALL take its place at once, and only colors and contents MAY fade.

#### Scenario: More rows

- **WHEN** a person opens the rows beyond the fourth
- **THEN** the card grows over them and the entries below move down together with its edge

#### Scenario: Reduced motion

- **WHEN** reduced motion is on and a person opens an edit
- **THEN** the card is at its full height at once
