## Purpose

Decides how the native app shows a place (an area, a block, a parking spot) over the map: the sheet or panel it sits in, its header, how it closes, how back walks the places opened in it, and how the parent is reached.

## ADDED Requirements

### Requirement: Place details sit in a sheet on compact windows and in a panel otherwise

When the window is narrower than 600 dp and at least 480 dp high, a place SHALL open in a resizable bottom sheet over the map that keeps the map usable at its smaller heights and cannot be dragged away. In every other window it SHALL open in a panel about 380 dp wide on the leading side, with the map beside it on the trailing side. Both SHALL show the same content and the same controls. The topo viewer SHALL follow the same rule with its image in place of the map.

#### Scenario: A phone in portrait

- **WHEN** a person taps a block marker on a phone in portrait
- **THEN** the block opens in a bottom sheet and the map stays usable above it

#### Scenario: A tablet

- **WHEN** a person taps a block marker on a tablet in landscape
- **THEN** the block opens in a panel on the leading side and the map fills the rest

#### Scenario: A phone turned to landscape

- **WHEN** a person turns a phone with a block open to landscape
- **THEN** the block moves into the side panel and stays open, and back from there no longer returns to the places opened before the turn

### Requirement: The sheet header holds a title, one line of facts and a close button

The header of a place SHALL show its name, one line of facts about it, and a close button on the trailing side. It SHALL NOT show a back button or the parent's name. The body's first action row SHALL carry the show-on-map action `map/camera-ownership` requires for a place with a location, reachable at every sheet height above the smallest.

#### Scenario: A block header

- **WHEN** a person opens a block
- **THEN** the header shows the block's name, a line such as its route count, and a close button

### Requirement: Close returns to the bare map

The close button SHALL close the sheet or panel and return to the map with no place open, whatever places were opened before. Closing SHALL keep the map's position.

#### Scenario: Closing after several places

- **WHEN** a person opens an area, then a sub-area, then a block, and presses close
- **THEN** the map shows with no place open, at the same position

### Requirement: Back walks the places opened in the sheet

Back SHALL return to the place opened before the current one. A step to a sibling with the previous and next pill replaces the current place and adds no step to walk back through. On Android this is the system back gesture and button, and back from the first place SHALL close the sheet or panel. On iOS it is the swipe-back gesture, which SHALL NOT conflict with resizing the sheet and SHALL do nothing on the first place, where the close button is the only way out. Neither platform SHALL show its own back button in the sheet or over the map.

#### Scenario: Back on Android

- **WHEN** a person opens an area, then a block from its list, and uses the system back
- **THEN** the area shows again, and the next back closes the sheet

#### Scenario: Swipe-back on iOS

- **WHEN** a person opens an area, then a block from its list, and swipes right on the sheet
- **THEN** the area shows again at the same sheet height, and a further swipe right leaves the area open

### Requirement: Going back to a place restores its camera

Going back to an earlier place SHALL restore the camera that place had, as `map/camera-ownership` requires for returning to an earlier history entry.

#### Scenario: Back to an area

- **WHEN** a person moved the map on an area, opened a block, and goes back
- **THEN** the area shows with the map where they had left it

### Requirement: The parent is a row at the top of the body

A place with a parent SHALL show, as the first row of its scrollable body, one full-height row naming the parent that opens it. It SHALL NOT show a trail of further ancestors.

#### Scenario: Going up from a block

- **WHEN** a person opens a block and taps the "in" row naming its area
- **THEN** the area opens in the sheet

#### Scenario: The smallest sheet height

- **WHEN** the sheet is at its smallest height
- **THEN** the parent row is out of view and the header alone shows

### Requirement: The sheet belongs to Explore

An open map sheet SHALL belong to the Explore tab. When a link, a notification or the app shows another tab, that tab SHALL show without the sheet, and returning to Explore SHALL show the sheet again with the same places and height. A page opened from the sheet, such as a route, SHALL show as a full page above the map with the tab bar (on Android, while the tab bar is the bottom bar, the route page's floating toolbar takes its place, `navigation/native-tabs`), and back SHALL return to the sheet as it was.

#### Scenario: A notification opens the feed

- **WHEN** a person has a block open in the sheet and taps a notification that opens a feed event
- **THEN** the feed event shows without the sheet, and switching back to Explore shows the block in the sheet at the height it had

#### Scenario: A route from a block

- **WHEN** a person opens a route from a block in the sheet
- **THEN** the route shows as a full page (on iOS with the tab bar, on an Android phone with the floating toolbar in the tab bar's place), and back shows the block in the sheet at the height it had

#### Scenario: A place link while a place is open

- **WHEN** a person has a block open and a link to another block arrives
- **THEN** the other block opens in the sheet, and back returns to the first
