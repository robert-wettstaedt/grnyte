# Spec Delta

## Purpose

How edits to the guidebook (areas, blocks, routes, a block's location and topo lines) made on a device without a
connection reach the server: in order, each checked against what its author saw, refused rather than overwriting
someone else's change, and applied once however late they arrive.

## ADDED Requirements

### Requirement: Guidebook edits work offline

In a PowerSync build, a person who may edit an area, a block or a route SHALL be able to save its edit form, set a
block's location and save a topo's lines while offline. The result SHALL show at once, and the write SHALL be sent
once the device is online, as `sync/offline-writes` describes.

#### Scenario: A grade fixed at the crag

- **WHEN** a maintainer changes a route's grade in airplane mode
- **THEN** the form finishes at once, the route's edit form shows the new grade and its page the "Not uploaded yet" mark, and once online the server has it and the route's shown grade follows

#### Scenario: A block pinned at the crag

- **WHEN** a maintainer sets a block's location from the phone in airplane mode
- **THEN** the map shows the block at the new position at once, and once online the server has it

#### Scenario: Topo lines drawn at the block

- **WHEN** a maintainer draws a route's line on a topo in airplane mode and saves
- **THEN** the topo shows the line at once, and once online the server has it

### Requirement: Topo lines need the topo's photo on the device

Offline, a topo's lines SHALL be editable only when the topo's photo is on the device. Otherwise the editor SHALL say
the photo is not downloaded and offer no line editing.

#### Scenario: A topo seen before

- **WHEN** a maintainer opens, in airplane mode, the topo editor for a topo whose photo they viewed online on that device
- **THEN** the photo shows and lines can be drawn and saved

#### Scenario: A topo never seen on the device

- **WHEN** a maintainer opens, in airplane mode, the topo editor for a topo whose photo was never loaded on that device
- **THEN** the editor says the photo is not downloaded, and no line can be drawn

### Requirement: Edits of one entity upload in the order they were made

Several queued edits of the same area, block, route or topo SHALL be sent in the order they were made. Each SHALL be
checked against the state the device showed when it was made, which includes the edits queued before it, so a later
edit keeps what an earlier one changed.

#### Scenario: Grade, then name

- **WHEN** a maintainer offline changes a route's grade, saves, then changes its name and saves
- **THEN** once online both edits are applied in that order, and the route has the new grade and the new name

#### Scenario: Two routes

- **WHEN** a maintainer offline edits route A, then route B, then route A again
- **THEN** once online all three are applied, and each route has its own changes

### Requirement: An edit writes only what it changed

An edit SHALL write only the fields it changed, and to a tag or first ascensionist list only the entries it added or
removed. A field or entry another member changed meanwhile and this edit did not touch SHALL keep the other member's
value. This holds for edits saved online too.

#### Scenario: Different fields

- **WHEN** a maintainer changes a route's grade offline while another member fixes a typo in its name online, and the maintainer's phone comes back online
- **THEN** the route has the new grade and the fixed name

#### Scenario: Different tags

- **WHEN** a maintainer adds the tag "crimpy" to a route offline while another member adds "slab" online
- **THEN** once the maintainer's edit is sent, the route has both tags

### Requirement: An edit is refused when a field it changed changed first

A queued edit SHALL be refused whole when a field, pin or set of topo lines it changed holds on the server neither
the value it replaced nor the edit's value, or the entity is gone. Later queued edits of that entity SHALL be refused
with it, unsent, under one notice that opens the newest of them. Edits of other entities SHALL still be sent.

#### Scenario: Someone else changed the same field

- **WHEN** a maintainer changes a route's grade offline while another member changes the same route's grade online, and the maintainer's phone comes back online
- **THEN** the offline edit is refused, the route keeps the other member's grade, and the notice shows both grades and offers the offline edit back in the form

#### Scenario: Someone else redrew a line

- **WHEN** a maintainer redraws route X's line on a topo offline while another member redraws the same line online
- **THEN** the offline save of the topo's lines is refused, and the topo keeps the other member's line

#### Scenario: A conflict while online

- **WHEN** a maintainer saves a route's grade online and another member changed that grade since the form opened
- **THEN** the form keeps the typed values and says the grade changed and to what, and saving again replaces it

#### Scenario: Someone else moved the pin

- **WHEN** a maintainer sets a block's location offline while another member moves the same block's pin online
- **THEN** the offline location is refused, and the block keeps the other member's pin

#### Scenario: A second edit behind a refused one

- **WHEN** a maintainer makes two offline edits of a route and the first is refused because the route changed meanwhile
- **THEN** the second is not sent and shows under the same notice, and opening it fills the form with the second edit, which carries both changes

#### Scenario: An unrelated edit behind a refused one

- **WHEN** a maintainer edits route A and then block B offline, and the edit of route A is refused
- **THEN** the edit of block B is sent and applied

#### Scenario: The route was deleted meanwhile

- **WHEN** a maintainer edits a route offline that another member deletes before the edit is sent
- **THEN** the edit is refused, and the notice offers only to dismiss it

#### Scenario: The permission ended meanwhile

- **WHEN** a maintainer's role in the region ends while an edit of theirs is queued
- **THEN** the edit is refused and nothing of it is written

### Requirement: An uploaded edit waits for the server's copy before the entity is edited again

While online, once every queued edit of an entity has been sent, an edit form or topo editor opened for it before
the server's copy reaches the device SHALL say it is waiting for that copy and SHALL NOT save. A form already open
keeps its values. A refused edit opened from the notice SHALL change only what the refused edits changed, and SHALL be
checked against the values the device shows then.

#### Scenario: Editing again right after a refusal

- **WHEN** a maintainer's route edit was refused and another write of theirs is still waiting to upload
- **THEN** the route's edit form says it is waiting for the server's copy and offers no save, and once the server's copy arrives the form opens with the server's values

#### Scenario: Saving a restored edit

- **WHEN** a maintainer opens a refused route edit from the notice once the server's copy has arrived, and saves it
- **THEN** the edit is checked against the server's values the device now shows, not against the values the refused edit started from

#### Scenario: A restored edit keeps the other member's changes

- **WHEN** a maintainer's offline grade change was refused because another member changed the grade and also fixed the name, and the maintainer opens it from the notice and saves
- **THEN** the form shows the fixed name and the offline grade, and the save changes only the grade

### Requirement: An edit applies once however late it is sent

However often a queued edit is sent while the server remembers its write id, the server SHALL apply it at most once.
After that, an edit whose result the server already holds SHALL answer as applied and write nothing. A field changed
back to the value the edit replaced, by someone else, before such a late resend, is the one case where the edit
applies again.

#### Scenario: Sent again after five weeks

- **WHEN** a queued route edit was applied but its answer was lost, and the device sends it again five weeks later
- **THEN** it answers as applied, the route is unchanged, and the edit history shows the change once

#### Scenario: Topo lines sent twice

- **WHEN** a queued save of topo lines was applied and is sent again
- **THEN** it answers as applied, and the topo's lines are as saved, once
