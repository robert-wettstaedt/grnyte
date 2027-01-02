# map/native-controls

## MODIFIED Requirements

### Requirement: Markers fade when the map narrows

When a search or a filter changes what the map draws, a marker in view that comes or goes SHALL fade in or out, and one
whose number changes SHALL fade from the old number to the new. A marker that stays as it is SHALL NOT blink. An area's
outline in view SHALL NOT show before the marker that belongs over it.

The change in view SHALL NOT wait for markers out of view. Those MAY change without a fade, and one with a new picture
MAY get it after those in view have changed. While the map itself moves to another place, every marker SHALL count as in view. What
is in view is decided when the map is given the new markers.

A marker or outline out of view, and the name that goes with that marker, MAY be missing for a short time right after a
change, also when the reader or the map itself then moves to it, and the outline MAY show there before its marker. Both
SHALL then show without another action, and the map SHALL NOT show them there as they were before the change.

#### Scenario: Searching for one area

- **WHEN** the reader types the name of one area
- **THEN** the other markers in view SHALL fade out, and that area's marker SHALL stay in full view throughout

#### Scenario: A filter changes a count

- **WHEN** the reader applies a filter that leaves 3 of an area's 15 routes
- **THEN** its marker SHALL fade from 15 to 3 in place

#### Scenario: Clearing the search field

- **WHEN** the reader clears the text with the button in the field
- **THEN** the map SHALL draw everything again, as it does after deleting the text with the keyboard

#### Scenario: A filter in a large region

- **WHEN** the reader has zoomed in on a few areas of a region with hundreds and applies a filter
- **THEN** the markers in view SHALL change before the map has the new pictures of all the others

#### Scenario: Moving the map right after a filter

- **WHEN** the reader applies a filter and then moves the map to an area that was out of view
- **THEN** its marker SHALL show the filtered count once its picture is there, without another action

#### Scenario: Zooming out right after a filter

- **WHEN** the reader applies a filter and zooms out as soon as the markers have changed
- **THEN** the places around the former view SHALL appear within about a second, each as the filter leaves it
