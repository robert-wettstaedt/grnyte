## ADDED Requirements

### Requirement: Two fingers zoom in the native viewer

In the native app, two fingers on a photo or video in the media viewer SHALL zoom it and SHALL NOT bring another file into view, also when they first move sideways or land one after the other. If the first finger had already pulled the next file in, the viewer SHALL go back to the file under the fingers. A second finger SHALL also end a drag that would close the viewer.

#### Scenario: A pinch that starts sideways

- **WHEN** a person puts two fingers on a photo, moves both to the left and then spreads them
- **THEN** the photo is enlarged and the next one was never in view

#### Scenario: A late second finger

- **WHEN** a person starts to swipe to the next photo and puts a second finger down before it is there
- **THEN** the viewer goes back to the photo they started on, and spreading the fingers enlarges it

#### Scenario: A late second finger on the next photo

- **WHEN** a person has pulled the next photo in and puts the second finger down on that one
- **THEN** the viewer goes back to the photo they started on

#### Scenario: A late second finger while dragging down

- **WHEN** a person starts to drag a photo down and puts a second finger down
- **THEN** the photo goes back to its place and the viewer stays open

### Requirement: One finger works as before after two

In the native app, once all fingers have left the media viewer, one finger SHALL page, pan an enlarged photo and drag the viewer closed as before, also when the two fingers did not zoom.

#### Scenario: Two fingers that did nothing

- **WHEN** a person touches a photo with two fingers without moving them, lifts them and swipes sideways
- **THEN** the next photo comes into view
