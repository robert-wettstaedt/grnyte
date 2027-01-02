## MODIFIED Requirements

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
