# interface/native-actions Specification

## Purpose

Lets a person act on a place or a route from one row of buttons that say in words what they do, the same on every such screen of the native app.

## Requirements

### Requirement: The row leads with the main action

The row of a place or route SHALL have this order: directions, show on map, favorite, then more or share. Directions SHALL come first and be filled. Where there is no destination, and for an area, favorite SHALL come first, and no button SHALL be filled as the main one, because favorite's own look says whether it is on. A parking spot SHALL have no favorite. An action that is not possible SHALL be left out.

#### Scenario: A block with a location

- **WHEN** a person opens a block that has a location
- **THEN** the row shows Directions, Map, Favorite and More in this order, and Directions is filled

#### Scenario: A route without a location

- **WHEN** a person opens a route whose block has no location
- **THEN** the row shows Favorite and More

#### Scenario: An area

- **WHEN** a person opens an area
- **THEN** the row shows Favorite, Map and More, and an area that is not saved has no filled button

### Requirement: Sharing is in the more menu

The more menu SHALL start with Share, set apart from the entries the person's role allows. Where the role allows no entry, and on a parking spot, the row SHALL show Share as a button in the place of More.

#### Scenario: A member shares a block

- **WHEN** a member opens the more menu of a block and presses Share
- **THEN** the system's share sheet opens with the block's link

#### Scenario: Nothing but sharing

- **WHEN** a person opens a parking spot
- **THEN** the row shows Share as its last button, and no More

#### Scenario: The role is not known yet

- **WHEN** a place is drawn before the person's role has been read
- **THEN** the row shows More, and its menu holds Share

### Requirement: Buttons on iOS are equal tiles

On iOS every action of the row SHALL be a tile with its icon above its word. Tiles SHALL be equally high, and those on one line equally wide, up to a largest width and at least 44 points in both directions. Where a word would not fit, the tiles SHALL break into two lines. A word SHALL never be cut off.

#### Scenario: A phone

- **WHEN** a person opens a block on a phone 390 points wide
- **THEN** four tiles of equal width fill the line

#### Scenario: Large text

- **WHEN** a person opens a block with the largest text size
- **THEN** the tiles stand two by two, and every word can be read in full

#### Scenario: A wide page

- **WHEN** a person opens a route on a tablet
- **THEN** the tiles stop at their largest width and start at the leading edge

### Requirement: Buttons on Android follow Material

On Android the first action and show on map SHALL carry their word after the icon, and the others SHALL be icon buttons. Where they do not fit on one line, the last ones SHALL go to a second line. A word SHALL never be cut off.

#### Scenario: A phone

- **WHEN** a person opens a block on a phone 360 dp wide at the normal text size
- **THEN** Directions and Map show their word, Favorite and More only their icon, all on one line

#### Scenario: A narrow window or large text

- **WHEN** a person opens a block in a window 320 dp wide, or with the largest text
- **THEN** every button is whole and can be pressed, on two lines where one is too short

### Requirement: Favorite shows its state

Favorite SHALL show whether the person saved the place or route, and beside its icon how many people did where that is known. Saving SHALL give a light vibration. Until the state is known it SHALL be dimmed and take no press. When it is switched on or off, its ground, icon and number SHALL blend together into the new look without overshoot, unless the system asks for reduced motion.

#### Scenario: Saving a route

- **WHEN** a person presses Favorite on a route that 11 others saved
- **THEN** the button changes to its saved look with a filled icon, shows 12, and the phone vibrates lightly

#### Scenario: The color on Android

- **WHEN** a person presses Favorite on an Android phone, to save or to take it back
- **THEN** the old ground, icon and number fade into the new ones within about 150 ms, inside the button's moving corners

#### Scenario: Pressed again halfway

- **WHEN** a person presses Favorite again while it still fades
- **THEN** it turns back from the look it has at that moment, without a jump

#### Scenario: Animations switched off on Android

- **WHEN** a person who switched off animations in Android's settings presses Favorite
- **THEN** the button has its new look at once

### Requirement: Each button has one spoken name

A screen reader SHALL reach each button of the row as one element whose name is its word, followed for favorite by the count and by whether it is on.

#### Scenario: VoiceOver on a saved route

- **WHEN** a VoiceOver user moves to Favorite on a route they and 11 others saved
- **THEN** they hear "Favorite, 12" and that it is selected, as one element

#### Scenario: An icon button on Android

- **WHEN** a TalkBack user moves to the last button of a block
- **THEN** they hear "More"

### Requirement: Buttons can be read on every ground

The words and icons of the row SHALL have a contrast of at least 4.5 to 1 with their ground, in light and dark mode and on the glass of a half-high sheet. There the tiles SHALL have the same ground as the rows.

#### Scenario: A half-high sheet

- **WHEN** a person opens a block in a half-high sheet on iOS
- **THEN** the tiles that are neither filled nor switched on have the ground of the rows around them
