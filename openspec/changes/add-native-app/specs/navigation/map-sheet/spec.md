## Purpose

Decides how the native app shows a place (an area, a block, a parking spot) over the map: the sheet or panel it sits in, its header, how it closes, how back walks the places opened in it, and how the parent is reached.

## ADDED Requirements

### Requirement: Place details sit in a sheet, a card or a panel, by the window

When the window is narrower than 600 dp and at least 480 dp high, a place SHALL open in a resizable bottom sheet over the map that keeps the map usable at its smaller heights and cannot be dragged away. In a window less than 480 dp high, a phone held sideways, it SHALL open in a card on the leading side that a drag or its handle lowers to its header. In every other window it SHALL open in a panel about 380 dp wide on the leading side, with the map beside it on the trailing side. All three SHALL show the same content and the same controls. The topo viewer SHALL follow the same rule with its image in place of the map.

#### Scenario: A phone in portrait

- **WHEN** a person taps a block marker on a phone in portrait
- **THEN** the block opens in a bottom sheet and the map stays usable above it

#### Scenario: A tablet

- **WHEN** a person taps a block marker on a tablet in landscape
- **THEN** the block opens in a panel on the leading side and the map fills the rest

#### Scenario: A phone turned to landscape

- **WHEN** a person turns a phone with a block open to landscape
- **THEN** the block moves into the card and stays open and in view on the map, and back still returns to the places opened before the turn

### Requirement: An open place takes the tab bar's room on a phone

While a place is open in the sheet or the card, the tab bar SHALL be hidden. It SHALL return when the place closes. Beside a
panel the tab bar or rail SHALL stay.

#### Scenario: Opening and closing a place

- **WHEN** a person opens a place on a phone and closes it again
- **THEN** the tab bar leaves as the sheet comes, and returns as it goes

### Requirement: One sheet shows at a time

When a person opens the layers, the filter or the map's credits over an open place, the place's sheet SHALL leave before the
other shows, and SHALL return at the height it had once the other is closed, however it was closed.

#### Scenario: Layers over a place

- **WHEN** a person has a block open at half height, opens the layers and swipes them away
- **THEN** the block's sheet shows again at half height, with the block still marked

### Requirement: The sheet header holds a title, one line of facts and a close button

The header of a place SHALL show its name, one line of facts about it, and a close button on the trailing side. It SHALL NOT show a back button or the parent's name. A parking spot SHALL have no line of facts. The body's first action row SHALL carry the show-on-map action `map/camera-ownership` requires for a place with a location, reachable at every sheet height above the smallest.

#### Scenario: A block header

- **WHEN** a person opens a block
- **THEN** the header shows the block's name, a line such as its route count, and a close button

### Requirement: A tap on the empty map lowers the sheet

A tap on the map that hits no place SHALL lower the sheet or card to its smallest height, where the header alone shows. The place
SHALL stay open and marked. At the smallest height, and beside a panel, such a tap SHALL do nothing.

#### Scenario: Looking at the map

- **WHEN** a person has a block open at half height and taps the map where there is no place
- **THEN** the sheet shows only its header, and the block stays marked on the map

### Requirement: Close returns to the bare map

The close button SHALL close the sheet or panel and return to the map with no place open, whatever places were opened before. Where the place was opened from the search results, close SHALL return to those results instead, and close on the results SHALL return to the map with no place open. Closing SHALL keep the map's position.

#### Scenario: Closing after several places

- **WHEN** a person opens an area, then a sub-area, then a block, and presses close
- **THEN** the map shows with no place open, at the same position

#### Scenario: Closing a place opened from the search results

- **WHEN** a person opens a place from the search results and presses close
- **THEN** the search results show again, and the map keeps its position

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
