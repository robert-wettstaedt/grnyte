# search-results Delta

## MODIFIED Requirements

### Requirement: On a phone the list covers the map while typing

On a phone, focusing the field SHALL show the list below the field over the whole map, without the tab bar. Dragging the list
SHALL close the keyboard and keep the list. In a window with a side panel, the list SHALL instead show below the search field, as high as its rows, for as long as the
search is being typed, and a place that is open in the side panel SHALL step aside meanwhile. On Android the list SHALL there
have the left and right edge of the field and be at most two thirds of the window high. A place that was open SHALL
show again when the typing ends without a result.

#### Scenario: Reading on

- **WHEN** a person drags the list while the keyboard is up
- **THEN** the keyboard SHALL close, and the list SHALL stay and use the keyboard's room

#### Scenario: A tablet

- **WHEN** a person focuses the field on a tablet with nothing open, and types
- **THEN** the list SHALL come below the field with the recent searches, then list the results, and the map beside it SHALL stay usable

#### Scenario: An Android tablet held upright or sideways

- **WHEN** a person types on an Android tablet, upright or sideways
- **THEN** the list SHALL start directly below the field, and both SHALL have the same left and right edge

#### Scenario: Emptying the field on a tablet

- **WHEN** a person on a tablet types "Egg", deletes the text and types "Dyno"
- **THEN** the list SHALL stay, show the recent searches in between, and then list the matches for "Dyno"

#### Scenario: A place open on a tablet

- **WHEN** a place is open in the panel, and a person focuses the field and leaves it again without a result
- **THEN** the list SHALL show below the field in between, and the place again afterwards

### Requirement: The list speaks for itself

A screen reader SHALL hear the number of results once its answer has stood for about a second, while the text is typed and after
the Search key was pressed. The same number for the same text SHALL NOT be spoken twice in a row, unless the search has ended or
the field was emptied in between. A number that changes while the results show SHALL be spoken. Each row SHALL be one element that says its kind, its
name, its grade and its rating if it has them, and where it is. While the list covers the map, the map SHALL NOT be reachable behind it.

#### Scenario: Typing with TalkBack

- **WHEN** a person using TalkBack types "Egg" and stops
- **THEN** the number of results SHALL be spoken once

#### Scenario: Searching right after typing

- **WHEN** a person using TalkBack types "Egg" and presses Search at once
- **THEN** the number of results SHALL be spoken once, with the results in front

#### Scenario: Searching after the number was heard

- **WHEN** a person using TalkBack types "Egg", hears the number and then presses Search
- **THEN** the number SHALL NOT be spoken again

#### Scenario: Back from a result

- **WHEN** a person using TalkBack heard the number, opens a result and goes back to the list
- **THEN** the number SHALL NOT be spoken again

#### Scenario: Another search over an open result

- **WHEN** a person using TalkBack opens a result, taps the field, types "Dyno" and stops
- **THEN** the number of results for "Dyno" SHALL be spoken once

#### Scenario: The same search once more

- **WHEN** a person using TalkBack empties the field and types "Egg" again
- **THEN** the number of results SHALL be spoken once more
