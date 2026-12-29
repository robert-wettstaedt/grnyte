# Spec Delta

## MODIFIED Requirements

### Requirement: The rows lead on

A tap on a photo SHALL open the viewer on it, paging through the photos and videos of all the route's ascents. Edit,
Report and a tap on a climber's name SHALL say that they are not built yet, until those screens exist.

#### Scenario: A photo while the list is filtered

- **WHEN** a reader taps a photo while only flashes show
- **THEN** the viewer SHALL open on that photo and page through every photo of the route's ascents

## ADDED Requirements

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
