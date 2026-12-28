# guidebook/native-route-media Specification

## Purpose

Which photos and videos the route page in the app shows, in which order, and when it shows none.

## Requirements

### Requirement: Photos and videos of a route

A route's page in the app SHALL show the files of the route and of its ascents in one strip, newest upload first.

#### Scenario: Own files and those of ascents

- **WHEN** the route has a photo and one of its ascents has a newer video
- **THEN** the strip shows the video, then the photo, and no file of another route

#### Scenario: Opening a file

- **WHEN** the reader taps a tile
- **THEN** the viewer opens on that file and pages in the order of the strip

#### Scenario: Nothing to show

- **WHEN** everything of the region is on the device and the route has no photos and videos
- **THEN** the page has no such section

### Requirement: No claim from a part of the files

The page SHALL NOT show the files as complete while the device lacks the guidebook or everybody's ascents.

#### Scenario: Offline before the first download

- **WHEN** the device is offline and has not downloaded the region's ascents, and holds a photo of the route
- **THEN** the section says that it is not downloaded and shows no tile

#### Scenario: The first download

- **WHEN** the device is online and the ascents are on their way
- **THEN** the section shows placeholders
