# search-results Specification

## Purpose

Decides what the native app's map search lists, in what order, where the list shows, and how a person leaves it.

## Requirements

### Requirement: The search lists what it finds while typing

While a person types in the map's search field, the app SHALL list the areas, blocks and routes whose name or description
contains the text, ignoring case: areas and blocks from the first letter on, routes from the second. It SHALL read them from the device, so it answers offline, and
SHALL NOT wait for the map. It SHALL keep showing the last answer until the next is there.

#### Scenario: A route's name

- **WHEN** a person types part of a route's name
- **THEN** the list SHALL hold that route with its grade, its rating, its area and its block

#### Scenario: An umlaut

- **WHEN** a person types "übung" and an area is called "Übungswand"
- **THEN** the list SHALL hold that area

#### Scenario: Nothing found

- **WHEN** the guidebook has arrived on the device and nothing contains the text
- **THEN** the list SHALL show a notice (`interface/content-notices`) that says so, names the text and gives a hint

#### Scenario: Typing on without a match

- **WHEN** nothing contains the text, and the person types another letter that has no match either
- **THEN** the notice SHALL stay where it is without a gap, and its words SHALL change to the new text

### Requirement: The best match comes first

The list SHALL be one order over all kinds: a name that equals the text, then names that start with it, then names with a word
that starts with it, then names that contain it, then matches in a description only. Among equals, areas SHALL come before
blocks and blocks before routes. Each row SHALL show its kind: area, sector, block or route. The list MAY stop after 50 rows, and SHALL then say how many
more there are.

#### Scenario: An area and a route share a word

- **WHEN** a person types "Egg" and there are an area "Egg", a route "Egg Dyno" and a route described as "left of Egg"
- **THEN** they SHALL be listed in that order

### Requirement: The list says what it is doing

Without recent searches the list SHALL show a notice (`interface/content-notices`) that says so
and says what can be searched, and SHALL show nothing until it is known that there are none. An answer that takes longer than 300 ms SHALL show that
it is on its way. On Android the filter's button SHALL not show in the field while a search is typed, because the list does
not follow the filter.

#### Scenario: No recent searches

- **WHEN** a person focuses the field and has no recent searches
- **THEN** the list SHALL read "No recent searches" and "Search areas, blocks and routes by name"

#### Scenario: A slow answer

- **WHEN** a person types a letter and the answer takes longer than 300 ms
- **THEN** a progress indicator SHALL show until the answer is there, and the last answer SHALL stay below it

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

### Requirement: Searching shows the list with the map

The keyboard's Search key SHALL close the keyboard and show the same list where places open: in the sheet at half height, the
card or the panel. The field SHALL keep the text. A route nobody has rated SHALL show empty stars.

#### Scenario: Searching on a phone

- **WHEN** a person types a name on a phone and presses the Search key
- **THEN** the sheet SHALL list the matches at half height, and the field SHALL still hold the name

#### Scenario: Editing the text of a search

- **WHEN** a person on a phone taps the field while the results show, and then leaves with the X or back
- **THEN** the field SHALL be empty and no list SHALL be open

### Requirement: The map moves to the matches only when none is in view

A match is on the map through its place: an area or a block itself, a route through its block, and only if the map draws it.
If no match is in the part of the map that the list leaves free, the map SHALL move to show the best match that is drawn and
the drawn matches near it; otherwise it SHALL NOT move. If no match is drawn, the map SHALL NOT move.

#### Scenario: Matches elsewhere

- **WHEN** a person searches for a name whose blocks are all out of view
- **THEN** the map above the list SHALL move to them

#### Scenario: Matches on two continents

- **WHEN** none of the matches is in view, and they lie on two continents
- **THEN** the map SHALL show the best match and those near it, and SHALL NOT zoom out to all of them

#### Scenario: The only match is under the sheet

- **WHEN** the only match lies in the lower half of the map, where the sheet comes
- **THEN** the map SHALL move so that the match shows above the sheet

#### Scenario: The best match is hidden by the filter

- **WHEN** a route filter hides the best match's block, and the second match is drawn and out of view
- **THEN** the map SHALL move to the second match

#### Scenario: A match in view

- **WHEN** one of the matching blocks is in view
- **THEN** the map SHALL stay where it is

