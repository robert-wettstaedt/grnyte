## ADDED Requirements

### Requirement: In the native app, hidden controls also hide the system bars

In the native app the viewer SHALL fill the screen, and whenever its controls hide, the status bar, the Android navigation bar and the iOS home indicator SHALL hide with them and return when the controls do. The viewer SHALL have no separate fullscreen mode, and the player's own system controls SHALL NOT replace grnyte's.

#### Scenario: Watching a video

- **WHEN** a video plays in the app viewer and its controls hide after 3 seconds
- **THEN** the system bars hide too and the video uses the whole screen

#### Scenario: Stepping without leaving the screen

- **WHEN** a reader taps a paused video to show the controls
- **THEN** the system bars return together with the controls, and step back and forward are available

### Requirement: The native viewer turns with the phone

The native app's viewer SHALL follow the phone's orientation for photos and videos alike, while the rest of the app keeps its own orientation rules. Turning the phone SHALL keep the current item, its playback position and whether the controls are shown.

#### Scenario: A landscape video

- **WHEN** a reader turns the phone sideways while a landscape video plays
- **THEN** the video fills the wider screen and keeps playing from the same position

#### Scenario: Closing the viewer in landscape

- **WHEN** a reader closes the viewer while holding the phone sideways
- **THEN** the screen they return to keeps its own orientation rules
