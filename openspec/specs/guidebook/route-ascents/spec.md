# guidebook/route-ascents Specification

## Purpose

Decides what the native app's page of a route's ascents lists, how it is filtered and where its rows lead.

## Requirements

### Requirement: The page lists every ascent of the route

The app SHALL list the ascents of one route from the device, newest first: the reader's own under "Your logbook", everyone
else's under "Community" with their number. On one day, an ascent that waits to upload SHALL come first. The page SHALL name
the route, its grade and the number of ascents. It SHALL open on the tab that is showing and keep the tab bar.

#### Scenario: Own and others' ascents

- **WHEN** a reader with one ascent opens a route that three others climbed
- **THEN** "Your logbook" SHALL hold the reader's ascent and "Community · 3" the others'

#### Scenario: No ascents

- **WHEN** the region's activity has arrived on the device and the route has no ascent of any type
- **THEN** the page SHALL say that there are none yet, whatever type is chosen, and offer no button

#### Scenario: A route that is not on the device

- **WHEN** the guidebook has arrived and holds no route with that id
- **THEN** the page SHALL say that the route was not found and why that may be

#### Scenario: Still arriving

- **WHEN** the region's activity has not arrived yet and may still come
- **THEN** the page SHALL show placeholder rows and SHALL NOT say that there are no ascents

### Requirement: The list can be narrowed to one type

The page SHALL offer "All" and the four types (flash, redpoint, attempt, repeat), each with its number of ascents. One is
chosen at a time. On Android the choice is a row of filter chips, on iOS a menu behind a filter button in the bar.

#### Scenario: Only flashes

- **WHEN** a reader chooses "Flash"
- **THEN** both sections SHALL hold flashes only, and a section without one SHALL go

### Requirement: The rows lead on

A tap on a photo SHALL open the viewer on it, paging through the photos and videos of all the route's ascents. Edit SHALL open
the form for that ascent. Report and a tap on a climber's name SHALL say that they are not built yet, until those screens
exist.

#### Scenario: A photo while the list is filtered

- **WHEN** a reader taps a photo while only flashes show
- **THEN** the viewer SHALL open on that photo and page through every photo of the route's ascents

### Requirement: A link to one ascent opens its row

A link to one ascent SHALL open the route's list with that row open, marked and scrolled into view. A link whose ascent is not
on the device SHALL show a notice with the reason, by the same rules as the list.

#### Scenario: From a link

- **WHEN** a reader follows a link to an ascent while Feed shows
- **THEN** the list SHALL be pushed on Feed with that ascent's row open

#### Scenario: The ascent is gone

- **WHEN** the region's activity has arrived and holds no ascent with that id
- **THEN** the notice SHALL say that the ascent was not found and why that may be

### Requirement: Changes are shown in motion

A changed filter and a row that arrives or goes SHALL animate, from where things are, and
SHALL answer a tap during the motion. With reduced motion each SHALL happen at once or as a short fade.

#### Scenario: Reduced motion

- **WHEN** the system's reduced motion is on and a reader chooses a type
- **THEN** the rows SHALL be in place at once, without sliding

### Requirement: Without rows the page says why

When it has no rows to show, the page SHALL show one notice (`interface/content-notices`) in the middle of its free room, with
the reason. While an answer may still come, it SHALL show placeholder rows instead. The route's name, its grade
and the type filter SHALL stay wherever the route is known.

#### Scenario: A type nobody has

- **WHEN** a reader chooses "Flash" on a route that has ascents, but no flash
- **THEN** the notice SHALL say that there are no flashes yet and offer to show all ascents, which SHALL choose "All"

#### Scenario: The answer arrives with the first sync

- **WHEN** the guidebook and the region's activity arrive while the page shows placeholders
- **THEN** the rows SHALL take their place, and no notice SHALL show in between

#### Scenario: Never downloaded, and offline

- **WHEN** the guidebook or the region's activity has never arrived on the device, a connection attempt has failed and none
  stands
- **THEN** the notice SHALL say that this is not downloaded yet, and SHALL give way to placeholders or rows once the
  connection returns

#### Scenario: A read fails

- **WHEN** the page's read from the device fails and it holds no rows
- **THEN** the notice SHALL say that something went wrong and offer to try again, which SHALL read once more

### Requirement: A screen reader hears the reason

When a notice appears or its words change on the page in front, a screen reader SHALL speak it once, without a touch.

#### Scenario: An empty type with VoiceOver

- **WHEN** a VoiceOver reader chooses a type that nobody has
- **THEN** VoiceOver SHALL speak the notice's title and sentence once

### Requirement: An ascent is deleted from its row

Delete on an ascent's row SHALL ask first, on a route's list and on the route page alike. The question SHALL name the route, SHALL name the climber when the
ascent is not the reader's own, and SHALL say that the photos and videos go with it and that this cannot be undone. Once confirmed, the row SHALL go at once, offline too, and the
app SHALL say that the ascent was deleted. No Undo SHALL be offered.

#### Scenario: One's own ascent, offline

- **WHEN** a climber without a connection presses Delete on their ascent and confirms
- **THEN** the row goes at once, "Ascent deleted" shows, and the ascent is deleted on the server once the device is online

#### Scenario: Somebody else's ascent

- **WHEN** a region admin presses Delete on a member's ascent
- **THEN** the question names that member and the route

#### Scenario: Cancelled

- **WHEN** a climber presses Delete and then Cancel
- **THEN** the row stays open as it was, and nothing is said

#### Scenario: The server refuses

- **WHEN** the server refuses the delete
- **THEN** the row comes back, and the notice for refused changes says why
