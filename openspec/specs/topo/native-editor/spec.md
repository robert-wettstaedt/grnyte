# topo/native-editor Specification

## Purpose

The stage of the native topo editor: a topo's photo that lines are drawn on with a finger, and the tools of the selected line.

## Requirements

### Requirement: The photo is never covered by the tools

The tools of the selected line SHALL stand in a panel below the photo, or beside it in a window that is low and wide.
The photo SHALL be shown whole in the room that is left. With no line selected, a "Routes" button SHALL take the panel's place. In a window too low for all of the panel, the panel SHALL scroll.

#### Scenario: A phone held upright

- **WHEN** a line is selected on a phone held upright
- **THEN** the panel SHALL stand below the photo and the whole photo SHALL show above it

#### Scenario: A phone on its side

- **WHEN** a line is selected on a phone held sideways
- **THEN** the panel SHALL stand beside the photo

### Requirement: The panel works on the selected line

The panel SHALL show the route's grade and name, a button that deletes the selected point, a menu with the line's other
actions, and a button that closes the panel. It SHALL have one button for each kind of point with how many the line has,
and a choice between a finish hold and a top out. The delete button SHALL keep its place and be off while no point is
selected. Closing the panel SHALL keep the line as it is drawn.

#### Scenario: Closing

- **WHEN** a person has moved a point and closes the panel
- **THEN** the line SHALL stay as it is drawn and "Routes" SHALL be back

#### Scenario: A long name in large text

- **WHEN** the route's name does not fit beside the buttons
- **THEN** every button SHALL stay whole and reachable

### Requirement: A kind button places points until it is pressed again

A press on a kind's button SHALL switch it on, and a second press or a press on another kind SHALL switch it off. While
one is on, a finger that lifts from the photo SHALL place a point of that kind, or select the line's own point there. The button of the start
SHALL be off at two start holds and that of the top at one top. It SHALL NOT be lit because a point of its kind is selected.

#### Scenario: The second start hold

- **WHEN** "Start" is on and the second start hold is placed
- **THEN** "Start" SHALL be off, no kind SHALL be on, and the next touch SHALL place nothing

### Requirement: Fingers on the photo with no kind on

With no kind on, a drag that begins on a point of the selected line SHALL move that point, one on the line SHALL move the
line, and one elsewhere SHALL move the enlarged photo. A tap on a point SHALL select it, on a + SHALL insert a point, on
another line SHALL select that line, and on the bare photo SHALL select nothing and close the panel.

#### Scenario: A tap beside the lines

- **WHEN** a line is selected and the bare photo is tapped
- **THEN** no line SHALL be selected

### Requirement: Zooming never draws

Two fingers SHALL zoom and move the photo at any time. A touch that a second finger joins SHALL place no point, whether the
second finger comes at once or later, and the finger that stays behind SHALL place none either.

#### Scenario: A pinch while a kind is on

- **WHEN** "Middle" is on and a person pinches
- **THEN** the photo SHALL zoom and the line SHALL have as many points as before

### Requirement: The finger does not hide where a point lands

While a point is placed or dragged, a magnifier away from the finger SHALL show the photo around the place where the point
lands, and a ring SHALL mark a hold it snaps to. It SHALL stay inside the photo's area.

#### Scenario: At the top of the photo

- **WHEN** a point is dragged to the top edge of the photo
- **THEN** the magnifier SHALL stand below the finger

### Requirement: One press brings the whole photo back

A pinch SHALL take the photo from half its fitted size up to the viewer's largest zoom. While the photo is not at fit, a button with the zoom ("2.0x", "0.5x") SHALL stand at the bottom right of the photo's area and reset
zoom and position. With no kind on, a double tap SHALL do the same, and SHALL enlarge the photo when it is at fit.

#### Scenario: Reset

- **WHEN** the photo is enlarged and the button is pressed
- **THEN** the whole photo SHALL show and the button SHALL go

#### Scenario: Smaller than the screen

- **WHEN** a person pinches the whole photo smaller and lets go
- **THEN** it SHALL stay smaller, in the middle, and its points SHALL still be dragged to its edges

### Requirement: Nothing is drawn against a photo that is not there

Until the photo shows, and when it cannot be loaded, no touch on it SHALL change a line, and the buttons for the kinds of point and the finish SHALL be disabled. While it loads, grey shapes SHALL pulse in the place of the photo, and of "Routes" while the lines are read. A photo that cannot be loaded SHALL say "Photo unavailable", or offline "Photo not available offline". A topo with a line in the old format SHALL show its lines and say that it cannot be edited.

#### Scenario: Offline without the photo

- **WHEN** the photo is not on the device and there is no connection
- **THEN** the reason SHALL be shown and a touch SHALL place nothing

#### Scenario: A line in the old format

- **WHEN** a topo with a line in the old format is touched
- **THEN** no line SHALL be selected, no panel SHALL open, and zooming SHALL still work

### Requirement: A refused save and a conflict show in place

A notice SHALL be able to stand above the photo in amber. For a line that someone else changed, the panel SHALL say who and when and offer the own version and theirs, and the other version SHALL be drawn dashed.

#### Scenario: Someone else redrew the line

- **WHEN** the selected line has another version
- **THEN** the panel SHALL offer both, and the one not chosen SHALL be drawn dashed

### Requirement: The tools can be used without seeing the photo

Each button SHALL have a name, a role and its state for a screen reader, and a kind's button SHALL say how many points of its kind the line has.
What the magnifier, the rings and the points show SHALL NOT be read out.

#### Scenario: A kind that is on

- **WHEN** a screen reader reaches "Start" while it is on and the line has one start hold
- **THEN** it SHALL say the name, "1 of 2" and that it is on
