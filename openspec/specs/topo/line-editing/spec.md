# topo/line-editing Specification

## Purpose

The rules by which a person draws and changes the lines of a topo, the same in every app that has the editor. A hold is the place on the photo where a point of a line lies. The finish of a line is a top hold or a topout.

## Requirements

### Requirement: Points keep their order by kind

A line SHALL hold at most two start holds and at most one top. Its start holds SHALL come first and its top last, whatever order they were
placed in. A third start hold SHALL NOT be added. A second top SHALL take the place of the first.

#### Scenario: A middle point after the top

- **WHEN** a line has a start and a top and a middle point is placed
- **THEN** the middle point SHALL stand before the top

#### Scenario: A third start hold

- **WHEN** a line has two start holds and another one is placed
- **THEN** the line SHALL stay as it was

### Requirement: A press near a point of the same line chooses it

While a kind of point is being placed, a press within reach of a point of the chosen line SHALL choose that point and place none. Which point is chosen, or where the new one lands, SHALL be shown while the finger is down.

#### Scenario: On the line's own hold

- **WHEN** a middle point is being placed and the finger lifts on the line's start hold
- **THEN** the start hold SHALL be chosen and the line SHALL have as many points as before

### Requirement: Points snap to holds of other lines

A point that is placed or dragged within reach of a point of another line SHALL take that point's exact place. A placed or dragged point SHALL NOT snap to a point of its own line. The reach SHALL be the same distance on the screen in both directions, at any zoom and any shape of photo.

#### Scenario: Two routes share a start

- **WHEN** the start of a second line is placed close to the start of the first
- **THEN** both lines SHALL start at the same place

#### Scenario: Dragged towards its neighbour

- **WHEN** a middle point is dragged close to the next point of its own line
- **THEN** it SHALL stay under the finger

### Requirement: A point can be added between two others

Between two neighbouring points along the climb the editor SHALL offer to add a middle point, in the middle between them. The added point SHALL snap to any point within reach but those two. It SHALL NOT offer one between two start holds, or while a kind of point is being placed.

#### Scenario: Two start holds

- **WHEN** a line has two start holds, a middle point and a top
- **THEN** a point SHALL be offered after the second start hold and after the middle point, and nowhere else

### Requirement: Every change can be undone

Each placed, added, moved or deleted point, each moved, added or removed line and each change of the finish SHALL be one step that can be undone
and done again, without a limit, for each photo on its own. One drag SHALL be one step.

#### Scenario: A long drag

- **WHEN** a point is dragged across the photo and the change is undone once
- **THEN** the point SHALL be back where the drag began

### Requirement: A press without a movement keeps the steps

While no kind of point is being placed, a press on a point or a line that is let go without the finger moving SHALL be no step and SHALL keep what can be done again.

#### Scenario: A tap after an undo

- **WHEN** a change was undone and a point is then only tapped
- **THEN** the change SHALL still be able to be done again

### Requirement: Undo steps end with the drawing

The steps of a photo SHALL end when its lines are discarded or its save has reached the device again. A deleted route's line SHALL NOT come back
with an undo of a drawing step. When the route's deletion is undone in the editor, its line SHALL come back. Where the photo's drawing from before the deletion is still open, it SHALL come back with its own unsaved changes, and steps made before that SHALL NOT change it. Where that drawing has ended, by a discard or by a save that has reached the device, it SHALL be the stored line. Where a change was made to the photo after the route was deleted and its drawing from before the deletion had ended or never begun, the line SHALL show once that change is discarded or the editor is opened again, and no save SHALL remove it.

#### Scenario: A route was deleted

- **WHEN** a route with a line on the photo is deleted and an earlier change is undone
- **THEN** the route's line SHALL stay away

#### Scenario: The deleted route is restored

- **WHEN** a photo has a change, a route with a line on it is deleted in the editor and its deletion is undone there
- **THEN** its line SHALL be in the drawing as it was before the deletion, and the next save SHALL NOT remove it

#### Scenario: Undone between the deletion and its undo

- **WHEN** a route with a line on the photo is deleted, an earlier change is undone, and then the deletion is undone
- **THEN** the route's line SHALL be in the drawing, and no undo or redo SHALL take it away

### Requirement: A save sends only the lines that changed

A save SHALL hold each line that was drawn, redrawn or removed since the first change or the last save, and no other. A deleted route's line SHALL NOT be in it. Changes made after a save and before its lines are back on the device are not covered here: today they can be lost (issue 2043).

#### Scenario: Someone else's line arrives

- **WHEN** a person moved a point of one line and another line arrives from the server before the save
- **THEN** the save SHALL hold the moved line alone

#### Scenario: Two points on one place

- **WHEN** two neighbouring points of a line lie on exactly the same place
- **THEN** the save SHALL hold one of them, and the top before any other kind

### Requirement: A save names the line it replaces

For each line a save SHALL name the earlier one: the line the device had at the first change, or the one the last save stored. Lines that arrive
from others while a person draws SHALL NOT change it. After a save that was refused because someone else changed a line, the changed lines SHALL be laid on the lines the device has now, and
those SHALL be the earlier lines of the next save. The steps that can be undone or done again SHALL be laid on them in the same way.

#### Scenario: Saved again after a refusal

- **WHEN** a save was refused because someone else redrew the same line, and the person saves again
- **THEN** the save SHALL name the other person's line as the earlier one and SHALL leave every other line alone

#### Scenario: Undone after a refusal

- **WHEN** someone else added a line, a save was refused and sent again, and the person then undoes a change
- **THEN** the added line SHALL stay in the drawing, and the next save SHALL NOT remove it

### Requirement: Nothing is editable before the lines are known

While the device cannot say yet which lines a photo has, a press or a key SHALL change no line.

#### Scenario: The lines are still loading

- **WHEN** a route is added to a photo whose lines are not known yet
- **THEN** no line SHALL be added and no step SHALL be there to undo
