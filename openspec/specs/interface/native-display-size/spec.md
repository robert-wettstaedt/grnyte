# interface/native-display-size Specification

## Purpose

What keeps its look when the display size changes in an open app.

## Requirements

### Requirement: Maps and dashed borders fit a new display size

On Android, when the display size changes while the app is open, or it moves to a screen of another density, map markers, still maps and dashed borders SHALL look
as they do after a restart at that size, and the open page and what was entered SHALL stay.

#### Scenario: Map markers

- **WHEN** the display size changes on a page with a map
- **THEN** its markers have the size and sharpness they have after a restart

#### Scenario: A still map

- **WHEN** the display size changes on a page with a still map
- **THEN** its picture is sharp, and its markers, drawings and names stand where they stand after a restart

#### Scenario: Borders

- **WHEN** the display size changes on a page with a dashed border
- **THEN** the border is still dashed

#### Scenario: A half-filled form

- **WHEN** the display size changes while a form has unsaved input
- **THEN** the input is still there
