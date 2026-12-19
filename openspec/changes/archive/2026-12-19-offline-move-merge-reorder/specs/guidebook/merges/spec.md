# Spec Delta

## MODIFIED Requirements

### Requirement: A route merged across blocks leaves the old block's topos

When the source route is on another block than the survivor, its topo lines on the source block's topos SHALL be
removed, and the confirmation SHALL say how many. The merge SHALL be refused if the lines it would remove are no longer
the ones the confirmation counted when it arrives, even when their number is the same.

#### Scenario: Duplicate on a neighbouring block

- **WHEN** a route drawn on one topo of block 14 merges into a route on block 12
- **THEN** the confirmation names one topo line to be removed, and the survivor is drawn on no topo of block 14

#### Scenario: A line redrawn meanwhile

- **WHEN** someone redraws the source route's line on block 14 after the confirmation showed one line
- **THEN** the merge is refused, although the count is still one

### Requirement: A merge is confirmed with what it will move

Before merging, the person SHALL see the survivor and counts of what moves to it (ascents, photos, topos, children)
and of topo lines removed, counted from what is on the device, online and offline. Confirming SHALL be a destructive
action. Dismissing it SHALL change nothing.

#### Scenario: Confirmation counts

- **WHEN** the source block's routes hold 12 ascents and the block 3 photos and 1 topo
- **THEN** the confirmation says 12 ascents, 3 photos and 1 topo move to the survivor

#### Scenario: Confirmation offline

- **WHEN** a maintainer opens a block merge in airplane mode
- **THEN** the confirmation shows the same counts as online

## ADDED Requirements

### Requirement: A merge works offline

Merging two areas, blocks or routes SHALL work online and offline, also when either was made offline and not uploaded
yet. Once confirmed, the survivor SHALL show the chosen values and the source's children, ascents, topos and photos at
once, the source SHALL disappear, and the merge SHALL be sent once the device can reach the app server.

#### Scenario: Merging duplicate routes in airplane mode

- **WHEN** a maintainer merges route 7 into route 9 in airplane mode, and a climber's ascent is logged on route 7
- **THEN** route 7 disappears at once, route 9 lists the ascent, and the climber's logbook still shows it

#### Scenario: Merging a route made offline

- **WHEN** a maintainer adds a route offline, notices it duplicates route 9, and merges it into route 9 before the device is online
- **THEN** the route is created and then merged on the server, and if its create is refused the merge is refused with it

### Requirement: A merge is refused when what it was made from changed first

A merge SHALL carry the survivor's values it overwrites as the device showed them. The server SHALL refuse the merge
when either entity is gone or merged elsewhere, when one of those values changed, or when a block merge's chosen pin
belongs to neither block. It SHALL also refuse it when a field of the source gained a value that differs from the
survivor's and the merge does not answer it, since nobody chose which to keep. Values the merge does not overwrite SHALL
NOT be checked.

#### Scenario: Survivor renamed meanwhile

- **WHEN** a maintainer merges route 7 into route 9 offline, taking route 7's name, and another member renames route 9 before the merge uploads
- **THEN** the merge is refused, both routes stay, and the notice offers to open route 7

#### Scenario: A value the merge keeps

- **WHEN** a maintainer merges route 7 into route 9 offline, keeping route 9's grade, and another member changes route 9's grade first
- **THEN** the merge applies and route 9 keeps the other member's grade

#### Scenario: The source gains a value meanwhile

- **WHEN** a maintainer merges block 3 into block 4 offline while only block 4 has a location, and another member sets a location on block 3 before the merge uploads
- **THEN** the merge is refused, both blocks and both locations stay, and the notice offers to open block 3

#### Scenario: A move of the survivor after a refused merge

- **WHEN** a maintainer merges block 3 into block 4 offline, then moves block 4 to another sector, and the merge is refused
- **THEN** the move is refused with it without being sent, and a rename of block 4 queued after the merge is still applied

### Requirement: A merge applies once

A merge SHALL apply once however often and however late it is sent. A merge arriving when its source is already merged
into that survivor, or into what that survivor was merged into since, SHALL answer as applied and change nothing, to a
person who may still make that merge; anyone else SHALL get the not-found answer of any merge.

#### Scenario: Sent again after its answer was lost

- **WHEN** a merge applied on the server, its answer was lost, and the device sends it again a day later
- **THEN** it answers as applied, and nothing more moves to the survivor

#### Scenario: Sent again after the survivor was merged on

- **WHEN** route 7 was merged into route 9, route 9 was then merged into route 11, and the first merge is sent again
- **THEN** it answers as applied and changes nothing

#### Scenario: Sent again by someone who lost the right

- **WHEN** a merge applied, its maker's role no longer allows deleting the source, and the merge is sent again
- **THEN** it answers not found and changes nothing
