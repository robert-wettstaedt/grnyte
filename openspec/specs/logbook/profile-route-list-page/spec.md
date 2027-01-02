# logbook/profile-route-list-page Specification

## Purpose

TBD - created by archiving change profile-list-page. Update Purpose after archive.

## Requirements

### Requirement: The page lists all routes of one list

The native app SHALL have a page for each list of routes on a climber's profile that shows all routes of that list, in the list's order, with the
list's title in the title bar and the number of routes above the rows. Each row SHALL show what the row of the profile's card shows, and a tap SHALL
open the route's page. The way back from a route SHALL return to the same place in the list.

#### Scenario: A long list

- **WHEN** a person with 24 first ascents opens "Show all 24"
- **THEN** a page titled "First ascents" says "24 routes" and lists all 24, the latest year first

#### Scenario: Back from a route

- **WHEN** a person scrolls down, opens a route and goes back
- **THEN** the list stands where it was left

#### Scenario: A list that gives the page a control

- **WHEN** a list gives the page a control
- **THEN** it stands at the end of the line with the number of routes

### Requirement: Only the rows near the screen are drawn

The page SHALL know all routes of the list by their ids and SHALL draw the rows only for those on and near the screen. A row that is not read yet
SHALL be a placeholder. It SHALL be as high as the row of a route with a grade whose name and second line fit on one line each, so that such a row
replaces it without moving its neighbours.

#### Scenario: Scrolling fast through hundreds of routes

- **WHEN** a person flings through a list of 500 routes and stops
- **THEN** the rows on screen have their content within half a second, and no row stays a placeholder

### Requirement: The page says why it has no rows

While the list is on its way the page SHALL show placeholder rows. A list that never reached the device SHALL say that it is not downloaded, and a
failed read SHALL offer to try again. A list without routes SHALL say so in the list's own words, also when it becomes empty while the page is
open, and the page SHALL stay until the person leaves it. Everything SHALL work without a connection once the list is on the device.

#### Scenario: The last favorite route is removed elsewhere

- **WHEN** the page of the favorites is open and the last favorite route is removed on another device, while a block is still a favorite
- **THEN** the rows go and the page says "No favorite routes" with a sentence on how to add one

#### Scenario: Favorite blocks arrive before the routes

- **WHEN** the favorites are still on their way and only blocks have arrived
- **THEN** the page shows placeholder rows, not "0 routes"

#### Scenario: Offline

- **WHEN** the device has no connection and the list is on the device
- **THEN** the page shows all its routes

### Requirement: Changes move, and are read out

A route that leaves the list SHALL fade while the rows below close up, a route that joins SHALL fade in while the others make room, and a new order
SHALL slide the rows on screen to their places. With reduced motion every change SHALL be at once, except a photo or an icon, which fades in where it is. A screen reader SHALL read the number of routes
and each row as a button with its name, second line, how it was climbed, grade and stars, and SHALL skip placeholders.

#### Scenario: Reduced motion

- **WHEN** reduced motion is on and a route leaves the list
- **THEN** the row is gone and the others stand at their new places at once

### Requirement: The page fits every window

The rows SHALL stand in one centered column of at most 672 points, in portrait and landscape, on a phone and a tablet, and the last row SHALL stand
clear of the bar at the bottom.

#### Scenario: A tablet in landscape

- **WHEN** the page shows on a tablet in landscape
- **THEN** the rows are as wide as the profile's column, centered
