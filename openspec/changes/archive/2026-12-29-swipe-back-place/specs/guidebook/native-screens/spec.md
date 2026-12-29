## ADDED Requirements

### Requirement: The sheet and the map agree after a swipe back

When a swipe back on iOS takes a place's page away, the app SHALL drop that place and no other from the places opened. The
sheet, card or panel and the map's marked place SHALL then be the same place, also when another place was opened just before
or during the swipe.

#### Scenario: A swipe back before the new page has come in

- **WHEN** a person has two blocks open one above the other, taps a third block's marker, and swipes back before the page of
  the third one has come in
- **THEN** the third block's page SHALL show and stay, the map SHALL mark that block, and the next swipe back SHALL show the
  first block

#### Scenario: An ordinary swipe back

- **WHEN** a person opens an area, then a block from its list, and swipes back
- **THEN** the area SHALL show and be marked, and the camera SHALL be where the person had left it
