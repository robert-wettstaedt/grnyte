# Spec Delta

## ADDED Requirements

### Requirement: The location button sits with the layers button

The map SHALL show a location button at the bottom right, in one group with the layers button, with the location
button nearest the bottom edge. Where the window is too low for the two above each other, they SHALL stand side by
side. Neither SHALL cover the map's credit. The button SHALL look different while the map follows the reader, and SHALL
tell assistive technology so.

#### Scenario: Following

- **WHEN** the reader presses the location button and a position arrives
- **THEN** the map SHALL move to the position, and the button SHALL show its active look until the reader moves the map

#### Scenario: A low window with a place open

- **WHEN** a phone is held sideways and a place is open
- **THEN** both buttons SHALL be fully visible and take taps

### Requirement: The map asks for the location only on a press

The map SHALL NOT ask for the location permission when it opens. A press on the location button SHALL ask while the
system still asks. Where the system no longer asks, the press SHALL offer the app's page in the system settings.
A press with location switched off for the whole device SHALL say so. The button SHALL show its active look only once
the location is allowed.

#### Scenario: First press

- **WHEN** the reader presses the location button and the permission was never asked
- **THEN** the system's permission prompt SHALL show

#### Scenario: Opening the map with the permission granted

- **WHEN** the reader opens the map and the permission is granted
- **THEN** the position SHALL show, the map SHALL NOT move to it, and no prompt SHALL show

#### Scenario: Refused for good

- **WHEN** the reader presses the location button and the system no longer asks
- **THEN** a dialog SHALL say that location access is off and offer to open the settings

### Requirement: The reader's position shows with its uncertainty and direction

While the map is in view and a position is known, the map SHALL draw it above every marker: a dot, a circle with the
radius of the fix's uncertainty, and a cone toward where the top of the screen points, from the compass. The cone SHALL
point the same way in every screen orientation. With an approximate location the map SHALL draw the circle only, and following SHALL keep the whole circle in view. The
app SHALL NOT read the location while it is in the background. A tap
on a place under the position SHALL open the place. While the map follows the reader beside an open place, the position
SHALL stand in the part of the map the place leaves free. The app SHALL stop reading the location while the map is not
in view, a full page over it included.

#### Scenario: Turning on the spot

- **WHEN** the reader turns with the phone in hand
- **THEN** the cone SHALL turn with them and the dot SHALL stay

#### Scenario: An old position

- **WHEN** an Android phone has reported no exact position for twenty seconds while the map shows one
- **THEN** the map SHALL draw the dot and the circle grey and no cone, until the next position

#### Scenario: Approximate location

- **WHEN** the reader granted only an approximate location
- **THEN** the map SHALL show a circle of that uncertainty and no dot or cone

#### Scenario: A phone without Google Play services

- **WHEN** the phone has no Google Play services
- **THEN** the position and the cone SHALL show as on any other phone
