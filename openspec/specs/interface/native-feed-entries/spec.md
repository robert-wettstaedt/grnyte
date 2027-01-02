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

### Requirement: Photos and videos fill the card

The photos and videos at the top of an entry SHALL run from one edge of the card to the other, without corners of their own and
with a small gap between them, cropped to one height. One SHALL take the whole width, two SHALL share it, and three or more SHALL
be a strip that fills the card, or scrolls sideways when they do not fit and then shows, at its start, a part of the first one that does not fit. A press SHALL open the photo or video in the viewer. A video SHALL fill its place without bars.

#### Scenario: One photo

- **WHEN** an entry has one photo
- **THEN** the photo is as wide as the card and the card's corners cut nothing else than the card itself

#### Scenario: Two photos

- **WHEN** an entry has two photos
- **THEN** each takes half of the card's width, with a small gap between them

#### Scenario: Many photos

- **WHEN** an entry has three or more photos or videos that do not fit the card together
- **THEN** they stand in one strip that starts at the card's edge and scrolls sideways to the other edge
- **AND** after a swipe the strip comes to rest with a photo at the card's start, or at its own end, never in between

#### Scenario: Three photos that fit

- **WHEN** an entry has three photos that together are narrower than the card
- **THEN** they are widened to fill the card and nothing scrolls

#### Scenario: Three upright photos on a phone

- **WHEN** an entry has three upright photos and two of them would just fill the card
- **THEN** the first two are a little narrower and a part of the third shows

#### Scenario: An upright video

- **WHEN** an entry has an upright video
- **THEN** its moving preview fills its place as its still picture does, cropped and without bars

#### Scenario: A wide card

- **WHEN** the card is as wide as on a tablet
- **THEN** the photos are taller than on a phone

#### Scenario: A phone on its side

- **WHEN** the window is low
- **THEN** the photos are as tall as on an upright phone

#### Scenario: A photo arrives or leaves

- **WHEN** a photo joins or leaves an entry that shows
- **THEN** it widens from nothing or narrows to nothing while it fades, and the others and the card take their new size and place in the same movement
- **AND** with reduced motion everything takes its place at once

### Requirement: The map of a new block fills the card

The small map in the row of a new block SHALL run from one edge of the card to the other, without corners of its own, above the
block's name. Pressing it SHALL open the block, as the name does.

#### Scenario: A new block

- **WHEN** someone added a block with a location
- **THEN** its row shows a map as wide as the card with the block's marker in the middle, and the name below it

#### Scenario: A block without a location

- **WHEN** someone added a block without a location
- **THEN** its row shows the name without a map
