# interface/content-notices Specification

## Purpose

What a native page shows in place of content it does not have (an empty list, a search without a match, an entry that is gone, a read that failed), so that a reader knows why it is missing and what they can do.

## Requirements

### Requirement: The notice has one form

The notice that stands in for missing content on a native page SHALL show a symbol, a short title and one sentence, in that
order and centered, in the platform's own type and colors. The title MAY be left out where the page's header already says
it.

#### Scenario: All parts

- **WHEN** a notice has a title, a sentence and a button
- **THEN** it SHALL show the symbol, the title, the sentence and the button below each other

#### Scenario: Without a title

- **WHEN** a notice has no title
- **THEN** the sentence SHALL follow the symbol, without an empty line between them

### Requirement: The notice holds at most one button

The notice SHALL hold one button when it is given a way on, and none otherwise.

#### Scenario: A way on

- **WHEN** the reader taps the button
- **THEN** what the page gave as the way on SHALL happen

### Requirement: The notice stands in the free room and never loses text

The notice SHALL stand in the middle of the room it is given. When it needs more than that room, it SHALL take its full
height and scroll with the page, and no text SHALL be shortened.

#### Scenario: Shorter than the room

- **WHEN** a notice is shorter than its room
- **THEN** the space above and below it SHALL be equal

#### Scenario: Largest text on a phone on its side

- **WHEN** the notice is taller than its room
- **THEN** every line and the button SHALL be reachable by scrolling

### Requirement: A screen reader gets the words, not the drawing

A screen reader SHALL read the title, then the sentence, then the button. It SHALL NOT read the symbol. The title SHALL be a
heading, except on iOS, where the system's own view does not mark it as one.

#### Scenario: Moving through a notice

- **WHEN** a screen reader moves through a notice with a button
- **THEN** it SHALL stop at the title, the sentence and the button, and nowhere else

### Requirement: The notice appears without a jump

A notice that takes the place of content SHALL fade in where it stands. In a list that starts anew once it has loaded, the
notice SHALL be there at once, as the list's rows are. With reduced motion it SHALL always be there at once.

#### Scenario: In place of rows

- **WHEN** a filter leaves a list without rows
- **THEN** the notice SHALL fade in where it stands, without moving

#### Scenario: In place of placeholders

- **WHEN** a list has loaded, starts anew and has no rows
- **THEN** the notice SHALL show at once, without a fade

#### Scenario: Reduced motion

- **WHEN** the system's reduced motion is on and a notice appears
- **THEN** it SHALL show at once, without a fade
