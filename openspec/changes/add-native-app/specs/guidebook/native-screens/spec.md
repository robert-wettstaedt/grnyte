## Purpose

Decides the native app's guidebook screens: an area or sector, a block, a parking spot, all routes of an area, a route and its ascents. It covers what each shows, its header, the actions it offers, how it uses location, and how the routes list is searched, sorted and filtered.

## ADDED Requirements

### Requirement: Guidebook screens show what the PWA's pages show

The native app's area, block, parking, routes list, route and route ascents screens SHALL show the same sections in the same order as the PWA's pages, drawn with native controls, except: no install prompt, no admin first-route card, and "last edited by" as plain text until the edit history screen exists. A sector's blocks SHALL keep the choice between a routes view and a topos view.

#### Scenario: A sector's topos

- **WHEN** a person opens a sector and picks the topos view
- **THEN** its blocks show as topo thumbnails, as in the PWA

### Requirement: The header states the type and the counts

A place's header SHALL show its name and one fact line of its type and counts: "Area · 124 routes", "Sector · 12 blocks · 124 routes", "Block · 8 routes", or "Parking". Distance SHALL NOT be part of the header.

#### Scenario: A sector header

- **WHEN** a person opens a sector with 12 blocks and 124 routes
- **THEN** the header reads its name and "Sector · 12 blocks · 124 routes"

### Requirement: The map's route filter carries into the screens

When the map's route filter is active, rows it excludes SHALL be dimmed and lists SHALL show how many of their rows match ("8 of 12"). Area and block screens SHALL NOT have a filter control of their own.

#### Scenario: Filtering by grade

- **WHEN** the map filter shows only 6A to 6C and a person opens a block with 12 routes, 8 of them in range
- **THEN** the four others are dimmed and the list shows "8 of 12"

### Requirement: Save, share, directions and show on map work on every screen that has them

Save SHALL store the place or route for the person and show its state; while the device is offline it SHALL be unavailable. Share SHALL open the system share sheet with the item's grnyte link. Directions SHALL open Apple Maps on iOS and let any installed map app answer on Android. Show on map SHALL move the map to the item under the map's camera rules. A parking spot SHALL offer directions as its main action, and show on map and share beside it, without save.

#### Scenario: Directions on Android

- **WHEN** a person taps directions on a block on an Android phone with two map apps installed
- **THEN** Android offers both apps

#### Scenario: Saving offline

- **WHEN** a person is offline on a route page
- **THEN** save is shown as unavailable

### Requirement: Detail screens ask for location only on a person's request

Opening a guidebook screen SHALL NOT ask for location permission. With precise location granted, a place's location line SHALL show its distance from the person's last known position. When permission was not asked yet, the line SHALL offer to show the distance, and asking happens on that tap or on choosing the distance sort. When permission is denied or only approximate, the app SHALL show no distance and SHALL NOT offer the distance sort.

#### Scenario: First visit

- **WHEN** a person who was never asked opens a block
- **THEN** no permission prompt appears, and the location line offers "Show distance"

#### Scenario: Approximate location

- **WHEN** a person granted only approximate location
- **THEN** no distance is shown and the routes list does not offer sorting by distance

### Requirement: The routes list can be searched, sorted and filtered the platform's way

The list of all routes of an area SHALL offer a text search over route names and descriptions that keeps the chosen sort, a sort by grade, name, rating or distance in either direction, and a filter that opens the route filter screen. On iOS the search SHALL be a button at the bottom trailing edge that expands into a field, and sort and filter SHALL be header buttons, the filter showing the number of active filters. On Android the search bar and a sort chip and a filter chip SHALL sit at the top of the list, the filter chip shown as selected while a filter is active. Focusing the search SHALL raise the sheet to full height. The list SHALL show how many routes match ("273 of 2000").

#### Scenario: Searching on iOS

- **WHEN** a person taps the magnifying glass at the bottom of the routes list and types "kante"
- **THEN** the sheet rises to full height with the keyboard, and the list shows only routes whose name or description contains it, in the chosen sort, with "n of 2000"

#### Scenario: Sorting on Android

- **WHEN** a person taps the "Grade ↑" chip and picks Name
- **THEN** a menu opens at the chip, the list re-sorts by name, and the chip reads "Name ↑"

#### Scenario: Two filters on iOS

- **WHEN** two filters are active
- **THEN** the filter button is filled and shows a badge with 2
