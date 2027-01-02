## MODIFIED Requirements

### Requirement: A refused create can be saved again with its dependents

A refused create of an area, block, route or ascent SHALL keep its dependent writes, unchanged, under one notice that names it and counts them. Open SHALL fill its add form with what was typed and say what to fix. A refused create of an area under a parent that is no longer on the device SHALL have no Open, unless it was refused for that parent. Saving SHALL send it again under the same device id, then its dependents in their original order. Discard SHALL drop the group, with Undo. Copy SHALL offer the group's text.

#### Scenario: A sector refused for its name

- **WHEN** a maintainer adds a sector offline with three blocks, and the server refuses the sector because a sector of that name was added meanwhile
- **THEN** one notice says the sector was not added and that 3 more changes wait with it, and Open fills the add form with the sector's name marked

#### Scenario: Saved again

- **WHEN** the maintainer renames the sector in the reopened form and saves
- **THEN** the sector and its three blocks reach the server in their original order, under the new name

#### Scenario: Discarded

- **WHEN** the maintainer taps Discard on the notice
- **THEN** the sector and its blocks leave the device, Undo brings them back, and nothing is sent

#### Scenario: An ascent refused with an edit behind it

- **WHEN** a climber logs an ascent offline with the notes "wet", edits the notes to "wet, slopey", and the server refuses the ascent
- **THEN** one notice says the ascent was not saved and that 1 more change waits with it, Open fills the add form with "wet", Copy offers "wet" and then "wet, slopey", and saving sends the ascent and then the edit, so the server holds "wet, slopey"

#### Scenario: An area whose parent left the device after the refusal

- **WHEN** an area added offline is refused for its name, and its parent area is deleted before the notice is opened
- **THEN** the notice has no Open, and Copy and Discard still work
