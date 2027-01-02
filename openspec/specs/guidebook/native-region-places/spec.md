# guidebook/native-region-places Specification

## Purpose

Answers which areas and blocks a region holds and where each one lies, from what is on the device, so that the native
app can let a person pick one of them, online and offline.

## Requirements

### Requirement: A region's areas and blocks are read from the device

The read SHALL answer every area, sector and block of one region that is on the device and none of another region. It
SHALL work without a connection and SHALL follow changes while it is in use.

#### Scenario: Two regions on the device

- **WHEN** the places of region 1 are read on a device that also holds region 2
- **THEN** only places of region 1 are answered

#### Scenario: A place made offline

- **WHEN** a person adds a block without a connection and the region's places are read
- **THEN** the block is among them, with the uuid a later write can name it by

#### Scenario: An area with neither blocks nor areas

- **WHEN** an area holds nothing yet
- **THEN** it is answered as an area, and that its type is still open is told apart from an area that holds areas

### Requirement: Each place says where it lies

Each place SHALL come with the areas above it, from the outermost down to its parent, however deep they nest.

#### Scenario: A block three areas deep

- **WHEN** a block lies in a sector in an area in another area
- **THEN** all three are named in that order

#### Scenario: Two areas that lie in each other on the device

- **WHEN** moves that are not confirmed yet leave two areas in each other
- **THEN** the read still answers, and names no area twice above a place

### Requirement: A place without a name has one to show

A block without a name SHALL be shown by its number in its sector, as everywhere in the app, and its stored name SHALL
stay told apart from the shown one.

#### Scenario: The third block has no name

- **WHEN** the third block of a sector has no name
- **THEN** it is shown as "Block 3", and its stored name is empty

### Requirement: A level lists blocks in their order and areas by name

The rows of one level SHALL be its blocks in the sector's order, those of the same order by
number, then its areas by name in the reader's language.

#### Scenario: Names with numbers

- **WHEN** a level holds the areas "Wall 10" and "Wall 2"
- **THEN** "Wall 2" stands first

### Requirement: A search matches the shown name

A search SHALL answer the places whose shown name holds the text, in either case and without the spaces around it, by
name. An empty text SHALL answer none.

#### Scenario: Part of a name

- **WHEN** the text is " moss "
- **THEN** "Moss Wall" is among the answers

### Requirement: Loading is told apart from empty

The read SHALL say whether its answer is whole. It is not whole before the guidebook has arrived on the device once.

#### Scenario: Before the first sync

- **WHEN** no place is on the device and the guidebook has not arrived yet
- **THEN** the answer is empty and not whole

### Requirement: A failed read is told apart from an empty one

The read SHALL say when it failed, and SHALL offer to read again.

#### Scenario: The device database refuses the read

- **WHEN** reading the places fails
- **THEN** the answer says that it failed and is not whole, and reading again can answer the places