### Requirement: A result opens in the same surface and leads back to the list

A tapped area or block SHALL open in the sheet, card or panel, and the map SHALL frame it. Until the app
has a page for routes, a tapped route SHALL say that this is not built yet and SHALL leave the list as it is. Going back from
a place, and closing it, SHALL show the list again, scrolled as it was left.
A place opened from its marker while the list is open SHALL lead back to the list too.

#### Scenario: A marker tapped while typing on a tablet

- **WHEN** a person on a tablet types "Egg" and taps a marker on the map beside the list
- **THEN** the place SHALL open, and closing it SHALL show the list for "Egg"

#### Scenario: Looking at two results

- **WHEN** a person opens the fifth result, closes it and opens the sixth
- **THEN** the list SHALL have been in between, at the same position

#### Scenario: A result the filter hides

- **WHEN** a route filter is on and a person opens a block it excludes
- **THEN** the block SHALL open and SHALL be drawn on the map

### Requirement: Leaving the list ends the search

Closing the list SHALL empty the field, and the map SHALL draw everything the filter allows. On Android, back SHALL do the same
once the keyboard is closed. Emptying the field after the typing has ended, while a place is open, SHALL leave the place open, and the list SHALL be gone.

#### Scenario: Close on the list

- **WHEN** a person closes the list
- **THEN** no sheet SHALL be open, the field SHALL be empty, and the map SHALL be where it was

#### Scenario: Back while typing on Android

- **WHEN** a person typed a text with the keyboard up and goes back twice
- **THEN** the first SHALL close the keyboard, and the second SHALL show the map with an empty field

### Requirement: The empty field offers recent searches

With an empty field the list SHALL hold the last searches of this account on this device, newest first, at most 8. A search
SHALL be remembered when its results are shown or one is opened, not while it is typed. A person SHALL be able to remove one
and to clear all. Signing out SHALL remove them from the device.

#### Scenario: Searching again

- **WHEN** a person taps a recent search
- **THEN** its text SHALL be in the field and its results SHALL be listed

#### Scenario: Another account

- **WHEN** a person signs out and another signs in on the same phone
- **THEN** the second SHALL see no recent searches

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

### Requirement: Many results do not hold up the search

The time from an answer of the device to its first results on the screen SHALL NOT grow with the number of results beyond those that fill the window.
The other results SHALL follow by themselves, without the visible ones moving, and SHALL NOT be added while the answer to a newer text is awaited.
A list that a person had scrolled and goes back to SHALL have all its results from the start.

#### Scenario: A text with many matches

- **WHEN** a person types a text that 50 routes match
- **THEN** the rows that fill the window SHALL show about as soon as for a text with as many matches as fill it, and the others SHALL be there within about half a second after that

#### Scenario: Typing on

- **WHEN** a person types the next letter while results are still being added
- **THEN** no more rows of the old answer SHALL be added

#### Scenario: Back to the results

- **WHEN** a person scrolled down the results in the sheet, opened a route from there and goes back
- **THEN** the results SHALL show at the same position, with no empty space where rows were

### Requirement: The words below the results grow with them

The line that says how many more results there are, and the line that says the guidebook is still arriving, SHALL stop growing
with the system's text size at the same factor as the names in the rows.

#### Scenario: The largest text

- **WHEN** a person with the system's largest text size scrolls to the end of more than 50 results
- **THEN** the line below SHALL not be larger than the names above it

### Requirement: A list opens with its grades

A list of results that opens while the app already knows the grades and the person's scale SHALL show each route's grade in its
first frame. A scale chosen in the settings SHALL show in the next list without a restart.

#### Scenario: Tapping the field over open results

- **WHEN** results with routes are open in the sheet, and the person taps the search field
- **THEN** the list for typing SHALL show each route's grade together with its name and stars

#### Scenario: Another scale

- **WHEN** a person changes the scale in the settings and goes back to the results
- **THEN** the grades SHALL read in the new scale

### Requirement: Recent searches grow as far as results

The title above the recent searches, the button that clears them and the searches themselves SHALL stop growing with the system's
text size at the same factor as the names in the results.

#### Scenario: The largest text

- **WHEN** a person with the system's largest text size opens the empty search field
- **THEN** the title, the button and each recent search SHALL be at most twice their default size
