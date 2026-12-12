## Purpose

Defines where every grnyte map's basemap comes from and the tile provider's rules each client follows, so the web and the native app show the same map and neither gets grnyte blocked.

## ADDED Requirements

### Requirement: Web and app show the same basemap worldwide

The web and the native app SHALL draw the same basemap, covering the whole world at every zoom grnyte offers, so a person can find any place and place a block or parking spot where no region exists yet.

#### Scenario: A new region far from any other

- **WHEN** a person opens the map in a country where grnyte has no region and zooms in on a crag
- **THEN** the basemap shows the area in detail and a block can be placed on it

### Requirement: The app identifies itself to the tile provider

Every tile request from the native app SHALL carry a User-Agent that names grnyte and its app version, the same on every device, and SHALL NOT imitate a browser.

#### Scenario: A tile request

- **WHEN** the app loads a basemap tile
- **THEN** the request names grnyte and the app's version as its User-Agent

### Requirement: Tiles are cached and never fetched in bulk

A client SHALL keep tiles it has shown for at least 7 days unless the provider's headers say otherwise, and SHALL fetch only tiles for what a person is viewing. No client SHALL offer to download a basemap area for offline use while the provider forbids it.

#### Scenario: Revisiting an area

- **WHEN** a person returns within a week to a map area they viewed before
- **THEN** the basemap tiles come from the device's cache

#### Scenario: No offline download

- **WHEN** a person looks for a way to save the basemap of a region for offline use
- **THEN** none is offered

### Requirement: The basemap's attribution is always visible

Every map with the basemap SHALL show the basemap's attribution on the map, not hidden behind a control, and region layer credits SHALL keep being shown as plain text.

#### Scenario: Map in the app

- **WHEN** a person opens the explore map in the app
- **THEN** the OpenStreetMap attribution is visible on the map
