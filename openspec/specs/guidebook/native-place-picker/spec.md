# guidebook/native-place-picker Specification

## Purpose

Lets a person pick a place in the guidebook in the native app, by going through its levels or by searching, as the
first step of moving or merging an entry.

## Requirements

### Requirement: A level shows as rows

The picker SHALL show the entries of one level as rows. Each row shows what kind of thing the entry is, its name and,
where the caller gives it, where it lies.

#### Scenario: Areas and blocks of a level

- **WHEN** the picker gets areas and blocks as its rows
- **THEN** each row shows the entry's name and its kind as an icon and a word
- **AND** a sector is called a sector, never an area

#### Scenario: A row of a search says where it lies

- **WHEN** a row comes with the names of what it lies in
- **THEN** the row shows them below its name

### Requirement: A row is opened, picked or only read

A row that can be opened SHALL show that it leads one level down and report the press as an opening. A row that
cannot be opened SHALL report the press as a pick. A row that only shows what is there SHALL not answer a press.

#### Scenario: Opening a row

- **WHEN** a person presses a row that can be opened
- **THEN** the picker reports that row as opened and not as picked

#### Scenario: Picking a row

- **WHEN** a person presses a row that cannot be opened
- **THEN** the picker reports that row as picked

#### Scenario: A row that only informs

- **WHEN** a person presses a row that only shows what is there
- **THEN** nothing is reported and the row does not look pressed

### Requirement: A row that cannot be picked says why

A row that cannot be picked SHALL look weaker than the others, SHALL not answer a press, and SHALL show the reason
the caller gives in words that stay readable. A screen reader SHALL read the row as unavailable, with its reason.
No row SHALL be weak without a reason: the PWA's picker has such rows, the native one does not.

#### Scenario: A row with a reason

- **WHEN** a row comes with a reason
- **THEN** the reason stands below its name and a press reports nothing

#### Scenario: A screen reader on such a row

- **WHEN** a screen reader reaches a row that cannot be picked
- **THEN** it reads the name, the kind, the reason and that the row is unavailable

### Requirement: Rows listed first have their own heading

Rows the caller lists first SHALL stand above the others as a group under the caller's heading. A row in both lists
SHALL stand once, in the first group.

#### Scenario: Neighbours before the rest

- **WHEN** the picker gets rows to list first and other rows
- **THEN** the first group stands above under its heading, and the others follow as a group of their own

#### Scenario: Only one group

- **WHEN** there are no rows to list first
- **THEN** the rows stand without a heading

### Requirement: Entries of different kinds with the same number stay apart

The picker SHALL treat an area and a block with the same id as two rows, and as two levels of the path.

#### Scenario: Area 5 and block 5 in one level

- **WHEN** a level holds an area and a block that share an id
- **THEN** both rows show, and a press on either reports that one

#### Scenario: Block 5 opened inside area 5

- **WHEN** the level changes from an area to a block with the same id
- **THEN** the picker shows it as a new level, from its top

### Requirement: A path line says where the level lies

Where the caller gives a path, the picker SHALL show it above the rows as one line that never wraps, from the region
to the level being shown. Every part but the last SHALL be a link that reports its level to the caller. The last
SHALL be marked as the current place and be no link. The line SHALL keep its end in view, and SHALL not show while a
search text is there.

#### Scenario: Going up by the path

- **WHEN** a person presses a part of the path before the last
- **THEN** the picker reports that level to the caller

#### Scenario: A deep path

- **WHEN** the path is longer than the window is wide
- **THEN** it stays on one line, shows the current level, and scrolls sideways to the region

#### Scenario: Searching

- **WHEN** the search field holds a text
- **THEN** the path line is not shown

#### Scenario: No levels

- **WHEN** the caller gives no path
- **THEN** no path line shows

### Requirement: Android's back goes up a level

On Android, while the picker's screen is in front, the system's back SHALL first end a search, and otherwise, while
the path has more than one level, take the picker one level up. In both cases it SHALL not leave the picker. At the
first level without a search, back SHALL behave as the screen around the picker decides.

#### Scenario: Back in a deep level

- **WHEN** a person uses back three levels below the region
- **THEN** the picker reports the level above to the caller, and the screen stays

#### Scenario: Back during a search

- **WHEN** a person uses back while the search field holds a text
- **THEN** the field is emptied, the caller gets an empty text, and the level stays

#### Scenario: Back at the first level

- **WHEN** a person uses back at the region's level with an empty search field
- **THEN** the picker does not take it

### Requirement: A change of level is shown as a step

When a person changes the level, the new rows SHALL come in from the side the step goes to: from the trailing side
after a row was opened, from the leading side after a press on the path or Android's back. With reduced motion the
rows SHALL change with a fade alone.

#### Scenario: Opening a sector

- **WHEN** the caller answers an opened row with the rows of the level below
- **THEN** the new rows come in from the trailing side and start at the top of the list

#### Scenario: Reduced motion

- **WHEN** reduced motion is on and the level changes
- **THEN** the rows change without travel

### Requirement: The picker has a search

The picker SHALL show a search field with the caller's prompt, report every change of its text to the caller, and
show the rows the caller answers with.

#### Scenario: Typing

- **WHEN** a person types into the search field
- **THEN** the caller gets the text, and the picker shows the rows it is given for it

#### Scenario: The caller empties the search

- **WHEN** the caller answers an opened search result with an empty search text
- **THEN** the field is empty too, and the next key starts a new search

### Requirement: Rows keep their place while more arrive

While the rows of one level or one search text are still arriving, a row already shown SHALL keep its place, and new
rows SHALL follow the ones that are there. Another level or another search text SHALL place the rows anew.

#### Scenario: More rows sync in

- **WHEN** a further row arrives that would sort above a row already shown
- **THEN** the shown row stays where it is and the new one stands below the ones that were there

#### Scenario: A new search text

- **WHEN** the search text changes
- **THEN** the rows stand in the order the caller gives them

### Requirement: Loading and empty are told apart

Until the caller says that the rows are whole, an empty picker SHALL show placeholders in the shape and place of its
rows and SHALL not say that there is nothing. Once they are whole and there are none, a level SHALL show the caller's
words for that, and a search SHALL say that nothing matches its text, at the top where the keyboard does not cover it.

#### Scenario: Still loading

- **WHEN** there are no rows and they are not whole yet
- **THEN** placeholders show, and no text says that nothing was found

#### Scenario: Nothing there

- **WHEN** there are no rows, they are whole and the search field is empty
- **THEN** the caller's words for an empty level show, and a screen reader reads them out

#### Scenario: A search without a match

- **WHEN** there are no rows, they are whole and the search field holds a text
- **THEN** a notice at the top of the list names the text that matched nothing, and a screen reader reads it out

### Requirement: A long level scrolls smoothly

The picker SHALL draw only the rows in reach, so that a level with hundreds of entries opens and scrolls without
stalling.

#### Scenario: Hundreds of rows

- **WHEN** a level has 500 rows
- **THEN** the first rows show at once and the list scrolls to its end without blank stretches that stay

### Requirement: Every text and control is reachable

Every control of the picker SHALL be reachable and named for VoiceOver and TalkBack, its texts SHALL follow the
system's text size, and it SHALL work in light and dark, in English and German, on phones and tablets in both
orientations.

#### Scenario: Large text

- **WHEN** the system's text size is at its largest
- **THEN** no name or reason is cut off where the row can grow
